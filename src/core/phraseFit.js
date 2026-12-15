import { lyricLines } from './vocal.js';
import { t } from '../i18n/index.js';

// 对外序号从 1 起；原稿换行是句界，空行或标题是段界，标点和词格分组是弱边界。
export function structure(lyrics,layout){
  const lines=[],sections=[1],groups=new Set();
  let pos=1, paragraph=false;
  for(const row of lyrics){ lines.push(pos); pos+=row.length; }
  let cursor=1;
  for(const raw of layout.split(/\r?\n/)){
    const row=lyricLines(raw)[0];
    if(!row){ paragraph=true; continue; }
    if(paragraph && cursor>1 && lines.includes(cursor)) sections.push(cursor);
    paragraph=false;
    let offset=0;
    for(const part of raw.split(/[\s，。！？、；：,.!?;:]+/u)){
      offset+=lyricLines(part)[0]?.length??0;
      if(offset>0 && offset<row.length) groups.add(cursor+offset);
    }
    cursor+=row.length;
  }
  return {lines,sections,groups:[...groups]};
}

export const gapAt=(notes,k)=>k ? notes[k].at-notes[k-1].at-notes[k-1].len : 0;
export const canHold=(notes,k)=>k>0 && gapAt(notes,k)<120;
const marker=n=>/^[+\-ー]$/.test(n.old);

// 每个音符只允许两个动作：消耗下一个字，或延续当前字。保留两种最优前缀，
// 避免把本应属于下一句的音符贪心地用作前一句的转音。
export function solvePhrases(notes,lyrics,layout,hints){
  const original=structure(lyrics,layout);
  const count=lyrics.flat().length, extra=notes.length-count;
  const lines=lyrics.length>1?original.lines:hints.lines;
  const sections=original.sections.length>1?original.sections:hints.sections.filter(i=>lines.includes(i));
  const starts=new Set(lines), paragraphs=new Set(sections), weak=new Set(original.groups);
  const suggested=new Set(hints.holds);
  const ends=new Set([...starts,...weak,count+1].map(j=>j-1));
  const noteHints=new Map(hints.anchors||[]);
  const tails=new Float64Array(notes.length);
  // 从休止往回找连续的小级进；句尾同一字可拖过多个短音，不能每音都罚一次。
  for(let k=notes.length-1;k>0;k--){
    const stop=k===notes.length-1 || gapAt(notes,k+1)>=120;
    if(stop) tails[k]=1;
    else if(tails[k+1] && Math.abs(notes[k+1].pitch-notes[k].pitch)<=4)
      tails[k]=tails[k+1]*0.88;
  }
  const width=count+1, path=new Uint8Array(width*notes.length*2);
  let prev=new Float64Array(width*2).fill(-Infinity), next=prev.slice();
  prev[0]=0;
  for(let k=0;k<notes.length;k++){
    const n=notes[k], gap=gapAt(notes,k), prior=notes[k-1];
    const step=prior?Math.abs(n.pitch-prior.pitch):0;
    const beat=((n.at%480)+480)%480;
    const rest=gap>=480?14:gap>=240?10:gap>=120?6:gap>=60?2:0;
    const accent=(beat<16 || beat>464)?1.3:0;
    const turn=step>0 && step<=3 ? 1.3 : step>=7 ? -2 : 0;
    const holdScore=(marker(n)?80:0)+(suggested.has(k+1)?3:0)+turn-accent
      +(n.len<=120?1.5:0)-(gap>30?4:0)-(step===0?1:0);
    const boundary=rest+accent+(step>=5?1:0)+(prior?.len>=480?1:0);
    next.fill(-Infinity);
    for(let j=Math.max(1,k+1-extra);j<=Math.min(count,k+1);j++){
      const cell=j*2, idx=k*width*2+cell;
      const from=prev[cell-1]>prev[cell-2]?1:0;
      const strength=paragraphs.has(j)?1.65:starts.has(j)?1.2:weak.has(j)?0.95:0;
      const hint=noteHints.get(j)===k+1?4:0;
      next[cell]=prev[cell-2+from]+strength*boundary+hint;
      path[idx]=from;
      if(canHold(notes,k)){
        const tail=ends.has(j)?tails[k]:0;
        const penalty=marker(n)?0:tail ? -1.4 : 1.2;
        const chain=prev[cell+1]-penalty>prev[cell]?1:0;
        next[cell+1]=prev[cell+chain]+holdScore-chain*penalty+tail*5;
        path[idx+1]=chain;
      }
    }
    [prev,next]=[next,prev];
  }
  let j=count,hold=prev[2*j+1]>prev[2*j]?1:0;
  if(!Number.isFinite(prev[2*j+hold])) throw Error(t('pourGapError'));
  const holds=[],anchors=[];
  for(let k=notes.length-1;k>=0;k--){
    const before=path[k*width*2+2*j+hold];
    if(hold) holds.push(k+1);
    else {if(starts.has(j)) anchors.push(k+1); j--;}
    hold=before;
  }
  holds.reverse(); anchors.reverse();
  const strong=new Set(anchors);
  const warnings=notes.flatMap((n,k)=>((gapAt(notes,k)>=480&&!strong.has(k+1)) || (marker(n)&&!holds.includes(k+1)))?[k+1]:[]);
  return {holds,lines,sections,anchors,warnings};
}

export function phraseRows(notes,chars,plan){
  const holds=new Set(plan.holds),sections=new Set(plan.sections);
  let sectionNo=0;
  return plan.anchors.map((start,i)=>{
    const end=plan.anchors[i+1]??notes.length+1;
    const from=plan.lines[i], to=plan.lines[i+1]??chars.length+1;
    const section=sections.has(from);
    if(section) sectionNo++;
    let cursor=from-1;
    const rows=[];
    for(let index=start;index<end;index++){
      const n=notes[index-1],hold=holds.has(index);
      const value=hold?'-':cursor<to-1?chars[cursor++] : '';
      rows.push({index,value,hold,sectionNo,section:section&&index===start,start:index===start,
        locked:index===start||!canHold(notes,index-1),gap:Math.round(gapAt(notes,index-1)),pitch:n.pitch,old:n.old});
    }
    const delta=rows.filter(r=>r.hold).length-((end-start)-(to-from));
    return {rows,delta,sectionNo,section,start,end:end-1,text:chars.slice(from-1,to-1).join(''),
      warning:plan.warnings?.some(n=>n>=start&&n<end)};
  });
}
