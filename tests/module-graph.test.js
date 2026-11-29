'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, readProjectFile, collectAppModules } = require('./harness.js');

const NAMED_IMPORT = /import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g;
const SIDE_EFFECT_IMPORT = /import\s*['"]([^'"]+)['"]/g;

function walk(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (entry.name.endsWith('.js')) found.push(path.relative(ROOT, full).replace(/\\/g, '/'));
  }
  return found;
}

function importsOf(source) {
  const result = [];
  for (const match of source.matchAll(NAMED_IMPORT)) {
    result.push({ names: match[1].split(',').map((n) => n.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean), spec: match[2] });
  }
  for (const match of source.matchAll(SIDE_EFFECT_IMPORT)) result.push({ names: [], spec: match[1] });
  return result;
}

function exportsOf(source) {
  const names = new Set();
  for (const match of source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(match[1]);
  for (const match of source.matchAll(/export\s*\{([\s\S]*?)\}/g)) {
    for (const part of match[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0].trim();
      if (name) names.add(name);
    }
  }
  return names;
}

function normalize(rel) {
  return path.posix.normalize(rel);
}

test('كل استيراد داخل src/ ينتهي بامتداد .js صراحةً', () => {
  const files = walk(path.join(ROOT, 'src'));
  assert.ok(files.length >= 20, `عدد الوحدات المفحوصة ${files.length} أقل من المتوقع`);
  let checked = 0;
  for (const rel of files) {
    for (const item of importsOf(readProjectFile(rel))) {
      assert.ok(item.spec.endsWith('.js'), `${rel}: الاستيراد ${item.spec} بلا امتداد .js`);
      checked++;
    }
  }
  assert.ok(checked >= 30, `عدد الاستيرادات المفحوصة ${checked} أقل من المتوقع`);
});

test('كل مسار مستورد موجود وكل اسم مستورد مُصدَّر فعلاً', () => {
  for (const rel of collectAppModules()) {
    for (const item of importsOf(readProjectFile(rel))) {
      const target = normalize(path.posix.join(path.posix.dirname(rel), item.spec));
      assert.ok(fs.existsSync(path.join(ROOT, target)), `${rel}: الملف ${target} غير موجود`);
      const available = exportsOf(readProjectFile(target));
      for (const name of item.names) {
        assert.ok(available.has(name), `${rel}: ${name} غير مُصدَّر من ${target}`);
      }
    }
  }
});

test('لا توجد دورات استيراد بين الوحدات', () => {
  const modules = collectAppModules();
  const known = new Set(modules);
  const edges = new Map();
  for (const rel of modules) {
    const targets = importsOf(readProjectFile(rel))
      .map((item) => normalize(path.posix.join(path.posix.dirname(rel), item.spec)))
      .filter((target) => known.has(target));
    edges.set(rel, targets);
  }
  const state = new Map();
  const visit = (rel) => {
    if (state.get(rel) === 'done') return;
    assert.notEqual(state.get(rel), 'visiting', `دورة استيراد تمر عبر ${rel}`);
    state.set(rel, 'visiting');
    for (const target of edges.get(rel)) visit(target);
    state.set(rel, 'done');
  };
  for (const rel of modules) visit(rel);
});

test('index.html يحمّل وحدة الدخول وحدها بوسم module', () => {
  const html = readProjectFile('index.html');
  const tags = [...html.matchAll(/<script\b[^>]*\bsrc=[^>]*>/g)].map((m) => m[0]);
  assert.equal(tags.length, 1, `يوجد ${tags.length} وسم script بـ src في index.html`);
  assert.match(tags[0], /type="module"/);
  assert.match(tags[0], /src="src\/main\.js"/);
  assert.doesNotMatch(html, /<script\s+src="(?:js|src)\//);
});

test('main.js يستورد preload.js و offline-surahs.js قبل بقية الوحدات', () => {
  const source = readProjectFile('src/main.js');
  const firstImports = [...source.matchAll(/^\s*import\s+['"]([^'"]+)['"];?/gm)].map((m) => m[1]);
  assert.deepEqual(firstImports.slice(0, 2), ['../js/preload.js', '../js/offline-surahs.js']);
});

test('مكتشف الحزمة يصل إلى كل ملفات src/ والملفات الخارجية المحوّلة', () => {
  const discovered = new Set(collectAppModules());
  const allSource = new Set(walk(path.join(ROOT, 'src')));
  for (const rel of allSource) assert.ok(discovered.has(rel), `${rel} غير مكتشف من main.js`);
  for (const rel of ['js/version.js', 'js/core-utils.js', 'js/storage.js']) {
    assert.ok(discovered.has(rel), `${rel} غير مكتشف من main.js`);
  }
});

// الأسماء الـ62 كما كانت في js/app.js قبل التقسيم — مثبّتة هنا لأن archive/ مستبعد من Git.
const ORIGINAL_NAMES = [
  'getCachedAyahs', 'saveSurahCache', 'readTotal', 'readCountOf', 'surahStatusText',
  'markAyahRead', 'toggleAyahRead', 'refreshAyahUI', 'updateSurahBadge',
  'completedSurahCount', 'updateSurahIndexCount', 'renderList', 'loadSurahAyahs',
  'highlightActiveSurah', 'createAyahElement', 'openSurah', 'completeCurrentSurah',
  'resetKhatma', 'renderTransferStatus', 'readToAyahs', 'ayahsToRead', 'buildSummary',
  'collectProgress', 'exportProgress', 'parseProgressFile', 'describeImportMeta',
  'sanitizeLog', 'mergeRead', 'mergeLog', 'refreshAfterImport', 'showImportPreview',
  'applyImport', 'undoImport', 'pickImportFile', 'handleImportFile', 'currentTheme',
  'applyTheme', 'toggleTheme', 'changeFontSize', 'applyReaderFontSize', 'renderStats',
  'checkKhatmaComplete', 'showModal', 'cachedSurahCount', 'updateCacheBar',
  'hideCacheBar', 'showCacheBar', 'updateNetStatus', 'applyGoalUI', 'bindEvents',
  'renderDaily', 'init', 'TOTAL_AYAS', 'OFFLINE_SURAHS', '$', 'PROGRESS_FORMAT',
  'APP_VERSION', 'PROGRESS_MAX_BYTES', 'SOURCE_LABELS', 'pendingImportMode',
  'undoTimer', 'cacheBarTimer',
];

// سبب الاختبار: بعد نقل المنطق إلى src/، كان سير عمل APK ينسخ css/js/data/assets فقط،
// فتُنتج حزمة بلا src/main.js وتفتح صفحة فارغة رغم أن الموقع المحلي يعمل. يربط الاختبار
// مجلدات ملفات index.html بقائمة النسخ في سير العمل حتى لا يتكرر النسيان.
test('سير عمل APK ينسخ كل مجلدات ملفات index.html', () => {
  const html = readProjectFile('index.html');
  const workflow = readProjectFile('.github/workflows/android-release.yml');
  const copyLine = workflow.split('\n').find((line) => /cp -r\s+.*apk\/www\//.test(line));
  assert.ok(copyLine, 'سطر نسخ ملفات الموقع موجود في سير العمل');
  for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) {
    const folder = match[1].split('/')[0];
    assert.ok(
      new RegExp(`\\b${folder}\\b`).test(copyLine),
      `سير العمل لا ينسخ المجلد ${folder} الذي يحمّله index.html`,
    );
  }
});

test('كل دالة وثابت من app.js الأصلي موجود مرة واحدة داخل src/', () => {
  const all = walk(path.join(ROOT, 'src')).map((rel) => readProjectFile(rel)).join('\n');
  assert.equal(ORIGINAL_NAMES.length, 62);
  for (const name of ORIGINAL_NAMES) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const hits = [...all.matchAll(new RegExp(`(?:export\\s+)?(?:async\\s+)?(?:function|const|let)\\s+${escaped}(?![\\w$])`, 'g'))].length;
    assert.equal(hits, 1, `${name}: متوقع وجوده مرة واحدة، وُجد ${hits} مرة`);
  }
});
