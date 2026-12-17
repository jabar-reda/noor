import { TOTAL_AYAS } from '../config/constants.js';
import { state } from '../state/store.js';
import { $ } from '../utils/dom.js';
import { todayKey } from '../shared/core-utils.js';
import { readTotal } from '../services/khatma-service.js';

// يحدّث لوحة الختمة: النسبة والشريط (مع aria-valuenow) وورد اليوم وآخر قراءة.
export function renderStats() {
  const total = readTotal();
  const percent = (total / TOTAL_AYAS) * 100;
  $('percent').textContent = percent.toFixed(2) + '%';
  $('statsLine').textContent = `${total} / ${TOTAL_AYAS} آية • المتبقي ${TOTAL_AYAS - total}`;
  $('progressFill').style.width = percent + '%';
  $('khatmaProgress')?.setAttribute('aria-valuenow', String(total));
  $('khatmaProgress')?.setAttribute('aria-valuemax', String(TOTAL_AYAS));
  $('todayCount').textContent = `اليوم: ${state.log[todayKey()] ?? 0} / ${state.dailyGoal}`;
  $('khatmaCount').textContent = `ختمات مكتملة: ${state.khatmaCount}`;
  if (state.last) {
    $('continueBtn').textContent = `تابع: ${state.last.name} آية ${state.last.ayah}`;
    $('lastReadLine').textContent = `آخر قراءة: سورة ${state.last.name} — آية ${state.last.ayah}`;
  } else {
    $('continueBtn').textContent = 'تابع القراءة';
    $('lastReadLine').textContent = 'لم تبدأ بعد — اختر سورة من الفهرس';
  }
  /* شريط المتابعة اللاصق (يظهر على الجوال فقط): النص + عرض التعبئة عبر ‎--p على العنصر نفسه */
  const strip = $('trackStrip');
  if (strip) {
    if ($('stripToday')) $('stripToday').textContent = `اليوم: ${state.log[todayKey()] ?? 0} / ${state.dailyGoal}`;
    if ($('stripPercent')) $('stripPercent').textContent = percent.toFixed(2) + '%';
    strip.style.setProperty('--p', percent + '%');
  }
}
