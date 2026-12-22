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
  const matches = [...block.matchAll(/<option value="([^"]*)"[^>]*selected/g)];
  assert.equal(matches.length, 1, '应恰好有一个默认选中项');
  return matches[0][1];
};

test('页面与脚本都不再有数字或时间输入框', () => {
  assert.ok(!/type="number"/.test(html), 'index.html 不应再有 number 输入');
  assert.ok(!/type="number"/.test(app), 'app.js 不应再渲染 number 输入');
  assert.ok(!/type="time"/.test(html), 'index.html 不应再有 time 输入');
  assert.ok(!/id="start-time"/.test(html), '旧发枪时间输入框应移除');
  assert.ok(!/id="target"/.test(html), '旧目标时间单下拉应移除');
});

test('目标完赛时间拆成小时与分钟两个下拉框，默认 12:00 且无占位项', () => {
  const hour = selectBlock('target-hour');
  const minute = selectBlock('target-minute');
  assert.match(hour, /^<select id="target-hour" name="target-hour"[^>]*aria-labelledby="target-label"[^>]*aria-describedby="time-hint"/);
  assert.match(minute, /^<select id="target-minute" name="target-minute"[^>]*aria-labelledby="target-label"[^>]*aria-describedby="time-hint"/);
  assert.ok(!/<option value=""/.test(hour), '小时下拉不应再有占位项');
  assert.ok(!/<option value=""/.test(minute), '分钟下拉不应再有占位项');
  assert.ok(!/>—</.test(hour), '小时下拉不应再显示占位破折号');
  assert.ok(!/>—</.test(minute), '分钟下拉不应再显示占位破折号');
  assert.deepEqual(optionValues(hour), Array.from({length: 49}, (_, h) => String(h).padStart(2, '0')));
  assert.deepEqual(optionValues(minute), Array.from({length: 60}, (_, m) => String(m).padStart(2, '0')));
  assert.equal(selectedValue(hour), '12', '小时默认选中 12');
  assert.equal(selectedValue(minute), '00', '分钟默认选中 00');
});

test('清空或更换文件后目标时间回到默认 12:00，有效 GPX 仍按估算更新', () => {
  assert.match(app, /function resetTargetSelects\(\) \{\s*\$\('target-hour'\)\.value = '12';\s*\$\('target-minute'\)\.value = '00';\s*\}/);
  assert.match(app, /acceptFile[\s\S]*?resetTargetSelects\(\);/);
  assert.match(app, /inspectFile[\s\S]*?setTargetEstimate\(TrailTime\.estimateTarget\(r\.distance_m, r\.ascent_m\)\)/);
});

test('发枪时间拆成小时与分钟两个下拉框，默认 07:00', () => {
  const hour = selectBlock('start-hour');
  const minute = selectBlock('start-minute');
  assert.match(hour, /^<select id="start-hour" name="start-hour"[^>]*aria-labelledby="start-label"[^>]*aria-describedby="start-time-hint"/);
  assert.match(minute, /^<select id="start-minute" name="start-minute"[^>]*aria-labelledby="start-label"[^>]*aria-describedby="start-time-hint"/);
  assert.deepEqual(optionValues(hour), Array.from({length: 24}, (_, h) => String(h).padStart(2, '0')));
  assert.deepEqual(optionValues(minute), Array.from({length: 60}, (_, m) => String(m).padStart(2, '0')));
  assert.equal(selectedValue(hour), '07');
  assert.equal(selectedValue(minute), '00');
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
  assert.ok(!/fillTargetOptions/.test(app), '旧的单下拉填充逻辑应删除');
  assert.ok(!/\$\('target'\)/.test(app), 'app.js 不应再访问旧 #target');
  assert.ok(!/\$\('start-time'\)/.test(app), 'app.js 不应再访问旧 #start-time');
});

test('结果表格只生成五档目标方案', () => {
  const {targetChoices} = require('../web/pace-time.js');
  // 引擎收到的 targets：目标 ±2 个间隔 = 5 列。
  assert.match(app, /TrailTime\.targetChoices\(parseTarget\(\),\s*o\.target_step_minutes,\s*2\)/);
  const table = targetChoices(31200, 30, 2).map((seconds) => `${Math.floor(seconds / 3600)}:${String((seconds % 3600) / 60).padStart(2, '0')}`);
  assert.deepEqual(table, ['7:40', '8:10', '8:40', '9:10', '9:40']);
});

test('生成成功后自动滚动到页面底部查看壁纸与页脚', () => {
  const submit = app.slice(app.indexOf("$('pace-form').addEventListener('submit'"), app.indexOf("$('gpx-file').addEventListener"));
  assert.ok(!/scrollIntoView/.test(submit), '生成后不应再只滚到结果区顶部');
  assert.match(
    submit,
    /renderResult\(response\);\s*if \(!\$\('wallpaper-panel'\)\.hidden\) drawWallpaper\(\);\s*setStatus\(\(\)=>t\('status\.generated'\),'success'\);\s*const reduce = window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches;\s*window\.scrollTo\(\{ top: document\.documentElement\.scrollHeight, behavior: reduce \? 'instant' : 'smooth' \}\);/,
    '生成成功、壁纸绘制与状态更新后再滚到页面最底部'
  );
});
