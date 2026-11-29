import { OFFLINE_SURAHS } from '../config/constants.js';
import { CACHE_PREFIX } from '../state/store.js';
import { updateCacheBar } from '../ui/cache-bar.js';

// ===== كاش نص السور =====
// يقرأ آيات سورة من localStorage (حُفظت بعد أول تحميل)، أو null إن لم تُحفظ بعد.
export function getCachedAyahs(number) {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_PREFIX + number));
    return cached?.ayahs || null;
  } catch {
    return null;
  }
}

// يحفظ آيات سورة ([{number, text}]) في localStorage لتعمل دون إنترنت بعد الحفظ، ويحدّث نص زر الـ footer إن وُجد.
export function saveSurahCache(number, ayahs) {
  localStorage.setItem(CACHE_PREFIX + number, JSON.stringify({ ayahs }));
  updateCacheBar();
}

// يجلب نص السورة بالترتيب: الكاش المحلي ثم السور المضمنة offline ثم API الرسمي (quran-uthmani).
export async function loadSurahAyahs(number) {
  const cached = getCachedAyahs(number);
  if (cached) return cached;
  if (OFFLINE_SURAHS[number]) {
    saveSurahCache(number, OFFLINE_SURAHS[number].ayahs);
    return OFFLINE_SURAHS[number].ayahs;
  }
  const response = await fetch(`https://api.alquran.cloud/v1/surah/${number}/quran-uthmani`);
  if (!response.ok) throw new Error(response.status);
  const json = await response.json();
  const ayahs = json.data.ayahs.map((a) => ({ number: a.numberInSurah, text: a.text }));
  saveSurahCache(number, ayahs);
  return ayahs;
}
