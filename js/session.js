/* OpenProfessor · session.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= quick session lifecycle ================= */
function newSession(goal,extra={}){return{id:'s'+rid(),kind:'session',v:3,ul:LANG,goal,title:'',scope:'',readings:[],ideas:[],pending:[],audit:null,st:{},order:[],pos:0,cards:{},cur:null,sheet:null,done:false,revisit:[],confusions:[],created:Date.now(),matId:null,...extra}}
/* without a model the button opens the Model panel; after a successful connection the panel closes and the topic and the
   kind of study are still on the home screen (afterConnect, see providers.js) */
let afterConnect=false;
async function start(){if(!LLM.provider){afterConnect=true;UI={k:'model'};renderSheet();return}const g=$('#goal').value.trim();if(!g&&!pendingMat)return;
homeDraft='';homeExK=-1;try{sessionStorage.removeItem('openprofessor.draft')}catch(e){}const goal=g||((LANG==='es'?'Dominar el contenido de ':'Master the content of ')+pendingMat.name);let matId=null;if(pendingMat){matId=await storeMat(pendingMat);pendingMat=null}
if(MODE==='route')return startCourse(goal,matId,{adhd:ADHD});if(MODE==='pro')return startCourse(goal,matId,{pro:true,adhd:ADHD,bench:($('#bench')?.value||'').trim()});
S=newSession(goal,{matId,adhd:ADHD});view='session';save(S,true);compile()}
async function openSession(id){const s=await Store.get(id);if(!s)return;S=deepPlain(s);S.ul=S.ul||LANG;view='session';if(S.matId)await matPages(S.matId);if(S.courseId&&(!C||C.id!==S.courseId))C=await Store.get(S.courseId);
if(S.sheet&&S.sheet.k==='why'&&!S.sheet.text&&S.whyCache&&S.whyCache[S.sheet.id])S.sheet.text=S.whyCache[S.sheet.id];
if(!S.ideas.length)return compile();render();if(!S.done&&S.cur&&!S.cards[S.cur.id])enterIdea(true);else prefetch()}
async function compile(retry){if(retry!==true)retry=false;const ctl=new AbortController();busy={k:'compile',ctl};S.ideas=[];S.pending=[];render();
const pages=S.matId?retrieve(await matPages(),S.goal+' '+(S.ctx||''),8,32000):[];
const handle=o=>{o=deepPlain(o);
if(o.t==='meta'){S.title=str(o.title,120)||S.goal;S.scope=str(o.scope,300);S.readings=Array.isArray(o.readings)?o.readings.map(x=>str(x,140)).slice(0,3):[]}
else if(o.t==='idea'&&o.label&&S.ideas.length<(S.pro?8:7)){S.ideas.push({id:'i'+(S.ideas.length+1),label:str(o.label,160),kind:['core','prereq','exception'].includes(o.kind)?o.kind:'core',apply:str(o.apply,200)})}
else if(o.t==='pending'&&Array.isArray(o.items))S.pending=o.items.map(x=>str(x,160)).slice(0,8);renderCompile()};
const os=objStream(handle);
try{await LLM.text(pCompile(S,pages)+(retry?STRICT_RETRY:''),{feat:'map',tier:'default',format:'lines',signal:ctl.signal,onText:({delta})=>os.feed(delta)});os.end()}
catch(e){busy=null;if(e&&e.code==='cancelled')return;return showErr(e,compile)}
if(S.ideas.length<2){busy=null;if(!retry)return compile(true);return showErr({code:'invalid_json'},compile)}
let notes=auditMap();if(notes.length){busy.k='repair';renderCompile();try{const r=await LLM.json(pRepair(S,notes),{feat:'map',tier:'default',signal:ctl.signal});
(r.add||[]).slice(0,2).forEach(a=>{if(a&&a.label&&S.ideas.length<8)S.ideas.push({id:'i'+(S.ideas.length+1),label:str(a.label,160),kind:['core','prereq','exception'].includes(a.kind)?a.kind:'core',apply:str(a.apply,200)})});
if(Array.isArray(r.pending)&&!S.pending.length&&!S.courseId)S.pending=r.pending.map(x=>str(x,160)).slice(0,8)}catch(e){}notes=auditMap()}
S.audit={ok:!notes.length,notes};S.order=S.ideas.map(i=>i.id);S.pos=0;busy=null;save(S,true);enterIdea()}
function auditMap(){const n=[];if(S.ideas.length<3)n.push('fewer than 3 ideas');if(!S.ideas.some(i=>i.kind==='exception'))n.push('missing the exception that changes the answer');if(!S.pending.length&&!S.courseId)n.push('missing the frontier of what stays out');return n}
async function getCard(id,revisit){if(S.cards[id])return S.cards[id];if(inflight[id])return inflight[id];const sess=S;
inflight[id]=(async()=>{const it=sess.ideas.find(x=>x.id===id);const pages=sess.matId?retrieve(await matPages(sess.matId),it.label+' '+it.apply,4,14000):[];let lastErr;
/* at most two calls per card: a card whose figures or table questions fail their checks is written once more; if the
   second one fails too, the failing questions are removed (dropBad) and never scored */
let weak=null;for(let k=0;k<2;k++){try{const raw=await LLM.json(pCard(sess,it,pages,revisit)+(k&&weak&&weak.issues?retryNote(weak.issues):''),{feat:'lesson',tier:'default'});const c=normCard(raw,pages.length?(await matPages(sess.matId)):null,{adhd:sess.adhd});
 const vbad=(c.check&&c.check.vstate==='bad')||(c.transfer&&c.transfer.vstate==='bad');
 if(k===0&&(vbad||cardBad(c))){weak={c,issues:[...((c.check&&c.check.bad)||[]),...((c.transfer&&c.transfer.bad)||[])]};continue}
 if(cardBad(c)&&weak&&!cardBad(weak.c)&&!vbad)break;
 dropBad(c);sess.cards[id]=c;save(sess);return c}catch(e){lastErr=e;if(!e||e.code!=='invalid_json')break}}
if(weak){const c=dropBad(weak.c);sess.cards[id]=c;save(sess);return c}throw lastErr})().finally(()=>delete inflight[id]);return inflight[id]}
const retryNote=issues=>issues.length?`\n\nYour previous card for this idea failed these checks: ${issues.slice(0,5).join('; ')}. Fix them: every table question carries its "data" and "calc", states its join, filters and aggregation, and the option marked correct equals the computed value.`:''
function prefetch(){if(!S||S.done)return;const nx=S.order[S.pos+1];if(nx&&!S.cards[nx]&&!inflight[nx])getCard(nx).catch(()=>{})}
async function enterIdea(keepCur){const id=S.order[S.pos];if(!id)return finish();const revisit=S.order.indexOf(id)<S.pos;
if(!keepCur||!S.cur||S.cur.id!==id)S.cur={id,phase:'learn',bi:0,taps:{},tries:[],hints:[],stuckN:0,helped:false,fb:null,draft:'',pick:null,step:0,ppick:null,teach:null,q:S.cards[id]?.check||S.cards[id]?.transfer||null,revisit};
busy={k:'card'};render();
try{const c=await getCard(id,S.cur.revisit);if(!S||S.order[S.pos]!==id)return;if(!S.cur.q)S.cur.q=c.check||c.transfer||null;setSt(id,'seen');busy=null;save(S,true);render();prefetch()}
catch(e){busy=null;showErr(e,()=>enterIdea(true))}}
/* after the explanation: the check question, or the new case when the check was removed, or nothing to score */
function toQuestions(){const c=S.cur,card=S.cards[c.id];if(card.check){c.phase='check';c.q=card.check;save(S,true);return renderIdea()}if(card.transfer)return toTransfer(false);voidIdea()}
/* every question of this idea failed its checks: nothing is scored, and the idea comes back once at the end with a new card */
function voidIdea(){const c=S.cur;c.phase='void';c.fb=null;S.voided=S.voided||[];if(!S.voided.includes(c.id))S.voided.push(c.id);save(S,true);renderIdea()}
function finish(){const fr=S.ideas.filter(i=>(stOf(i.id)==='friction'||(S.voided||[]).includes(i.id)&&stOf(i.id)!=='mastered')&&!S.revisit.includes(i.id)).map(i=>i.id);
if(fr.length){S.revisit.push(...fr);fr.forEach(id=>delete S.cards[id]);S.order.push(...fr);return enterIdea()}
S.done=true;S.cur=null;save(S,true);if(S.courseId)syncCourse(S);render()}
async function answer(){const c=S.cur,q=c.q;const ans=q.kind==='choice'?c.pick:c.draft.trim();if(ans===null||ans==='')return;
const shown=q.kind==='choice'?q.options[ans]:ans;busy={k:'eval'};render();let r;
try{const det=q.dq?gradeData(q,ans):null;if(det)r=det;else if(q.kind==='choice'&&ans===q.correct)r={verdict:'correct',affirm:q.answer.split(/(?<=[.!?])\s/)[0]};else{const stuck=isStuck(shown),go=o=>LLM.json(pEval(S.ul,idea(c.id).label,q,shown,c.tries,false,{hints:c.hints||[],stuck,...o}),{feat:'grading',tier:S.pro?'default':'quick'});r=await go();if(r.verdict!=='correct'&&hintLeaks(r.hint,q)){try{r=await go({leak:true})}catch(e){}if(hintLeaks(r.hint,q))r.hint=''}if(stuck){r.verdict='wrong';r.etype='';r.belief='';r.stuck=true}}}
catch(e){busy=null;return showErr(e,answer,true)}
busy=null;const v=['correct','partial','wrong'].includes(r.verdict)?r.verdict:'wrong';
if(v==='correct'){c.fb={t:'ok',affirm:str(r.affirm,400)};
if(c.phase==='transfer'){if(!c.helped){setSt(c.id,'mastered');c.fb.mastered=true;Ledger.win(S.courseId||S.id,idea(c.id).label).then(n=>{if(n)toast(T().lgBeat)}).catch(()=>{})}else{setSt(c.id,'friction');c.fb.helpedT=true}c.phase='done'}else c.phase=c.phase+'-ok'}
else{if(r.stuck)c.stuckN=(c.stuckN||0)+1;if(!r.stuck||c.stuckN>=3)c.tries.push(String(shown));c.helped=true;if(r.diagnosis&&!r.stuck)S.confusions=(S.confusions||[]).concat(str(r.diagnosis,200)).slice(-8);setSt(c.id,'friction');
c.fb={t:'hint',v,diag:str(r.diagnosis,300),hint:str(r.hint,400),et:LTYPES.includes(r.etype)?r.etype:''};if(c.fb.hint)c.hints=(c.hints||[]).concat(c.fb.hint).slice(-4);if(!r.stuck)Ledger.add({type:r.etype,belief:r.belief,idea:idea(c.id).label,topic:(C&&C.id===S.courseId&&C.title)||S.title||S.goal,scope:S.courseId||S.id}).catch(()=>{});if(q.kind==='open')c.draft='';c.pick=null;
if(c.tries.length>=2){if(c.phase==='retry'){c.phase='done';c.fb={t:'reveal'};save(S,true);return render()}save(S,true);return teach()}}
save(S,true);render()}
/* a checked table question is graded here when the answer is a number: right if it equals the computed value; a known
   wrong value (a trap the data also computes) gets its targeted hint. Anything else goes to the model, as before. */
function gradeData(q,ans){const v=q.kind==='choice'?optNum(q.options[ans]):parseNum(ans);if(!isFinite(v))return null;
 const want=q.kind==='choice'?optNum(q.options[q.correct]):q.num;if(!isFinite(want))return null;
 if(close(v,want))return{verdict:'correct',affirm:q.answer.split(/(?<=[.!?])\s/)[0]};
 const tp=(q.traps||[]).find(t=>close(v,t.v));if(tp&&tp.hint)return{verdict:'wrong',diagnosis:tp.label?T().trapIs(dqFmt(v,q.unit),tp.label):'',hint:tp.hint,etype:'model',belief:tp.belief};
 return null}
async function teach(){const c=S.cur;busy={k:'teach'};render();const pages=S.matId?retrieve(await matPages(),idea(c.id).label,3,9000):[];
try{const r=await LLM.json(pTeach(S,idea(c.id),c.q,c.tries,pages),{feat:'teach',tier:'default'});let nq=normQ(r.question);if(nq&&nq.bad)nq=null;
c.teach={text:str(r.explanation,1600),visual:normVis(r.visual)};c.helped=true;setSt(c.id,'friction');c.fb={t:'teach'};
if(nq){c.q=nq;c.phase='retry';c.tries=[];c.hints=[];c.stuckN=0;c.draft='';c.pick=null}else c.phase='done';busy=null;save(S,true);render()}
catch(e){busy=null;showErr(e,teach)}}
function toTransfer(skip){const c=S.cur;if(!S.cards[c.id].transfer){if(skip)c.skipped=true;return voidIdea()}c.q=S.cards[c.id].transfer;c.phase='transfer';c.tries=[];c.hints=[];c.stuckN=0;c.fb=null;c.draft='';c.pick=null;c.teach=null;c.helped=false;if(skip)c.skipped=true;save(S,true);render();scrollTo({top:0,behavior:'smooth'})}
function nextIdea(){audStop();S.pos++;S.cur=null;S.sheet=null;save(S,true);enterIdea();scrollTo({top:0,behavior:'smooth'})}
function giveUp(){const c=S.cur;c.phase='done';c.fb={t:'reveal'};setSt(c.id,'friction');save(S,true);render()}
