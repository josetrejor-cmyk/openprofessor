/* OpenProfessor · course.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= full path (curriculum) ================= */
const LADDER=[1,3,7,16,35,90];
const coursePct=c=>c.modules&&c.modules.length?Math.round(100*c.modules.reduce((a,m)=>a+(m.mastery||0),0)/c.modules.length):0;
const dueOf=c=>Object.entries(c.srs||{}).filter(([k,v])=>v.due<=Date.now());
function saveC(now){return save(C,now)}
function startCourse(goal,matId,opt={}){C={id:'c'+rid(),kind:'course',v:2,ul:LANG,goal,title:'',target:'',levels:{},modules:[],audit:null,matId,srs:{},exams:{},run:null,created:Date.now(),pro:!!opt.pro,adhd:!!opt.adhd,bench:opt.bench||'',benches:[],domains:[],comps:[],dstats:{},mocks:[]};S=null;view='course';saveC(true);(C.pro?compilePro:compileCourse)()}
async function openCourse(id){const c=(C&&C.id===id)?C:await Store.get(id);if(!c)return;C=deepPlain(c);C.mocks=C.mocks||[];C.dstats=C.dstats||{};C.benches=C.benches||[];C.domains=C.domains||[];C.comps=C.comps||[];C.ul=C.ul||LANG;S=null;view='course';if(C.matId)await matPages(C.matId);if(!C.modules.length)return(C.pro?compilePro:compileCourse)();render()}
/* streams a reply made of JSON records and hands each one over as soon as it is complete (see objStream in util.js) */
async function streamLines(prompt,opt,ctl,handle){const os=objStream(o=>handle(deepPlain(o)));
await LLM.text(prompt,{format:'lines',...opt,signal:ctl.signal,onText:({delta})=>os.feed(delta)});os.end()}
const mkMod=(o,id)=>({id,level:Math.min(4,Math.max(1,+o.level||1)),title:str(o.title,120),outcome:str(o.outcome,260),topics:(o.topics||[]).map(x=>str(x,120)).slice(0,8),pre:(o.prereqs||[]).map(String),prereqs:[],sids:[],status:'todo',mastery:0,pend:[]});
async function compileCourse(retry){if(retry!==true)retry=false;const ctl=new AbortController();busy={k:'curr',ctl};C.modules=[];C.levels={};C.audit=null;render();
const pages=C.matId?retrieve(await matPages(C.matId),C.goal,10,40000):[];const src={};
try{await streamLines(pCurriculum(C,pages)+(retry?STRICT_RETRY:''),{tier:'default',feat:'path'},ctl,o=>{
if(o.t==='meta'){C.title=str(o.title,140)||C.goal;C.target=str(o.target,400)}
else if(o.t==='level'&&+o.n>=1&&+o.n<=4)C.levels[+o.n]={name:str(o.name,40),capstone:str(o.capstone,500)};
else if(o.t==='module'&&o.title&&C.modules.length<28){const id='m'+(C.modules.length+1);if(o.id)src[String(o.id)]=id;C.modules.push(mkMod(o,id))}renderCourse()})}
catch(e){busy=null;if(e&&e.code==='cancelled')return;return showErr(e,compileCourse)}
if(C.modules.length<3){busy=null;if(!retry)return compileCourse(true);return showErr({code:'invalid_json'},compileCourse)}
C.modules.forEach(m=>{m.prereqs=m.pre.map(p=>src[p]).filter(x=>x&&x!==m.id);delete m.pre});
busy.k='curaudit';renderCourse();let added=[];
try{const r=await LLM.json(pCurAudit(C),{feat:'audit',tier:'default',signal:ctl.signal});(r.missing||[]).slice(0,4).forEach(x=>{if(!x||!x.title)return;const m=mkMod(x,'m'+(C.modules.length+1));m.level=Math.min(4,Math.max(1,+x.level||2));m.audit=str(x.why,200);delete m.pre;C.modules.push(m);added.push(m.title)})}catch(e){if(e&&e.code==='cancelled')return}
C.modules.sort((a,b)=>a.level-b.level);C.audit={added};busy=null;saveC(true);render()}

/* ----- PRO: blueprint vs credentials -> curriculum -> coverage audit -> board examiner ----- */
async function compilePro(retry){if(retry!==true)retry=false;const ctl=new AbortController();busy={k:'bp',ctl};Object.assign(C,{modules:[],levels:{},benches:[],domains:[],comps:[],audit:null});render();
const pages=C.matId?retrieve(await matPages(C.matId),C.goal+' '+C.bench,12,60000):[];const dmap={},kmap={},bmap={},src={};
try{await streamLines(pBlueprint(C,pages)+(retry?STRICT_RETRY:''),{tier:'complex',feat:'blueprint'},ctl,o=>{
if(o.t==='meta'){C.title=str(o.title,140)||C.goal;C.target=str(o.target,500);C.basis=str(o.basis,600)}
else if(o.t==='bench'&&o.name&&C.benches.length<8){const id='b'+(C.benches.length+1);bmap[String(o.id)]=id;C.benches.push({id,name:str(o.name,60),body:str(o.body,80),certifies:str(o.certifies,300)})}
else if(o.t==='domain'&&o.name&&C.domains.length<16){const id='d'+(C.domains.length+1);dmap[String(o.id)]=id;C.domains.push({id,name:str(o.name,100),weight:Math.max(0,+o.weight||0),bench:(o.bench||[]).map(x=>bmap[String(x)]).filter(Boolean)})}
else if(o.t==='comp'&&o.can&&dmap[String(o.domain)]&&C.comps.length<160){const id='k'+(C.comps.length+1);kmap[String(o.id)]=id;C.comps.push({id,domain:dmap[String(o.domain)],can:str(o.can,240),bloom:str(o.bloom,12),level:Math.min(4,Math.max(1,+o.level||2))})}
renderCourse()})}catch(e){busy=null;if(e&&e.code==='cancelled')return;return showErr(e,compilePro)}
if(C.comps.length<8){busy=null;if(!retry)return compilePro(true);return showErr({code:'invalid_json'},compilePro)}
const wsum=C.domains.reduce((a,d)=>a+d.weight,0)||1;C.domains.forEach(d=>d.weight=Math.round(100*d.weight/wsum));
busy.k='pc';renderCourse();let tries=0;
proCur:for(;;){C.modules=[];C.levels={};
try{await streamLines(pProCurriculum(C)+(tries?STRICT_RETRY:''),{tier:'complex',feat:'path'},ctl,o=>{
if(o.t==='level'&&+o.n>=1&&+o.n<=4)C.levels[+o.n]={name:str(o.name,40),capstone:str(o.capstone,600)};
else if(o.t==='module'&&o.title&&C.modules.length<70){const id='m'+(C.modules.length+1);if(o.id)src[String(o.id)]=id;const m=mkMod(o,id);m.domain=dmap[String(o.domain)]||null;m.comps=(o.comps||[]).map(x=>kmap[String(x)]||(C.comps.some(k=>k.id===String(x))?String(x):null)).filter(Boolean);C.modules.push(m)}
renderCourse()})}catch(e){busy=null;if(e&&e.code==='cancelled')return;return showErr(e,compilePro)}
if(C.modules.length<5&&!tries++)continue proCur;break}
if(C.modules.length<5){busy=null;return showErr({code:'invalid_json'},compilePro)}
C.modules.forEach(m=>{m.prereqs=(m.pre||[]).map(p=>src[p]).filter(x=>x&&x!==m.id);delete m.pre});
busy.k='cov';renderCourse();let unc=uncovered();
if(unc.length){try{const r=await LLM.json(pCoverage(C,unc),{feat:'audit',tier:'default',signal:ctl.signal});
(r.assign||[]).forEach(a=>{const m=C.modules.find(x=>x.id===String(a.module));if(m&&C.comps.some(k=>k.id===String(a.comp))&&!m.comps.includes(String(a.comp)))m.comps.push(String(a.comp))});
(r.new||[]).slice(0,12).forEach(x=>{if(!x||!x.title)return;const m=mkMod(x,'m'+(C.modules.length+1));delete m.pre;m.domain=C.domains.some(d=>d.id===String(x.domain))?String(x.domain):null;m.comps=(x.comps||[]).map(String).filter(k=>C.comps.some(c=>c.id===k));m.cov=true;C.modules.push(m)})}catch(e){if(e&&e.code==='cancelled')return}}
busy.k='curaudit';renderCourse();const added=[];
try{const r=await LLM.json(pProAudit(C),{feat:'audit',tier:'complex',signal:ctl.signal});(r.missing||[]).slice(0,6).forEach(x=>{if(!x||!x.can||!x.module||!x.module.title)return;const d=C.domains.find(y=>y.id===String(x.domain))||C.domains[0];const kid='k'+(C.comps.length+1);
C.comps.push({id:kid,domain:d.id,can:str(x.can,240),bloom:str(x.bloom,12),level:Math.min(4,Math.max(1,+x.level||3)),audit:true});const m=mkMod({...x.module,level:x.level},'m'+(C.modules.length+1));delete m.pre;m.domain=d.id;m.comps=[kid];m.audit=str(x.why,200);C.modules.push(m);added.push(m.title)})}catch(e){if(e&&e.code==='cancelled')return}
C.modules.sort((a,b)=>a.level-b.level);C.audit={added,uncovered:uncovered()};busy=null;saveC(true);render()}
const uncovered=()=>C.comps.filter(k=>!C.modules.some(m=>(m.comps||[]).includes(k.id))).map(k=>k.id);
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
function readiness(){return C.domains.map(d=>{const ks=C.comps.filter(k=>k.domain===d.id).map(k=>k.id);const mods=C.modules.filter(m=>(m.comps||[]).some(k=>ks.includes(k))||m.domain===d.id);
const mastery=avg(mods.map(m=>m.mastery||0));const sr=Object.values(C.srs||{}).filter(s=>mods.some(m=>m.id===s.mod));const retention=sr.length?avg(sr.map(s=>Math.min(1,s.step/3))):0;
const ex=C.dstats&&C.dstats[d.id];const exam=ex&&ex.n?ex.pts/ex.n:null;const parts=[[mastery,.4],[retention,.3]];if(exam!=null)parts.push([exam,.3]);
const r=parts.reduce((a,p)=>a+p[0]*p[1],0)/parts.reduce((a,p)=>a+p[1],0);return{...d,mastery,retention,exam,r:Math.round(100*r),mods:mods.length,ks:ks.length}})}
function benchReady(rd,b){const ds=rd.filter(d=>d.bench.includes(b.id));const w=ds.reduce((a,d)=>a+(d.weight||1),0);return w?Math.round(ds.reduce((a,d)=>a+d.r*(d.weight||1),0)/w):0}

function nextModule(c=C){const ok=s=>s==='done'||s==='partial'||s==='lab';const ready=m=>(m.prereqs||[]).every(p=>{const x=c.modules.find(y=>y.id===p);return!x||ok(x.status)});
return c.modules.find(m=>m.status==='weak')||c.modules.find(m=>m.status==='lab')||c.modules.find(m=>m.status!=='done'&&ready(m))||c.modules.find(m=>m.status!=='done')}
const levelDone=lv=>C.modules.filter(m=>m.level===lv).every(m=>m.status==='done'||(!C.pro&&m.status==='partial'));
async function openModule(m){if(C.pro&&m.status==='lab')return startLab(m);const last=m.sids[m.sids.length-1];if(last){const s=await Store.get(last);if(s&&!s.done)return openSession(last)}startModule(m)}
function startModule(m){const done=C.modules.filter(x=>x.id!==m.id&&['done','partial','lab'].includes(x.status)).map(x=>x.title);
const depth=['','introductory but rigorous','intermediate','advanced','expert: hard cases, judgment, subtle mistakes'][m.level];
const comps=C.pro?C.comps.filter(k=>(m.comps||[]).includes(k.id)):[];
const ctx=`CONTEXT: this session is module «${m.title}» (level ${m.level}: ${levelName(m.level)}) of the study path «${C.title}», which leads to: ${C.target}
Module outcome: ${m.outcome}
Module subtopics: ${(m.pend.length?m.pend:m.topics).join('; ')}
${comps.length?`Competencies this module must build (professional blueprint):\n${comps.map(k=>`- ${k.can} [${k.bloom}]`).join('\n')}\n`:''}${m.sids.length?`This is part ${m.sids.length+1} of the module: cover what was left.`:''}${m.weak?`\nReinforcement: the learner missed: ${m.weak}`:''}
Modules already worked on: ${done.join('; ')||'none'}. Do not repeat them; build on them.
Depth: ${depth}.${C.pro?`\nPROFESSIONAL STANDARD: certification-exam rigor (${C.benches.map(b=>b.name).join(', ')}). Use realistic numbers and situations, name the governing standards, frameworks or formulas when relevant (only when sure), and teach the traps exam writers use.`:''}
Pacing: keep this session to 3 to 5 ideas so it stays light. Whatever else the module needs goes to "pending" and continues in the next part. Nothing is dropped, it is spread out.
In "pending" list ONLY subtopics of THIS module that do not fit in this session (empty if everything fits).`;
S=newSession(`${m.title} (${C.title})`,{courseId:C.id,modId:m.id,matId:C.matId,ctx,ul:C.ul,pro:!!C.pro,adhd:!!C.adhd});m.sids.push(S.id);if(m.status==='todo')m.status='active';saveC(true);view='session';save(S,true);compile()}
async function syncCourse(s){const c=(C&&C.id===s.courseId)?C:await Store.get(s.courseId);if(!c)return;const m=c.modules.find(x=>x.id===s.modId);if(!m)return;
const ms=s.ideas.filter(i=>s.st[i.id]?.s==='mastered');m.sess=s.ideas.length?ms.length/s.ideas.length:0;m.mastery=c.pro?m.sess*(m.lab&&m.lab.score>=70?.5+m.lab.score/200:.5):m.sess;m.pend=s.pending.slice(0,8);
m.status=s.pending.length?'partial':(c.pro&&!(m.lab&&m.lab.score>=70)?'lab':'done');m.weak=null;
c.srs=c.srs||{};ms.forEach(i=>{c.srs[s.id+'~'+i.id]={label:i.label,mod:m.id,due:Date.now()+DAY,step:0}});C=c;await save(c,true)}
const compDone=()=>{const busyK=busy&&['curr','curaudit','bp','pc','cov'].includes(busy.k);return busyK};
function renderCourse(){if(view!=='course'||!C)return;$('#mapB').hidden=true;const t=T();document.title=(C.title||t.path)+' · OpenProfessor';if(C.run)return renderRun();
const comp=compDone();const nx=!comp&&C.modules.length?nextModule():null;const due=dueOf(C);
let h=`<p class="kick">${C.pro?'<span class="tag prereq">Pro</span> ':''}${C.adhd?`<span class="tag ok">${t.easyTag}</span> `:''}${comp?t.designing:t.path}${C.modules.length?' · '+t.modules(C.modules.length):''}${C.pro&&C.comps.length?' · '+t.compsT(C.comps.length):''}${!comp&&C.modules.length?' · '+t.mastered(coursePct(C)):''}</p><h2 class="idea">${esc(C.title||C.goal)}</h2>${C.target?`<div class="prose"><p>${esc(C.target)}</p></div>`:''}`;
if(!comp&&C.modules.length)h+=`<div class="meter"><i style="width:${coursePct(C)}%"></i></div>`;
let bench='';if(C.pro&&C.benches.length){bench+=`<p class="kick" style="margin-top:12px">${t.benchT}</p><ul class="plist">${C.benches.map(b=>`<li><span class="tag prereq">${esc(b.name)}</span><span>${esc(b.body)}${b.certifies?' · '+esc(b.certifies):''}</span></li>`).join('')}</ul>`;if(C.basis)bench+=`<p class="note">${t.basis}: ${esc(C.basis)}</p>`}
if(!comp&&nx)h+=`<button class="resume" type="button" id="nextB">${ring(Math.round((nx.mastery||0)*100))}<span class="tx"><small>${t.upNext} · ${t.level(nx.level)}</small><b>${esc(nx.title)}</b><small>${richI(nx.outcome)}</small><small>${t.estM}</small></span></button>`;
if(C.pro&&!comp&&C.domains.length&&C.modules.length){const rd=readiness();
h+=`<section class="lvl"><h3>${t.readiness}</h3><div class="rgrid">${C.benches.map(b=>{const v=benchReady(rd,b);return`<div class="rcard"><span>${esc(b.name)}</span><b class="big">${v}%</b><div class="meter"><i style="width:${v}%"></i></div></div>`}).join('')}</div>
<details class="dtab"><summary>${t.byDomain}</summary><div class="scroll"><table class="dt"><thead><tr><th>${t.domain}</th><th class="n">${t.weight}</th><th class="n">${t.mastery}</th><th class="n">${t.retention}</th><th class="n">${t.examAcc}</th><th class="n">%</th></tr></thead><tbody>${rd.map(d=>`<tr><td>${esc(d.name)}</td><td class="n">${d.weight}%</td><td class="n">${Math.round(d.mastery*100)}</td><td class="n">${Math.round(d.retention*100)}</td><td class="n">${d.exam==null?'·':Math.round(d.exam*100)}</td><td class="n"><b>${d.r}</b></td></tr>`).join('')}</tbody></table></div>
<p class="note">${t.readNote}</p></details>
<div class="cap ${C.mocks.length&&C.mocks[C.mocks.length-1].score>=80?'passed':''}"><span class="tx"><b>${t.mockT}</b>${t.mockD}${C.mocks.length?`<br><span class="tag">${t.lastMock(C.mocks[C.mocks.length-1].score)}</span>`:''}</span><button class="ghost" type="button" id="mockB">${t.mockStart}</button></div></section>`}
if(C.pro&&comp&&C.domains.length&&!C.modules.length)h+=`<p class="kick" style="margin-top:22px">${t.domainsT(C.domains.length)}</p><ul class="cmap">${C.domains.map(d=>`<li><span class="tag">${d.weight}%</span><b>${esc(d.name)}</b><span class="note">${C.comps.filter(k=>k.domain===d.id).length}</span></li>`).join('')}</ul>`;
if(C.audit){bench+=`<div class="audit">${C.audit.added.length?esc(t.auditAdded(C.audit.added.length,C.audit.added.join('; '))):t.auditNone}</div>`;
if(C.pro){const u=C.audit.uncovered||[];bench+=`<div class="audit ${u.length?'bad':''}">${t.coverage(C.comps.length-u.length,C.comps.length)}${u.length?' '+t.uncoveredT+' '+esc(u.map(id=>C.comps.find(k=>k.id===id)?.can).join('; ')):''}</div>`}}
if(bench)h+=comp?bench:`<details class="dtab"><summary>${t.howBuilt}</summary>${bench}</details>`;
if(!comp&&due.length)h+=`<button class="resume" type="button" id="revB"><small>${t.runReview}</small><b>${t.reviewDue(due.length)}</b><small>${t.reviewSub}</small></button>`;
const openLv=comp?0:(nx?nx.level:0);
for(let lv=1;lv<=4;lv++){const mods=C.modules.filter(m=>m.level===lv);if(!mods.length&&!C.levels[lv])continue;const ex=C.exams[lv];const done=mods.filter(m=>m.status==='done').length;const fold=!comp&&openLv&&lv!==openLv&&!(mods.length&&levelDone(lv)&&!(ex&&ex.passed));
h+=`${fold?'<details class="lvl lvlx" data-lv="'+lv+'"><summary>':'<section class="lvl" data-lv="'+lv+'">'}<h3>${t.level(lv)} · ${esc(levelName(lv))}<small>${done}/${mods.length}</small></h3>${fold?'</summary>':''}<ul class="mods">${mods.map(m=>{const st=m.status;const pre=m.prereqs.map(p=>C.modules.find(y=>y.id===p)).filter(y=>y&&!['done','partial','lab'].includes(y.status));
return`<li><button class="mod ${st} ${nx===m?'next':''}" type="button" data-mod="${m.id}"><i></i><span class="tx"><b>${esc(m.title)}</b><span>${esc(m.outcome)}</span><span class="meta">${st==='done'?`<span class="tag ok">${t.doneT} · ${Math.round(m.mastery*100)}%</span>`:st==='partial'?`<span class="tag prereq">${t.partT} · ${Math.round(m.mastery*100)}%</span>`:st==='lab'?`<span class="tag prereq">${t.labPending}</span>`:st==='weak'?`<span class="tag exception">${t.weakT}</span>`:st==='active'?`<span class="tag prereq">${t.activeT}</span>`:''}${C.pro&&m.comps&&m.comps.length?`<span class="tag">${t.compsT(m.comps.length)}</span>`:''}${m.lab?`<span class="tag ${m.lab.score>=70?'ok':'exception'}">${t.labT} ${m.lab.score}%</span>`:''}${m.audit?`<span class="tag gen" title="${esc(m.audit)}">${t.auditTag}</span>`:''}${pre.length&&st==='todo'?`<span class="tag">${t.requires}: ${esc(pre.map(y=>y.title).join(', '))}</span>`:''}</span></span></button></li>`}).join('')}</ul>
${C.levels[lv]?`<div class="cap ${ex&&ex.passed?'passed':''}"><span class="tx"><b>${t.levelExam}</b>${esc(C.levels[lv].capstone)}${ex?`<br><span class="tag ${ex.passed?'ok':'exception'}">${ex.passed?t.passedX(ex.score):t.failedX(ex.score,passMark())}</span>`:''}${!levelDone(lv)?`<br><span class="note">${t.examLocked}</span>`:''}</span>${levelDone(lv)&&!comp?`<button class="ghost" type="button" data-exam="${lv}">${ex?t.retake:t.takeExam}</button>`:''}</div>`:''}${fold?'</details>':'</section>'}`}
if(comp)h+=`<div class="think"><span class="orb"></span>${({bp:t.bpBuild,pc:t.curBuild,cov:t.covRun,curaudit:t.auditRun,curr:t.thinkPath})[busy.k]}</div>`;
if(busy&&busy.k==='gen')h+=`<div class="think"><span class="orb"></span>${t.genQ}</div>`;
app.innerHTML=h;$$('[data-mod]').forEach(b=>b.onclick=()=>{if(!busy)openModule(C.modules.find(m=>m.id===b.dataset.mod))});$$('[data-exam]').forEach(b=>b.onclick=()=>{if(!busy)startExam(+b.dataset.exam)});if($('#revB'))$('#revB').onclick=()=>{if(!busy)startReview()};if($('#mockB'))$('#mockB').onclick=()=>{if(!busy)startMock()};if($('#nextB'))$('#nextB').onclick=()=>{if(!busy&&nx)openModule(nx)};
if(comp||busy)return bar('',null);
const secs=[];if(due.length)secs.push([t.reviewN(due.length),startReview]);
if(nx)bar(t.continueM(nx.title.length>28?nx.title.slice(0,26)+'…':nx.title),()=>openModule(nx),secs);else bar(due.length?t.reviewN(due.length):t.backHome,due.length?startReview:goHome,[])}
const passMark=()=>C&&C.pro?85:80;
