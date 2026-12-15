import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readVocal, lyricLines, zframe } from '../src/core/vocal.js';
import { alignSong, fitNotes, checkPlan } from '../src/vocalAlign.js';
import { aiCfg, vocalReady } from '../src/ai.js';
import { Encoder } from 'cbor-x';
const enc=s=>new TextEncoder().encode(s);
const json=o=>enc(JSON.stringify(o));
const round=async(bytes,ext)=>{
  const src=await readVocal(bytes,ext);
  const notes=src.tracks[0].notes;
  assert.equal(notes.length,3);
  notes.forEach((n,i)=>n.set(['春','-','雨'][i]));
  const out=src.write();
  const back=await readVocal(out,ext);
  assert.deepEqual(back.tracks[0].notes.map(n=>n.old),['春','-','雨']);
  assert.deepEqual(back.tracks[0].notes.map(n=>n.at),notes.map(n=>n.at));
  return back;
};
const notes=[0,1,2].map(i=>({pitch:60+i,onset:i*705600000,duration:705600000,lyrics:'la'}));
test('SVP 引用组副本与未选轨隔离',async()=>{
  const tr={mainGroup:{notes:[]},groups:[{groupID:'a',blickOffset:705600000}]};
  const out=await round(json({library:[{uuid:'a',notes}],tracks:[tr,tr]}),'svp');
  assert.equal(out.tracks[0].notes[0].at,480);assert.equal(out.tracks[1].notes[0].old,'la');
});
test('UST 保持休止和调教参数',async()=>{
  const raw='[#SETTING]\r\n'+['a','R','a','a'].map((l,i)=>`[#000${i}]\r\nLength=480\r\nLyric=${l}\r\nNoteNum=60\r\nPitches=1,2\r\n`).join('')+'[#TRACKEND]\r\n';
  const back=await round(enc(raw),'ust');assert.equal(back.tracks[0].notes[1].at,960);assert.match(new TextDecoder().decode(back.write()),/Lyric=R\r\nNoteNum=60\r\nPitches=1,2/);
});
const ace={tracks:[{patterns:[{pos:0,notes:[0,1,2].map(i=>({pitch:62,lyric:'a',pos:480*i,dur:480}))}]}]};
test('ACEP JSON 及 Zstd 容器',async()=>{
  await round(json(ace),'ace');
  await round(json({version:1000,compressMethod:'zstd',content:Buffer.from(zframe(json(ace))).toString('base64')}),'acep');
});
test('ACEP2 二进制容器多块写回',async()=>{
  const raw=new Encoder({useRecords:false,mapsAsObjects:true}).encode({...ace,extra:'a'.repeat(140000)});
  const frame=zframe(raw),buf=new Uint8Array(192+frame.length),view=new DataView(buf.buffer);
  buf.set(enc('ACEP2'));buf[5]=1;view.setBigUint64(8,192n,true);view.setBigUint64(16,BigInt(frame.length),true);view.setBigUint64(24,BigInt(raw.length),true);view.setUint16(32,138,true);buf[172]=1;buf.set(frame,192);
  await round(buf,'acep');
});
test('强制 API 配置，模型确定逐音转音和句界',async()=>{
  const lyrics=lyricLines('《标题》\n[主歌]\n春，雨！'), ns=(await readVocal(json(ace),'ace')).tracks[0].notes;
  const sig=new AbortController().signal;
  let calls=0;
  globalThis.fetch=async()=>{calls++;return Response.json({choices:[{message:{content:JSON.stringify({holds:[2],lines:[1,2],sections:[1]})}}]});};
  Object.assign(aiCfg,{agreed:true,model:'fake',baseUrl:'https://example.invalid',apiKey:' '});
  assert.equal(vocalReady(),false);await assert.rejects(alignSong(ns,lyrics,sig));assert.equal(calls,0);
  aiCfg.apiKey='test';const plan=await alignSong(ns,lyrics,sig);assert.equal(calls,1);
  const rows=fitNotes(ns,lyrics.flat(),plan);assert.deepEqual(rows.map(r=>r.value),['春','-','雨']);assert.ok(rows[2].start);
  for(const holds of [[1],[2,2],[4],[]]) assert.throws(()=>checkPlan({...plan,holds},3,2));
  assert.throws(()=>checkPlan({...plan,lines:[2]},3,2));
});

test('连续拖腔归在一个句尾，休止后强制起字，后句不随编辑移动',async()=>{
  const {solvePhrases,phraseRows}=await import('../src/core/phraseFit.js');
  const ns=[60,60,60,62,63,62,64,65].map((pitch,i)=>({pitch,len:240,at:i*240+(i>=6?480:0),old:'la'}));
  const text='春风里\n\n等你', lines=lyricLines(text);
  const plan=solvePhrases(ns,lines,text,{holds:[7],sections:[1]});
  assert.deepEqual(plan.holds,[4,5,6]);assert.deepEqual(plan.anchors,[1,7]);assert.deepEqual(plan.sections,[1,4]);
  plan.holds.pop();const result=phraseRows(ns,lines.flat(),plan);
  assert.equal(result[0].delta,-1);assert.equal(result[1].rows.map(r=>r.value).join(''),'等你');
});
test('同样的歌词在两遍旋律中可有不同转音，模型可修正落字',async()=>{
  const {solvePhrases}=await import('../src/core/phraseFit.js');
  const ns=[60,61,60,61,62].map((pitch,i)=>({pitch,len:240,at:240*i+(i>=2?480:0),old:'la'}));
  const text='回家\n回家',lyrics=lyricLines(text);
  const plan=solvePhrases(ns,lyrics,text,{holds:[5],sections:[1]});assert.deepEqual(plan.holds,[5]);
  const revised=solvePhrases(ns,lyrics,text,{holds:[4],anchors:[[4,5]],sections:[1]});assert.deepEqual(revised.holds,[4]);
});
