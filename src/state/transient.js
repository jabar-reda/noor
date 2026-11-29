let pendingImportMode = 'merge'; // الوضع المختار قبل فتح منتقي الملف: merge | replace
let undoTimer = null;
let cacheBarTimer = null;

export function getPendingImportMode() {
  return pendingImportMode;
}

export function setPendingImportMode(mode) {
  pendingImportMode = mode;
}

export function getUndoTimer() {
  return undoTimer;
}

export function setUndoTimer(timer) {
  undoTimer = timer;
}

export function getCacheBarTimer() {
  return cacheBarTimer;
}

export function setCacheBarTimer(timer) {
  cacheBarTimer = timer;
}
