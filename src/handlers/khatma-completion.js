import { TOTAL_AYAS } from '../config/constants.js';
import { state, currentSurah, saveState } from '../state/store.js';
import { showModal } from '../ui/modal.js';
import { readTotal } from '../services/khatma-service.js';

// عند بلوغ 6236 يعرض نافذة تهنئة مخصصة ثم يصفّر التقدم وآخر قراءة ويعيد رسم القارئ. يرجع true إن اكتملت ختمة.
// تُمرَّر دوال الواجهة من المستدعي بدل استيرادها، لتفادي دورة الاستيراد مع ui/reader.js.
export async function checkKhatmaComplete(openSurah = () => {}, renderListFn = () => {}, renderStatsFn = () => {}) {
  if (readTotal() < TOTAL_AYAS) return false;
  state.khatmaCount++;
  state.read = {};
  state.last = null;
  saveState();
  renderStatsFn();
  renderListFn();
  if (currentSurah) openSurah(currentSurah);
  await showModal({
    title: 'ما شاء الله! أتممت الختمة',
    body: `تقبل الله منك — ختماتك المكتملة: ${state.khatmaCount}. بدأت ختمة جديدة تلقائيًا.`,
    confirmText: 'تقبل الله — متابعة',
    single: true,
  });
  return true;
}
