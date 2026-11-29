export function pad2(n) {
  return String(n).padStart(2, "0");
}

export function dateKeyOf(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayKey() {
  return dateKeyOf(new Date());
}

export function debounce(fn, ms = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function normalizeArabic(s) {
  return (s || "").replace(/[إأآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[ً-ْ]/g, "");
}

export function normalizeDigits(s) {
  const latin = (s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  const trimmed = latin.trim();
  return trimmed.replace(/^0+(?=\d)/, "");
}

export function surahMatches(meta, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  const nq = normalizeDigits(query);
  const isNumeric = /^\d+$/.test(nq);
  return (
    normalizeArabic(meta.name).includes(normalizeArabic(query)) ||
    meta.english.toLowerCase().includes(q) ||
    (isNumeric && String(meta.number) === nq)
  );
}

export function isDayString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function isFutureDay(value) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return value > dateKeyOf(tomorrow);
}

export function daysAgoText(iso) {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "";
  const days = Math.floor((Date.now() - then.getTime()) / 86400000);
  if (days <= 0) return "اليوم";
  if (days === 1) return "قبل يوم واحد";
  if (days === 2) return "قبل يومين";
  if (days <= 10) return `قبل ${days} أيام`;
  return `قبل ${days} يومًا`;
}

export function localStamp(date) {
  return `${dateKeyOf(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

export function timezoneInfo() {
  let iana = "UTC";
  try {
    iana = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch { iana = "UTC"; }
  const total = -new Date().getTimezoneOffset();
  const sign = total < 0 ? "-" : "+";
  const abs = Math.abs(total);
  return { iana, offset: `${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}` };
}

export function detectSource() {
  const origin = location.origin;
  const host = location.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]") return { kind: "localhost", origin };
  if ((document.referrer || "").startsWith("android-app://") || window.Capacitor?.isNativePlatform?.()) return { kind: "apk", origin };
  return { kind: "web", origin };
}

export function detectDevice() {
  const ua = navigator.userAgent || "";
  const language = navigator.language || "ar";

  let platform = "Unknown";
  if (/Android/i.test(ua)) {
    const version = /Android\s+([\d.]+)/i.exec(ua)?.[1];
    platform = version ? `Android ${version}` : "Android";
  } else if (/iPhone/i.test(ua)) platform = "iPhone";
  else if (/iPad/i.test(ua)) platform = "iPad";
  else if (/Windows/i.test(ua)) platform = "Windows";
  else if (/Macintosh|Mac OS X/i.test(ua)) platform = "macOS";
  else if (/Linux/i.test(ua)) platform = "Linux";

  let model = "";
  if (platform.startsWith("Android")) {
    const found = /Android[^;]*;\s*(?:[^;)]*;\s*)?([^;)]+?)\s+Build\//i.exec(ua)?.[1]?.trim() || "";
    if (found && !/\bwv\b/i.test(found)) model = found;
  }

  const major = (hit) => hit[1].split(".")[0];
  const edge = /Edg(?:e|A|iOS)?\/([\d.]+)/i.exec(ua);
  const opera = /(?:OPR|Opera)\/([\d.]+)/i.exec(ua);
  const chrome = /(?:Chrome|CriOS)\/([\d.]+)/i.exec(ua);
  const firefox = /(?:Firefox|FxiOS)\/([\d.]+)/i.exec(ua);
  const safari = /Version\/([\d.]+).*Safari/i.exec(ua);
  let browser = "Unknown";
  if (edge) browser = `Edge ${major(edge)}`;
  else if (opera) browser = `Opera ${major(opera)}`;
  else if (chrome) browser = `Chrome ${major(chrome)}`;
  else if (firefox) browser = `Firefox ${major(firefox)}`;
  else if (safari) browser = `Safari ${major(safari)}`;
  else if (/Safari/i.test(ua)) browser = "Safari";

  const label = model ? `${model} - ${platform}` : `${platform} - ${browser}`;
  return { label, platform, model, browser, language };
}

export function stripBasmalaPrefix(text) {
  const words = String(text).split(/\s+/);
  const head = words.slice(0, 4).join(" ").replace(/ٱ/g, "ا").replace(/[ً-ٰٟ]/g, "");
  if (head === "بسم الله الرحمن الرحيم") return words.slice(4).join(" ");
  return text;
}
