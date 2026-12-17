import { TOTAL_AYAS } from '../config/constants.js';
import { findSurah } from '../state/store.js';
import { isDayString, isFutureDay } from '../shared/core-utils.js';

// يحوّل خريطة read المحلية {"18:5": "2026-01-10" | true} إلى قائمة آيات مرتبة بالسورة ثم الآية.
// القيمة true (نسخ قديمة) تصبح date:null مع legacy:true حتى يبقى معناها واضحًا.
export function readToAyahs(read) {
  return Object.keys(read || {})
    .map((key) => {
      const [surah, ayah] = key.split(':').map(Number);
      const value = read[key];
      return typeof value === 'string' ? { surah, ayah, date: value } : { surah, ayah, date: null, legacy: true };
    })
    .filter((item) => Number.isInteger(item.surah) && Number.isInteger(item.ayah))
    .sort((a, b) => a.surah - b.surah || a.ayah - b.ayah);
}

// العكس عند الاستيراد: يتحقق من كل عنصر ويبني خريطة read جديدة — لا أثر على الحالة عند أي خطأ.
export function ayahsToRead(ayahs) {
  if (!Array.isArray(ayahs)) return { ok: false, error: 'قائمة الآيات في الملف غير صالحة.' };
  if (ayahs.length > TOTAL_AYAS) {
    return { ok: false, error: `الملف يحتوي ${ayahs.length} آية — أكثر من آيات المصحف (${TOTAL_AYAS}).` };
  }
  const read = {};
  const seen = new Set();
  for (const item of ayahs) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, error: 'عنصر آية في الملف ليس كائنًا صالحًا.' };
    }
    // نطلب أعدادًا حقيقية (لا نصوص رقمية ولا booleans) حتى لا يتحول true إلى 1 بصمت.
    if (typeof item.surah !== 'number' || typeof item.ayah !== 'number' || !Number.isInteger(item.surah) || !Number.isInteger(item.ayah)) {
      return { ok: false, error: 'رقم السورة أو الآية في أحد العناصر ليس عددًا صحيحًا.' };
    }
    const surah = item.surah;
    const ayah = item.ayah;
    const meta = findSurah(surah);
    if (!meta || ayah < 1 || ayah > meta.ayahs) {
      return { ok: false, error: `الآية ${surah}:${ayah} لا تطابق فهرس السور (السورة أو رقم الآية غير موجود).` };
    }
    const key = `${surah}:${ayah}`;
    if (seen.has(key)) return { ok: false, error: `تكرار للآية ${key} في الملف.` };
    seen.add(key);
    const date = item.date;
    if (date === null || date === undefined) {
      read[key] = true; // توافق مع النسخ القديمة: مقروءة بلا تاريخ.
      continue;
    }
    if (typeof date !== 'string') return { ok: false, error: `نوع تاريخ غير صالح للآية ${key}.` };
    if (!isDayString(date)) return { ok: false, error: `تاريخ غير صالح للآية ${key}.` };
    if (isFutureDay(date)) return { ok: false, error: `تاريخ مستقبلي غير مقبول للآية ${key}.` };
    read[key] = date;
  }
  return { ok: true, read };
}

// سجل الأيام: يحتفظ فقط بالتواريخ الصالحة والأعداد الصحيحة غير السالبة (السجل النهائي يعاد حسابه في mergeLog).
export function sanitizeLog(raw) {
  const clean = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
  for (const [day, count] of Object.entries(raw)) {
    if (!isDayString(day) || isFutureDay(day)) continue;
    const n = Number(count);
    if (Number.isInteger(n) && n >= 0 && n <= TOTAL_AYAS) clean[day] = n;
  }
  return clean;
}

// اتحاد الآيات: عند تعارض المفتاح يبقى أقدم تاريخ (أول تعليم)، والنسخة القديمة true تُستبدل بأي تاريخ.
export function mergeRead(localRead, incomingRead) {
  const merged = { ...localRead };
  for (const [key, day] of Object.entries(incomingRead)) {
    const current = merged[key];
    if (current === undefined) merged[key] = day;
    else if (typeof current !== 'string' && typeof day === 'string') merged[key] = day;
    else if (typeof current === 'string' && typeof day === 'string' && day < current) merged[key] = day;
  }
  return merged;
}

// سجل الأيام بعد الدمج: يُحسب من تواريخ الآيات الحالية، ثم لا ينقص ما كان محفوظًا سابقًا (يحفظ تاريخ الختمات الماضية).
export function mergeLog(localLog, importedLog, read) {
  const recomputed = {};
  Object.values(read).forEach((day) => {
    if (typeof day === 'string') recomputed[day] = (recomputed[day] || 0) + 1;
  });
  const days = new Set([...Object.keys(localLog || {}), ...Object.keys(importedLog || {}), ...Object.keys(recomputed)]);
  const merged = {};
  days.forEach((day) => {
    merged[day] = Math.max(localLog?.[day] || 0, importedLog?.[day] || 0, recomputed[day] || 0);
  });
  return merged;
}
