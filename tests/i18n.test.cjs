'use strict';
/* Contract: both languages carry the same copy, and every key used in the UI exists. */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const i18n = require('../web/i18n.js');
const timing = require('../web/pace-time.js');
const sheet = require('../web/pace-svg.js');
const engine = require('../web/pace-engine.js');
const wallpaper = require('../web/pace-wallpaper.js');

const read = (name) => readFileSync(join(__dirname, '..', 'web', name), 'utf8');
const html = read('index.html');
const sources = ['app.js', 'pace-svg.js', 'pace-wallpaper.js', 'pace-time.js'].map(read).join('\n');
const SUPPORTED = ['zh', 'en', 'es', 'fr', 'de', 'pt', 'it', 'ru'];
const LANG_NAMES = {
  'lang.zh': '中文', 'lang.en': 'English', 'lang.es': 'Español', 'lang.fr': 'Français',
  'lang.de': 'Deutsch', 'lang.pt': 'Português', 'lang.it': 'Italiano', 'lang.ru': 'Русский'
};
const placeholders = (value) => [...String(value).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

test('八种语言词典键完全一致，占位符与中文一致', () => {
  assert.deepEqual([...i18n.SUPPORTED], SUPPORTED);
  assert.deepEqual(Object.keys(i18n.MESSAGES).sort(), [...SUPPORTED].sort());
  const zh = i18n.MESSAGES.zh;
  const zhKeys = Object.keys(zh).sort();
  assert.equal(zhKeys.length, 309, '303 条文案加 6 个语言名键');
  for (const lang of SUPPORTED) {
    const table = i18n.MESSAGES[lang];
    assert.deepEqual(Object.keys(table).sort(), zhKeys, `${lang} 键集`);
    for (const key of zhKeys) {
      assert.ok(table[key].length > 0, `${lang} ${key} 为空`);
      assert.deepEqual(placeholders(table[key]), placeholders(zh[key]), `${lang} ${key} 占位符`);
    }
  }
});

test('八种语言的语言名一致，供下拉选项使用', () => {
  for (const lang of SUPPORTED) {
    for (const [key, name] of Object.entries(LANG_NAMES)) {
      assert.equal(i18n.MESSAGES[lang][key], name, `${lang} ${key}`);
    }
  }
});

test('HTML 里每个 data-i18n 键都存在', () => {
  const keys = [...html.matchAll(/data-i18n(?:-html|-aria|-placeholder|-title)?="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(keys.length > 40, `只找到 ${keys.length} 个键`);
  for (const key of keys) for (const lang of SUPPORTED) assert.ok(i18n.MESSAGES[lang][key], `缺少 ${lang} ${key}`);
});

test('脚本里直接引用的键都存在', () => {
  const used = new Set([...sources.matchAll(/\bt\('([A-Za-z][\w.]*)'/g)].map((match) => match[1]));
  for (const key of used) {
    for (const lang of SUPPORTED) assert.ok(i18n.MESSAGES[lang][key], `缺少 ${lang} ${key}`);
  }
});

test('动态拼出的键覆盖全部风格与机型', () => {
  for (const key of Object.keys(sheet.STYLES)) assert.ok(i18n.MESSAGES.zh[`style.${key}`], key);
  for (const key of Object.keys(wallpaper.DEVICES)) assert.ok(i18n.MESSAGES.zh[`wall.device.${key}`], key);
  for (const key of Object.keys(wallpaper.THEMES)) {
    for (const lang of SUPPORTED) assert.ok(i18n.MESSAGES[lang][`wall.theme.${key}`], `缺少 ${lang} wall.theme.${key}`);
  }
});

test('计算引擎的每个错误码都有八种语言提示', () => {
  const codes = new Set([...read('pace-engine.js').matchAll(/\bfail\('([a-z_]+)'/g)].map((match) => match[1]));
  const thrown = new Set([...read('pace-engine.js').matchAll(/fail\('([a-z_]+)'/g)].map((match) => match[1]));
  for (const code of thrown) {
    for (const lang of SUPPORTED) assert.ok(i18n.MESSAGES[lang][`err.${code}`], `缺少 ${lang} err.${code}`);
  }
  assert.ok(codes.size > 20, `只找到 ${codes.size} 个错误码`);
  for (const code of ['wall.errRange', 'wall.errPadding', 'wall.errMissing']) {
    for (const lang of SUPPORTED) assert.ok(i18n.MESSAGES[lang][code], `${lang} ${code}`);
  }
});

test('路径与站点名八种语言都正确', () => {
  assert.equal(i18n.t('time.nextDay', null, 'zh'), '次日');
  assert.equal(i18n.t('time.nextDay', null, 'en'), 'Next day');
  assert.equal(i18n.t('time.nextDay', null, 'es'), 'Día siguiente');
  assert.equal(i18n.t('status.ready', {km: '55.31', ascent: 1906}, 'en'), 'Route ready: 55.31 km, 1906 m of ascent.');
  assert.equal(i18n.t('status.ready', {km: '55.31', ascent: 1906}, 'es'), i18n.MESSAGES.es['status.ready'].replace('{km}', '55.31').replace('{ascent}', '1906'));
  assert.equal(i18n.checkpointName({kind: 'start'}, 'zh'), '起点');
  assert.equal(i18n.checkpointName({kind: 'start'}, 'en'), 'Start');
  assert.equal(i18n.checkpointName({kind: 'start'}, 'es'), 'Salida');
  assert.equal(i18n.checkpointName({kind: 'finish', baseName: '奥体中心'}, 'en'), '奥体中心 (finish)');
  assert.equal(i18n.checkpointName({name: '奥体中心（起点）'}, 'en'), '奥体中心 (start)');
  assert.equal(i18n.checkpointName({name: '奥体中心（起点）'}, 'fr'), '奥体中心 (départ)');
  assert.equal(i18n.checkpointName({name: 'CP1 上凡村'}, 'en'), 'CP1 上凡村', '原始站名不翻译');
  assert.equal(i18n.t('nope.missing'), 'nope.missing', '缺键时回退为键名');
});

test('钟点、跨日与括号标注跟随语言', () => {
  assert.equal(timing.clock('23:30', 43200, 'zh'), '次日 11:30');
  assert.equal(timing.clock('23:30', 43200, 'en'), 'Next day 11:30');
  assert.equal(timing.clock('23:30', 43200, 'es'), 'Día siguiente 11:30');
  assert.equal(timing.clock('00:00', 172800, 'en'), '+2 days 00:00');
  assert.equal(timing.clock('00:00', 172800, 'es'), '+2 días 00:00');
  assert.equal(timing.clock('00:00', 172800, 'ru'), '+2 дн. 00:00');
  const cell = {arrival_seconds: 7200, pace_seconds_per_km: 604};
  assert.equal(timing.secondary('pace', '06:00', cell, 1, 3, 'zh'), '配速 10:04/km');
  assert.equal(timing.secondary('pace', '06:00', cell, 1, 3, 'en'), 'Pace 10:04/km');
  assert.equal(timing.secondary('pace', '06:00', cell, 1, 3, 'es'), 'Ritmo 10:04/km');
  assert.equal(timing.secondary('arrival_time', '06:00', cell, 1, 3, 'en'), 'Arrival 08:00');
  assert.equal(timing.secondary('arrival_time', '06:00', {arrival_seconds: 0}, 0, 3, 'en'), 'Start 06:00');
  assert.equal(timing.secondary('arrival_time', '06:00', cell, 3, 3, 'en'), 'Finish 08:00');
  assert.equal(timing.secondary('arrival_time', '06:00', {arrival_seconds: 0}, 0, 3, 'es'), 'Salida 06:00');
  assert.equal(timing.secondary('arrival_time', '06:00', cell, 3, 3, 'de'), 'Ziel 08:00');
});

test('导出的 SVG 按语言换文案，中文版保持不变', () => {
  const checkpoints = ['Base（起点）', 'CP1 Shangfan', 'Base（终点）'].map((name, index) => ({
    name, kind: index === 0 ? 'start' : index === 2 ? 'finish' : 'checkpoint', baseName: index === 1 ? undefined : 'Base',
    distance_m: index * 25000, segment_distance_m: index ? 25000 : 0, ascent_m: index ? 150 : 0, descent_m: index ? 120 : 0,
    water_ml: index ? 600 : 900, rest_seconds: 0, cutoff_seconds: null, official_distance_km: null,
    profile: [[0, 100], [1, 120]], grade_fractions: [0, 0, 0, 0, 1, 0, 0]
  }));
  const plan = {
    name: 'route',
    parameters: {start_time: '07:00', secondary_display: 'arrival_time', water_ml_per_10km: 700},
    route: {distance_m: 50000, ascent_m: 600, descent_m: 400},
    checkpoints, targets_seconds: [43200],
    schedules: [{target_seconds: 43200, checkpoints: checkpoints.map((cp) => ({
      arrival_seconds: cp.distance_m / 50000 * 43200, departure_seconds: cp.distance_m / 50000 * 43200,
      cutoff_status: 'on_time', pace_seconds_per_km: 600, eq_pace_seconds_per_km: 640
    }))}]
  };
  const zh = sheet.render(plan, {lang: 'zh'});
  const en = sheet.render(plan, {lang: 'en'});
  const es = sheet.render(plan, {lang: 'es'});
  assert.ok(zh.includes('上行：到站钟点（当地时间）'), '中文导出版本不应改变');
  assert.ok(zh.includes('Base（起点）'));
  assert.ok(en.includes('Top: arrival clock (local time)'));
  assert.ok(en.includes('Bottom: elapsed time'));
  assert.ok(en.includes('Base (start)'));
  assert.ok(en.includes('Station'), '表头应翻译');
  assert.ok(!/[\u4e00-\u9fa5]/.test(en), '英文版不应残留中文文案');
  assert.ok(es.includes('Arriba: hora de llegada (hora local)'));
  assert.ok(es.includes('>Base<') && es.includes('(salida)'), '站点名按西班牙语换行显示');
  assert.ok(es.includes('Punto') && es.includes('Objetivo'), '表头应翻译为西班牙语');
  assert.ok(!/[\u3400-\u9fa5]/.test(es), '西班牙语版不应残留中文文案');
  const descOf = (svg) => /<desc>([\s\S]*?)<\/desc>/.exec(svg)[1];
  assert.ok(descOf(zh).endsWith('。'), '中文导出的 desc 仍以全角句号收尾');
  assert.ok(descOf(zh).includes('；'), '中文导出的 desc 仍用全角分号分隔');
  for (const lang of SUPPORTED.filter((code) => code !== 'zh')) {
    const desc = descOf(sheet.render(plan, {lang}));
    assert.ok(!/[；。]/.test(desc), `${lang} 导出的 desc 不应含中文标点：${desc}`);
  }
});

test('壁纸叠层按新语言显示日期且不含汉字', () => {
  const source = '<svg xmlns="http://www.w3.org/2000/svg" width="2062" height="1150"></svg>';
  const mask = wallpaper.maskOverlay(wallpaper.layout(source, {theme: 'light'}), 'es');
  assert.ok(mask.includes('Viernes 13 de noviembre'));
  assert.ok(!/[\u3400-\u9fa5]/.test(mask), '西班牙语壁纸叠层不应残留中文');
  const sheetSvg = wallpaper.render(source, {theme: 'light', lang: 'es'});
  assert.ok(sheetSvg.includes('tabla de ritmo'));
  assert.ok(!/[\u3400-\u9fa5]/.test(sheetSvg), '西班牙语壁纸不应残留中文');
});

test('语言检测顺序：参数 > 存储 > 浏览器 > 默认英文', () => {
  assert.equal(i18n.detect('?lang=en', {language: 'zh-CN'}), 'en');
  assert.equal(i18n.detect('?lang=ES', {language: 'zh-CN'}), 'es');
  assert.equal(i18n.detect('?fix=1&lang=zh-CN', {language: 'en-US'}), 'zh');
  assert.equal(i18n.detect('?lang=xx', {language: 'zh-CN'}), 'en', '未识别的地址参数回退英文');
  assert.equal(i18n.detect('', {language: 'zh-CN'}), 'zh');
  assert.equal(i18n.detect('', {language: 'zh-TW'}), 'zh');
  assert.equal(i18n.detect('', {language: 'es-419'}), 'es');
  assert.equal(i18n.detect('', {language: 'fr-FR'}), 'fr');
  assert.equal(i18n.detect('', {language: 'fr-CA'}), 'fr');
  assert.equal(i18n.detect('', {language: 'de-AT'}), 'de');
  assert.equal(i18n.detect('', {language: 'pt-BR'}), 'pt');
  assert.equal(i18n.detect('', {language: 'it-CH'}), 'it');
  assert.equal(i18n.detect('', {language: 'ru-RU'}), 'ru');
  assert.equal(i18n.detect('', {language: 'ja-JP'}), 'en', '未识别的浏览器语言回退英文');
  assert.equal(i18n.detect('', {language: 'eo'}), 'en', '未识别的浏览器语言回退英文');
  assert.equal(i18n.detect('', {languages: ['pt-BR', 'en']}), 'pt', '优先用浏览器语言列表首项');
  assert.equal(i18n.detect('', null), 'en', '没有 navigator 时回退英文');
  assert.equal(i18n.detect('', {language: ''}), 'en', '空浏览器语言回退英文');
  assert.equal(i18n.detect('', {language: null}), 'en', 'null 浏览器语言回退英文');
  const saved = {getItem: (key) => (key === i18n.STORAGE_KEY ? 'fr' : null)};
  globalThis.localStorage = saved;
  try {
    assert.equal(i18n.detect('', {language: 'zh-CN'}), 'fr', '已存语言优先于浏览器语言');
    assert.equal(i18n.detect('?lang=ru', {language: 'zh-CN'}), 'ru', '地址参数优先于已存语言');
  } finally {
    delete globalThis.localStorage;
  }
  assert.equal(i18n.normalize('EN-gb'), 'en');
  assert.equal(i18n.normalize('es-419'), 'es');
  assert.equal(i18n.normalize('fr'), 'fr');
  assert.equal(i18n.normalize('de-DE'), 'de');
  assert.equal(i18n.normalize('pt-BR'), 'pt');
  assert.equal(i18n.normalize('it-IT'), 'it');
  assert.equal(i18n.normalize('ru-BY'), 'ru');
  assert.equal(i18n.normalize('ja'), 'en');
  assert.equal(i18n.normalize(''), null);
  assert.equal(i18n.normalize(null), null);
});

test('htmlLang 中文为 zh-CN，其余语言为语言代码', () => {
  assert.equal(i18n.htmlLang('zh'), 'zh-CN');
  for (const code of SUPPORTED.filter((lang) => lang !== 'zh')) assert.equal(i18n.htmlLang(code), code);
});

test('切换语言只改当前语言状态，未知语言回退英文', () => {
  const before = i18n.lang();
  assert.equal(before, 'en', '非浏览器环境默认英文');
  assert.equal(i18n.setLang('en', {persist: false}), 'en');
  assert.equal(i18n.lang(), 'en');
  assert.equal(i18n.t('form.generate'), 'Generate pace sheet');
  assert.equal(i18n.setLang('fr', {persist: false}), 'fr');
  assert.equal(i18n.lang(), 'fr');
  assert.equal(i18n.t('form.generate'), i18n.MESSAGES.fr['form.generate']);
  assert.equal(i18n.setLang('eo', {persist: false}), 'en', '未知语言回退到英文');
  assert.equal(i18n.setLang('zh', {persist: false}), 'zh');
  assert.equal(i18n.setLang(before, {persist: false}), before);
  assert.equal(i18n.lang(), before);
});

test('非中文词典不含汉字，白名单仅 brand.tag、advanced.titleAlt 与 lang.zh', () => {
  // brand.tag / advanced.titleAlt 在非中文界面下被 CSS 隐藏；lang.zh 是下拉里的中文语言名。
  const ALLOWED_HAN = new Set(['brand.tag', 'advanced.titleAlt', 'lang.zh']);
  for (const lang of SUPPORTED.filter((code) => code !== 'zh')) {
    for (const [key, value] of Object.entries(i18n.MESSAGES[lang])) {
      if (ALLOWED_HAN.has(key)) continue;
      assert.ok(!/[\u3400-\u9fa5]/.test(value), `${lang} ${key} 残留中文：${value}`);
    }
    assert.match(i18n.MESSAGES[lang]['brand.tag'], /[\u3400-\u9fa5]/);
    assert.match(i18n.MESSAGES[lang]['advanced.titleAlt'], /[\u3400-\u9fa5]/);
  }
  assert.match(i18n.MESSAGES.en['detail.independent'], /Institute of Endurance Science and Technology \(IEST\)/);
});

test('非中文词典不含中文标点，白名单键除外', () => {
  const ALLOWED = new Set(['brand.tag', 'advanced.titleAlt', 'lang.zh']);
  const CJK_PUNCT = /[\u3000\uFF0C\uFF1B\uFF1A\uFF08\uFF09\u3001\uFF01\uFF1F]/;
  for (const lang of SUPPORTED.filter((code) => code !== 'zh')) {
    for (const [key, value] of Object.entries(i18n.MESSAGES[lang])) {
      if (ALLOWED.has(key)) continue;
      assert.ok(!CJK_PUNCT.test(value), `${lang} ${key} 残留中文标点：${JSON.stringify(value)}`);
    }
  }
});

test('非中文词典句间拼接的空格与英文一致', () => {
  // 中文以全角标点收句，非中文靠尾随空格分隔拼接的句子；英文是回退语言，作为空格基准。
  const trailingKeys = (table) => Object.keys(table).filter((key) => /\s$/.test(table[key])).sort();
  const expected = trailingKeys(i18n.MESSAGES.en);
  for (const lang of SUPPORTED.filter((code) => code !== 'zh')) {
    assert.deepEqual(trailingKeys(i18n.MESSAGES[lang]), expected, `${lang} 尾随空格键集`);
  }
});

test('非中文界面隐藏中文副标签，右上角用八语言下拉选择', () => {
  const css = read('style.css');
  assert.match(css, /html:not\(\[lang="zh-CN"\]\) \.brand-en,html:not\(\[lang="zh-CN"\]\) \.summary-cn\{display:none\}/);
  assert.ok(!css.includes('.lang-switch'), '旧的 .lang-switch 样式应删除');
  assert.match(css, /#lang-select\{/);
  assert.match(css, /#lang-select\{[^}]*min-height:3[2-9]px/);
  assert.ok(!html.includes('data-lang-button'), '旧语言按钮应移除');
  assert.ok(html.includes('frontend-v37'), '资源版本号应升级');
  assert.ok(read('service-worker.js').includes('trail-pacer-static-v37'));
  const select = /<select id="lang-select"[\s\S]*?<\/select>/.exec(html);
  assert.ok(select, '缺少语言下拉');
  assert.match(select[0], /data-i18n-aria="lang\.group"/);
  const options = [...select[0].matchAll(/<option value="([a-z]{2})" data-i18n="lang\.([a-z]{2})"( selected)?>/g)];
  assert.deepEqual(options.map((match) => match[1]), SUPPORTED);
  assert.deepEqual(options.map((match) => match[2]), SUPPORTED);
  const selected = options.filter((match) => match[3]);
  assert.equal(selected.length, 1, '默认选中一种语言');
  assert.equal(selected[0][1], 'zh');
  assert.equal(i18n.MESSAGES.en['lang.zh'], '中文');
  assert.equal(i18n.MESSAGES.zh['lang.zh'], '中文');
});
