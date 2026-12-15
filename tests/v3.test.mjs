import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { state, ui, reflowSections, resetProjectSession, newLine } from '../src/core/state.js';
import { buildLrc } from '../src/core/lrc.js';
import { parseTxt, lyrTxt } from '../src/core/txt.js';
import { serializeTrack, serializeMidiFile, parseMidiFile, lyricMidi } from '../src/core/midi.js';
import { flushSave, save, load } from '../src/core/persist.js';
import { install } from '../src/i18n/index.js';
import { close } from '../src/ui/confirm.js';

const db = new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}});
globalThis.document = {querySelector:()=>({classList:{add(){},remove(){}}})};
install({zh:JSON.parse(readFileSync(new URL('../public/i18n/zh.json',import.meta.url)))});
const { aiChat, aiCfg, aiTest, aiUi, aiStop, aiRunAll, aiPendingLines } = await import('../src/ai.js');
const project = (t='',n=2) => { state.sections=[{name:'Verse',lines:[{...newLine([n]),t}]}]; return state.sections[0].lines[0]; };
const midi = tracks => parseMidiFile(serializeMidiFile({format:tracks.length>1?1:0,ntrks:tracks.length,division:480},tracks.map(notes=>serializeTrack([
  ...notes.map(([tick,pitch])=>({tick,kind:'channel',status:144,data:[pitch,90]})),
  {tick:960,kind:'meta',metaType:47,data:[]}
]))).buffer);
const lyrics = bytes => parseMidiFile(bytes.buffer).tracks.map(tr=>tr.events.filter(e=>e.metaType===5).map(e=>[e.tick,Buffer.from(e.data).toString()]));
test('无标记 MIDI 写入歌词',()=>{
  assert.deepEqual(lyrics(lyricMidi(midi([[[0,60],[480,62]]]),['春','天'])),[[[0,'春'],[480,'天']]]);
});
test('跨轨交错与同 tick 顺序',()=>{
  assert.deepEqual(lyrics(lyricMidi(midi([[[0,60],[480,62],[600,24]],[[240,65],[480,66]]]),[...'春夏秋冬'])),[[[0,'春'],[480,'秋']],[[240,'夏'],[480,'冬']]]);
});
test('换工程清空时间轴',()=>{ ui.timing={times:[0,1]}; resetProjectSession(); assert.equal(ui.timing,null); });
test('LRC 整分钟进位和溢出',()=>{
  project('秋雨'); assert.match(buildLrc([59.999,61]).text,/01:00\.00/);
  project('秋雨夜'); assert.deepEqual(buildLrc([0,1]),{error:'overflow',at:[1,1,1]});
});
test('拗音和半角浊点按格重排',()=>{
  project('きゃく'); assert.equal(reflowSections(state.sections).moved,0);
  project('秋雨ﾃﾞｨ'); assert.deepEqual(reflowSections(state.sections).sections[0].lines[1].g,[1]);
});
test('数字和标题歌词往返，裸数字仍可导入词格',()=>{
  for(const s of ['520','2026','副歌']){
    project(s,s.length); assert.equal(parseTxt(lyrTxt()).secs[0].lines[0].t,s);
    assert.equal(parseTxt(s,'lyrics').secs[0].lines[0].t,s);
  }
  assert.deepEqual(parseTxt('4/3').secs[0].lines[0].g,[4,3]);
});
test('超限保存失败且保留上一稿',()=>{
  const L=project('旧稿',1000); save(); assert.ok(flushSave()); L.g[0]++; save(); assert.equal(flushSave(),false);
  assert.ok(load()); assert.deepEqual(state.sections[0].lines[0].g,[1000]);
});
const reply = content => Response.json({choices:[{message:{content}}]});
Object.assign(aiCfg,{agreed:true,baseUrl:'https://example.invalid',model:' test ',apiKey:' dummy '});
test('完整 URL 不重复拼接，保留查询参数，兼容分块文本',async()=>{
  for(const path of ['', '/v1/', '/v1/chat/completions/']){
    aiCfg.baseUrl='https://example.invalid'+path+'?lang=zh';
    globalThis.fetch=async(url,opts)=>{ assert.equal(url,'https://example.invalid/v1/chat/completions?lang=zh'); assert.equal(JSON.parse(opts.body).model,'test'); return reply([{text:'正'},{text:'常'}]); };
    assert.equal(await aiChat([]),'正常');
  }
});
test('文本错误响应不丢失，整曲调用失败后停止',async()=>{
  project(); state.sections[0].lines.push(newLine([2])); let calls=0;
  globalThis.fetch=async()=>{calls++;return new Response('bad model',{status:400});};
  await aiRunAll('fill'); assert.equal(calls,1); assert.match(aiUi.log[0],/400.*bad model/);
});
test('测试连接可停止，超时可退出',async()=>{
  globalThis.fetch=(_,opts)=>new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(opts.signal.reason)));
  const pending=aiTest(); aiStop(); await pending; assert.equal(aiUi.testing,false); assert.match(aiUi.log[0],/已手动停止/);
  await assert.rejects(aiChat([],{timeout:10}),/超时/);
});
test('句中空格也填词，已填满确认后真正重写',async()=>{
  const L=project(' 春'); assert.equal(aiPendingLines().length,1);
  globalThis.fetch=async()=>reply('{"line":"新春"}'); await aiRunAll('fill'); assert.equal(L.t,'新春');
  globalThis.fetch=async()=>reply('{"line":"秋雨"}'); const pending=aiRunAll('rewrite'); close(true); await pending;
  assert.equal(L.t,'秋雨'); assert.ok(L.alts.includes('新春')); flushSave();
});
test('检查全篇使用 suggestions 格式，忽略无效建议',async()=>{
  const L=project('春雨'); globalThis.fetch=async(_,opts)=>{assert.match(JSON.parse(opts.body).messages[0].content,/suggestions/);return reply('{"suggestions":[null,{"sec":1,"line":1,"text":"秋风"}]}');};
  await aiRunAll('check'); assert.equal(L.t,'秋风'); assert.equal(aiUi.done,aiUi.total); flushSave();
});

test('配置缺失与测试失败都留在设置页',async()=>{
  const {openDialog,closeDialog}=await import('../src/ui/dialogs.js');
  openDialog('settings'); aiUi.shown=false; aiCfg.model='';
  await aiTest(); assert.equal(aiUi.shown,false); assert.ok(aiUi.testResult);
  aiCfg.model='test'; globalThis.fetch=async()=>{throw Error('Failed to fetch')};
  await aiTest(); assert.match(aiUi.testResult,/Failed to fetch/);
  openDialog('help'); assert.equal(ui.dialog,'settings'); closeDialog(); assert.equal(ui.dialog,null);
});
test('客户端走原生请求，不再由 WebView 发出或重复请求',async()=>{
  let calls=0;
  globalThis.window={crypto:globalThis.crypto,__TAURI_INTERNALS__:{},__TAURI__:{core:{invoke:async(cmd,args)=>{
    calls++; assert.equal(cmd,'ai_chat'); assert.equal(args.key,'dummy');
    assert.equal(JSON.parse(args.body).model,'test');
    return {status:200,text:await reply('正常').text()};
  }}}};
  try{ await aiTest(); assert.equal(calls,1); assert.match(aiUi.testResult,/正常/); }
  finally{ delete globalThis.window; }
});

test('默认歌词导出包含第一段第七句、重复段落与最后一句',()=>{
  const line=t=>({...newLine([2]),t});
  state.sections=[{name:'主歌',lines:Array.from({length:7},()=>line('春天'))},{name:'副歌',lines:[line('夏日')]},{name:'副歌',lines:[line('秋夜')]}];
  assert.equal(lyrTxt(),`《${state.title}》\n\n[主歌]\n${'春天\n'.repeat(7)}\n[副歌]\n夏日\n\n[副歌]\n秋夜\n`);
});

test('补空时即使模型改写整句也保留原字，填满后不再请求',async()=>{
  const L=project('春　夜',4); let calls=0;
  globalThis.fetch=async()=>{calls++;return reply('{"line":"秋风落雨"}');};
  await aiRunAll('fill'); assert.equal(L.t,'春风夜雨');
  await aiRunAll('fill'); assert.equal(calls,1); flushSave();
});
test('取消不发请求，按段仅重写所选范围，全篇同时处理已填和空句',async()=>{
  const first=project('原稿'); state.sections.push({name:'副歌',lines:[newLine([2])]});
  aiCfg.scope='sec-1';let calls=0;
  globalThis.fetch=async()=>{calls++;return reply('{"line":"新词"}');};
  const cancel=aiRunAll('rewrite'); close(false); await cancel;assert.equal(calls,0);
  const part=aiRunAll('rewrite');close(true);await part;assert.equal(calls,1);assert.equal(first.t,'原稿');assert.equal(state.sections[1].lines[0].t,'新词');
  aiCfg.scope='all';state.sections[1].lines[0].t='';const all=aiRunAll('rewrite');close(true);await all;assert.equal(calls,3);assert.ok(first.alts.includes('原稿'));assert.equal(first.t,'新词');flushSave();
});

test('分块持续接收超过单次空闲时限，保留跨包汉字，忽略推理内容',async()=>{
  const data=new TextEncoder().encode(': ping\n\ndata: {"choices":[{"delta":{"reasoning_content":"ignored"}}]}\n\ndata: {"choices":[{"delta":{"content":"春雨"}}]}\n\ndata: [DONE]\n\n');
  const cut=data.indexOf(0xe6)+1;
  globalThis.fetch=async(_,options)=>{
    assert.equal(JSON.parse(options.body).stream,true);
    return new Response(new ReadableStream({async start(c){
      options.signal.addEventListener('abort',()=>c.error(Error('timeout')));
      for(const part of [data.slice(0,12),data.slice(12,cut),data.slice(cut)]){
        await new Promise(done=>setTimeout(done,65));c.enqueue(part);
      }
    }}));
  };
  assert.equal(await aiChat([],{timeout:150}),'春雨');
});
test('中断流不写入，非流式开关仍支持普通 JSON',async()=>{
  globalThis.fetch=async()=>new Response('data: {"choices":[{"delta":{"content":"半句"}}]}\n\n');
  await assert.rejects(aiChat([]),/提前断开/);
  aiCfg.stream=false;
  globalThis.fetch=async(_,opts)=>{assert.equal(JSON.parse(opts.body).stream,false);return reply('正常')};
  try{assert.equal(await aiChat([]),'正常')}finally{aiCfg.stream=true}
});
test('原生端传递空闲上限，停止不依赖服务端返回',async()=>{
  const controller=new AbortController(),calls=[];
  globalThis.window={crypto:globalThis.crypto,__TAURI_INTERNALS__:{},__TAURI__:{core:{invoke:async(cmd,args)=>{calls.push([cmd,args.idleMs]);return new Promise(()=>{})}}}};
  try{
    const task=aiChat([],{signal:controller.signal});controller.abort();
    await assert.rejects(task,e=>e.aiAborted===true);
    assert.deepEqual(calls,[['ai_chat',180000],['ai_cancel',undefined]]);
  }finally{delete globalThis.window}
});
