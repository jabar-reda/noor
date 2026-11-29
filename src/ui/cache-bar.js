import { $ } from '../utils/dom.js';
import { CACHE_PREFIX } from '../state/store.js';
import { getCacheBarTimer, setCacheBarTimer } from '../state/transient.js';

// ===== شريط حالة السور المحفوظة (يدوي فقط بزر الـ footer، ويختفي بعد 5 ثوانٍ) =====
// عدد السور المحفوظة في localStorage (فحص متزامن سريع).
export function cachedSurahCount() {
  let n = 0;
  for (let i = 1; i <= 114; i++) {
    try {
      if (localStorage.getItem(CACHE_PREFIX + i)) n++;
    } catch { break; }
  }
  return n;
}

export function updateCacheBar() {
  const n = cachedSurahCount();
  const btn = $('cacheBarBtn');
  if (btn) btn.textContent = `السور المحفوظة: ${n} / 114`;
  const bar = $('cacheBar');
  if (!bar) return;
  bar.querySelector('.cache-text').textContent = `السور المحفوظة محليًا: ${n} / 114`;
  bar.querySelector('.cache-fill').style.inlineSize = `${(n / 114) * 100}%`;
}

export function hideCacheBar() {
  clearTimeout(getCacheBarTimer());
  setCacheBarTimer(null);
  $('cacheBar')?.remove();
}

export function showCacheBar() {
  hideCacheBar();
  const bar = document.createElement('div');
  bar.id = 'cacheBar';
  bar.className = 'cache-bar';
  bar.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.className = 'cache-text';
  text.textContent = 'يفحص النسخ المحفوظة…';
  const track = document.createElement('span');
  track.className = 'cache-track';
  const fill = document.createElement('span');
  fill.className = 'cache-fill';
  track.appendChild(fill);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'cache-close';
  close.setAttribute('aria-label', 'إغلاق شريط حالة التحميل');
  close.textContent = '✕';
  close.onclick = hideCacheBar;
  bar.append(text, track, close);
  document.body.appendChild(bar);
  updateCacheBar();
  setCacheBarTimer(setTimeout(hideCacheBar, 5000));
}
