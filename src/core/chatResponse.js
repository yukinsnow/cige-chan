const MAX_BYTES = 8 * 1024 * 1024;

export async function readChatBody(response, activity){
  if(!response.body?.getReader) return response.text();
  const reader=response.body.getReader(), decoder=new TextDecoder();
  let total=0, raw='';
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done) break;
      if(!value?.length) continue;
      activity();
      total+=value.length;
      if(total>MAX_BYTES){ reader.cancel().catch(()=>{}); throw Error('Response > 8 MiB'); }
      raw+=decoder.decode(value,{stream:true});
      if(/(?:^|\n)data: *\[DONE\]\r?\n\r?\n$/.test(raw.slice(-64))){ reader.cancel().catch(()=>{}); break; }
    }
    return raw+decoder.decode();
  }finally{ reader.releaseLock(); }
}

const contentText = value => Array.isArray(value) ? value.map(c=>c?.text || '').join('') : (typeof value==='string'?value:'');

// 部分中转即使请求流式也只返回普通 JSON，按实际内容判断。
export function parseChatBody(raw){
  const text=raw.trim();
  if(!/^(?:data:|event:|:)/.test(text)) return JSON.parse(text);
  let answer='',complete=false;
  for(const line of text.split(/\r?\n/)){
    if(!line.startsWith('data:')) continue;
    const chunk=line.slice(5).trim();
    if(!chunk) continue;
    if(chunk==='[DONE]'){ complete=true; break; }
    const event=JSON.parse(chunk);
    if(event.error) return event;
    const choice=event.choices?.[0];
    if(!choice) continue;
    answer+=contentText(choice.delta?.content ?? choice.message?.content);
    if(choice.finish_reason) complete=true;
  }
  if(!complete) throw Error('Incomplete SSE');
  return {choices:[{message:{content:answer}}]};
}
