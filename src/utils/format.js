import { SOURCE_LABELS } from '../config/constants.js';

// ===== منطق التعليم والإحصاء =====
// نص حالة السورة في الفهرس: مكتملة (✔) أو جارية (مقروء/كلي) أو لم تبدأ.
export function surahStatusText(meta, readCount) {
  const parts = [`${meta.ayahs} آية`, meta.type];
  if (readCount >= meta.ayahs) parts.push('✔');
  else if (readCount > 0) parts.push(`${readCount}/${meta.ayahs}`);
  return parts.join(' • ');
}

// سطر وصفي في معاينة الاستيراد: من أي جهاز أُنشئ الملف ومتى — تُحذف الأجزاء الغائبة بهدوء.
export function describeImportMeta(meta) {
  if (!meta) return '';
  const kind = meta.source?.kind && Object.prototype.hasOwnProperty.call(SOURCE_LABELS, meta.source.kind) ? SOURCE_LABELS[meta.source.kind] : '';
  const device = meta.device?.label || '';
  const from = device ? `${device}${kind ? ` (${kind})` : ''}` : kind;
  const line = [from ? `الملف من: ${from}` : '', meta.exportedAtLocal ? `أُنشئ: ${meta.exportedAtLocal}` : '']
    .filter(Boolean)
    .join(' — ');
  return line ? `${line}. ` : '';
}
