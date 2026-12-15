import { parseSvp } from './svp.js';
import { CL } from './clusters.js';

const utf8 = new TextEncoder();
const decode = (bytes, label='utf-8') => new TextDecoder(label,{fatal:true}).decode(bytes);
const json = obj => utf8.encode(JSON.stringify(obj));
const limit = 32 * 1024 * 1024;
const skip = /^(?:br|breath|sil|pau|sp|cl\b|\.br|\.sil)$/i;
const note = (at,len,pitch,old,set) => ({at:+at,len:+len,pitch:+pitch,old:String(old ?? '').trim(),set});
const track = (name,notes) => ({name,notes:notes.filter(n=>!skip.test(n.old)).sort((a,b)=>a.at-b.at)});

// 标准 Zstd 原始块，不依赖客户端的 WASM 或系统压缩库。
export function zframe(data){
  const out = new Uint8Array(9+3*Math.ceil(data.length/131072)+data.length);
  out.set([40,181,47,253,160]);
  new DataView(out.buffer).setUint32(5,data.length,true);
  let pos=9;
  for(let i=0;i<data.length;i+=131072){
    const chunk=data.subarray(i,i+131072), h=chunk.length*8+Number(i+chunk.length===data.length);
    out.set([h,h>>8,h>>16],pos); out.set(chunk,pos+3); pos+=chunk.length+3;
  }
  return out;
}
function base64(bytes){
  let s='';
  for(let i=0;i<bytes.length;i+=16384) s+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(s);
}
async function unpack(data){
  const {Decompress}=await import('fzstd');
  const parts=[]; let size=0;
  const decoder=new Decompress(chunk=>{
    if((size+=chunk.length)>limit) throw Error('ACE > 32 MiB');
    parts.push(chunk.slice());
  });
  decoder.push(data,true);
  const out=new Uint8Array(size); let i=0;
  for(const part of parts){out.set(part,i); i+=part.length;}
  return out;
}
async function ace(bytes){
  let obj,write;
  if(decode(bytes.slice(0,5))==='ACEP2'){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
    const pos=Number(view.getBigUint64(8,true)), size=Number(view.getBigUint64(16,true));
    if(bytes[5]!==1 || pos<51 || pos+size!==bytes.length || view.getBigUint64(24,true)>BigInt(limit)) throw Error('ACEP2 header');
    const {Encoder,Decoder}=await import('cbor-x');
    obj=new Decoder({mapsAsObjects:true}).decode(await unpack(bytes.subarray(pos)));
    write=()=>{
      const raw=new Encoder({useRecords:false,mapsAsObjects:true,tagUint8Array:false}).encode(obj);
      const data=zframe(raw), out=new Uint8Array(pos+data.length);
      out.set(bytes.subarray(0,pos)); out.set(data,pos);
      const dv=new DataView(out.buffer);
      dv.setBigUint64(16,BigInt(data.length),true); dv.setBigUint64(24,BigInt(raw.length),true);
      const hash=35+dv.getUint16(32,true);
      if(hash+16>pos) throw Error('ACEP2 metadata');
      out.fill(0,hash,hash+16);
      return out;
    };
  }else{
    const wrapper=JSON.parse(decode(bytes));
    if(typeof wrapper.content==='string'){
      if(wrapper.version<1000 || (wrapper.compressMethod && wrapper.compressMethod!=='zstd')) throw Error('ACE: encrypted/unsupported');
      obj=JSON.parse(decode(await unpack(Uint8Array.from(atob(wrapper.content),c=>c.charCodeAt(0)))));
      write=()=>json({...wrapper,content:base64(zframe(json(obj)))});
    }else{ obj=wrapper; write=()=>json(obj); }
  }
  const tracks=obj.tracks.map((tr,i)=>track(tr.name || `ACE ${i+1}`,(tr.patterns||[]).flatMap(p=>{
    const from=+p.clipPos||0,to=p.clipDur>0?from+p.clipDur:Infinity;
    return (p.notes||[]).filter(n=>n.pos<to && n.pos+n.dur>from).map(n=>{
      const start=Math.max(from,n.pos);
      return note((+p.pos||0)+start,Math.min(n.pos+n.dur,to)-start,n.pitch,n.lyric,v=>{
        if(v===n.lyric) return;
        n.lyric=v; delete n.syllable; delete n.pronunciation;
      });
    });
  })));
  return {tracks,write};
}
function svp(text){
  const obj=parseSvp(text), blickPerTick=705600000/480;
  const lib=new Map((obj.library||[]).map(g=>[g.uuid,g]));
  const tracks=obj.tracks.map((tr,i)=>{
    const groups=[[tr.mainGroup,tr.mainRef||{}]];
    for(const ref of tr.groups||[]){
      const g=lib.get(ref.groupID);
      if(g?.notes?.length) groups.push([g,ref]);
    }
    const notes=groups.flatMap(([g,r])=>(g?.notes||[]).map((n,idx)=>note(
      (n.onset+(r.blickOffset||0))/blickPerTick,n.duration/blickPerTick,n.pitch+(r.pitchOffset||0),n.lyrics,v=>{
        // 引用组可能跨轨复用；只给选中的引用创建独立副本。
        let dest=n;
        if(g!==tr.mainGroup){
          if(r.groupID===g.uuid){
            const copy=JSON.parse(JSON.stringify(g)); copy.uuid=crypto.randomUUID();
            obj.library.push(copy); lib.set(copy.uuid,copy); r.groupID=copy.uuid;
          }
          dest=lib.get(r.groupID).notes[idx];
        }
        if(dest.lyrics!==v){ dest.lyrics=v; dest.phonemes=''; }
      })));
    return track(tr.name || `SV ${i+1}`,notes);
  });
  return {tracks,write:()=>utf8.encode(JSON.stringify(obj)+(text.endsWith('\0')?'\0':''))};
}
function ust(bytes){
  let text,converted=false;
  try{ text=decode(bytes); }catch{ text=decode(bytes,'shift_jis'); converted=true; }
  const nl=text.includes('\r\n')?'\r\n':'\n';
  const blocks=text.split(/(?=^\[#)/m),notes=[];
  let at=0;
  blocks.forEach((block,i)=>{
    if(!/^\[#\d+\]/.test(block)) return;
    const field=name=>block.match(new RegExp('^'+name+'=(.*)$','mi'))?.[1].trim();
    const len=Number(field('Length')), lyric=field('Lyric');
    if(!Number.isFinite(len)||lyric===undefined) throw Error('UST: Length/Lyric');
    if(!/^R$/i.test(lyric)) notes.push(note(at,len,field('NoteNum'),lyric,v=>{
      blocks[i]=blocks[i].replace(/^Lyric=.*$/mi,()=>`Lyric=${v}`);
    }));
    at+=len;
  });
  return {tracks:[track('UTAU',notes)],converted,write:()=>{
    let out=blocks.join('');
    if(/^Charset=/mi.test(out)) out=out.replace(/^Charset=.*$/mi,'Charset=UTF-8');
    else out=out.replace(/^\[#SETTING\]/m,'[#SETTING]'+nl+'Charset=UTF-8');
    return utf8.encode(out);
  }};
}
async function vsqx(text){
  const doc=new DOMParser().parseFromString(text,'application/xml');
  const all=(root,name)=>Array.from(root.getElementsByTagNameNS('*',name));
  const child=(root,...names)=>Array.from(root.children).find(e=>names.includes(e.localName));
  const val=(root,...names)=>child(root,...names)?.textContent;
  if(!/^vsq[34]$/.test(doc.documentElement.localName)||doc.doctype) throw Error('VSQX 3/4');
  const scale=480/Number(all(doc,'resolution')[0]?.textContent||480);
  const [{pinyin},{default:phones}]=await Promise.all([import('pinyin-pro'),import('./vocaloid-zh.json')]);
  const tracks=all(doc,'vsTrack').map((tr,i)=>track(val(tr,'name','trackName')||`VSQ ${i+1}`,
    [...all(tr,'vsPart'),...all(tr,'musicalPart')].flatMap(part=>all(part,'note').map(n=>{
      const y=child(n,'y','lyric'),ph=child(n,'p','phnms');
      return note((Number(val(part,'t','posTick')||0)+Number(val(n,'t','posTick')))*scale,
        Number(val(n,'dur','durTick'))*scale,val(n,'n','noteNum'),y?.textContent,v=>{
          if(!y||!ph) throw Error('VSQX: lyric/phonemes');
          const py=pinyin(v,{toneType:'none',v:true}).toLowerCase();
          const phone=v==='-'?'-':phones[py];
          if(typeof phone!=='string') throw Error(`VSQX: ${v} → ${py} ?`);
          y.textContent=v; ph.textContent=phone;ph.removeAttribute('lock');ph.removeAttribute('lockPhonemes');
        });
    }))));
  return {tracks,write:()=>utf8.encode('<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(doc.documentElement))};
}
export async function readVocal(bytes,ext){
  if(bytes.length>limit) throw Error('> 32 MiB');
  const file=ext==='svp'?svp(decode(bytes)):ext==='ust'?ust(bytes):ext==='vsqx'?await vsqx(decode(bytes)):await ace(bytes);
  file.tracks=file.tracks.filter(t=>t.notes.length);
  if(!file.tracks.length) throw Error('No vocal notes');
  return file;
}
export function lyricLines(text){
  return text.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!/^([\[【].*[\]】]|《.*》)$/.test(s))
    .map(s=>CL(s.replace(/[\p{P}\s□]+/gu,''))).filter(a=>a.length);
}
