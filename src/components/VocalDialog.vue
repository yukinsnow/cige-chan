<script setup>
import { ref, shallowRef, computed, watch } from 'vue';
import { state, ui } from '../core/state.js';
import { CL, RT } from '../core/clusters.js';
import { readVocal, lyricLines } from '../core/vocal.js';
import { vocalReady, aiUi } from '../ai.js';
import { phraseRows, canHold } from '../core/phraseFit.js';
import { alignSong, checkPlan } from '../vocalAlign.js';
import { downloadBinary, TAURI } from '../platform/save.js';
import { closeDialog } from '../ui/dialogs.js';
import { t } from '../i18n/index.js';
import Select from './Select.vue';

const visible=computed(()=>ui.dialog==='pour');
const ready=computed(vocalReady);
const busy=ref(false), loading=ref(false), message=ref(''), text=ref(''), name=ref(''), ext=ref('');
const track=ref(0), source=shallowRef(null), file=shallowRef(null), plan=ref(null), input=ref(null);
const options=computed(()=>(file.value?.tracks||[]).map((tr,i)=>({v:i,label:`${i+1}. ${tr.name} · ${tr.notes.length} ♪`})));
const notes=computed(()=>file.value?.tracks[track.value]?.notes || []);
const lyrics=computed(()=>lyricLines(text.value));
const chars=computed(()=>lyrics.value.flat());
const phrases=computed(()=>plan.value ? phraseRows(notes.value,chars.value,plan.value) : []);
const balanced=computed(()=>phrases.value.every(p=>p.delta===0));
const rows=computed(()=>phrases.value.flatMap(p=>p.rows));
const needed=computed(()=>notes.value.length-chars.value.length);
const enabled=computed(()=>ready.value && !!file.value && !loading.value && !busy.value && !aiUi.busy && !aiUi.testing && chars.value.length && needed.value>=0);
let ctrl=null, serial=0;
function reset(){ message.value=''; plan.value=null; }
function current(){
  text.value=state.sections.map(s=>s.lines.map(l=>{
    const cells=CL(RT(l.t)); let at=0;
    const parts=l.g.map(n=>{const part=cells.slice(at,at+n).join('');at+=n;return part;});
    return [...parts,cells.slice(at).join('')].filter(Boolean).join(' ');
  }).filter(Boolean).join('\n')).join('\n\n');
}
watch([track,text],reset,{flush:'sync'});
watch([visible,ready,()=>ui.projectRev],()=>{
  ctrl?.abort(); serial++; reset(); source.value=file.value=null; loading.value=busy.value=false; name.value='';
  if(visible.value && ready.value) current();
});
function settings(){ ui.returnToPour=true; ui.settingsTab='llm'; ui.dialog='settings'; }
async function load(bytes,filename){
  const suffix=filename.split('.').pop().toLowerCase();
  if(!['svp','ust','vsqx','acep','ace'].includes(suffix)) throw Error('SVP / UST / VSQX / ACEP');
  const parsed=await readVocal(bytes,suffix);
  return {parsed,suffix};
}
async function pick(local){
  if(!ready.value||busy.value||loading.value) return;
  if(!local && !TAURI){input.value.value='';input.value.click();return;}
  const id=++serial; loading.value=true; message.value='';
  try{
    if(local && local.size>33554432) throw Error('> 32 MiB');
    const native=window.__TAURI_INTERNALS__;
    const data=local ? await local.arrayBuffer() : native ? await TAURI.core.invoke('open_vocal') : await TAURI.core.invoke('open_binary',{filterName:'SVP / ACEP / VSQX / UST',exts:['svp','acep','ace','vsqx','ust']});
    if(!data || id!==serial) return;
    const bytes=new Uint8Array(!local && native ? data[1] : data);
    let filename=local?.name || (native && data[0]);
    if(!/\.(svp|acep?|ust|vsqx)$/i.test(filename||'')) filename='';
    if(!filename){
      const prefix=new TextDecoder().decode(bytes.subarray(0,256)).trimStart();
      const kind=prefix.startsWith('<')?'vsqx':prefix.startsWith('[#')?'ust':prefix.startsWith('ACEP2')?'acep':null;
      const obj=kind?null:JSON.parse(new TextDecoder().decode(bytes).replace(/\0+$/,''));
      filename='project.'+(kind || (obj.tracks?.some(tr=>tr.mainGroup)?'svp':'acep'));
    }
    const {parsed,suffix}=await load(bytes,filename);
    if(id!==serial) return;
    reset(); source.value=bytes; name.value=filename; ext.value=suffix; track.value=0; file.value=parsed;
  }catch(e){ if(id===serial) message.value=t('pourReadError',String(e.message||e).slice(0,120)); }
  finally{ if(id===serial) loading.value=false; }
}
async function run(){
  if(!enabled.value) return;
  const id=++serial; ctrl=new AbortController(); busy.value=true;reset();
  try{
    const result=await alignSong(notes.value,lyrics.value,ctrl.signal,text.value);
    if(id===serial) plan.value=result;
  }catch(e){ if(id===serial) message.value=e.message; }
  finally{ if(id===serial){busy.value=false;ctrl=null;} }
}
function movable(i,d){
  const p=plan.value, at=p.anchors[i]+d;
  if(busy.value||loading.value||!i || at<=p.anchors[i-1] || at>=(p.anchors[i+1]??notes.value.length+1)) return false;
  if(at-p.anchors[i-1]<p.lines[i]-p.lines[i-1] || (p.anchors[i+1]??notes.value.length+1)-at<(p.lines[i+1]??chars.value.length+1)-p.lines[i]) return false;
  const prevStart=p.anchors[i-1], end=p.anchors[i+1]??notes.value.length+1;
  const fits=(a,b,cap)=>1+notes.value.slice(a,b-1).filter((_,k)=>!canHold(notes.value,k+a)).length<=cap;
  return fits(prevStart,at,p.lines[i]-p.lines[i-1]) && fits(at,end,(p.lines[i+1]??chars.value.length+1)-p.lines[i]);
}
function shift(i,d){
  if(!movable(i,d)) return;
  const p=plan.value, at=p.anchors[i]+d;
  p.anchors[i]=at;
  p.holds=p.holds.filter(n=>n!==at);
  message.value='';
}
function toggle(n){
  if(n===1||busy.value||loading.value) return;
  const a=plan.value.holds;
  if(a.includes(n)) a.splice(a.indexOf(n),1);
  else {a.push(n);a.sort((a,b)=>a-b);}
  message.value='';
}
async function output(){
  if(!enabled.value||!plan.value||!balanced.value) return;
  const id=++serial; loading.value=true; message.value='';
  try{
    checkPlan(plan.value,notes.value.length,chars.value.length);
    const values=rows.value.map(r=>r.value);
    const copy=await readVocal(source.value,ext.value);
    if(id!==serial) return;
    const dest=copy.tracks[track.value].notes;
    dest.forEach((n,i)=>n.set(values[i]));
    const bytes=copy.write();
    const check=await readVocal(bytes,ext.value);
    if(id!==serial) return;
    const actual=check.tracks[track.value].notes;
    if(actual.length!==dest.length || actual.some((n,i)=>n.old!==values[i]||n.at!==dest[i].at||n.len!==dest[i].len||n.pitch!==dest[i].pitch)) throw Error(t('pourVerify'));
    await downloadBinary(name.value.replace(/\.[^.]+$/,'')+'-lyrics.'+ext.value,bytes,ext.value);
  }catch(e){ if(id===serial) message.value=String(e.message||e); }
  finally{ if(id===serial) loading.value=false; }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="pour-mask">
      <div class="card" role="dialog" aria-modal="true" :aria-label="t('pourTitle')">
        <div class="chead"><h3>{{ t('pourTitle') }}</h3><button class="cclose" @click="closeDialog">{{ t('aiClose') }}</button></div>
        <div class="cbody">
          <p class="model-hint">{{ t('pourModelHint') }}</p>
          <p>{{ t('pourIntro') }}</p>
          <div v-if="!ready" class="aineed"><span>{{ t('aiToastNeedCfg') }}</span><button @click="settings">{{ t('setLlm') }}</button></div>
          <template v-else>
            <input ref="input" hidden type="file" accept=".svp,.acep,.ace,.vsqx,.ust" @change="e=>e.target.files[0] && pick(e.target.files[0])">
            <div class="pour-bar"><button :disabled="busy||loading" @click="pick()">{{ t('pourOpen') }}</button><span>{{ name }}</span></div>
            <div v-if="file" class="airow"><label>{{ t('pourTrack') }}</label><Select v-model="track" :options="options" :disabled="busy||loading" /></div>
            <p v-if="ext==='ust'||ext==='vsqx'">{{ t(ext==='ust'?'pourUst':'pourVsq') }}</p>
            <div class="airow"><div class="pour-bar"><label>{{ t('pourLyrics') }}</label><button class="linkbtn" :disabled="busy||loading" @click="current">{{ t('pourCurrent') }}</button></div>
              <textarea v-model="text" :rows="plan?3:6" :disabled="busy||loading" /></div>
            <p v-if="file">{{ t('pourCount',notes.length,chars.length) }} · {{ needed<0?t('pourTooMany'):t('pourHolds',plan?.holds.length??0,needed) }}</p>
            <p v-if="message" role="alert" class="pour-error">{{ message }}</p>
            <template v-if="plan">
              <p>{{ t('pourPreview',plan.sections.length,plan.lines.length) }}</p>
              <div v-for="(p,i) in phrases" :key="i" class="phrase">
                <strong v-if="p.section">§ {{ p.sectionNo }}</strong>
                <div class="phrase-head"><b>{{ i+1 }}. {{ p.text }}</b><small>♪ {{ p.start }}–{{ p.end }}</small>
                  <template v-if="i"><button v-for="d in [-1,1]" :key="d" :disabled="!movable(i,d)" :title="t('pourShift')" @click="shift(i,d)">{{ d<0?'←':'→' }}</button></template>
                </div>
                <p v-if="p.delta" class="pour-error">{{ t(p.delta>0?'pourRemove':'pourAdd',Math.abs(p.delta)) }}</p>
                <p v-else-if="p.warning">{{ t('pourReview') }}</p>
                <div class="pour-notes">
                  <button v-for="r in p.rows" :key="r.index" :class="{hold:r.hold,rest:r.gap>=120}" :disabled="r.locked||loading" :title="`#${r.index} · MIDI ${r.pitch} · ${r.old} · Δ${r.gap}`" @click="toggle(r.index)"><small>{{ r.index }}</small>{{ r.value||'□' }}</button>
                </div>
              </div>
            </template>
          </template>
        </div>
        <div v-if="ready" class="cfoot">
          <button v-if="busy" @click="ctrl?.abort()">{{ t('aiStop') }}</button>
          <button v-else :class="{pri:!plan}" :disabled="!enabled" @click="run">{{ t('pourRun') }}</button>
          <button v-if="plan" class="pri" :disabled="!enabled||!balanced||needed!==plan.holds.length" @click="output">{{ t('pourSave') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
<style scoped>
.pour-mask{position:fixed;inset:0;z-index:51;background:var(--scrim);display:grid;place-items:center;padding:16px;backdrop-filter:blur(12px)}
.card{max-width:720px;min-width:0;max-height:min(88vh,calc(100dvh - 40px - var(--kb,0px)))}
.card .model-hint{margin:0 0 10px;padding:9px 12px;border-radius:8px;background:var(--accent-soft);color:var(--fg);line-height:1.6}
.pour-bar{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:10px 0;overflow-wrap:anywhere}
.pour-notes{display:flex;flex-wrap:wrap;gap:5px;padding:8px 0 16px}
.phrase{border-top:1px solid var(--line);padding-top:10px}
.phrase-head{display:flex;align-items:center;gap:6px;font-size:13px}
.phrase-head b{flex:1;min-width:0;overflow-wrap:anywhere}
.phrase-head button{padding:3px 7px}
.pour-notes button.rest{margin-left:7px;border-left:2px solid var(--accent)}
.phrase strong{color:var(--accent);font-size:12px;margin-top:5px}
.pour-notes button{flex-direction:column;background:var(--sunk);padding:4px;width:42px;font-size:16px;gap:2px}
.pour-notes small{color:var(--dim);font-size:10px}
.pour-notes .hold{background:var(--accent-soft);color:var(--accent)}
.pour-error{color:var(--ovf);overflow-wrap:anywhere}
.cfoot{flex-wrap:wrap}
</style>
