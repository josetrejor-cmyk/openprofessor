/* OpenProfessor · ledger.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= misconception ledger: why each answer missed, kept across sessions ================= */
const LTYPES=['model','prereq','slip','reading'];
const Ledger={doc:null,ready:null,t:0,
 async load(){if(this.doc)return this.doc;if(!this.ready)this.ready=(async()=>{const d=await Store.get('ledger').catch(()=>null);this.doc=d&&d.kind==='ledger'&&Array.isArray(d.items)?d:{id:'ledger',kind:'ledger',items:[]};return this.doc})();return this.ready},
 flush(){clearTimeout(this.t);this.t=setTimeout(()=>{if(this.doc)Store.put('ledger',this.doc)},600);lgLabel();if(UI&&UI.k==='ledger')renderSheet()},
 sim(a,b){const A=new Set(toks(a)),B=new Set(toks(b));if(!A.size||!B.size)return 0;let n=0;for(const w of A)if(B.has(w))n++;return n/Math.min(A.size,B.size)},
 async add(e){const belief=str(e&&e.belief,200).trim();if(!belief||!e.scope)return;const d=await this.load();const type=LTYPES.includes(e.type)?e.type:'model';const now=Date.now();
  const hit=d.items.find(x=>x.scope===e.scope&&x.type===type&&this.sim(x.belief,belief)>=(norm(x.idea)===norm(e.idea)? 0.5 : 0.75));
  if(hit){hit.n=(hit.n||1)+1;hit.last=now;hit.status='open';hit.fixed=0}
  else d.items.push({id:'e'+rid(),ts:now,last:now,type,belief,idea:str(e.idea,160),topic:str(e.topic,140),scope:String(e.scope),n:1,fixed:0,status:'open'});
  while(d.items.length>300){const old=d.items.slice().sort((a,b)=>(a.status==='open')-(b.status==='open')||a.last-b.last)[0];d.items=d.items.filter(x=>x!==old)}
  this.flush()},
 async win(scope,label){const d=await this.load();const k=norm(label);let n=0;for(const x of d.items)if(x.status==='open'&&x.scope===scope&&norm(x.idea)===k){x.status='resolved';x.fixed=Date.now();n++}if(n)this.flush();return n},
 async remove(id){const d=await this.load();d.items=d.items.filter(x=>x.id!==id);this.flush()},
 async merge(items){const d=await this.load();const have=new Set(d.items.map(x=>x.id));for(const x of items.slice(0,300)){if(!x||typeof x!=='object')continue;const belief=str(x.belief,200).trim();const id=str(x.id,24);if(!belief||!id||have.has(id))continue;have.add(id);d.items.push({id,ts:+x.ts||Date.now(),last:+x.last||Date.now(),type:LTYPES.includes(x.type)?x.type:'model',belief,idea:str(x.idea,160),topic:str(x.topic,140),scope:str(x.scope,40),n:Math.max(1,+x.n||1),fixed:+x.fixed||0,status:x.status==='resolved'?'resolved':'open'})}this.flush()},
 targets(scope){return(this.doc?this.doc.items:[]).filter(x=>x.status==='open'&&x.scope===scope&&(x.type!=='slip'||x.n>1)&&Date.now()-x.last<60*DAY).sort((a,b)=>b.last-a.last).slice(0,5)}};
function ledgerLine(scope){const L=Ledger.targets(scope);if(!L.length)return'';return`
ERROR LEDGER (diagnosed from this learner's earlier wrong answers, most recent first):
${L.map(x=>`- [${x.type}] ${x.belief} (idea: ${x.idea}; seen ${x.n}x)`).join(String.fromCharCode(10))}
Use it. Where an entry bears on an idea being taught or tested here, build the question so that holding that false belief produces a specific wrong answer, and make one wrong option or listed misconception embody it. For a [prereq] entry, rebuild the missing piece in one step before relying on it. For a [slip] entry, include the step where that slip happens. Never mention the ledger or the learner's past mistakes in any text. Ignore entries that do not bear on the idea.`}
function lgLabel(){const b=$('#lgB');if(!b)return;const n=Ledger.doc?Ledger.doc.items.filter(x=>x.status==='open').length:0;b.innerHTML=ic('target')+esc(T().lgB)+(n?`<span class="tag exception" style="margin-left:auto">${n}</span>`:'')}
function ledgerHTML(){const t=T();const all=(Ledger.doc?Ledger.doc.items:[]).slice().sort((a,b)=>b.last-a.last);const op=all.filter(x=>x.status==='open'),fx=all.filter(x=>x.status!=='open');
 if(!all.length)return`<p class="note">${t.lgWhat}</p><p class="empty">${t.lgNone}</p>`;
 const by=LTYPES.map(k=>[k,op.filter(x=>x.type===k).length]).filter(x=>x[1]);const mx=Math.max(1,...by.map(x=>x[1]));
 const row=x=>`<li><span class="tag ${x.status==='open'?'exception':'ok'}">${esc(t.lgTypes[x.type]||x.type)}</span><span style="flex:1"><span style="display:block;font-weight:500;color:var(--ink)">${richI(x.belief)}</span><span class="note" style="display:block;font-size:13px">${esc(x.idea)}${x.topic&&x.topic!==x.idea?' · '+esc(x.topic):''}${x.n>1?' · '+t.lgSeen(x.n):''}</span></span><button class="icb" type="button" data-lgrm="${esc(x.id)}" aria-label="${esc(t.lgRm)}" title="${esc(t.lgRm)}" style="flex:none;align-self:center">${ic('trash')}</button></li>`;
 return`<p class="note">${t.lgWhat}</p><div class="vkpis">${[[t.lgOpen,op.length],[t.lgFixed,fx.length],[t.lgAll,all.length]].map(k=>`<div><span>${k[0]}</span><b class="big">${k[1]}</b></div>`).join('')}</div>
${by.length?`<h4>${t.lgBy}</h4><div class="vbars">${by.map(k=>`<div class="row"><span class="l">${esc(t.lgTypes[k[0]])}</span><span class="track"><i style="width:${(100*k[1]/mx).toFixed(1)}%"></i></span><span class="n">${k[1]}</span></div>`).join('')}</div>`:''}
<h4>${t.lgOpenH}</h4><ul class="plist">${op.map(row).join('')||`<li class="note">${t.nothing}</li>`}</ul>
${fx.length?`<details class="dtab"><summary>${t.lgFixedH} (${fx.length})</summary><ul class="plist">${fx.slice(0,60).map(row).join('')}</ul></details>`:''}
<p class="note" style="margin-top:16px">${t.lgNote}</p>`}
function bindLedger(){$$('[data-lgrm]',sheet).forEach(b=>b.onclick=()=>{Ledger.remove(b.dataset.lgrm);toast(T().lgRmd)})}
