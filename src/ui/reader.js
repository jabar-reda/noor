import { state, currentSurah, setCurrentSurah, findSurah, saveState } from '../state/store.js';
import { $ } from '../utils/dom.js';
import { stripBasmalaPrefix } from '../shared/core-utils.js';
import { toggleAyahRead } from '../services/khatma-service.js';
import { checkKhatmaComplete } from '../handlers/khatma-completion.js';
import { loadSurahAyahs } from '../services/surah-service.js';
import { renderStats } from './stats.js';
import { renderList, updateSurahBadge, updateSurahIndexCount, highlightActiveSurah } from './surah-list.js';

// يحفظ ثم يحدّث الإحصاءات وشارة السورة — يُستدعى بعد كل تعليم/تراجع لآية.
export function refreshAyahUI(surahNumber) {
  saveState();
  renderStats();
  updateSurahBadge(surahNumber);
  updateSurahIndexCount();
}

// يبني عنصر آية قابلًا للنقر: النقرة تبدّل القراءة وتحدّث التمييز دون إعادة رسم السورة.
export function createAyahElement(surahNumber, surahName, ayah) {
  const key = `${surahNumber}:${ayah.number}`;
  const isLast = state.last?.surah === surahNumber && state.last?.ayah === ayah.number;
  const span = document.createElement('span');
  span.className = 'ayah' + (state.read[key] ? ' read' : '') + (isLast && state.read[key] ? ' last' : '');
  span.id = `ayah-${ayah.number}`;
  span.textContent = ayah.text + ' ';
  const badge = document.createElement('span');
  badge.className = 'ayah-num';
  badge.textContent = ayah.number;
  span.appendChild(badge);
  span.appendChild(document.createTextNode(' '));
  span.onclick = () => {
    toggleAyahRead(surahNumber, ayah.number, surahName);
    refreshAyahUI(surahNumber);
    span.classList.toggle('read');
    document.querySelectorAll('.ayah.last').forEach((el) => el.classList.remove('last'));
    if (state.last?.surah === surahNumber) {
      document.getElementById(`ayah-${state.last.ayah}`)?.classList.add('last');
    }
    checkKhatmaComplete(openSurah, () => renderList('', openSurah), renderStats);
  };
  return span;
}

// يفتح سورة في القارئ (بالبسملة ما عدا 1 و9) ويمكّن التمرير لآية محددة عند المتابعة.
export async function openSurah(number, scrollToAyah = null) {
  setCurrentSurah(number);
  const meta = findSurah(number);
  if (!meta) return;
  $('surahTitle').textContent = `سورة ${meta.name}`;
  $('surahMeta').innerHTML = `<bdi>${meta.english}</bdi> • ${meta.ayahs} آية • ${meta.type}`;
  $('reader').textContent = 'جاري التحميل…';
  highlightActiveSurah(number);

  window.SurahPreloader?.dequeue(number); // لا تُنزّل خلف المستخدم ما يفتحه بنفسه.
  window.SurahPreloader?.userActive(true); // أوقف الخلفي مؤقتًا — أولوية قصوى لهذه السورة.
  const doneBtn = $('completeSurahBtn');
  if (doneBtn) doneBtn.disabled = false;
  let ayahs;
  try {
    ayahs = await loadSurahAyahs(number);
  } catch {
    window.SurahPreloader?.userActive(false);
    if (currentSurah !== number) return; // سباق: المستخدم انتقل لسورة أخرى أثناء الفشل — لا تعرض خطأها عليها.
    $('reader').textContent = 'تعذر تحميل النص (لا يوجد إنترنت ولا نسخة محفوظة). السور المحفوظة محلياً: الفاتحة، الإخلاص، الفلق، الناس. ستعمل باقي السور عند الاتصال بالإنترنت أول مرة ثم تُحفظ.';
    return;
  }
  window.SurahPreloader?.userActive(false); // انتهى جلب المستخدم — استأنف الخلفي أثناء القراءة.
  if (currentSurah !== number) return; // سباق: نقرة أحدث سبقت هذا التحميل — تجاهل النتيجة القديمة.

  const reader = $('reader');
  reader.textContent = '';
  const fragment = document.createDocumentFragment();
  if (number !== 1 && number !== 9) {
    const basmala = document.createElement('div');
    basmala.className = 'basmala';
    basmala.textContent = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
    fragment.appendChild(basmala);
    // الـ API يُبقي البسملة بادئةً في نص الآية 1 — نجرّدها هنا (نسخة عرض فقط، الكاش سليم) لمنع تكرارها مع الخضراء.
    if (ayahs.length > 0) {
      const stripped = stripBasmalaPrefix(ayahs[0].text);
      if (stripped !== ayahs[0].text) ayahs = [{ ...ayahs[0], text: stripped }, ...ayahs.slice(1)];
    }
  }
  ayahs.forEach((ayah) => fragment.appendChild(createAyahElement(number, meta.name, ayah)));
  reader.appendChild(fragment);

  if (scrollToAyah) {
    setTimeout(() => {
      document.getElementById(`ayah-${scrollToAyah}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  }
}
