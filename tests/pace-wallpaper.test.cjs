'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const wallpaper=require('../web/pace-wallpaper.js');
const source='<svg xmlns="http://www.w3.org/2000/svg" width="2062" height="1150" viewBox="0 0 2062 1150"><rect width="2062" height="1150" fill="white"/><text x="10" y="30">原版 &amp; 全部五档</text></svg>';
test('保留原版图形和全部方案，不重新绘制表格',()=>{
 const svg=wallpaper.render(source);
 assert.ok(svg.includes(source));
 assert.ok(!svg.includes('data-station='));
 assert.match(svg,/width="1179" height="2556"/);
});
test('等比旋转并完整放入留白区，所有机型无裁切',()=>{
 for(const device of Object.keys(wallpaper.DEVICES)){
  const l=wallpaper.layout(source,{device});
  assert.equal(l.source.width,2062); assert.equal(l.source.height,1150);
  assert.ok(l.image.x>=l.band.left-0.001);
  assert.ok(l.image.y>=l.band.top-0.001);
  assert.ok(l.image.x+l.image.width<=l.band.right+0.001);
  assert.ok(l.image.y+l.image.height<=l.band.bottom+0.001);
  assert.ok(Math.abs(l.image.width/l.image.height-1150/2062)<1e-10);
  assert.ok(l.band.top>=l.height*.26);
  assert.ok(l.band.bottom<=l.height*.96);
 }
});
test('自定义尺寸与留白有效，横版原图也能保留方向',()=>{
 const l=wallpaper.layout(source,{device:'custom',width:1080,height:2400,top:40,bottom:20,rotation:0});
 assert.equal(l.width,1080); assert.equal(l.band.top,960); assert.equal(l.band.bottom,1920);
 assert.equal(l.rotation,0); assert.ok(Math.abs(l.image.width/l.image.height-2062/1150)<1e-10);
 assert.match(wallpaper.render(source,{rotation:0}),/rotate\(0\)/);
});
test('非法留白与尺寸返回明确错误，不静默缩放',()=>{
 for(const options of [{device:'custom',width:0,height:2400},{top:90,bottom:20},{top:''}]){
  assert.throws(()=>wallpaper.layout(source,options));
 }
 assert.throws(()=>wallpaper.render(''));
});
test('不支持的机型回落到默认值，锁屏叠层不进入下载',()=>{
 const l=wallpaper.layout(source,{device:'unknown'});
 assert.equal(l.width,1179);
 assert.ok(wallpaper.maskOverlay(l).includes('09:24'));
 assert.ok(!wallpaper.render(source).includes('09:24'));
});
test('背景只影响留白，原图白底与图形保持原样',()=>{
 assert.ok(wallpaper.render(source,{theme:'light'}).includes(source));
 assert.ok(wallpaper.render(source,{theme:'dark'}).includes(source));
});
const lightTable='<svg xmlns="http://www.w3.org/2000/svg" width="1378" height="827"><rect width="1378" height="100%" fill="#ffffff"/></svg>';
const darkTable='<svg xmlns="http://www.w3.org/2000/svg" width="1378" height="827"><rect width="1378" height="100%" fill="#14120f"/></svg>';
test('壁纸底色始终与表格底色拉开差距，留白看得见',()=>{
  assert.equal(wallpaper.layout(lightTable,{theme:'dark'}).background,'#14120f');
  assert.equal(wallpaper.layout(darkTable,{theme:'dark'}).background,'#080706');
  assert.equal(wallpaper.layout(darkTable,{theme:'light'}).background,'#efe9dc');
  assert.equal(wallpaper.layout(lightTable,{theme:'light'}).background,'#fbf7ef');
  assert.notEqual(wallpaper.layout(darkTable,{theme:'dark'}).background,wallpaper.layout(darkTable).paper);
});
test('壁纸底色写进导出 SVG，叠层按背景明暗换色',()=>{
  assert.ok(wallpaper.render(darkTable,{theme:'dark'}).includes('fill="#080706"'));
  assert.ok(wallpaper.render(darkTable,{theme:'light'}).includes('fill="#efe9dc"'));
  const darkMask=wallpaper.maskOverlay(wallpaper.layout(lightTable,{theme:'dark'}));
  const lightMask=wallpaper.maskOverlay(wallpaper.layout(darkTable,{theme:'light'}));
  assert.ok(darkMask.includes('#ffffff'));
  assert.ok(lightMask.includes('#2b2721'));
});

test('每套壁纸风格都有独立底色，且与表格底色拉开差距',()=>{
  const keys=Object.keys(wallpaper.THEMES);
  assert.ok(keys.length>=8,`只有 ${keys.length} 套风格`);
  const seen=new Set();
  for(const key of keys){
    const light=wallpaper.layout(lightTable,{theme:key});
    const dark=wallpaper.layout(darkTable,{theme:key});
    assert.ok(/^#[0-9a-f]{6}$/.test(light.background),`${key} 底色格式`);
    assert.ok(!seen.has(light.background),`${key} 底色与其他风格重复`);
    seen.add(light.background);
    assert.notEqual(light.background,light.paper,`${key} 底色与白表同色`);
    assert.notEqual(dark.background,dark.paper,`${key} 底色与深表同色`);
    assert.equal(light.palette.stops.length,2,`${key} 缺少渐变`);
    assert.ok(wallpaper.luminance(dark.background)<=wallpaper.luminance(light.background)+.02,`${key} 深表底色不应更亮`);
  }
});
test('壁纸标题与锁屏日期按新语言输出，且不含汉字',()=>{
 const svg=wallpaper.render(lightTable,{theme:'light',lang:'es'});
 assert.ok(svg.includes('tabla de ritmo'));
 assert.ok(!/[\u3400-\u9fa5]/.test(svg),'西班牙语壁纸不应残留汉字');
 const mask=wallpaper.maskOverlay(wallpaper.layout(lightTable,{theme:'light'}),'es');
 assert.ok(mask.includes('Viernes 13 de noviembre'));
 assert.ok(!/[\u3400-\u9fa5]/.test(mask),'西班牙语锁屏叠层不应残留汉字');
});
test('渐变、颗粒、暗角写进导出，未知风格回退到深色',()=>{
  const svg=wallpaper.render(lightTable,{theme:'moss'});
  assert.ok(svg.includes('linearGradient id="wbg-moss"'));
  assert.ok(svg.includes('feTurbulence'));
  assert.ok(svg.includes('wvig-moss'));
  assert.ok(svg.includes('filter="url(#wlift-moss)"'));
  assert.ok(svg.includes(lightTable));
  assert.equal(wallpaper.layout(lightTable,{theme:'nope'}).theme,'dark');
});
