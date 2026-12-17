import { $ } from '../utils/dom.js';
import { state, currentSurah, saveState } from '../state/store.js';
import { debounce } from '../shared/core-utils.js';
import { renderList } from '../ui/surah-list.js';
import { renderStats } from '../ui/stats.js';
import { openSurah } from '../ui/reader.js';
import { showCacheBar, updateCacheBar } from '../ui/cache-bar.js';
import { updateNetStatus } from '../ui/network.js';
import { changeFontSize, toggleTheme, applyTheme } from '../ui/theme.js';
import { applyGoalUI } from '../ui/goal.js';
import { exportProgress, pickImportFile, handleImportFile, undoImport } from '../services/transfer-service.js';
import { resetKhatma, completeCurrentSurah } from './actions.js';

// يربط كل أزرار الواجهة (الهدف والبحث والتنقل والخط والطي) — يُستدعى مرة واحدة من init.
export function bindEvents() {
  applyGoalUI();
  const setGoal = (v) => {
    state.dailyGoal = Math.min(500, Math.max(1, v));
    applyGoalUI();
    saveState();
    renderStats();
  };
  $('goalUp').addEventListener('click', () => setGoal(state.dailyGoal + 1));
  $('goalDown').addEventListener('click', () => setGoal(state.dailyGoal - 1));
  $('dailyGoal').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setGoal(state.dailyGoal + 1); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setGoal(state.dailyGoal - 1); }
    else if (e.key === 'Home') { e.preventDefault(); setGoal(1); }
    else if (e.key === 'End') { e.preventDefault(); setGoal(500); }
  });
  $('search').addEventListener('input', debounce((e) => renderList(e.target.value, openSurah)));
  document.querySelectorAll('[data-goto]').forEach((b) => {
    b.addEventListener('click', () => openSurah(+b.dataset.goto));
  });
  $('continueBtn').addEventListener('click', () => {
    if (state.last) openSurah(state.last.surah, state.last.ayah);
    else openSurah(1);
  });
  $('resetBtn').addEventListener('click', resetKhatma);
  $('cacheBarBtn')?.addEventListener('click', showCacheBar);
  // نقل التقدم: تصدير/استيراد ملف محلي فقط — لا شبكة ولا رفع بيانات.
  $('exportBtn')?.addEventListener('click', exportProgress);
  $('importMergeBtn')?.addEventListener('click', () => pickImportFile('merge'));
  $('importReplaceBtn')?.addEventListener('click', () => pickImportFile('replace'));
  $('importFile')?.addEventListener('change', (e) => handleImportFile(e.target.files?.[0]));
  $('undoImportBtn')?.addEventListener('click', undoImport);
  // شارة الاتصال: تحديث فوري عند التبدل بين متصل/غير متصل.
  updateNetStatus();
  window.addEventListener('online', updateNetStatus);
  window.addEventListener('offline', updateNetStatus);
  // تقدّم التحميل الخلفي يُحدّث شريط الحالة حيًا.
  window.addEventListener('surah-cache-progress', updateCacheBar);
  $('fontPlus').addEventListener('click', () => changeFontSize(0.15));
  $('fontMinus').addEventListener('click', () => changeFontSize(-0.15));
  $('themeToggle').addEventListener('click', toggleTheme);
  // تتبع تبدل ثيم النظام فقط في الوضع التلقائي (theme ‏=== null).
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!state.theme) applyTheme();
  });
  $('completeSurahBtn').addEventListener('click', completeCurrentSurah);
  $('prevSurah').addEventListener('click', () => {
    if (currentSurah > 1) openSurah(currentSurah - 1);
  });
  $('nextSurah').addEventListener('click', () => {
    if (currentSurah < 114) openSurah(currentSurah + 1);
  });
  $('indexToggle')?.addEventListener('click', () => {
    const nav = document.querySelector('.index');
    const collapsed = nav.classList.toggle('collapsed');
    const btn = $('indexToggle');
    btn.textContent = collapsed ? 'عرض' : 'طي';
    btn.setAttribute('aria-expanded', String(!collapsed));
  });
}
