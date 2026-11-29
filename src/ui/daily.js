import { $ } from '../utils/dom.js';

// آية اليوم: اختيار حتمي من data/daily.json حسب يوم السنة — يعمل دون إنترنت بعد أول تحميل.
export async function renderDaily() {
  try {
    const response = await fetch('data/daily.json');
    if (!response.ok) throw new Error(response.status);
    const data = await response.json();
    const list = Array.isArray(data) ? data : data?.daily;
    if (!Array.isArray(list) || list.length === 0) throw new Error('empty');
    const now = new Date();
    const day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const item = list[day % list.length];
    if (!item?.text) throw new Error('bad-item');
    $('dailyText').textContent = item.text;
    $('dailyRef').textContent = item.ref ? `سورة ${item.ref}` : '';
  } catch {
    $('dailyText').textContent = 'تعذر تحميل آية اليوم.';
    $('dailyRef').textContent = '';
  }
}
