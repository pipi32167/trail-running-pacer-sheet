'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const timing=require('../web/pace-time.js');

test('arrival clock includes race start and next-day rollover',()=>{
 // 语言参数显式传 zh：不传时跟随 i18n 默认语言，已经改为英文。
 assert.equal(timing.clock('06:00',43200,'zh'),'18:00');
 assert.equal(timing.clock('23:30',43200,'zh'),'次日 11:30');
 assert.equal(timing.clock('00:00',172800,'zh'),'+2天 00:00');
});
test('clock and elapsed use the same minute boundary',()=>{
 assert.equal(timing.clock('06:00',3600-1e-8),'07:00');
 assert.equal(timing.elapsed(3600-1e-8),'01:00');
});
test('bracket text explicitly distinguishes pace and wall clock',()=>{
 const t={arrival_seconds:7200,pace_seconds_per_km:604};
 assert.equal(timing.secondary('pace','06:00',t,1,3,'zh'),'配速 10:04/km');
 assert.equal(timing.secondary('equivalent_pace','06:00',t,1,3,'zh'),'等效配速 10:04/km');
 assert.equal(timing.secondary('arrival_time','06:00',t,1,3,'zh'),'到站 08:00');
 assert.equal(timing.secondary('arrival_time','06:00',t,3,3,'zh'),'完赛 08:00');
 assert.equal(timing.secondary('arrival_time','06:00',{arrival_seconds:0},0,3,'zh'),'发枪 06:00');
});
test('new languages use translated clock and bracket labels without Han characters',()=>{
 const t={arrival_seconds:7200,pace_seconds_per_km:604};
 assert.equal(timing.clock('23:30',43200,'es'),'Día siguiente 11:30');
 assert.equal(timing.clock('00:00',172800,'es'),'+2 días 00:00');
 assert.equal(timing.secondary('arrival_time','06:00',t,1,3,'es'),'Llegada 08:00');
 assert.equal(timing.secondary('equivalent_pace','06:00',t,1,3,'de'),'Äquivalenz-Pace 10:04/km');
 assert.ok(!/[\u3400-\u9fa5]/.test(timing.clock('23:30',43200,'de')+timing.secondary('pace','06:00',t,1,3,'ru')));
});
test('station rest does not shift the arrival clock to departure',()=>{
 const t={arrival_seconds:7200,departure_seconds:7500,pace_seconds_per_km:600};
 assert.equal(timing.secondary('arrival_time','06:00',t,1,3,'zh'),'到站 08:00');
 assert.equal(timing.elapsed(t.departure_seconds),'02:05');
 assert.equal(timing.elapsed(t.arrival_seconds),'02:00');
});

test('完赛时间只按数字输入，冒号自动补，不依赖键盘冒号键',()=>{
 const t=require('../web/pace-time.js');
 assert.equal(t.maskDuration('1200'),'12:00');
 assert.equal(t.maskDuration('12'),'12');
 assert.equal(t.maskDuration('130'),'13:0');
 assert.equal(t.maskDuration('845'),'8:45');
 assert.equal(t.maskDuration('12:00'),'12:00');
 assert.equal(t.maskDuration(''),'');
 assert.equal(t.maskDuration('ab1cd2'),'12');
 assert.equal(t.maskDuration('123456'),'12:34');
 assert.equal(t.maskDuration('3000'),'30:00');
 assert.equal(t.maskDuration('120'),'12:0');
 assert.equal(t.maskDuration('845'),'8:45');
 assert.equal(t.maskDuration('12:0'),'12:0');
});
test('失焦补零成 HH:MM，非法输入返回空串',()=>{
 const t=require('../web/pace-time.js');
 assert.equal(t.normalizeDuration('9'),'09:00');
 assert.equal(t.normalizeDuration('845'),'08:45');
 assert.equal(t.normalizeDuration('123'),'01:23');
 assert.equal(t.normalizeDuration('1230'),'12:30');
 assert.equal(t.normalizeDuration('3000'),'30:00');
 assert.equal(t.normalizeDuration('12:00'),'12:00');
 assert.equal(t.normalizeDuration(''),'');
 assert.equal(t.normalizeDuration('abc'),'');
});

test('目标完赛时间按距离与爬升估算，圆整到最近的半小时',()=>{
 const t=require('../web/pace-time.js');
 // 平路 6 分钟/km，每 100 m 爬升 10 分钟，结果按 1800 秒四舍五入，最低 1800 秒。
 assert.equal(t.estimateTarget(55310,1906),30600);
 assert.equal(t.elapsed(t.estimateTarget(55310,1906)),'08:30');
 assert.equal(t.estimateTarget(1963,30),1800);
 assert.equal(t.estimateTarget(0,0),1800);
 assert.equal(t.estimateTarget(-5,-10),1800,'负数按 0 处理');
 assert.equal(t.estimateTarget(undefined,null),1800,'非数字按 0 处理');
});

test('目标档位围绕中心值等间隔展开，只保留正数并去重',()=>{
 const t=require('../web/pace-time.js');
 const wide=t.targetChoices(31200,30);
 assert.equal(wide.length,9);
 assert.equal(wide[0],24000);
 assert.equal(wide[wide.length-1],38400);
 // 中心 15 分钟、间隔 30 分钟时 i=-4..4 只有 i>=0 为正。
 assert.deepEqual(t.targetChoices(900,30),[900,2700,4500,6300,8100]);
 assert.deepEqual(t.targetChoices(900,30,1),[900,2700]);
});
