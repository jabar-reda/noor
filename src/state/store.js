// LS_KEY: مفتاح حالة الختمة في localStorage — الاسم الحالي noor، ويُنسخ من المفتاح القديم مرة واحدة.
// CACHE_PREFIX: بادئة مفاتيح نص السور المحفوظة (يليها رقم السورة).

import {
  LS_KEY,
  BACKUP_KEY,
  CACHE_PREFIX,
  state,
  surahs,
  currentSurah,
  defaultState,
  loadState,
  saveState,
  findSurah,
  setState,
  setSurahs,
  setCurrentSurah,
} from '../shared/storage.js';

export {
  LS_KEY,
  BACKUP_KEY,
  CACHE_PREFIX,
  state,
  surahs,
  currentSurah,
  defaultState,
  loadState,
  saveState,
  findSurah,
  setState,
  setSurahs,
  setCurrentSurah,
};
