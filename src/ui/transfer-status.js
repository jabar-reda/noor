import { state } from '../state/store.js';
import { $ } from '../utils/dom.js';
import { daysAgoText } from '../shared/core-utils.js';

// آخر نسخة صدّرها المستخدم من هذا الجهاز (لا يتغير بالاستيراد).
export function renderTransferStatus() {
  const el = $('lastExportLine');
  if (!el) return;
  el.textContent = state.lastExportAt
    ? `آخر نسخة: ${daysAgoText(state.lastExportAt)}.`
    : 'لم تصدّر نسخة بعد — صدّر نسخة قبل مسح بيانات المتصفح.';
}
