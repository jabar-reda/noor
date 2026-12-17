// حالة الختمة محفوظة محليا. نفس الشكل دائما حتى لا تنكسر البيانات القديمة.
// ===== الثوابت العامة =====
// TOTAL_AYAS: عدد آيات المصحف كاملا (6236) — أساس حساب نسبة الختمة.
// OFFLINE_SURAHS: السور المضمنة في js/offline-surahs.js للعمل دون إنترنت (تُقرأ من window).

import { NOOR_VERSION } from '../shared/version.js';

export const TOTAL_AYAS = 6236;
export const OFFLINE_SURAHS = window.OFFLINE_SURAHS || {};

export const PROGRESS_FORMAT = 2;
// إصدار التطبيق المعلن في الملف — يرفع مع كل إصدار منشور (وصفي فقط، لا يدخل الحالة).
export const APP_VERSION = NOOR_VERSION;
export const PROGRESS_MAX_BYTES = 5 * 1024 * 1024;
// ترجمة أنواع المصدر في معاينة الاستيراد.
export const SOURCE_LABELS = { localhost: 'محلي', web: 'ويب', apk: 'APK' };
