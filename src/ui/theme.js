import { state, saveState } from '../state/store.js';
import { $ } from '../utils/dom.js';

// ===== الوضع الليلي =====
// الثيم الفعلي: محفوظ (dark/light) أو تلقائي حسب النظام عندما theme ‏=== null.
export function currentTheme() {
  if (state.theme === 'dark' || state.theme === 'light') return state.theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// يطبّق الثيم عبر data-theme على html ويحدّث أيقونة الزر وحالته لقارئ الشاشة.
export function applyTheme() {
  const dark = currentTheme() === 'dark';
  if (dark) document.documentElement.dataset.theme = 'dark';
  else document.documentElement.removeAttribute('data-theme');
  const btn = $('themeToggle');
  if (!btn) return;
  btn.textContent = dark ? '☀' : '☾';
  btn.setAttribute('aria-pressed', String(dark));
}

// يبدّل ليلي/نهاري صراحة ويحفظ الاختيار (يلغي التلقائي).
export function toggleTheme() {
  state.theme = currentTheme() === 'dark' ? 'light' : 'dark';
  saveState();
  applyTheme();
}

// يغيّر حجم خط القارئ ضمن حدّي 1.2 و3 rem ويحفظه في الحالة.
export function changeFontSize(step) {
  state.fontSize = Math.min(3, Math.max(1.2, (state.fontSize || 1.9) + step));
  saveState();
  applyReaderFontSize();
}

// حجم خط القارئ عبر متغير CSS (لا style مباشر) حتى لا يقتل clamp() المتجاوب على الجوال.
export function applyReaderFontSize() {
  $('reader').style.setProperty('--reader-size', (state.fontSize || 1.9) + 'rem');
}
