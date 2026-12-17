// ===== نقل التقدم (تصدير/استيراد ملف JSON) =====
// الملف يحمل التقدم والإعدادات مع نسخة صيغة (version) للنقل بين المتصفح والتطبيق أو كنسخة احتياطية.
// v2: الآيات قائمة [{surah, ayah, date}] مرتبة + بيانات وصفية للعرض (summary/source/device/timezone).

import { TOTAL_AYAS, PROGRESS_FORMAT, APP_VERSION, PROGRESS_MAX_BYTES, SOURCE_LABELS } from '../config/constants.js';
import { state, setState, surahs, currentSurah, saveState, findSurah, BACKUP_KEY, defaultState } from '../state/store.js';
import { setPendingImportMode, getPendingImportMode, getUndoTimer, setUndoTimer } from '../state/transient.js';
import { $ } from '../utils/dom.js';
import { readToAyahs, ayahsToRead, sanitizeLog, mergeRead, mergeLog } from '../utils/progress.js';
import { describeImportMeta } from '../utils/format.js';
import { todayKey, dateKeyOf, localStamp, timezoneInfo, detectSource, detectDevice, isDayString, isFutureDay } from '../shared/core-utils.js';
import { readTotal, readCountOf } from './khatma-service.js';
import { renderTransferStatus } from '../ui/transfer-status.js';
import { renderStats } from '../ui/stats.js';
import { renderList } from '../ui/surah-list.js';
import { openSurah } from '../ui/reader.js';
import { applyReaderFontSize, applyTheme } from '../ui/theme.js';
import { applyGoalUI } from '../ui/goal.js';
import { showModal } from '../ui/modal.js';

// ملخص وصفي لحظي للختمة (يُحفظ في الملف فقط — لا يُستورد إلى الحالة).
export function buildSummary() {
  const total = readTotal();
  const today = todayKey();
  const count = state.log[today] || 0;
  const goal = Number(state.dailyGoal) || 20;
  const days = Object.keys(state.log || {}).filter((day) => (state.log[day] || 0) > 0).sort();

  // الأيام المتتالية: نعدّ من اليوم إن كان فيه قراءة، وإلا من الأمس، ثم نرجع للخلف.
  let streakDays = 0;
  const cursor = new Date();
  if (count <= 0) cursor.setDate(cursor.getDate() - 1);
  while ((state.log[dateKeyOf(cursor)] || 0) > 0) {
    streakDays++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const completedSurahs = surahs.reduce((n, meta) => n + (readCountOf(meta.number) === meta.ayahs ? 1 : 0), 0);
  return {
    readCount: total,
    totalAyahs: TOTAL_AYAS,
    percent: Math.round((total / TOTAL_AYAS) * 10000) / 100,
    remaining: TOTAL_AYAS - total,
    khatmaCount: state.khatmaCount,
    completedSurahs,
    activeDays: days.length,
    streakDays,
    firstReadDate: days[0] || null,
    today: { date: today, count, goal, remaining: Math.max(0, goal - count), met: count >= goal },
  };
}

// يبني كائن الملف v2 صراحةً (لا spread لحالة غير موثوقة).
// Summary/source/device/timezone أوصاف للعرض فقط — الحالة تبقى في state وحدها.
export function collectProgress() {
  const now = new Date();
  return {
    app: 'noor',
    kind: 'progress',
    version: PROGRESS_FORMAT,
    appVersion: APP_VERSION,
    exportedAt: now.toISOString(),
    exportedAtLocal: localStamp(now),
    timezone: timezoneInfo(),
    source: detectSource(),
    device: detectDevice(),
    summary: buildSummary(),
    state: {
      ayahs: readToAyahs(state.read),
      last: state.last,
      khatmaCount: state.khatmaCount,
      dailyGoal: state.dailyGoal,
      fontSize: state.fontSize,
      theme: state.theme,
      log: state.log,
    },
  };
}

// ينزّل نسخة JSON ويحدّث تاريخ آخر تصدير. التنزيل عبر Blob يعمل على الجوال وسطح المكتب.
export function exportProgress() {
  const payload = collectProgress();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // الاسم بالوقت المحلي: noor-progress-YYYY-MM-DD-HHmmss.json
  link.download = `noor-progress-${payload.exportedAtLocal.replace(' ', '-').replace(/:/g, '')}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  state.lastExportAt = payload.exportedAt;
  saveState();
  renderTransferStatus();
  $('transferStatus').textContent = 'بدأ تنزيل النسخة — احفظها في مكان آمن.';
}

// يتحقق من ملف الاستيراد كاملًا قبل أي لمس للحالة. يرجع {ok:true, incoming, meta} أو {ok:false, error}.
export function parseProgressFile(text) {
  let root;
  try {
    root = JSON.parse(text);
  } catch {
    return { ok: false, error: 'الملف ليس JSON صالحًا. اختر ملف النسخة الذي صدّره نور.' };
  }
  if (!root || typeof root !== 'object' || Array.isArray(root)) {
    return { ok: false, error: 'بنية الملف غير معروفة. اختر ملف نسخة تقدم من نور.' };
  }
  // نقبل ملف النسخة الكامل {state:{…}} أو كائن الحالة الخام {read:…} تسامحًا مع نسخة يدوية.
  const src = root.state && typeof root.state === 'object' && !Array.isArray(root.state) ? root.state : root;
  if (Number(root.version) > PROGRESS_FORMAT) {
    return { ok: false, error: 'هذا الملف من نسخة أحدث من التطبيق. حدّث الصفحة ثم أعد المحاولة.' };
  }

  // v2: قائمة ayahs [{surah, ayah, date}] — إن وُجدت فهي المرجع ويُتجاهل معها أي read مكرر.
  const rawAyahs = Array.isArray(src.ayahs) ? src.ayahs : (Array.isArray(root.ayahs) ? root.ayahs : null);
  let read;
  if (rawAyahs) {
    const converted = ayahsToRead(rawAyahs);
    if (!converted.ok) return { ok: false, error: converted.error };
    read = converted.read;
  } else {
    // v1 (أو كائن حالة خام): خريطة read بمفاتيح "سورة:آية".
    if (!src.read || typeof src.read !== 'object' || Array.isArray(src.read)) {
      return { ok: false, error: 'الملف لا يحتوي بيانات قراءة صالحة (ayahs أو read).' };
    }
    const entries = Object.entries(src.read);
    if (entries.length > TOTAL_AYAS) {
      return { ok: false, error: `الملف يحتوي ${entries.length} آية — أكثر من آيات المصحف (${TOTAL_AYAS}).` };
    }
    read = {};
    for (const [key, value] of entries) {
      const match = /^(\d{1,3}):(\d{1,3})$/.exec(key);
      if (!match) return { ok: false, error: `مفتاح آية غير صالح في الملف: ${key}` };
      const meta = findSurah(Number(match[1]));
      const ayah = Number(match[2]);
      if (!meta || ayah < 1 || ayah > meta.ayahs) {
        return { ok: false, error: `الآية ${key} لا تطابق فهرس السور (السورة أو رقم الآية غير موجود).` };
      }
      if (value === true) {
        read[key] = true; // توافق مع النسخ القديمة: مقروءة بلا تاريخ.
        continue;
      }
      if (!isDayString(value)) return { ok: false, error: `تاريخ غير صالح للآية ${key}.` };
      if (isFutureDay(value)) return { ok: false, error: `تاريخ مستقبلي غير مقبول للآية ${key}.` };
      read[key] = value;
    }
  }

  let last = null;
  if (src.last && typeof src.last === 'object') {
    const meta = findSurah(Number(src.last.surah));
    const ayah = Number(src.last.ayah);
    if (!meta || !Number.isInteger(ayah) || ayah < 1 || ayah > meta.ayahs) {
      return { ok: false, error: 'موضع آخر قراءة في الملف غير صالح.' };
    }
    last = { surah: meta.number, ayah, name: meta.name };
  }

  const goal = Number(src.dailyGoal);
  const size = Number(src.fontSize);
  // تاريخ التصدير في غلاف الملف، ونتسامح مع وجوده داخل كائن الحالة في النسخ اليدوية.
  const exported = Date.parse(root.exportedAt ?? src.exportedAt);

  // البيانات الوصفية للعرض فقط (لا تدخل الحالة): نصوص مقصوصة ونوع مصدر من قائمة مسموحة.
  const clip = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
  const kind = typeof root.source?.kind === 'string' ? root.source.kind : '';
  const sourceKind = Object.prototype.hasOwnProperty.call(SOURCE_LABELS, kind) ? kind : '';
  const source = sourceKind
    ? { kind: sourceKind, origin: clip(root.source?.origin, 200) }
    : null;
  const dev = root.device && typeof root.device === 'object' && !Array.isArray(root.device) ? root.device : null;
  const device = dev
    ? { label: clip(dev.label, 80), platform: clip(dev.platform, 40), model: clip(dev.model, 40), browser: clip(dev.browser, 40), language: clip(dev.language, 24) }
    : null;
  const meta = {
    version: Number.isFinite(Number(root.version)) ? Number(root.version) : 1,
    appVersion: clip(root.appVersion, 24),
    exportedAt: clip(root.exportedAt, 40),
    exportedAtLocal: clip(root.exportedAtLocal, 32),
    source,
    device,
  };

  return {
    ok: true,
    incoming: {
      read,
      last,
      khatmaCount: Number.isInteger(src.khatmaCount) && src.khatmaCount >= 0 ? src.khatmaCount : 0,
      dailyGoal: Number.isFinite(goal) ? Math.min(500, Math.max(1, Math.round(goal))) : 20,
      fontSize: Number.isFinite(size) ? Math.min(3, Math.max(1.2, size)) : 1.9,
      theme: src.theme === 'dark' || src.theme === 'light' ? src.theme : null,
      log: sanitizeLog(src.log),
      exportedAt: Number.isFinite(exported) ? new Date(exported).toISOString() : null,
    },
    meta,
  };
}

// يجدد الواجهة بعد استيراد/تراجع: كل ما يعتمد على الحالة (الإحصاءات/الفهرس/الخط/الثيم/القارئ المفتوح).
export function refreshAfterImport() {
  applyGoalUI();
  applyReaderFontSize();
  applyTheme();
  renderList('', openSurah);
  renderStats();
  renderTransferStatus();
  if (currentSurah) openSurah(currentSurah);
}

// يعرض معاينة الملف (عدد الآيات والأثر) قبل التطبيق — الاستبدال يمرّر danger فلا يُلغى بالنقر خارجها.
// meta وصفية من الملف (الجهاز/تاريخ الإنشاء) تُعرض سطرًا أول المعاينة، ولا تدخل الحالة.
export async function showImportPreview(incoming, mode, meta = null) {
  const total = Object.keys(incoming.read).length;
  const percent = ((total / TOTAL_AYAS) * 100).toFixed(2);
  const localTotal = readTotal();
  const added = Object.keys(incoming.read).filter((key) => !(key in state.read)).length;
  const lastLine = incoming.last
    ? ` موضع التوقف في الملف: سورة ${incoming.last.name} آية ${incoming.last.ayah}.`
    : ' لا يوجد موضع توقف في الملف.';
  const metaLine = describeImportMeta(meta);
  const body =
    metaLine +
    (mode === 'replace'
      ? `الملف يحتوي ${total} آية (${percent}%) وختمات مكتملة: ${incoming.khatmaCount}. سيُستبدل تقدمك الحالي (${localTotal} آية) بما في الملف، وتُطبَّق إعداداته.${lastLine}`
      : `الملف يحتوي ${total} آية (${percent}%) وختمات مكتملة: ${incoming.khatmaCount}. الدمج سيضيف ${added} آية جديدة إلى تقدمك الحالي (${localTotal} آية) دون حذف شيء.`);
  const ok = await showModal({
    title: mode === 'replace' ? 'استبدال التقدم من ملف؟' : 'دمج التقدم من ملف؟',
    body,
    confirmText: mode === 'replace' ? 'نعم، استبدل' : 'نعم، ادمج',
    danger: mode === 'replace',
  });
  if (!ok) return;
  applyImport(incoming, mode);
}

// يطبّق الاستيراد: يحفظ نسخة أمان من الحالة السابقة ثم يدمج أو يستبدل ويعرض زر تراجع لمدة 10 ثوانٍ.
export function applyImport(incoming, mode) {
  const before = JSON.parse(JSON.stringify(state));
  const replace = mode === 'replace';
  const mergedRead = replace ? incoming.read : mergeRead(state.read, incoming.read);
  const next = replace
    ? {
        ...state,
        read: incoming.read,
        log: mergeLog({}, incoming.log, incoming.read),
        khatmaCount: incoming.khatmaCount,
        last: incoming.last,
        dailyGoal: incoming.dailyGoal,
        fontSize: incoming.fontSize,
        theme: incoming.theme,
        lastExportAt: incoming.exportedAt,
      }
    : {
        ...state,
        read: mergedRead,
        log: mergeLog(state.log, incoming.log, mergedRead),
        khatmaCount: Math.max(state.khatmaCount, incoming.khatmaCount),
        last: state.last || incoming.last,
      };
  const added = Object.keys(next.read).filter((key) => !(key in state.read)).length;
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state: before }));
  } catch { /* التخزين ممتلئ — نكمل بلا نسخة تراجع بدل إفشال الاستيراد. */ }
  setState(next);
  saveState();
  refreshAfterImport();
  $('transferStatus').textContent = replace
    ? 'تم استبدال التقدم من الملف.'
    : `تم الدمج — أُضيفت ${added} آية جديدة.`;
  const undoBtn = $('undoImportBtn');
  if (undoBtn) undoBtn.hidden = false;
  clearTimeout(getUndoTimer());
  setUndoTimer(setTimeout(() => {
    if (undoBtn) undoBtn.hidden = true;
  }, 10000));
}

// يرجع الحالة التي كانت قبل آخر استيراد (النسخة تبقى في localStorage حتى استيراد تالٍ).
export function undoImport() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(BACKUP_KEY) || 'null');
  } catch {
    saved = null;
  }
  if (!saved?.state) {
    $('transferStatus').textContent = 'لا توجد نسخة سابقة للتراجع.';
    $('undoImportBtn').hidden = true;
    return;
  }
  setState({ ...defaultState(), ...saved.state });
  saveState();
  localStorage.removeItem(BACKUP_KEY);
  clearTimeout(getUndoTimer());
  $('undoImportBtn').hidden = true;
  refreshAfterImport();
  $('transferStatus').textContent = 'تم التراجع عن الاستيراد.';
}

// يفتح منتقي الملف بالوضع المحدد (merge/replace) — الحدث نفسه يقرأ الملف ويعرض المعاينة.
export function pickImportFile(mode) {
  setPendingImportMode(mode);
  const input = $('importFile');
  if (!input) return;
  input.value = '';
  input.click();
}

// يقرأ الملف المختار ويتحقق منه ثم يعرض المعاينة. أي فشل يظهر في نافذة واحدة بلا أثر على الحالة.
export async function handleImportFile(file) {
  if (!file) return;
  if (file.size > PROGRESS_MAX_BYTES) {
    await showModal({
      title: 'الملف كبير جدًا',
      body: 'الحجم الأقصى 5 ميغابايت. تأكد أنك اخترت ملف نسخة تقدم نور وليس ملفًا آخر.',
      confirmText: 'حسنًا',
      single: true,
    });
    return;
  }
  let text;
  try {
    text = await file.text();
  } catch {
    await showModal({ title: 'تعذر قراءة الملف', body: 'لم نتمكن من فتح الملف. أعد اختياره من مكانه الأصلي.', confirmText: 'حسنًا', single: true });
    return;
  }
  const parsed = parseProgressFile(text);
  if (!parsed.ok) {
    await showModal({ title: 'تعذر الاستيراد', body: parsed.error, confirmText: 'حسنًا', single: true });
    return;
  }
  await showImportPreview(parsed.incoming, getPendingImportMode(), parsed.meta);
}
