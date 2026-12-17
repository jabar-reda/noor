import './shared/preload.js';
import './shared/offline-surahs.js';
import { state, setSurahs, saveState } from './state/store.js';
import { $ } from './utils/dom.js';
import { bindEvents } from './handlers/events.js';
import { applyTheme, applyReaderFontSize } from './ui/theme.js';
import { renderList } from './ui/surah-list.js';
import { openSurah } from './ui/reader.js';
import { renderStats } from './ui/stats.js';
import { renderDaily } from './ui/daily.js';
import { updateCacheBar } from './ui/cache-bar.js';
import { renderTransferStatus } from './ui/transfer-status.js';
import { showModal } from './ui/modal.js';

// نقطة الدخول: يحمّل الفهرس من data/surahs.json ثم يرسم القائمة والإحصاءات وآية اليوم.
// ملاحظة: يحتاج خادمًا محليًا لأن fetch يُحجب ببروتوكول file:// في بعض المتصفحات.
async function init() {
  try {
    const response = await fetch('data/surahs.json');
    if (!response.ok) throw new Error(response.status);
    setSurahs(await response.json());
  } catch {
    $('surahList').textContent = 'تعذر تحميل فهرس السور.';
    return;
  }
  bindEvents();
  applyTheme(); // قبل رسم القارئ لتقليل وميض الثيم الخاطئ.
  renderList('', openSurah);
  renderStats();
  applyReaderFontSize();
  renderDaily(); // لا ننتظرها — بطاقة صغيرة لا تمنع التفاعل.
  updateCacheBar(); // تحديث نص زر الـ footer فقط — لا ظهور تلقائي للشريط.
  renderTransferStatus(); // سطر «آخر نسخة» في بطاقة نقل التقدم.
  // تخزين دائم: نطلب من المتصفح عدم إخلاء تقدم المستخدم عند ضغط التخزين (يُتجاهل بصمت حيث لا يُدعم).
  if (navigator.storage?.persisted) {
    navigator.storage.persisted()
      .then((persisted) => { if (!persisted) return navigator.storage.persist?.(); })
      .catch(() => {});
  }
  try { history.scrollRestoration = 'manual'; window.scrollTo(0, 0); } catch { /* تجاهل */ }
  // التحميل الخلفي لباقي السور (≤1MB/s) — بعد اكتمال تحميل الصفحة بثانيتين حتى لا يزاحم أول رسم (إقلاع أسرع على الجوال).
  // التأخير آمن: فتح المستخدم لسورة يجلِبها مباشرة ويُخرجها من الطابور قبل بدئه (dequeue + تخطي المحفوظ في buildQueue).
  // لا يبدأ إلا بموافقة صريحة: سؤال مرة واحدة يُحفظ في preloadConsent (null = لم يُسأل) — لا استهلاك صامت للباقة.
  const startPreload = () => {
    if (!state.preloadConsent) return;
    window.SurahPreloader?.start(state.last?.surah || 1);
  };
  const askPreloadConsent = () => {
    if (state.preloadConsent !== null) { startPreload(); return; }
    showModal({
      title: 'تحضير القراءة دون إنترنت؟',
      body: 'نحمّل باقي السور في الخلفية (بسقف 1MB/s ويتوقف أثناء استخدامك) لتبقى متاحة دون اتصال — يستهلك من باقتك بضع ميغابايت مرة واحدة.',
      confirmText: 'نعم، جهّزها',
    }).then((ok) => {
      state.preloadConsent = ok;
      saveState();
      startPreload();
    });
  };
  if (document.readyState === 'complete') setTimeout(askPreloadConsent, 2000);
  else window.addEventListener('load', () => setTimeout(askPreloadConsent, 2000), { once: true });
  // سنة الحقوق في التذييل (القيمة في HTML احتياط لتعطّل JS).
  const yearEl = $('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
  // لا فتح تلقائي لسورة عند التحميل — المستخدم يختار من الفهرس أو زر المتابعة.
}

init();
