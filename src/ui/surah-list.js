import { $ } from '../utils/dom.js';
import { surahs, currentSurah, findSurah } from '../state/store.js';
import { surahMatches } from '../shared/core-utils.js';
import { readCountOf, completedSurahCount } from '../services/khatma-service.js';
import { surahStatusText } from '../utils/format.js';

// يحدّث نص الشارة وحالة الإنجاز في الفهرس دون إعادة رسم القائمة كاملة.
export function updateSurahBadge(surahNumber) {
  const el = document.querySelector(`[data-surah="${surahNumber}"]`);
  const meta = findSurah(surahNumber);
  if (!el || !meta) return;
  const readCount = readCountOf(surahNumber);
  el.querySelector('small').textContent = surahStatusText(meta, readCount);
  el.classList.toggle('done', readCount >= meta.ayahs);
}

// يحدّث عدّاد رأس الفهرس بصيغة «X / 114 سورة» — يُستدعى مع كل تغيير في القراءة أو رسم القائمة.
export function updateSurahIndexCount() {
  const el = $('surahCount');
  if (!el) return;
  el.textContent = `${completedSurahCount()} / ${surahs.length || 114} سورة`;
}

// يرسم فهرس السور (مع فلترة) دفعة واحدة عبر DocumentFragment لتقليل إعادة التدفق.
export function renderList(filter = '', openSurah = () => {}) {
  const box = $('surahList');
  box.textContent = '';
  const query = filter.trim();
  const fragment = document.createDocumentFragment();

  surahs.filter((meta) => surahMatches(meta, query)).forEach((meta) => {
    const readCount = readCountOf(meta.number);
    const done = readCount >= meta.ayahs;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.surah = meta.number;
    button.className = ['surah-item', meta.number === currentSurah && 'active', done && 'done'].filter(Boolean).join(' ');
    button.innerHTML = `<span class="n">${meta.number}</span><span><b>سورة ${meta.name}</b><br><small>${surahStatusText(meta, readCount)}</small></span><span>${done ? '✔' : ''}</span>`;
    button.onclick = () => openSurah(meta.number);
    fragment.appendChild(button);
  });

  box.appendChild(fragment);
  updateSurahIndexCount();
}

// يبرز السورة المفتوحة في الفهرس ويزيل التمييز عن غيرها.
export function highlightActiveSurah(number) {
  document.querySelectorAll('.surah-item.active').forEach((el) => el.classList.remove('active'));
  document.querySelector(`[data-surah="${number}"]`)?.classList.add('active');
}
