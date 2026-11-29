/* OpenProfessor · llm.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= model calls, with a usage ledger ================= */
/* every call names its task (feat): it picks the model tier and labels the usage ledger */
const EST={map:[1200,700],lesson:[3800,1700],grading:[700,120],teach:[1500,700],why:[600,550],blueprint:[900,6500],path:[3500,5000],audit:[3500,900],review:[700,1100],exam:[1200,1600],lab:[1400,1600],mock:[2200,4500],audio:[3200,1700],other:[800,500]};
const tok=n=>Math.max(1,Math.round(n/4));
const QPROF={auto:null,save:{map:'quick',lesson:'quick',grading:'quick',teach:'quick',why:'quick',review:'quick',exam:'quick',lab:'quick',mock:'default',blueprint:'default',path:'default',audit:'quick'},max:'complex'};
function getPref(){try{return{q:localStorage.getItem('openprofessor.q')||'auto',model:localStorage.getItem('openprofessor.model')||''}}catch(e){return{q:'auto',model:''}}}
function tierFor(f,req){const p=getPref().q;if(p==='max')return'complex';const m=QPROF[p];return(m&&m[f])||req||'default'}
const Usage={doc:null,ready:null,t:0,
 async load(){if(this.doc)return this.doc;if(!this.ready)this.ready=(async()=>{const d=await Store.get('usage').catch(()=>null);this.doc=d&&d.kind==='usage'?d:{id:'usage',kind:'usage',log:[],feat:{},days:{},tiers:{}};return this.doc})();return this.ready},
 async add(e){const d=await this.load();d.log.push(e);if(d.log.length>300)d.log=d.log.slice(-300);
  const day=new Date(e.ts).toISOString().slice(0,10);for(const[map,k]of[[d.feat,e.f],[d.days,day],[d.tiers,e.tier||'unknown']]){const o=map[k]||(map[k]={n:0,tin:0,tout:0,ms:0});o.n++;o.tin+=e.tin;o.tout+=e.tout;o.ms+=e.ms}
  const keys=Object.keys(d.days).sort();if(keys.length>120)for(const k of keys.slice(0,keys.length-120))delete d.days[k];
  clearTimeout(this.t);this.t=setTimeout(()=>Store.put('usage',d),800);if(UI&&UI.k==='usage')renderSheet()},
 avg(f){const o=this.doc&&this.doc.feat[f];return o&&o.n>=3?[o.tin/o.n,o.tout/o.n]:EST[f].map(tok)}};
const LLM={sample:null,provider:null,
cfg:null,
async init(){try{if(window.claude&&claude.use)this.sample=await claude.use('sample')}catch(e){}
 /* inside Claude: the person's Claude account. Outside: the connection set in the Model sheet (providers.js). */
 if(this.sample){this.provider='claude';return}const c=Providers.load();if(Providers.ready(c)){this.cfg=c;this.provider=c.type}else this.provider=null},
async text(prompt,o={}){const f=o.feat||'other',tier=tierFor(f,o.tier),t0=Date.now();const pref=getPref();
 const e={ts:t0,f,req:tier,tin:tok(prompt.length),tout:0,ms:0,ok:false,prov:this.provider};
 const chip=$('#mchip');if(chip){chip.hidden=false;chip.classList.add('busy');chip.textContent=tierName(tier)}
 try{if(this.provider==='claude'){const ac=new AbortController();if(o.signal)o.signal.addEventListener('abort',()=>ac.abort());
   /* idle watchdog: long plans stream for minutes, so only silence counts as a timeout (120 s to first text, then 60 s between chunks) */
   let to,rjT;const tp=new Promise((_,rj)=>{rjT=rj});const arm=ms=>{clearTimeout(to);to=setTimeout(()=>{ac.abort();rjT({code:'timeout'})},ms)};arm(120000);
   const opt={modelTier:tier,signal:ac.signal,onText:x=>{arm(60000);o.onText&&o.onText(x)},cache:false};if(pref.model)opt.model=pref.model;
   const sp=this.sample(prompt,opt);sp.catch(()=>{});const r=await Promise.race([sp,tp]).finally(()=>clearTimeout(to));Object.assign(e,{tier:r.modelTierApplied||tier,model:r.modelApplied||'',tout:tok(r.text.length),ok:true,trunc:!!r.truncated});return r.text}
  if(this.provider==='anthropic'||this.provider==='openai'){const r=await Providers.call(this.cfg,prompt,{tier,format:o.format,signal:o.signal,onText:o.onText,model:this.provider==='anthropic'?pref.model:''});
   Object.assign(e,{tier,model:r.model||'',tin:r.tin??e.tin,tout:r.tout??tok(r.text.length),exact:r.exact,ok:true,trunc:r.trunc});return r.text}
  throw{code:'no_model'}}
 catch(err){e.err=err&&err.code||'error';throw err}
 finally{e.ms=Date.now()-t0;if(this.provider)Usage.add(e);const chip=$('#mchip');if(chip){chip.classList.remove('busy');chip.textContent=e.model||tierName(e.tier||e.req);chip.title=T().usageB}}},
/* o.format tells providers that can constrain output what shape is expected: 'json' (one JSON value) or 'lines' (JSON records) */
async json(prompt,o={}){const t=await this.text(prompt+'\n\nReply with only the JSON value, no other text.',{format:'json',...o});return parseLoose(t)},
};
const tierName=t=>T().tiers[t]||t;
const kfmt=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?Math.round(n/1e3)+'k':String(Math.round(n));
function planEstimate(mode){const a=f=>{const[i,o]=Usage.avg(f);return i+o};const t=T();
 if(mode==='quick')return t.estQuick(1+4,kfmt(a('map')+4*(a('lesson')+3*a('grading'))));
 if(mode==='route')return t.estRoute(2,kfmt(a('path')+a('audit')),kfmt(4*(a('lesson')+3*a('grading'))+a('map')));
 return t.estPro(4,kfmt(a('blueprint')+2*a('path')+a('audit')),kfmt(4*(a('lesson')+3*a('grading'))+a('map')+a('lab')+3*a('grading')))}
function usageHTML(){const t=T(),d=Usage.doc||{log:[],feat:{},days:{},tiers:{}};const today=new Date().toISOString().slice(0,10);
 const sum=keys=>keys.reduce((a,k)=>{const o=d.days[k];if(o){a.n+=o.n;a.tk+=o.tin+o.tout}return a},{n:0,tk:0});
 const wk=Object.keys(d.days).filter(k=>Date.now()-Date.parse(k)<7*864e5);const all=sum(Object.keys(d.days)),td=sum([today]),w=sum(wk);
 const fe=Object.entries(d.feat).sort((a,b)=>(b[1].tin+b[1].tout)-(a[1].tin+a[1].tout));const mx=Math.max(1,...fe.map(([_,o])=>o.tin+o.tout));
 const pref=getPref();
 return`<div class="vkpis">${[[t.uToday,td],[t.u7,w],[t.uAll,all]].map(([l,o])=>`<div><span>${l}</span><b class="big">${kfmt(o.tk)}<small>${t.tokens}</small></b><em>${t.calls(o.n)}</em></div>`).join('')}</div>
 <h4>${t.uByFeat}</h4>${fe.length?`<div class="vbars">${fe.map(([f,o])=>`<div class="row"><span class="l">${esc(t.feats[f]||f)}</span><span class="track"><i style="width:${(100*(o.tin+o.tout)/mx).toFixed(1)}%"></i></span><span class="n">${kfmt(o.tin+o.tout)} · ${o.n}</span></div>`).join('')}</div>`:`<p class="note">${t.uNone}</p>`}
 <h4>${t.uByModel}</h4><ul class="plist">${Object.entries(d.tiers).map(([k,o])=>`<li><span class="tag">${esc(tierName(k))}</span><span>${t.calls(o.n)}, ≈${kfmt(o.tin+o.tout)} ${t.tokens}</span></li>`).join('')||`<li class="note">${t.uNone}</li>`}</ul>
 <h4>${t.uLast}</h4><div class="scroll"><table class="dt"><thead><tr><th>${t.uWhen}</th><th>${t.uWhat}</th><th>${t.uModel}</th><th class="n">${t.uIn}</th><th class="n">${t.uOut}</th><th class="n">s</th></tr></thead><tbody>${d.log.slice(-25).reverse().map(e=>`<tr><td>${new Date(e.ts).toLocaleTimeString(LANG,{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(t.feats[e.f]||e.f)}${e.err?` <span class="tag exception">${esc(e.err)}</span>`:''}</td><td>${esc(e.model||tierName(e.tier||e.req))}</td><td class="n">${kfmt(e.tin)}</td><td class="n">${kfmt(e.tout)}</td><td class="n">${(e.ms/1000).toFixed(1)}</td></tr>`).join('')}</tbody></table></div>
 <h4>${t.uQuality}</h4><div class="opts" role="group">${['auto','save','max'].map(k=>`<button class="opt" type="button" data-qp="${k}" aria-pressed="${pref.q===k}"><span class="optx"><b>${t.qp[k][0]}</b><span class="note">${t.qp[k][1]}</span></span></button>`).join('')}</div>
 <label class="note" for="mdl">${t.uModelL}</label><div class="row"><input class="field" id="mdl" value="${esc(pref.model)}" placeholder="claude-sonnet-5-5" autocomplete="off" spellcheck="false" style="flex:1 1 220px"><button class="ghost" id="mdlSave" type="button">${t.save}</button></div>
 <p class="note" style="margin-top:16px">${LLM.provider==='anthropic'?t.uNoteA:LLM.provider==='openai'?t.uNoteO:t.uNote}</p>`}
function bindUsage(){$$('[data-qp]',sheet).forEach(b=>b.onclick=()=>{try{localStorage.setItem('openprofessor.q',b.dataset.qp)}catch(e){}renderSheet();refreshEst()});
 const s=$('#mdlSave',sheet);if(s)s.onclick=()=>{try{localStorage.setItem('openprofessor.model',$('#mdl').value.trim())}catch(e){}toast(T().saved);renderSheet()}}
function refreshEst(){const el=$('#estLine');if(el)el.textContent=planEstimate(MODE)}

function parseLoose(t){return deepPlain(parseLoose0(t))}
function parseLoose0(t){try{return JSON.parse(t)}catch(e){}const f=t.match(/```(?:json)?\s*([\s\S]*?)```/);if(f)try{return JSON.parse(f[1])}catch(e){}
const a=t.search(/[{[]/),b=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));if(a>=0&&b>a)try{return JSON.parse(t.slice(a,b+1))}catch(e){}throw{code:'invalid_json',text:t}}
const errMsg=e=>(T().err[e&&e.code]||T().err.upstream_error)+(e&&e.detail?' ('+e.detail+')':'');
