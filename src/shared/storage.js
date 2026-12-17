export const LS_KEY = "noor_tracker_v1";
export const BACKUP_KEY = "noor_tracker_backup_v1";
export const LEGACY_LS_KEY = "quran_tracker_v1";
export const LEGACY_BACKUP_KEY = "quran_tracker_backup_v1";
export const CACHE_PREFIX = "surah_cache_";

export function migrateStorageKeys() {
  try {
    if (localStorage.getItem(LS_KEY) === null) {
      const legacyState = localStorage.getItem(LEGACY_LS_KEY);
      if (legacyState !== null) localStorage.setItem(LS_KEY, legacyState);
    }
    if (localStorage.getItem(BACKUP_KEY) === null) {
      const legacyBackup = localStorage.getItem(LEGACY_BACKUP_KEY);
      if (legacyBackup !== null) localStorage.setItem(BACKUP_KEY, legacyBackup);
    }
  } catch { /* ignore storage errors */ }
}

migrateStorageKeys();

export function defaultState() {
  return { read: {}, last: null, khatmaCount: 0, dailyGoal: 20, fontSize: 1.9, log: {}, theme: null, lastExportAt: null, preloadConsent: null };
}

export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY)) || {};
    return { ...defaultState(), ...saved };
  } catch {
    return defaultState();
  }
}

export function saveState() {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

export function findSurah(number) {
  return surahs.find((s) => s.number === number);
}

export let surahs = [];
export let state = loadState();
export let currentSurah = null;

export function setState(next) {
  state = next;
}

export function setSurahs(next) {
  surahs = next;
}

export function setCurrentSurah(next) {
  currentSurah = next;
}
