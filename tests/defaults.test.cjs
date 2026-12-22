'use strict';
/* Defaults: night table style, mossLight wallpaper theme, and an expanded wallpaper panel. */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');

const read = (name) => readFileSync(join(__dirname, '..', 'web', name), 'utf8');
const app = read('app.js');
const html = read('index.html');

test('默认图颜色为 night，默认壁纸风格为 mossLight', () => {
  assert.match(app, /style: 'night'/, 'state.style 默认应为 night');
  assert.match(app, /state\.style = TrailSVG\.STYLES\[key\] \? key : 'night';/, 'applyStyle 兜底应为 night');
  assert.match(app, /^applyStyle\('night'\);$/m, '初始化应应用 night');
  assert.match(app, /state\.wallTheme = 'mossLight';/, '壁纸风格默认应为 mossLight');
});

test('壁纸面板默认展开，清空与再次生成后仍默认展开', () => {
  const panel = /<section id="wallpaper-panel"[^>]*>/.exec(html);
  assert.ok(panel, '缺少壁纸面板');
  assert.ok(!/(^|\s)hidden(\s|>|=)/.test(panel[0]), '壁纸面板默认不应带 hidden');
  const button = /<button id="wallpaper-open"[^>]*>/.exec(html);
  assert.ok(button, '缺少壁纸按钮');
  assert.match(button[0], /aria-expanded="true"/, '壁纸按钮默认 aria-expanded 应为 true');
  assert.match(app, /\$\('wallpaper-panel'\)\.hidden = false;/, '清空结果应重置壁纸面板为展开');
  assert.match(app, /\$\('wallpaper-open'\)\.setAttribute\('aria-expanded','true'\);/, '清空结果应重置按钮 aria-expanded 为 true');
  assert.ok(!/\$\('wallpaper-panel'\)\.hidden = true;/.test(app), '不应把壁纸面板永久隐藏');
  assert.ok(!/setAttribute\('aria-expanded','false'\)/.test(app), '不应把 aria-expanded 留成 false');
  assert.match(app, /renderResult\(response\);\s*if \(!\$\('wallpaper-panel'\)\.hidden\) drawWallpaper\(\);/, '生成结果后应在面板可见时绘制壁纸');
});
