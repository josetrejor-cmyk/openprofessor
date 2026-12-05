/* OpenProfessor · runner.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ----- review, level exam, case lab, mock board exam: one runner ----- */
async function startReview(){const items=dueOf(C).slice(0,6).map(([k,v])=>({key:k,...v}));if(!items.length)return;busy={k:'gen'};renderCourse();
try{const r=await LLM.json(pReview(C,items),{feat:'review',tier:'default'});const qs=items.map((x,i)=>({key:x.key,label:x.label,mod:x.mod,q:normQ((r.items||[])[i])})).filter(x=>x.q);const all0=qs.length;for(let z=qs.length-1;z>=0;z--)if(qs[z].q.vstate==='bad'||qs[z].q.bad)qs.splice(z,1);const dropped=all0-qs.length;if(!qs.length)throw{code:'invalid_json'};
C.run={type:'review',dropped,qs,i:0,res:[],draft:'',pick:null};busy=null;saveC(true);render()}catch(e){busy=null;renderCourse();showErr(e,startReview)}}
async function startExam(lv){busy={k:'gen'};renderCourse();
try{const r=await LLM.json(pExam(C,lv),{feat:'exam',tier:'default'});const ids=new Set(C.modules.map(m=>m.id));const qs=(r.items||[]).map(x=>({mod:ids.has(String(x.module))?String(x.module):null,label:modTitle(String(x.module))||levelName(lv),q:normQ(x)})).filter(x=>x.q&&x.q.vstate!=='bad'&&!x.q.bad).slice(0,8);if(qs.length<3)throw{code:'invalid_json'};
C.run={type:'exam',level:lv,qs,i:0,res:[],draft:'',pick:null};busy=null;saveC(true);render()}catch(e){busy=null;renderCourse();showErr(e,()=>startExam(lv))}}
async function startLab(m){busy={k:'gen'};renderCourse();const pages=C.matId?retrieve(await matPages(C.matId),m.title+' '+m.outcome,3,9000):[];
try{const r=await LLM.json(pLab(C,m,pages),{feat:'lab',tier:'default'});const qs=(r.parts||[]).map(p=>({mod:m.id,label:m.title,q:normQ({prompt:p.prompt,kind:'open',answer:p.answer,figures:p.figures},{tables:mdTables(r.case)})})).filter(x=>x.q&&x.q.vstate!=='bad'&&!x.q.bad).slice(0,4);if(!qs.length||!r.case)throw{code:'invalid_json'};
C.run={type:'lab',mod:m.id,caseText:str(r.case,6000),visuals:(r.visuals||[]).slice(0,2).map(normVis).filter(Boolean),qs,i:0,res:[],draft:'',pick:null};busy=null;saveC(true);render()}catch(e){busy=null;renderCourse();showErr(e,()=>startLab(m))}}
async function startMock(){busy={k:'gen'};renderCourse();
try{const r=await LLM.json(pMock(C),{feat:'mock',tier:'complex'});const ids=new Set(C.domains.map(d=>d.id));const qs=(r.items||[]).map(x=>({dom:ids.has(String(x.domain))?String(x.domain):null,label:(C.domains.find(d=>d.id===String(x.domain))||{}).name||'',q:normQ(x)})).filter(x=>x.q&&x.q.vstate!=='bad'&&!x.q.bad).slice(0,20);if(qs.length<5)throw{code:'invalid_json'};
C.run={type:'mock',qs,i:0,res:[],draft:'',pick:null,started:Date.now()};busy=null;saveC(true);render()}catch(e){busy=null;renderCourse();showErr(e,startMock)}}
let tick=null;
function renderRun(){const R=C.run,t=T();clearInterval(tick);const head=R.type==='review'?t.runReview:R.type==='lab'?t.labRun(modTitle(R.mod)):R.type==='mock'?t.mockT:t.runExam(R.level);
if(R.done){const sc=R.score;const rows=R.qs.map((x,i)=>{const r=R.res[i]||{};return`<li><span class="tag ${r.v==='correct'?'ok':r.v==='partial'?'prereq':r.v==='skipped'?'':'exception'}">${r.v==='correct'?t.correct:r.v==='partial'?t.partialR:r.v==='skipped'?t.skippedT:r.v==='excluded'?t.excludedT:t.incorrect}</span><span>${esc(x.q.prompt.slice(0,140))}${x.q.prompt.length>140?'…':''}</span></li>`}).join('');
let msg=t.resReview;if(R.type==='exam')msg=sc>=passMark()?t.resPassed:t.resFailed;if(R.type==='lab')msg=sc>=70?t.labPass:t.labFail;if(R.type==='mock')msg=t.mockRes;
let extra='';if(R.type==='mock'){const by={};R.qs.forEach((x,i)=>{if(!x.dom)return;by[x.dom]=by[x.dom]||{n:0,p:0};by[x.dom].n++;const v=R.res[i]?.v;by[x.dom].p+=v==='correct'?1:v==='partial'?.5:0});
extra=`<h3 class="sec-h">${t.byDomain}</h3><ul class="plist">${Object.entries(by).map(([d,o])=>`<li><span class="tag ${o.p/o.n>=.8?'ok':o.p/o.n>=.5?'prereq':'exception'}">${Math.round(100*o.p/o.n)}%</span><span>${esc((C.domains.find(x=>x.id===d)||{}).name||d)}</span></li>`).join('')}</ul><p class="note">${t.elapsed}: ${mmss(R.elapsed||0)}</p>`}
app.innerHTML=`<p class="kick">${head}</p>${R.type!=='review'?`<p class="score">${sc}%</p>`:''}<h2 class="idea">${msg}</h2>${R.dropped?`<p class="note">${t.dropped(R.dropped)}</p>`:''}${extra}<ul class="plist res">${rows}</ul>`;
return bar(t.backPath,()=>{C.run=null;saveC(true);render()})}
const x=R.qs[R.i],q=x.q,r=R.res[R.i];
let h=`<p class="kick">${head} · ${t.kOfN(R.i+1,R.qs.length)}<span class="tag">${esc(x.label)}</span>${R.type==='mock'?`<span class="tag" id="clock">${t.elapsed} ${mmss(Date.now()-R.started)}</span>`:''}</p>`;
if(R.type==='lab')h+=`<details class="panel case" ${R.i===0||!r?'open':''}><summary><b>${t.caseT}</b></summary><div class="prose">${md(R.caseText)}</div>${(R.visuals||[]).map(v=>visHTML(v,{})).join('')}</details>`;
h+=`<div class="q"><p class="lab">${R.type==='review'?t.qLab:t.qNew}</p><div class="prompt">${md(q.prompt)}</div></div>${q.dq&&q.data?dataHTML(q.data):vTag(q)}`;
if(q.kind==='choice')h+=`<div class="opts">${q.options.map((o,i)=>`<button class="opt ${r&&i===q.correct?'right':r&&i===R.pick?'wrong':''}" type="button" data-pick="${i}" aria-pressed="${R.pick===i}" ${r?'disabled':''}>${richI(o)}</button>`).join('')}</div>`;
else if(!r)h+=`<textarea class="ans" id="ans" aria-label="${esc(t.ansL)}" placeholder="${esc(t.ansPh)}">${esc(R.draft)}</textarea>`;else if(r.v!=='skipped')h+=`<ul class="tries"><li>${t.attempt} ${esc(r.ans)}</li></ul>`;
if(r&&r.v==='excluded')h+=`<div class="fb"><b class="h">${t.reportedR}</b></div>`;else if(r)h+=r.v==='correct'?`<div class="fb ok"><b class="h">${t.correct}</b>${esc(r.affirm||'')}</div>`:`<div class="fb hint"><b class="h">${r.v==='partial'?t.partialR:r.v==='skipped'?t.skippedT:t.incorrect}</b>${esc(r.diag||'')}<div class="prose" style="margin-top:8px"><b>${t.expected}:</b> ${md(q.answer)}</div></div>`;
if(busy&&busy.k==='eval')h+=`<div class="think"><span class="orb"></span>${t.loadEval}</div>`;
app.innerHTML=h;mountVis(app);if(R.type==='mock')tick=setInterval(()=>{const c=$('#clock');if(!c||!C||C.run!==R)return clearInterval(tick);c.textContent=t.elapsed+' '+mmss(Date.now()-R.started)},1000);
$$('[data-pick]').forEach(b=>b.onclick=()=>{R.pick=+b.dataset.pick;$$('[data-pick]').forEach(y=>y.setAttribute('aria-pressed',String(y===b)));saveC();bar(t.answer,runAnswer,runSecs(false),false)});
const ta=$('#ans');if(ta){ta.oninput=()=>{R.draft=ta.value;saveC();pri.disabled=!ta.value.trim()};ta.onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();if(!pri.disabled)pri.click()}}}
if(busy)return bar(t.evaluating,null,[],true);
if(r)return bar(R.i+1<R.qs.length?t.next:t.seeRes,runNext,runSecs(true));
bar(t.answer,runAnswer,runSecs(false),q.kind==='choice'?R.pick==null:!R.draft.trim())}
function runSecs(answered){const t=T();const a=[];if(!answered)a.push([t.skipQ,runSkip]);a.push([t.report,()=>{UI={k:'report',where:'run'};renderSheet()}]);a.push([t.leaveRun,runLeave]);return a}
function runSkip(){const R=C.run;R.res[R.i]={v:'skipped',ans:'',diag:'',affirm:''};saveC(true);renderRun()}
function runLeave(){const R=C.run,t=T();clearInterval(tick);C.run=null;saveC(true);render();scrollTo(0,0);toast(t.leftRun,t.undo,()=>{if(!C||C.run)return;C.run=R;saveC(true);render()})}
const mmss=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
async function runAnswer(){const R=C.run,x=R.qs[R.i],q=x.q;const ans=q.kind==='choice'?R.pick:R.draft.trim();if(ans==null||ans==='')return;const shown=q.kind==='choice'?q.options[ans]:ans;
busy={k:'eval'};renderRun();let r;const strict=R.type!=='review';
try{const det=q.dq?gradeData(q,ans):null;if(det&&(det.verdict==='correct'||!strict))r=det;else if(q.kind==='choice'&&ans===q.correct)r={verdict:'correct',affirm:q.answer.split(/(?<=[.!?])\s/)[0]};else r=dqClamp(q,ans,await LLM.json(pEval(C.ul,x.label,q,shown,[],strict),{feat:'grading',tier:strict||C.pro?'default':'quick'}))}
catch(e){busy=null;renderRun();return showErr(e,runAnswer,false)}
busy=null;const v=['correct','partial','wrong'].includes(r.verdict)?r.verdict:'wrong';if(v==='correct')Ledger.win(C.id,x.label).catch(()=>{});else Ledger.add({type:r.etype,belief:r.belief,idea:x.label,topic:C.title,scope:C.id}).catch(()=>{});R.res[R.i]={v,ans:String(shown),diag:str(r.diagnosis,300),affirm:str(r.affirm,300)};saveC(true);renderRun()}
function runNext(){const R=C.run;if(R.i+1<R.qs.length){R.i++;R.draft='';R.pick=null;saveC(true);renderRun();scrollTo({top:0,behavior:'smooth'});return}
const pts=R.res.reduce((a,r)=>a+(r&&r.v==='correct'?1:r&&r.v==='partial'?.5:0),0);const cnt=R.qs.filter((_,i)=>(R.res[i]||{}).v!=='excluded').length;R.score=cnt?Math.round(100*pts/cnt):0;
if(R.type==='review'){R.qs.forEach((x,i)=>{const it=C.srs[x.key];if(!it||(R.res[i]||{}).v==='excluded')return;if(R.res[i]?.v==='correct'){it.step=Math.min(it.step+1,LADDER.length-1);it.due=Date.now()+LADDER[it.step]*DAY}else if(R.res[i]?.v!=='skipped'){it.step=0;it.due=Date.now()+DAY}})}
if(R.type==='exam'){C.exams[R.level]={score:R.score,passed:R.score>=passMark(),ts:Date.now()};
if(R.score<passMark())R.qs.forEach((x,i)=>{if(R.res[i]?.v!=='correct'&&x.mod){const m=C.modules.find(y=>y.id===x.mod);if(m){m.status='weak';m.weak=str(x.q.prompt,240)}}})}
if(R.type==='lab'){const m=C.modules.find(y=>y.id===R.mod);if(m){m.lab={score:R.score,ts:Date.now()};if(R.score>=70){m.status='done';m.mastery=(m.sess??m.mastery)*(.5+R.score/200)}else{m.status='weak';m.weak='case lab: '+R.qs.filter((x,i)=>R.res[i]?.v!=='correct').map(x=>x.q.prompt.slice(0,120)).join(' | ')}}}
if(R.type==='mock'){R.elapsed=Date.now()-R.started;C.dstats={};R.qs.forEach((x,i)=>{if(!x.dom||(R.res[i]||{}).v==='excluded')return;const o=C.dstats[x.dom]||(C.dstats[x.dom]={n:0,pts:0});o.n++;const v=R.res[i]?.v;o.pts+=v==='correct'?1:v==='partial'?.5:0});C.mocks.push({score:R.score,ts:Date.now()})}
R.done=true;saveC(true);renderRun()}
