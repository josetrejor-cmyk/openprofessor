/* Sokra · providers.js — model connections used outside Claude.
   Inside Claude the page uses the person's Claude account (claude.use('sample'), see llm.js) and nothing here runs.
   Outside Claude the person brings a model:
   - "anthropic": the Anthropic Messages API with their own API key, called straight from the browser.
   - "openai":    any server with an OpenAI-style /chat/completions endpoint (Ollama, LM Studio, OpenRouter, DeepSeek, ...).
   Settings live in localStorage under sokra.prov and never leave the browser except to the address the person typed. */
const PRESETS={
 ollama:{name:'Ollama',base:'http://localhost:11434/v1',key:false,ph:'qwen3:14b'},
 lmstudio:{name:'LM Studio',base:'http://localhost:1234/v1',key:false,ph:'the model id shown in LM Studio'},
 openrouter:{name:'OpenRouter',base:'https://openrouter.ai/api/v1',key:true,ph:'provider/model'},
 deepseek:{name:'DeepSeek',base:'https://api.deepseek.com',key:true,ph:'deepseek-chat',model:'deepseek-chat'},
 custom:{name:'',base:'',key:true,ph:'model id'}};
/* Anthropic: one model per tier; a specific model set in "Model usage" overrides them. */
const ANTH_TIER={quick:'claude-haiku-5-5',default:'claude-sonnet-5-5',complex:'claude-opus-5-5'};
/* the model a connection uses for a tier: quick = instant responses and grading, default = lessons, complex = Pro paths and mock exams */
function tierModel(c,tier){const pick={quick:c.quick,default:c.model,complex:c.max}[tier];if(c.type==='anthropic')return pick||c.model||ANTH_TIER[tier]||ANTH_TIER.default;return pick||c.model}
const ANTH_EFFORT={quick:'low',default:'medium',complex:'high'};
/* models that accept server-side refusal fallbacks ("default" routing picks the fallback model) */
const ANTH_FALLBACK=/^claude-(opus-5-5|sonnet-5-5|opus-5|fable-5-[12])$/;

const Providers={
 load(){try{const c=JSON.parse(localStorage.getItem('sokra.prov')||'null');if(c&&c.type)return c}catch(e){}
  /* a DeepSeek key saved by earlier versions becomes an OpenAI-compatible connection */
  try{const k=localStorage.getItem('sokra.dskey');if(k){const c={type:'openai',preset:'deepseek',base:PRESETS.deepseek.base,key:k,model:'deepseek-chat',quick:''};this.save(c);localStorage.removeItem('sokra.dskey');return c}}catch(e){}
  return null},
 save(c){try{if(c)localStorage.setItem('sokra.prov',JSON.stringify(c));else localStorage.removeItem('sokra.prov')}catch(e){}},
 ready(c){return!!(c&&(c.type==='anthropic'?c.key:c.type==='openai'?(c.base&&c.model):false))},

 /* one streamed call; resolves {text, model, tin, tout, exact, trunc} */
 async call(c,prompt,o){
  const ac=new AbortController();if(o.signal){if(o.signal.aborted)ac.abort();o.signal.addEventListener('abort',()=>ac.abort())}
  /* idle watchdog: only silence counts as a timeout. Local models can take minutes before the first token on long prompts. */
  let to,why=null;const arm=ms=>{clearTimeout(to);to=setTimeout(()=>{why='timeout';ac.abort()},ms)};arm(c.type==='openai'?300000:120000);
  const tick=()=>arm(c.type==='openai'?120000:60000);
  try{return c.type==='anthropic'?await this.anthropic(c,prompt,o,ac.signal,tick):await this.openai(c,prompt,o,ac.signal,tick)}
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
  const model=tierModel(c,o.tier);
  const headers={'Content-Type':'application/json'};if(c.key)headers.Authorization='Bearer '+c.key;
  const body={model,messages:[{role:'user',content:prompt}],stream:true,temperature:.4,max_tokens:o.maxTokens||8192};
  const res=await fetch(c.base.replace(/\/+$/,'')+'/chat/completions',{method:'POST',headers,body:JSON.stringify(body),signal});
  if(!res.ok)throw await httpErr(res);
  /* reasoning models served locally write <think>…</think> into the text: it is hidden from the app */
  let raw='',shown='',fin=null;const out={text:'',model,tin:null,tout:null,exact:false,trunc:false};
  for await(const ev of sseData(res)){tick();if(ev.error)throw apiErr(ev.error);
   const ch=ev.choices&&ev.choices[0];if(ev.model)out.model=ev.model;if(ev.usage){out.tin=ev.usage.prompt_tokens??out.tin;out.tout=ev.usage.completion_tokens??out.tout}
   if(!ch)continue;if(ch.finish_reason)fin=ch.finish_reason;const d=ch.delta&&ch.delta.content;if(!d)continue;
   raw+=d;const vis=raw.replace(/<think>[\s\S]*?(<\/think>\s*|$)/g,'');if(vis.length>shown.length&&vis.startsWith(shown)){const delta=vis.slice(shown.length);shown=vis;o.onText&&o.onText({text:shown,delta})}else shown=vis}
  out.text=shown;out.trunc=fin==='length';out.exact=out.tin!=null&&out.tout!=null;return out},

 /* lists the models an OpenAI-compatible server offers (Ollama, LM Studio and OpenRouter answer this) */
 async models(c){try{const h={};if(c.key)h.Authorization='Bearer '+c.key;const r=await fetch(c.base.replace(/\/+$/,'')+'/models',{headers:h});if(!r.ok)return[];const j=await r.json();return(j.data||[]).map(x=>x.id).filter(Boolean).slice(0,200)}catch(e){return[]}}};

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
  <details class="dtab"><summary>${t.mdAdv}</summary><label class="note" for="pBase">${t.mdBase}</label><input class="field" id="pBase" autocomplete="off" spellcheck="false" placeholder="https://api.anthropic.com" value="${esc(d.base||'')}"></details>
  ${tierFields(d,ty,pre)}`;
 else h+=`<div class="readings" role="group" aria-label="${esc(t.mdBase)}">${Object.entries(PRESETS).map(([k,p])=>`<button class="chip" type="button" data-pre="${k}" aria-pressed="${(d.preset||'custom')===k}">${esc(p.name||t.mdOther)}</button>`).join('')}</div>
  <label class="note" for="pBase">${t.mdBase}</label><input class="field" id="pBase" autocomplete="off" spellcheck="false" placeholder="http://localhost:11434/v1" value="${esc(d.base||'')}">
  <label class="note" for="pKey">${pre.key?t.mdKey:t.mdKeyOpt}</label><input class="field" id="pKey" type="password" autocomplete="off" spellcheck="false" value="${esc(d.key||'')}">
  ${tierFields(d,ty,pre)}
  ${d.preset==='ollama'?`<p class="note">${t.mdOllama}</p>`:d.preset==='lmstudio'?`<p class="note">${t.mdLms}</p>`:''}`;
 h+=`<p class="note">${t.mdKeyNote}</p><div class="row"><button class="pri" id="pSave" type="button">${t.mdSave}</button>${Providers.load()?`<button class="ghost" id="pOff" type="button">${t.mdOff}</button>`:''}</div><p class="note" id="pMsg" role="status">${UI.msg?esc(UI.msg):''}</p>`;
 return h}
/* three model fields, one per tier, the same for both connection types */
function tierFields(d,ty,pre){const t=T();const A=ty==='anthropic';
 const f=(id,k,lab,ph)=>`<label class="note" for="${id}">${lab}</label><input class="field" id="${id}" list="pModels" autocomplete="off" spellcheck="false" placeholder="${esc(ph)}" value="${esc(d[k]||'')}">`;
 return `<h4>${t.mdTiers}</h4><p class="note">${A?t.mdTierNoteA:t.mdTierNote}</p>`+
  f('pQuick','quick',t.mdQuick,A?ANTH_TIER.quick:'')+f('pModel','model',A?t.mdModelA:t.mdModel,A?ANTH_TIER.default:pre.ph)+f('pMax','max',t.mdMax,A?ANTH_TIER.complex:'')+
  `<datalist id="pModels">${(UI.models||[]).map(m=>`<option value="${esc(m)}">`).join('')}</datalist>`}
function bindModel(){if(LLM.sample)return;const t=T();const d=UI.draft;
 const read=()=>{for(const[id,k]of[['pKey','key'],['pBase','base'],['pModel','model'],['pQuick','quick'],['pMax','max']]){const el=$('#'+id,sheet);if(el)d[k]=el.value.trim()}};
 $$('[data-pty]',sheet).forEach(b=>b.onclick=()=>{read();d.type=b.dataset.pty;if(d.type==='openai'&&!d.preset){d.preset='ollama';d.base=d.base||PRESETS.ollama.base}UI.msg='';renderSheet()});
 $$('[data-pre]',sheet).forEach(b=>b.onclick=()=>{read();const p=PRESETS[b.dataset.pre];d.preset=b.dataset.pre;d.base=p.base;if(p.model)d.model=p.model;else if(d.model===PRESETS.deepseek.model)d.model='';UI.models=null;UI.msg='';renderSheet()});
 const off=$('#pOff',sheet);if(off)off.onclick=()=>{Providers.save(null);LLM.provider=null;LLM.cfg=null;UI.draft={type:'anthropic'};UI.msg=t.mdOffd;renderSheet();renderProv()};
 $('#pSave',sheet).onclick=async()=>{read();const c={type:d.type,key:d.key||'',base:d.base||'',model:d.model||'',quick:d.quick||'',max:d.max||'',preset:d.type==='openai'?(d.preset||'custom'):undefined};
  if(!Providers.ready(c)){$('#pMsg',sheet).textContent=t.mdNeed;return}
  const btn=$('#pSave',sheet);btn.disabled=true;$('#pMsg',sheet).textContent=t.mdTesting;
  try{const seen=new Set(),names=[];for(const tier of['quick','default','complex']){const m=tierModel(c,tier);if(seen.has(m))continue;seen.add(m);
    try{const r=await Providers.call(c,'Reply with the single word OK.',{tier,maxTokens:c.type==='anthropic'?256:32});names.push(r.model||m)}catch(e){e.detail=(e.detail?e.detail+'; ':'')+m;throw e}}
   Providers.save(c);LLM.cfg=c;LLM.provider=c.type;UI.msg=t.mdOk(names.join(', '));
   if(c.type==='openai'){const ms=await Providers.models(c);if(ms.length){UI.models=ms;UI.msg+=' '+t.mdModels(ms.length)}}
   renderSheet();renderProv();toast(t.mdOk(names.join(', ')))}
  catch(e){UI.msg=t.mdFail+' '+errMsg(e);renderSheet()}}}
