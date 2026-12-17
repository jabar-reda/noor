import { state, surahs } from '../state/store.js';
import { todayKey } from '../shared/core-utils.js';

// إجمالي الآيات المقروءة في الختمة الحالية.
export function readTotal() {
  return Object.keys(state.read).length;
}

// عدد آيات سورة واحدة مقروءة. القراءة مخزنة كمفاتيح "سورة:آية".
export function readCountOf(surahNumber) {
  const prefix = surahNumber + ':';
  return Object.keys(state.read).filter((key) => key.startsWith(prefix)).length;
}

// يعلّم آية كمقروءة (إن لم تكن) ويحدّث آخر قراءة وعدّاد اليوم. المفتاح بصيغة "سورة:آية" مثال "18:5".
export function markAyahRead(surahNumber, ayahNumber, surahName) {
  const key = `${surahNumber}:${ayahNumber}`;
  if (state.read[key]) return;
  const today = todayKey();
  state.read[key] = today; // نخزن يوم التعليم (نص، وهو truthy) لإنقاص عدّاد اليوم الصحيح عند التراجع.
  state.last = { surah: surahNumber, ayah: ayahNumber, name: surahName };
  state.log[today] = (state.log[today] || 0) + 1;
}

// يبدّل حالة آية: مقروءة ← غير مقروءة (ويصفّر آخر قراءة إن كانت هي) أو العكس.
export function toggleAyahRead(surahNumber, ayahNumber, surahName) {
  const key = `${surahNumber}:${ayahNumber}`;
  if (state.read[key]) {
    // إنقاص عدّاد اليوم الذي عُلّمت فيه الآية (القيم القديمة true بلا يوم تُتجاهل).
    const day = state.read[key];
    if (typeof day === 'string' && state.log[day] > 0) state.log[day]--;
    delete state.read[key];
    if (state.last?.surah === surahNumber && state.last?.ayah === ayahNumber) state.last = null;
    return;
  }
  markAyahRead(surahNumber, ayahNumber, surahName);
}

// عدد السور المكتملة بالكامل (كل آياتها مقروءة) من أصل الفهرس.
export function completedSurahCount() {
  return surahs.reduce((n, meta) => n + (readCountOf(meta.number) >= meta.ayahs ? 1 : 0), 0);
}
