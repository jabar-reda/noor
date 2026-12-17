import { TOTAL_AYAS } from '../config/constants.js';
import { state, currentSurah, findSurah, saveState } from '../state/store.js';
import { $ } from '../utils/dom.js';
import { todayKey } from '../shared/core-utils.js';
import { showModal } from '../ui/modal.js';
import { getCachedAyahs } from '../services/surah-service.js';
import { readTotal, readCountOf, markAyahRead } from '../services/khatma-service.js';
import { checkKhatmaComplete } from './khatma-completion.js';
import { refreshAyahUI, openSurah } from '../ui/reader.js';
import { renderList } from '../ui/surah-list.js';
import { renderStats } from '../ui/stats.js';

// يعلّم كل آيات السورة الحالية كمقروءة — بعد نافذة تأكيد تعرض عدد الآيات غير المعلّمة.
// لا يفعل شيئًا إن لم تُفتح سورة أو كانت مكتملة أصلًا.
export async function completeCurrentSurah() {
  if (!currentSurah) return;
  const meta = findSurah(currentSurah);
  if (!meta) return;
  const ayahs = getCachedAyahs(currentSurah);
  const total = ayahs?.length ?? meta.ayahs;
  const unread = total - readCountOf(currentSurah);
  if (unread <= 0) return;
  const today = state.log[todayKey()] ?? 0;
  const ok = await showModal({
    title: `إتمام سورة ${meta.name}؟`,
    body: `سورة ${meta.name} فيها ${total} آية، قرأت ${total - unread} منها. سيتم تعليم ${unread} آية غير مقروءة دفعة واحدة وإضافتها إلى ورد اليوم (اليوم: ${today} ← ${today + unread}).`,
    confirmText: `نعم، أتمم ${unread} آية`,
  });
  if (!ok) return;
  for (let i = 1; i <= total; i++) markAyahRead(currentSurah, i, meta.name);
  state.last = { surah: currentSurah, ayah: total, name: meta.name };
  refreshAyahUI(currentSurah);
  if (!(await checkKhatmaComplete(openSurah, renderList, renderStats))) await openSurah(currentSurah); // عند الختمة يعيد checkKhatmaComplete الرسم بنفسه.
}

// يصفّر التقدم لختمة جديدة بعد نافذة تأكيد مخصصة — احتساب الختمة المكتملة يتطلب تعليم الصندوق صراحة.
export async function resetKhatma() {
  const total = readTotal();
  const missing = TOTAL_AYAS - total;
  const result = await showModal({
    title: 'بدء ختمة جديدة؟',
    body: total > 0 ? `قرأت ${total} من ${TOTAL_AYAS} آية — ينقصك ${missing} آية للإتمام. سيتم تصفير التقدم الحالي.` : 'لم تبدأ القراءة بعد. لا شيء يُصفَّر.',
    confirmText: 'بدء ختمة جديدة',
    danger: true,
    checkboxLabel: total > 0 && total < TOTAL_AYAS ? `أحتسب هذه ختمة مكتملة رغم نقص ${missing} آية — أقر بأنني واعٍ بذلك` : null,
  });
  const ok = result && typeof result === 'object' ? result.ok : result;
  const checked = result && typeof result === 'object' ? result.checked : false;
  if (!ok) return;
  if (checked) state.khatmaCount++;
  state.read = {};
  state.last = null;
  saveState();
  $('search').value = '';
  renderList('', openSurah);
  renderStats();
  if (currentSurah) openSurah(currentSurah);
}
