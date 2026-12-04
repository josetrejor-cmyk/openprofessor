/* OpenProfessor · providers.js — model connections used outside Claude.
   Inside Claude the page uses the person's Claude account (claude.use('sample'), see llm.js) and nothing here runs.
   Outside Claude the person brings a model:
   - "anthropic": the Anthropic Messages API with their own API key, called straight from the browser.
   - "openai":    any server with an OpenAI-style /chat/completions endpoint: OpenAI, Google Gemini, OpenRouter, Groq,
                  Mistral, xAI, Together, DeepSeek, or a model on the person's computer (Ollama, LM Studio).
   Every hosted preset below was checked to accept calls from a web page (CORS) in November 2026.
   Settings live in localStorage under openprofessor.prov and never leave the browser except to the address the person typed. */
/* site: where the person gets a key. modern: the server wants max_completion_tokens and no temperature from the start.
   maxTok: the largest output that provider accepts for every model it serves. */
const PRESETS={
 openai:{name:'OpenAI',base:'https://api.openai.com/v1',key:true,ph:'model id',site:'https://platform.openai.com',modern:true},
 gemini:{name:'Gemini',base:'https://generativelanguage.googleapis.com/v1beta/openai',key:true,ph:'gemini-…',site:'https://aistudio.google.com'},
 openrouter:{name:'OpenRouter',base:'https://openrouter.ai/api/v1',key:true,ph:'provider/model',site:'https://openrouter.ai'},
 groq:{name:'Groq',base:'https://api.groq.com/openai/v1',key:true,ph:'model id',site:'https://console.groq.com'},
 mistral:{name:'Mistral',base:'https://api.mistral.ai/v1',key:true,ph:'mistral-large-latest',site:'https://console.mistral.ai'},
 xai:{name:'xAI',base:'https://api.x.ai/v1',key:true,ph:'grok-…',site:'https://console.x.ai'},
 together:{name:'Together',base:'https://api.together.xyz/v1',key:true,ph:'org/model',site:'https://api.together.ai'},
 deepseek:{name:'DeepSeek',base:'https://api.deepseek.com',key:true,ph:'deepseek-chat',model:'deepseek-chat',site:'https://platform.deepseek.com',maxTok:8192},
 ollama:{name:'Ollama',base:'http://localhost:11434/v1',key:false,ph:'qwen3:14b',site:'https://ollama.com'},
 lmstudio:{name:'LM Studio',base:'http://localhost:1234/v1',key:false,ph:'the model id shown in LM Studio',site:'https://lmstudio.ai'},
 custom:{name:'',base:'',key:true,ph:'model id'}};
/* what each server+model turned out to reject, learned from its 400 replies; kept for this visit */
const COMPAT=new Map();
/* Anthropic: one model per tier; a specific model set in "Model usage" overrides them. */
const ANTH_TIER={quick:'claude-haiku-5-5',default:'claude-sonnet-5-5',complex:'claude-opus-5-5'};
/* the model a connection uses for a tier: quick = instant responses and grading, default = lessons, complex = Pro paths and mock exams */
function tierModel(c,tier){const pick={quick:c.quick,default:c.model,complex:c.max}[tier];if(c.type==='anthropic')return pick||c.model||ANTH_TIER[tier]||ANTH_TIER.default;return pick||c.model}
const ANTH_EFFORT={quick:'low',default:'medium',complex:'high'};
/* models that accept server-side refusal fallbacks ("default" routing picks the fallback model) */
const ANTH_FALLBACK=/^claude-(opus-5-5|sonnet-5-5|opus-5|fable-5-[12])$/;

const Providers={
 load(){try{const c=JSON.parse(localStorage.getItem('openprofessor.prov')||'null');if(c&&c.type)return c}catch(e){}
  /* a DeepSeek key saved by earlier versions becomes an OpenAI-compatible connection */
  try{const k=localStorage.getItem('openprofessor.dskey');if(k){const c={type:'openai',preset:'deepseek',base:PRESETS.deepseek.base,key:k,model:'deepseek-chat',quick:''};this.save(c);localStorage.removeItem('openprofessor.dskey');return c}}catch(e){}
  return null},
 save(c){try{if(c)localStorage.setItem('openprofessor.prov',JSON.stringify(c));else localStorage.removeItem('openprofessor.prov')}catch(e){}},
 ready(c){return!!(c&&(c.type==='anthropic'?c.key:c.type==='openai'?(c.base&&c.model):false))},

 /* one streamed call; resolves {text, model, tin, tout, exact, trunc} */
 async call(c,prompt,o){
  const ac=new AbortController();if(o.signal){if(o.signal.aborted)ac.abort();o.signal.addEventListener('abort',()=>ac.abort())}
  /* idle watchdog: only silence counts as a timeout. Local models can take minutes before the first token on long prompts. */
  let to,why=null;const arm=ms=>{clearTimeout(to);to=setTimeout(()=>{why='timeout';ac.abort()},ms)};arm(c.type==='openai'?300000:120000);
  const tick=()=>arm(c.type==='openai'?120000:60000);
  try{return c.type==='anthropic'?await this.anthropic(c,prompt,o,ac.signal,tick):isOllama(c)?await this.ollama(c,prompt,o,ac.signal,tick):await this.openai(c,prompt,o,ac.signal,tick)}
  catch(e){if(why==='timeout')throw{code:'timeout'};if(e&&e.name==='AbortError')throw{code:'cancelled'};if(e instanceof TypeError)throw{code:'network'};throw e}
  finally{clearTimeout(to)}},

 async anthropic(c,prompt,o,signal,tick){
  const model=o.model||tierModel(c,o.tier);const gen5=/^claude-(opus|sonnet|haiku|fable|mythos)-5/.test(model);
  const body={model,max_tokens:o.maxTokens||(gen5?64000:8192),stream:true,messages:[{role:'user',content:prompt}]};
  if(gen5)body.output_config={effort:o.effort||ANTH_EFFORT[o.tier]||'medium'};
  const headers={'content-type':'application/json','x-api-key':c.key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'};
  if(ANTH_FALLBACK.test(model)){body.fallbacks='default';headers['anthropic-beta']='server-side-fallback-2026-07-01'}
  const res=await fetch((c.base||'https://api.anthropic.com').replace(/\/+$/,'')+'/v1/messages',{method:'POST',headers,body:JSON.stringify(body),signal});
  if(!res.ok)throw await httpErr(res);
  const out={text:'',model,tin:null,tout:null,exact:false,trunc:false};let stop=null;
  for await(const ev of sseData(res)){tick();
   if(ev.type==='message_start'){out.model=ev.message?.model||model;out.tin=ev.message?.usage?.input_tokens??null}
   else if(ev.type==='content_block_delta'&&ev.delta?.type==='text_delta'){out.text+=ev.delta.text;o.onText&&o.onText({text:out.text,delta:ev.delta.text})}
   else if(ev.type==='message_delta'){if(ev.delta?.stop_reason)stop=ev.delta.stop_reason;if(ev.usage?.output_tokens!=null)out.tout=ev.usage.output_tokens}
   else if(ev.type==='error')throw apiErr(ev.error)}
  if(stop==='refusal')throw{code:'refused'};out.trunc=stop==='max_tokens';out.exact=out.tin!=null&&out.tout!=null;return out},

 async openai(c,prompt,o,signal,tick){
  const model=tierModel(c,o.tier);const pre=PRESETS[c.preset]||{};const url=c.base.replace(/\/+$/,'')+'/chat/completions';
  const headers={'Content-Type':'application/json'};if(c.key)headers.Authorization='Bearer '+c.key;
  /* Servers disagree on two parameters. Newer OpenAI reasoning models reject max_tokens (they want max_completion_tokens)
     and any temperature but the default; some servers cap the output lower. A 400 that names one of these is answered
     by sending the request again without it, at most three times, and the lesson is kept for later calls. */
  const ck=url+'|'+model;const k=COMPAT.get(ck)||{modern:!!pre.modern,cap:pre.maxTok||16384};let res;
  for(let attempt=0;;attempt++){
   const want=Math.min(o.maxTokens||16384,k.cap);const body={model,messages:[{role:'user',content:prompt}],stream:true};
   if(k.modern)body.max_completion_tokens=want;else{body.max_tokens=want;body.temperature=.4}
   res=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal});if(res.ok)break;
   const err=await httpErr(res);const m=(err.detail||'').toLowerCase();
   if(attempt<3&&res.status===400){
    if(!k.modern&&/max_completion_tokens|max_tokens.{0,40}(not supported|unsupported)|temperature/.test(m)){k.modern=true;COMPAT.set(ck,k);continue}
    if(/max_(completion_)?tokens/.test(m)&&k.cap>4096){k.cap=k.cap>8192?8192:4096;COMPAT.set(ck,k);continue}}
   throw err}
  COMPAT.set(ck,k);
  /* reasoning models served locally write <think>…</think> into the text: it is hidden from the app */
  let raw='',shown='',fin=null;const out={text:'',model,tin:null,tout:null,exact:false,trunc:false};
  for await(const ev of sseData(res)){tick();if(ev.error)throw apiErr(ev.error);
   const ch=ev.choices&&ev.choices[0];if(ev.model)out.model=ev.model;if(ev.usage){out.tin=ev.usage.prompt_tokens??out.tin;out.tout=ev.usage.completion_tokens??out.tout}
   if(!ch)continue;if(ch.finish_reason)fin=ch.finish_reason;const d=ch.delta&&ch.delta.content;if(!d)continue;
   raw+=d;const vis=raw.replace(/<think>[\s\S]*?(<\/think>\s*|$)/g,'');if(vis.length>shown.length&&vis.startsWith(shown)){const delta=vis.slice(shown.length);shown=vis;o.onText&&o.onText({text:shown,delta})}else shown=vis}
  out.text=shown;out.trunc=fin==='length';out.exact=out.tin!=null&&out.tout!=null;return out},

 /* Ollama through its own API. Its OpenAI-style endpoint cannot change the context window, and Ollama's default
    (often 4,096 tokens) silently cuts OpenProfessor's longer prompts; /api/chat accepts options.num_ctx per request.
    Thinking arrives in message.thinking and is not shown; <think> tags inside the text are hidden as well. */
 async ollama(c,prompt,o,signal,tick){
  const model=tierModel(c,o.tier);const url=c.base.replace(/\/+$/,'').replace(/\/v1$/,'')+'/api/chat';
  /* Small local models often plan out loud before answering, and that text can even repeat the examples in the
     prompt. Ollama can constrain the reply to valid JSON from the first token, which leaves no room for it:
     one JSON value for 'json' calls, and the records wrapped as {"records":[...]} for 'lines' calls. */
  const fmt=o.format==='json'?'json':o.format==='lines'?{type:'object',properties:{records:{type:'array',items:{type:'object'}}},required:['records']}:null;
  if(o.format==='lines')prompt+='\n\nReturn the records above as one JSON object of the form {"records":[record, record, ...]}, each record exactly as described.';
  /* Thinking is turned off: the prompts already say exactly what to produce, and on a laptop CPU a reasoning model
     can spend minutes thinking before each reply. A model that rejects the setting is asked again without it. */
  const ck=url+'|'+model;const k=COMPAT.get(ck)||{think:true};let res;
  for(let attempt=0;;attempt++){
   const body={model,messages:[{role:'user',content:prompt}],stream:true,options:{num_ctx:OLLAMA_CTX,num_predict:o.maxTokens||8192,temperature:.4}};
   if(k.think)body.think=false;if(fmt&&k.format!==false)body.format=fmt;
   res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});if(res.ok)break;
   const err=await httpErr(res);if(attempt<2&&res.status===400){const m=err.detail||'';
    if(k.think&&/think/i.test(m)){k.think=false;COMPAT.set(ck,k);continue}
    /* older Ollama versions do not take a schema in format */
    if(fmt&&k.format!==false&&/format|schema/i.test(m)){k.format=false;COMPAT.set(ck,k);continue}}
   throw err}
  COMPAT.set(ck,k);
  let raw='',shown='';const out={text:'',model,tin:null,tout:null,exact:false,trunc:false};
  for await(const ev of ndjsonData(res)){tick();if(ev.error)throw{code:'upstream_error',detail:String(ev.error).slice(0,200)};
   if(ev.done){out.tin=ev.prompt_eval_count??null;out.tout=ev.eval_count??null;out.trunc=ev.done_reason==='length';continue}
   const d=ev.message&&ev.message.content;if(!d)continue;
   raw+=d;const vis=raw.replace(/<think>[\s\S]*?(<\/think>\s*|$)/g,'');if(vis.length>shown.length&&vis.startsWith(shown)){const delta=vis.slice(shown.length);shown=vis;o.onText&&o.onText({text:shown,delta})}else shown=vis}
  out.text=shown;out.exact=out.tin!=null&&out.tout!=null;return out},

 /* lists the models an OpenAI-compatible server offers (Ollama, LM Studio and OpenRouter answer this) */
 async models(c){try{const h={};if(c.key)h.Authorization='Bearer '+c.key;const r=await fetch(c.base.replace(/\/+$/,'')+'/models',{headers:h});if(!r.ok)return[];const j=await r.json();
  /* chat models only: drop embeddings, speech, images and moderation; Gemini lists ids as models/<id> */
  return[...new Set((j.data||j.models||[]).map(x=>String(x.id||x.name||'').replace(/^models\//,'')).filter(id=>id&&!/embed|whisper|tts|dall-e|image|moderation|audio|realtime|transcri|aqa|imagen|veo/i.test(id)))].sort().slice(0,300)}catch(e){return[]}}};

/* a connection to Ollama: the preset, or any address on Ollama's port */
const isOllama=c=>c.preset==='ollama'||/:11434(\/|$)/.test(c.base||'');
const OLLAMA_CTX=16384;
/* newline-delimited JSON (Ollama's stream): yields each parsed line */
async function* ndjsonData(res){const rd=res.body.getReader(),dec=new TextDecoder();let buf='';
 const take=function*(final){let i;while((i=buf.indexOf('\n'))>=0||(final&&buf.trim())){let line;if(i>=0){line=buf.slice(0,i);buf=buf.slice(i+1)}else{line=buf;buf=''}
  line=line.trim();if(!line)continue;try{yield JSON.parse(line)}catch(e){}}};
 for(;;){const{value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});yield*take(false)}buf+=dec.decode();yield*take(true)}
/* Server-Sent Events: yields each parsed JSON "data:" payload */
async function* sseData(res){const rd=res.body.getReader(),dec=new TextDecoder();let buf='';
 const take=function*(final){let i;while((i=buf.indexOf('\n'))>=0||(final&&buf)){let line;if(i>=0){line=buf.slice(0,i);buf=buf.slice(i+1)}else{line=buf;buf=''}line=line.replace(/\r$/,'');
  if(!line.startsWith('data:'))continue;const d=line.slice(5).trim();if(!d||d==='[DONE]')continue;try{yield JSON.parse(d)}catch(e){}}};
 for(;;){const{value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});yield*take(false)}buf+=dec.decode();yield*take(true)}
async function httpErr(res){let msg='';try{const j=await res.json();msg=(j.error&&(j.error.message||j.error))||j.message||''}catch(e){}
 const s=res.status;const code=s===401||s===403?'bad_key':s===404?'model_missing':s===429?'rate_limited':s>=500?'upstream_error':'bad_request';return{code,detail:String(msg).slice(0,200)}}
function apiErr(e){const t=e&&e.type||'';return{code:t==='rate_limit_error'?'rate_limited':t==='authentication_error'?'bad_key':t==='not_found_error'?'model_missing':t==='invalid_request_error'?'bad_request':'upstream_error',detail:String(e&&e.message||'').slice(0,200)}}

/* ----- settings sheet: "Model" ----- */
function modelHTML(){const t=T();
 if(LLM.sample)return`<p>${t.mdIn}</p>`;
 const c=Providers.load()||{type:'anthropic'};const ty=UI.draft?.type||c.type;const d=UI.draft||(UI.draft={...c});
 const pre=PRESETS[d.preset||'custom']||PRESETS.custom;
 let h=`<p class="note">${t.mdWhat}</p><div class="opts" role="radiogroup" aria-label="${esc(t.mdT)}">${[['anthropic',t.mdAnth,t.mdAnthD],['openai',t.mdOai,t.mdOaiD]].map(([k,a,b])=>`<button class="opt" type="button" role="radio" data-pty="${k}" aria-checked="${ty===k}" aria-pressed="${ty===k}"><span class="optx"><b>${a}</b><span class="note">${b}</span></span></button>`).join('')}</div>`;
 if(ty==='anthropic')h+=`<label class="note" for="pKey">${t.mdKey}</label><input class="field" id="pKey" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-…" value="${esc(d.key||'')}">
  <p class="note">${t.mdGetKey} <a href="https://console.anthropic.com" target="_blank" rel="noopener noreferrer">console.anthropic.com</a></p>
  <details class="dtab" ${UI.adv?'open':''}><summary>${t.mdAdvOpts}</summary><label class="note" for="pBase">${t.mdAdv}</label><input class="field" id="pBase" autocomplete="off" spellcheck="false" placeholder="https://api.anthropic.com" value="${esc(d.base||'')}">
  ${tierFields(d,ty,pre)}</details>`;
 else h+=`<div class="readings" role="group" aria-label="${esc(t.mdBase)}">${Object.entries(PRESETS).map(([k,p])=>`<button class="chip" type="button" data-pre="${k}" aria-pressed="${(d.preset||'custom')===k}">${esc(p.name||t.mdOther)}</button>`).join('')}</div>
  ${(d.preset||'custom')==='custom'?baseField(d):''}
  <label class="note" for="pKey">${pre.key?t.mdKey:t.mdKeyOpt}</label><input class="field" id="pKey" type="password" autocomplete="off" spellcheck="false" value="${esc(d.key||'')}">
  ${modelField(d,pre)}
  ${pre.site?`<p class="note">${t.mdGetKey} <a href="${esc(pre.site)}" target="_blank" rel="noopener noreferrer">${esc(pre.site.replace(/^https?:\/\//,''))}</a></p>`:''}
  ${d.preset==='ollama'?`<p class="note">${t.mdOllama}</p>`:d.preset==='lmstudio'?`<p class="note">${t.mdLms}</p>`:d.preset==='custom'?`<p class="note">${t.mdCustom}</p>`:''}
  <div class="row"><button class="ghost" id="pList" type="button">${t.mdList}</button></div>
  <details class="dtab" ${UI.adv?'open':''}><summary>${t.mdAdvOpts}</summary>${(d.preset||'custom')!=='custom'?baseField(d):''}${tierFields(d,ty,pre,true)}</details>`;
 h+=`<p class="note">${t.mdKeyNote}</p><div class="row"><button class="pri" id="pSave" type="button">${t.mdSave}</button>${Providers.load()?`<button class="ghost" id="pOff" type="button">${t.mdOff}</button>`:''}</div><p class="note" id="pMsg" role="status">${UI.msg?esc(UI.msg):''}</p>`;
 return h}
/* three model fields, one per tier, the same for both connection types */
/* the normal path shows only what a connection needs; the proxy address and the per-level models sit under
   "Advanced options". With the OpenAI-style servers the standard model is required, so it stays outside (modelField). */
const mField=(d,id,k,lab,ph)=>`<label class="note" for="${id}">${lab}</label><input class="field" id="${id}" list="pModels" autocomplete="off" spellcheck="false" placeholder="${esc(ph)}" value="${esc(d[k]||'')}">`;
const baseField=d=>`<label class="note" for="pBase">${T().mdBase}</label><input class="field" id="pBase" autocomplete="off" spellcheck="false" placeholder="http://localhost:11434/v1" value="${esc(d.base||'')}">`;
const modelField=(d,pre)=>mField(d,'pModel','model',T().mdModel,pre.ph)+`<datalist id="pModels">${(UI.models||[]).map(m=>`<option value="${esc(m)}">`).join('')}</datalist>`;
function tierFields(d,ty,pre,noStd){const t=T();const A=ty==='anthropic';
 return `<h4>${t.mdTiers}</h4><p class="note">${A?t.mdTierNoteA:t.mdTierNote}</p>`+
  mField(d,'pQuick','quick',t.mdQuick,A?ANTH_TIER.quick:'')+(noStd?'':mField(d,'pModel','model',A?t.mdModelA:t.mdModel,A?ANTH_TIER.default:pre.ph))+mField(d,'pMax','max',t.mdMax,A?ANTH_TIER.complex:'')+
  (noStd?'':`<datalist id="pModels">${(UI.models||[]).map(m=>`<option value="${esc(m)}">`).join('')}</datalist>`)}
/* Each provider keeps what was typed for it (key, address, models) while the panel is open, so switching
   providers never sends one provider's key or model ids to another. Only the connection that is saved is stored. */
const slotOf=d=>d.type==='anthropic'?'anthropic':(d.preset||'custom');
function stash(d){d.slots=d.slots||{};d.slots[slotOf(d)]={key:d.key||'',base:d.base||'',model:d.model||'',quick:d.quick||'',max:d.max||''}}
function unstash(d){const s=(d.slots||{})[slotOf(d)];const p=d.type==='openai'?(PRESETS[d.preset]||{}):{};
 d.key=s?s.key:'';d.model=s?s.model:(p.model||'');d.quick=s?s.quick:'';d.max=s?s.max:''}
function bindModel(){if(LLM.sample)return;const t=T();const d=UI.draft;
 $$('details.dtab',sheet).forEach(x=>x.ontoggle=()=>{UI.adv=x.open});
 const read=()=>{for(const[id,k]of[['pKey','key'],['pBase','base'],['pModel','model'],['pQuick','quick'],['pMax','max']]){const el=$('#'+id,sheet);if(el)d[k]=el.value.trim()}};
 $$('[data-pty]',sheet).forEach(b=>b.onclick=()=>{read();stash(d);d.type=b.dataset.pty;if(d.type==='openai'&&!d.preset)d.preset='openai';
  d.base=d.type==='anthropic'?(d.slots?.anthropic?.base||''):(d.slots?.[d.preset]?.base||(PRESETS[d.preset]||{}).base||'');unstash(d);UI.models=null;UI.msg='';renderSheet()});
 $$('[data-pre]',sheet).forEach(b=>b.onclick=()=>{read();const p=PRESETS[b.dataset.pre];stash(d);d.preset=b.dataset.pre;d.base=d.slots?.[d.preset]?.base||p.base;unstash(d);UI.models=null;UI.msg='';renderSheet()});
 const ls=$('#pList',sheet);if(ls)ls.onclick=async()=>{read();if(!d.base){$('#pMsg',sheet).textContent=t.mdNeedBase;return}ls.disabled=true;$('#pMsg',sheet).textContent=t.mdListing;
  const ms=await Providers.models({base:d.base,key:d.key});UI.models=ms;UI.msg=ms.length?t.mdModels(ms.length):t.mdNoList;renderSheet()};
 const off=$('#pOff',sheet);if(off)off.onclick=()=>{Providers.save(null);LLM.provider=null;LLM.cfg=null;UI.draft={type:'anthropic'};UI.msg=t.mdOffd;renderSheet();renderProv()};
 $('#pSave',sheet).onclick=async()=>{read();const c={type:d.type,key:d.key||'',base:d.base||'',model:d.model||'',quick:d.quick||'',max:d.max||'',preset:d.type==='openai'?(d.preset||'custom'):undefined};
  if(!Providers.ready(c)){$('#pMsg',sheet).textContent=t.mdNeed;return}
  const btn=$('#pSave',sheet);btn.disabled=true;$('#pMsg',sheet).textContent=t.mdTesting;
  try{const seen=new Set(),names=[];for(const tier of['quick','default','complex']){const m=tierModel(c,tier);if(seen.has(m))continue;seen.add(m);
    try{const r=await Providers.call(c,'Reply with the single word OK.',{tier,maxTokens:c.type==='anthropic'?256:32});names.push(r.model||m)}catch(e){e.detail=(e.detail?e.detail+'; ':'')+m;throw e}}
   Providers.save(c);LLM.cfg=c;LLM.provider=c.type;UI.msg=t.mdOk(names.join(', '));
   if(c.type==='openai'){const ms=await Providers.models(c);if(ms.length){UI.models=ms;UI.msg+=' '+t.mdModels(ms.length)}}
   if(afterConnect&&view==='home'){afterConnect=false;UI=null;renderSheet();renderProv();toast(t.connectedGo);setTimeout(()=>$('#startB')?.focus(),60);return}
   renderSheet();renderProv();toast(t.mdOk(names.join(', ')))}
  catch(e){UI.msg=t.mdFail+' '+errMsg(e);renderSheet()}}}
