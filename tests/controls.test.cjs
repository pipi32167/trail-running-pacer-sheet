'use strict';
/* Contract: numeric settings are dropdowns, and the target list follows the GPX estimate. */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const wallpaper = require('../web/pace-wallpaper.js');

const read = (name) => readFileSync(join(__dirname, '..', 'web', name), 'utf8');
const html = read('index.html');
const app = read('app.js');

const selectBlock = (id) => {
  const match = new RegExp(`<select id="${id}"[^>]*>([\\s\\S]*?)</select>`).exec(html);
  assert.ok(match, `#${id} 应为下拉框`);
  return match[0];
};
const optionValues = (block) => [...block.matchAll(/<option value="([^"]*)"/g)].map((match) => match[1]);
const selectedValue = (block) => {
  const match = /<option value="([^"]*)"[^>]*selected/.exec(block);
  assert.ok(match, '缺少默认选中项');
  return match[1];
};

test('页面与脚本都不再有数字输入框', () => {
  assert.ok(!/type="number"/.test(html), 'index.html 不应再有 number 输入');
  assert.ok(!/type="number"/.test(app), 'app.js 不应再渲染 number 输入');
});

test('目标完赛时间是带占位项的下拉框', () => {
  const target = selectBlock('target');
  assert.match(target, /<option value="" data-i18n="form\.targetPlaceholder" selected>/);
});

test('发枪时间默认 07:00，仍为必填的 time 输入', () => {
  const start = /<input id="start-time"[^>]*>/.exec(html);
  assert.ok(start, '缺少发枪时间');
  assert.match(start[0], /type="time"/);
  assert.match(start[0], /\srequired/);
  assert.match(start[0], /value="07:00"/);
});

test('高级选项的五个数值都改成下拉框，默认值不变', () => {
  const expected = {
    'ascent-window': {values: ['0', '50', '100', '200', '300', '500', '1000'], selected: '100'},
    'ascent-threshold': {values: ['0', '5', '10', '20', '30', '50'], selected: '10'},
    'ascent-factor': {values: ['0', '0.5', '1', '1.5', '2'], selected: '1'},
    'fatigue': {values: ['0', '2', '4', '6', '8', '10', '12', '15'], selected: '8'},
    'target-step': {values: ['10', '15', '20', '30', '45', '60'], selected: '30'}
  };
  for (const [id, spec] of Object.entries(expected)) {
    const block = selectBlock(id);
    assert.deepEqual(optionValues(block), spec.values, `${id} 选项`);
    assert.equal(selectedValue(block), spec.selected, `${id} 默认值`);
  }
});

test('壁纸留白与尺寸都是下拉框，默认值不变', () => {
  const expected = {
    'wallpaper-top': {values: ['0', '10', '15', '20', '25', '27', '30', '35', '40', '50', '60', '70'], selected: '27'},
    'wallpaper-bottom': {values: ['0', '5', '9', '10', '15', '20', '25', '30', '40', '50'], selected: '9'}
  };
  for (const [id, spec] of Object.entries(expected)) {
    const block = selectBlock(id);
    assert.deepEqual(optionValues(block), spec.values, `${id} 选项`);
    assert.equal(selectedValue(block), spec.selected, `${id} 默认值`);
  }
  assert.equal(selectedValue(selectBlock('wallpaper-width')), '1179');
  assert.equal(selectedValue(selectBlock('wallpaper-height')), '2556');
  assert.match(selectBlock('wallpaper-width'), /^<select id="wallpaper-width"[^>]*disabled/);
  assert.match(selectBlock('wallpaper-height'), /^<select id="wallpaper-height"[^>]*disabled/);
});

test('壁纸尺寸下拉覆盖全部机型尺寸', () => {
  const widths = new Set(optionValues(selectBlock('wallpaper-width')));
  const heights = new Set(optionValues(selectBlock('wallpaper-height')));
  for (const device of Object.values(wallpaper.DEVICES)) {
    assert.ok(widths.has(String(device.width)), `宽度缺少 ${device.width}`);
    assert.ok(heights.has(String(device.height)), `高度缺少 ${device.height}`);
  }
});

test('站点停留用下拉框渲染，目标时间由估算值构建', () => {
  assert.match(app, /<select class="cp-rest"[^>]*>/);
  assert.match(app, /TrailTime\.estimateTarget\(/);
  assert.match(app, /TrailTime\.targetChoices\(/);
  assert.ok(!/maskDuration|normalizeDuration/.test(app), '目标时间已是下拉框，不再做输入掩码');
});

test('结果表格只生成五档目标方案，下拉本身保持九档', () => {
  const {targetChoices} = require('../web/pace-time.js');
  // 引擎收到的 targets：目标 ±2 个间隔 = 5 列。
  assert.match(app, /TrailTime\.targetChoices\(parseTarget\(\),\s*o\.target_step_minutes,\s*2\)/);
  // 下拉仍用默认 span=4（9 档），不跟随表格收紧到五档。
  assert.match(app, /TrailTime\.targetChoices\(centerSeconds,\s*Number\(\$\('target-step'\)\.value\)\)/);
  const table = targetChoices(31200, 30, 2).map((seconds) => `${Math.floor(seconds / 3600)}:${String((seconds % 3600) / 60).padStart(2, '0')}`);
  assert.deepEqual(table, ['7:40', '8:10', '8:40', '9:10', '9:40']);
  assert.equal(targetChoices(31200, 30).length, 9, '#target 下拉仍为 9 档');
});
