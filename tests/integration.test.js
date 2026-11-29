'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppSandbox } = require('./harness.js');

function createdOf(app, tag) {
  return app.document._created.filter((element) => element.tagName === tag);
}

test('showModal مع صندوق إقرار يُرجع ok و checked بعد تعليم الصندوق', async () => {
  const app = createAppSandbox();
  const promise = app.hooks.showModal({
    title: 'تأكيد',
    body: 'نص',
    confirmText: 'نعم',
    checkboxLabel: 'أقر بذلك',
  });
  const ok = createdOf(app, 'BUTTON').find((element) => element.textContent === 'نعم');
  const checkbox = createdOf(app, 'INPUT')[0];
  assert.ok(ok, 'زر التأكيد موجود');
  assert.ok(checkbox, 'صندوق الإقرار موجود');
  assert.equal(ok.disabled, true, 'زر التأكيد معطّل قبل تعليم الصندوق');
  checkbox.checked = true;
  ok.onclick();
  const result = await promise;
  assert.equal(result.ok, true);
  assert.equal(result.checked, true);
});

test('checkKhatmaComplete يصفّر التقدم ويزيد عدّاد الختمات عند بلوغ 6236', async () => {
  const app = createAppSandbox();
  const { hooks } = app;
  const read = {};
  for (let i = 1; i <= hooks.TOTAL_AYAS; i++) read[`1:${i}`] = hooks.todayKey();
  hooks.setState({ ...hooks.defaultState(), read, last: { surah: 1, ayah: 1, name: 'الفاتحة' } });
  hooks.setCurrentSurah(1);
  let opened = 0;
  const promise = hooks.checkKhatmaComplete(() => { opened++; });

  assert.equal(hooks.getState().khatmaCount, 1);
  assert.equal(Object.keys(hooks.getState().read).length, 0);
  assert.equal(hooks.getState().last, null);
  assert.equal(opened, 1, 'دالة openSurah المُمرّرة استُدعيت لإعادة الرسم');

  const ok = createdOf(app, 'BUTTON').find((element) => element.textContent === 'تقبل الله — متابعة');
  assert.ok(ok, 'زر نافذة التهنئة موجود');
  ok.onclick();
  assert.equal(await promise, true);
});

test('الدوال المنقولة ما زالت متاحة عبر window.__hooks', () => {
  const { hooks } = createAppSandbox();
  for (const name of ['applyGoalUI', 'cachedSurahCount', 'checkKhatmaComplete', 'renderTransferStatus']) {
    assert.equal(typeof hooks[name], 'function', `${name} متاحة`);
  }
});
