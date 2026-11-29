import { $ } from '../utils/dom.js';

// يحدّث شارة الاتصال: مخفية عند الاتصال، ظاهرة فقط دون إنترنت.
export function updateNetStatus() {
  const pill = $('netStatus');
  if (!pill) return;
  if (navigator.onLine) {
    pill.hidden = true;
    pill.classList.remove('offline');
  } else {
    pill.hidden = false;
    pill.textContent = 'أنت تعمل الآن دون اتصال — السور المحفوظة فقط متاحة.';
    pill.classList.add('offline');
  }
}
