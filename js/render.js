/* OpenProfessor · render.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= rendering ================= */
function render(){applyLang();renderSheet();if(view==='sample'&&SP)return renderSample();if(view==='home'||(!S&&!C))return renderHome();document.body.dataset.view=view;renderRail();if(view==='course')return renderCourse();if(!S)return renderHome();
$('#mapB').hidden=!S.ideas.length;document.title=(S.title||'')+' · OpenProfessor';if(busy&&(busy.k==='compile'||busy.k==='repair'))return renderCompile();if(S.done)return renderSummary();renderIdea()}
function crumb(){if(!S||!S.courseId||!C)return'';return`<button class="crumb" type="button" id="toPath">${esc(C.title||T().path)}</button> · `}
function bindCrumb(){const b=$('#toPath');if(b)b.onclick=()=>{flush();const id=S.courseId;S=null;openCourse(id)}}
function mapHTML(){return`<nav class="map" data-title="${esc(T().ledger)}">${S.ideas.map(i=>`<button class="node ${stOf(i.id)} ${i.kind} ${S.cur&&S.cur.id===i.id?'cur':''}" type="button" data-m title="${esc(i.label)}"><i></i><span>${richI(i.label)}</span></button>`).join('')}</nav>`}
function renderCompile(){if(view!=='session')return;const b=busy||{},t=T();
app.innerHTML=`<p class="kick">${crumb()}${S.matId?t.withMat:''}${t.mapping}</p><h2 class="idea">${esc(S.title||S.goal)}</h2>
${S.scope?`<div class="prose"><p>${esc(S.scope)}</p></div>`:''}
${S.readings.length?`<p class="note">${t.readAs}</p><div class="readings">${S.readings.map(r=>`<button class="chip" type="button" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>`:''}
<p class="kick" style="margin-top:22px">${t.cannotSkip}</p><ul class="cmap">${S.ideas.map(i=>`<li><span class="tag ${i.kind}">${t.kind[i.kind]}</span><b>${richI(i.label)}</b></li>`).join('')}</ul>
${S.pending.length?`<p class="kick">${S.courseId?t.modLeft:t.leftOut}</p><ul class="cmap">${S.pending.map(p=>`<li><span class="tag">${t.pendingT}</span><span>${esc(p)}</span></li>`).join('')}</ul>`:''}
<div class="think"><span class="orb"></span>${b.k==='repair'?t.auditing:t.thinkMap}</div>`;bindCrumb();
$$('[data-r]').forEach(x=>x.onclick=()=>{if(busy?.ctl)busy.ctl.abort();S.goal=S.goal+' ('+x.dataset.r+')';compile()});bar('',null)}
function questionHTML(c){const q=c.q,t=T();const lab=c.phase.startsWith('transfer')?t.qNew:c.phase.startsWith('retry')?t.qRetry:t.qLab;const locked=c.phase.endsWith('-ok')||c.phase==='done';
let h=`<div class="q"><p class="lab">${lab}</p><div class="prompt">${md(q.prompt)}</div></div>${q.dq&&q.data?dataHTML(q.data)+`<p class="vstate"><span class="tag ok">${t.dqOk}</span></p>`:vTag(q)}`;
if(q.kind==='choice')h+=`<div class="opts">${q.options.map((o,i)=>`<button class="opt ${locked&&i===q.correct?'right':''}" type="button" data-pick="${i}" aria-pressed="${c.pick===i}" ${locked?'disabled':''}>${richI(o)}</button>`).join('')}</div>`;
else if(!locked)h+=`<textarea class="ans" id="ans" aria-label="${esc(t.ansL)}" placeholder="${esc(t.ansPh)}">${esc(c.draft)}</textarea>`;
if(c.tries.length)h+=`<ul class="tries">${c.tries.map(x=>`<li>${t.attempt} ${esc(x)}</li>`).join('')}</ul>`;return h}
function srcHTML(card){const t=T();return card.sources&&card.sources.length?`<p class="kick">${t.backed} ${card.sources.map(s=>s.p?`<button class="cite" type="button" data-p="${s.p}">p.${s.p}</button> <span class="tag ${s.ok?'ok':'exception'}">${s.ok?t.qOk:t.qBad}</span>`:'').join(' ')}</p>`:''}
function cardHTML(card,full){const t=T();let h='';
if(card.format==='example'&&card.example){const ex=card.example;const n=full||!S.adhd?ex.steps.length:(S.cur.step||0);h+=`<div class="panel"><p class="kick"><span class="tag gen">${t.exTag}</span></p><div class="prose">${md(ex.setup)}</div><ol class="steps">${ex.steps.slice(0,n).map(s=>`<li>${inline(esc(s))}</li>`).join('')}</ol>${n>=ex.steps.length?`<p class="take">${inline(esc(ex.result))}</p>`:''}</div>`}
if(card.format==='compare'){const k=card.compare;const side=x=>`<div><h5>${esc(x.title)}</h5><ul>${x.points.map(p=>`<li>${inline(esc(p))}</li>`).join('')}</ul></div>`;h+=`<div class="panel"><div class="cmp">${side(k.a)}${side(k.b)}</div>${k.takeaway?`<p class="take">${inline(esc(k.takeaway))}</p>`:''}</div>`}
if(card.format==='explore'&&full){const E=card.explore;h+=`<div class="panel"><p class="note">${richI(E.intro)}</p><p class="note">${t.formula} <code>${esc(E.outputs[0].expr)}</code></p></div>`}
else if(card.format==='explore'){const E=card.explore;h+=`<div class="panel" id="explore"><p class="note">${richI(E.intro)}</p><label class="note" for="pv">${esc(E.param.label)}: <b id="pvL"></b></label><input type="range" id="pv" min="${E.param.min}" max="${E.param.max}" step="${E.param.step}"><div class="outs" id="outs"></div><svg class="plot" id="plot" viewBox="0 0 600 170" aria-hidden="true"></svg><p class="note">${t.formula} <code>${esc(E.outputs[0].expr)}</code></p></div>`}
if(card.format==='predict'){const P=card.predict;const pk=full?P.correct:S.cur.ppick;h+=`<div class="panel"><p class="kick">${t.predict}</p><div class="prose">${md(P.setup)}</div><div class="opts">${P.options.map((o,i)=>`<button class="opt ${pk!=null&&i===P.correct?'right':pk===i?'wrong':''}" data-pp="${i}" type="button" ${pk!=null?'disabled':''}>${richI(o)}</button>`).join('')}</div>${pk!=null?`<div class="reveal">${md(P.reveal)}</div>`:''}</div>`}
return h}
function mountExplore(card){const E=card.explore,P=E.param,el=$('#explore');if(!el)return;const fns=E.outputs.map(o=>compileExpr(o.expr,[P.name]));const inp=$('#pv');inp.value=S.cur.pv??P.value;
const xs=[...Array(61)].map((_,i)=>P.min+(P.max-P.min)*i/60);const ys=xs.map(x=>{try{return fns[0]({[P.name]:x})}catch(e){return NaN}}).map(y=>isFinite(y)?y:NaN);
const fin=ys.filter(isFinite);const lo=Math.min(...fin),hi=Math.max(...fin);const X=x=>20+560*(x-P.min)/(P.max-P.min),Y=y=>150-130*(hi===lo?.5:(y-lo)/(hi-lo));
const path=xs.map((x,i)=>isFinite(ys[i])?`${i&&isFinite(ys[i-1])?'L':'M'}${X(x).toFixed(1)} ${Y(ys[i]).toFixed(1)}`:'').join(' ');
const draw=()=>{const v=+inp.value;S.cur.pv=v;$('#pvL').textContent=fmt(v)+(P.unit?' '+P.unit:'');
$('#outs').innerHTML=E.outputs.map((o,i)=>{let y;try{y=fns[i]({[P.name]:v})}catch(e){y=NaN}return`<div><span>${esc(o.label)}</span><span class="big">${fmt(y)}</span> ${esc(o.unit)}</div>`}).join('');
let y0;try{y0=fns[0]({[P.name]:v})}catch(e){y0=NaN}
$('#plot').innerHTML=`<line x1="20" y1="150" x2="580" y2="150" stroke="currentColor" stroke-opacity=".2"/><path d="${path}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>${isFinite(y0)?`<line x1="${X(v)}" y1="18" x2="${X(v)}" y2="150" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 4"/><circle cx="${X(v)}" cy="${Y(y0)}" r="6" fill="var(--acc)"/>`:''}<text x="20" y="166" font-size="11" fill="currentColor" opacity=".55">${esc(fmt(P.min))}</text><text x="580" y="166" font-size="11" fill="currentColor" opacity=".55" text-anchor="end">${esc(fmt(P.max))}</text><text x="20" y="12" font-size="11" fill="currentColor" opacity=".55">${esc(E.outputs[0].label)}</text>`};
inp.oninput=()=>{draw();save(S)};draw()}
function fbHTML(c){const f=c.fb,t=T();if(!f)return'';
if(f.t==='ok'){const head=f.mastered?t.okMastered:f.helpedT?t.okHelped:c.phase==='check-ok'?t.okCheck:t.okRetry;return`<div class="fb ok"><b class="h">${head}</b>${f.affirm?esc(f.affirm):''}</div>`}
if(f.t==='hint')return`<div class="fb hint"><b class="h">${f.v==='partial'?t.partial:t.notYet}</b>${f.et&&f.et!=='model'?`<span class="tag exception" style="margin-right:8px">${esc(t.lgTypes[f.et])}</span>`:''}${esc(f.diag)}${f.hint?`<p class="sq">${esc(f.hint)}</p>`:''}</div>`;
if(f.t==='teach')return`<div class="fb teach"><b class="h">${t.teachH}</b><div class="prose">${md(c.teach.text)}</div>${c.teach.visual?visHTML(c.teach.visual,vst(c,'teach')):''}</div>`;
if(f.t==='reveal')return`<div class="fb teach"><b class="h">${t.answerH}</b><div class="prose">${md(c.q.answer)}</div><p class="note">${t.revisitNote}</p></div>`;return''}
function biteBar(c,card){const G=card.guided?1:0,L=learnN(card),n=L+G+2;const cur=c.phase==='learn'?(c.bi||0):c.phase==='guided'?L:c.phase==='done'||c.phase==='void'?n:(c.phase.startsWith('transfer')?L+G+1:L+G);
return`<div class="bites" role="progressbar" aria-label="${esc(T().stepOf(Math.min(cur+1,n),n))}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${cur}">${[...Array(n)].map((_,k)=>`<i class="${k<cur?'d':k===cur?'c':''}"></i>`).join('')}</div>`}
function tapHTML(tp,st){const t=T();const picked=(st&&st.picked)||[];const done=!!(st&&st.ok);const last=picked[picked.length-1];
return`<div class="tap"><b>${esc(tp.q)}</b><div class="opts">${tp.options.map((o,i)=>`<button class="opt ${picked.includes(i)?(i===tp.correct?'right':'wrong'):''}" type="button" data-tap="${i}" ${done||picked.includes(i)?'disabled':''}>${richI(o)}</button>`).join('')}</div>${last!=null?`<p class="tapfb ${done?'ok':'no'}"><b>${done?t.tapRight:t.tapWrong}</b> ${esc(tp.why)}</p>`:''}</div>`}
function learnState(c,card){const B=card.beats,k=c.bi||0;if(k<B.length){const b=B[k];return{kind:'beat',b,ready:!b.tap||!!(c.taps&&c.taps[k]&&c.taps[k].ok)}}
const ex=card.format==='example'&&card.example;return{kind:'vis',ready:card.format==='predict'?S.cur.ppick!=null:true,steps:ex&&S.adhd?ex.steps.length:0}}
function learnNext(){const c=S.cur,card=S.cards[c.id];const st=learnState(c,card);
if(st.kind==='vis'&&st.steps&&(c.step||0)<st.steps){c.step=(c.step||0)+1;save(S);return renderIdea()}
c.bi=(c.bi||0)+1;if(c.bi>=learnN(card)){c.gi=0;c.ga={};if(card.guided)c.phase='guided';else{scrollTo({top:0,behavior:'smooth'});return toQuestions()}}save(S,true);renderIdea();scrollTo({top:0,behavior:'smooth'})}
function learnBack(){const c=S.cur;if((c.bi||0)>0){c.bi--;save(S);renderIdea()}}
const vst=(c,k)=>{c.vs=c.vs||{};return c.vs[k]||(c.vs[k]={})};
function rereadHTML(card){ensureBeats(card);return`<div class="prose">${card.beats.map(b=>md(b.text)+(b.visual?visHTML(b.visual,{}):'')).join('')}</div>${cardHTML(card,true)}`}
function renderIdea(){const c=S.cur,t=T();if(!c)return enterIdea();const i=idea(c.id);const card=S.cards[c.id];
let h=mapHTML().replace('class="map"','class="map inidea"')+`<p class="kick">${crumb()}<button class="crumb ideaN" type="button" data-m>${t.ideaOf(S.ideas.indexOf(i)+1,S.ideas.length)}</button>${S.adhd?`<span class="tag ok">${t.easyTag}</span><span class="tag">${t.minLeft(4*Math.max(1,S.ideas.length-S.ideas.indexOf(i)))}</span>`:''}<span class="tag ${i.kind}">${t.kindL[i.kind]}</span>${c.revisit?`<span class="tag">${t.review}</span>`:''}</p>`;
if(!card){h+=`<h2 class="idea">${richI(i.label)}</h2><div class="think"><span class="orb"></span>${t.loadCard}</div><div class="sk" style="width:92%"></div><div class="sk" style="width:80%"></div><div class="sk" style="width:64%"></div>`;app.innerHTML=h;bindMap();bindCrumb();armStuck();if(!busy||busy.k!=='card')setTimeout(()=>{if(view==='session'&&S&&S.cur&&!S.cards[S.cur.id]&&!(busy&&busy.k==='card'))enterIdea(true)},0);return bar('',null)}
ensureBeats(card);if(!c.phase)c.phase='learn';
h+=biteBar(c,card)+`<h2 class="idea">${c.phase==='learn'&&diagOn(c,card)?richI(i.label):esc(card.title||i.label)}</h2>`+audBtn(c.id);
if(c.phase==='learn'&&diagOn(c,card)){h+=diagHTML(c,card);app.innerHTML=h;bindMap();bindCrumb();bindDiag(c,card);return setBarIdea()}
if(c.phase==='learn'){const st=learnState(c,card);
 if(st.kind==='beat'){h+=`<div class="beat">${md(st.b.text)}</div>`+(st.b.visual?visHTML(st.b.visual,vst(c,'b'+(c.bi||0))):'');if(st.b.tap)h+=tapHTML(st.b.tap,c.taps&&c.taps[c.bi||0]);if(!hasVis(card)&&(c.bi||0)===card.beats.length-1)h+=srcHTML(card)}
 else h+=`<div class="beat-vis">${cardHTML(card)}${srcHTML(card)}</div>`;
 app.innerHTML=h;bindMap();bindCrumb();mountVis(app);
 $$('[data-tap]').forEach(b=>b.onclick=()=>{const k=c.bi||0;const tp=card.beats[k].tap;c.taps=c.taps||{};const x=c.taps[k]||(c.taps[k]={picked:[],ok:false});const v=+b.dataset.tap;if(!x.picked.includes(v))x.picked.push(v);if(v===tp.correct)x.ok=true;save(S);renderIdea()});
 $$('[data-pp]').forEach(b=>b.onclick=()=>{c.ppick=+b.dataset.pp;save(S);renderIdea()});
 if(st.kind==='vis'&&card.format==='explore')mountExplore(card);
 return setBarIdea()}
if(c.phase==='guided'&&card.guided){h+=guidedHTML(c,card);app.innerHTML=h;bindMap();bindCrumb();
 const gi=$('#gIn');if(gi){const sg=$('#gSign');if(sg)sg.onclick=()=>{const v=gi.value.trim();gi.value=/^[-−]/.test(v)?v.replace(/^[-−]\s*/,''):'-'+v;gi.dispatchEvent(new Event('input'));gi.focus({preventScroll:true})};gi.oninput=()=>{c.ga[c.gi||0]=c.ga[c.gi||0]||{};c.ga[c.gi||0].draft=gi.value;save(S);setBarIdea()};gi.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();gCheck()}};if(matchMedia('(min-width:1024px)').matches)setTimeout(()=>gi.focus({preventScroll:true}),40)}
 $$('[data-gp]').forEach(b=>b.onclick=()=>gPick(+b.dataset.gp));return setBarIdea()}
if(c.phase==='void'){h+=`<div class="fb" role="status"><b class="h">${t.voidH}</b>${t.voidD}</div>`+(card.dropped&&card.dropped.length?`<details class="dtab"><summary>${t.voidWhy}</summary><ul class="plist">${card.dropped.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:'');app.innerHTML=h;bindMap();bindCrumb();return bar(S.pos+1<S.order.length?t.nextIdea:t.seeAch,nextIdea,[[t.reread,()=>openSheet({k:'reread',id:c.id})]])}
if(c.teach&&c.fb?.t!=='teach')h+=`<div class="fb teach"><b class="h">${t.teachH}</b><div class="prose">${md(c.teach.text)}</div>${c.teach.visual?visHTML(c.teach.visual,vst(c,'teach')):''}</div>`;
h+=questionHTML(c)+`<div id="fbx">${fbHTML(c)}</div>`;
if(c.phase==='done')h+=`<p class="note">${t.stopOk}</p>`;
if(busy&&busy.k==='eval')h+=`<div class="think"><span class="orb"></span>${t.loadEval}</div>`;if(busy&&busy.k==='teach')h+=`<div class="think"><span class="orb"></span>${t.loadTeach}</div>`;
app.innerHTML=h;bindMap();bindCrumb();mountVis(app);
$$('[data-pick]').forEach(b=>b.onclick=()=>{c.pick=+b.dataset.pick;$$('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));save(S);setBarIdea()});
const ta=$('#ans');if(ta){ta.oninput=()=>{c.draft=ta.value;save(S);setBarIdea()};ta.onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();if(!pri.disabled)pri.click()}};if(matchMedia('(min-width:1024px)').matches)setTimeout(()=>ta.focus({preventScroll:true}),40)}
setBarIdea()}
let stuckT=0;function armStuck(){clearTimeout(stuckT);const id=S&&S.cur&&S.cur.id;stuckT=setTimeout(()=>{if(view==='session'&&S&&S.cur&&S.cur.id===id&&busy&&busy.k==='card'){const t=T();bar(t.retry,()=>{delete inflight[id];busy=null;enterIdea(true)})}},30000)}
function bindMap(){$$('[data-m]').forEach(b=>b.onclick=()=>openSheet({k:'map'}))}
function setBarIdea(){const c=S.cur,t=T();const why=[t.why,()=>openSheet({k:'why',id:c.id,text:(S.whyCache||{})[c.id]||''})];
if(busy)return bar(busy.k==='eval'?t.evaluating:t.moment,null,[why],true);
if(c.phase==='learn'&&diagOn(c,S.cards[c.id]))return diagBar(c,S.cards[c.id],why);
if(c.phase==='learn'){const card=S.cards[c.id];const st=learnState(c,card);const secs=[];if((c.bi||0)>0)secs.push([t.backB,learnBack]);secs.push(why);if(!c.skipped&&!c.tries.length)secs.push([t.know,()=>toTransfer(true),'acc']);
 const lbl=st.kind==='vis'&&st.steps&&(c.step||0)<st.steps?((c.step||0)?t.nextStep:t.firstStep):t.gotIt;return bar(lbl,learnNext,secs,!st.ready)}
if(c.phase==='guided'){const card=S.cards[c.id],g=card.guided,k=c.gi||0;const secs=[why,[t.reread,()=>openSheet({k:'reread',id:c.id})]];
 if(k>=g.steps.length)return bar(t.gGo,()=>{toQuestions();scrollTo({top:0,behavior:'smooth'})},secs);
 const s=g.steps[k];secs.push([t.gReveal,()=>gResolve(c,k,false)]);
 if(s.kind==='number')return bar(t.gCheck,gCheck,secs,!isFinite(parseNum((c.ga[k]||{}).draft)));return bar(t.gTap,null,secs,true)}
if(c.phase==='check-ok'||c.phase==='retry-ok')return bar(t.newCase,()=>toTransfer(false),[why]);
if(c.phase==='done')return bar(S.pos+1<S.order.length?t.nextIdea:t.seeAch,nextIdea,[why]);
const has=c.q.kind==='choice'?c.pick!=null:!!(c.draft||'').trim();const secs=[why,[t.reread,()=>openSheet({k:'reread',id:c.id})]];
if(c.phase==='check'&&!c.tries.length&&!c.skipped)secs.push([t.know,()=>toTransfer(true),'acc']);
secs.push(c.phase==='retry'?[t.showAns,giveUp]:[t.explain,teach]);secs.push([t.report,()=>{UI={k:'report',where:'idea'};renderSheet()}]);bar(t.answer,answer,secs,!has)}
function showErr(e,retry,inIdea){const t=T();const box=`<div class="err"><b>${t.cantGo}</b><br>${esc(errMsg(e))}</div>`;
if(inIdea){render();($('#fbx')||app).insertAdjacentHTML('beforeend',box)}else app.insertAdjacentHTML('beforeend',box);
bar(t.retry,()=>retry(),[[t.backHome,goHome]])}
function renderSummary(){const t=T();const can=S.ideas.filter(i=>['mastered','reconfirm'].includes(stOf(i.id))).length;
app.innerHTML=mapHTML()+`<p class="kick">${crumb()}${t.sessDone}</p><h2 class="idea">${t.canApply(can,S.ideas.length)}</h2><div class="summary">${progressHTML()}</div>
${S.pending.length&&!S.courseId?`<h3 class="sec-h">${t.keep}</h3><div class="readings">${S.pending.map(p=>`<button class="chip" type="button" data-n="${esc(p)}">${esc(p)}</button>`).join('')}</div>`:''}`;
bindMap();bindCrumb();$$('[data-n]').forEach(b=>b.onclick=()=>{const prev=S;view='home';S=null;renderHome().then(()=>{$('#goal').value=prev.goal+'. '+b.dataset.n;$('#goal').dispatchEvent(new Event('input'))})});
const rep=[t.repeatMissing,()=>{const f=S.ideas.filter(i=>!['mastered','reconfirm'].includes(stOf(i.id))).map(i=>i.id);if(!f.length)return toast(t.nothingMissing);f.forEach(id=>delete S.cards[id]);S.order.push(...f);S.done=false;S.pos=S.order.length-f.length;S.cur=null;save(S,true);enterIdea()}];
if(S.courseId){const cid=S.courseId,mid=S.modId,more=S.pending.length;const back=async()=>{flush();S=null;await openCourse(cid)};
const cont=async()=>{flush();S=null;if(!C||C.id!==cid)C=await Store.get(cid);view='course';startModule(C.modules.find(m=>m.id===mid))};
return bar(more?t.contModule:t.backPath,more?cont:back,more?[[t.backPath,back],rep]:[rep])}
bar(t.newQ,goHome,[rep])}
/* ----- the opening prediction (diagnostic): the lesson starts from what the learner already thinks -----
   right for the right reason → a harder case or a short explanation; right for a faulty reason → that reason is
   probed, then the explanation; wrong → the specific misconception and one more try; "start from the basics" → the
   explanation directly. Graded here, from the card: no model call. Predictions never enter "Mistakes to revisit". */
const diagOn=(c,card)=>!!(card&&card.diag&&!c.revisit&&!(c.dg&&c.dg.done)&&!(c.bi>0));
function diagState(c,card){const d=card.diag,g=c.dg||(c.dg={picks:[],rpick:null});const last=g.picks[g.picks.length-1];const right=last===d.correct;
 const settled=right||g.picks.length>=2;const needR=settled&&right&&d.reason&&g.rpick==null;
 const out=!settled?'open':needR?'reason':!right?'missed':!d.reason?'right':g.rpick===d.reason.correct?'sound':'faulty';return{d,g,last,right,out}}
function diagHTML(c,card){const t=T(),{d,g,last,right,out}=diagState(c,card);const settled=out!=='open';
 let h=`<div class="q diag"><p class="lab">${t.dgKick}</p><div class="prompt">${md(d.q)}</div></div>`;
 h+=`<div class="opts" role="group" aria-label="${esc(t.dgKick)}">${d.options.map((o,i)=>`<button class="opt ${settled&&i===d.correct?'right':g.picks.includes(i)&&i!==d.correct?'wrong':''}" type="button" data-dg="${i}" ${settled||g.picks.includes(i)?'disabled':''}>${richI(o)}</button>`).join('')}</div>`;
 if(out==='open'&&g.picks.length)h+=`<div class="fb hint" role="status"><b class="h">${t.dgNot}</b>${esc(d.why[last]||'')}<p class="sq">${t.dgAgain}</p></div>`;
 if(out==='reason')h+=`<div class="fb ok" role="status"><b class="h">${t.dgRight}</b></div><div class="tap"><b>${esc(d.reason.q)}</b><div class="opts">${d.reason.options.map((o,i)=>`<button class="opt" type="button" data-dr="${i}">${richI(o)}</button>`).join('')}</div></div>`;
 if(out==='sound')h+=`<div class="fb ok" role="status"><b class="h">${t.dgSound}</b>${esc(d.reason.why[d.reason.correct]||d.why[d.correct]||'')}</div>`;
 if(out==='faulty')h+=`<div class="fb hint" role="status"><b class="h">${t.dgFaulty}</b>${esc(d.reason.why[g.rpick]||'')}<p>${t.dgBetter} <b>${richI(d.reason.options[d.reason.correct])}</b></p></div>`;
 if(out==='right')h+=`<div class="fb ok" role="status"><b class="h">${t.dgRight}</b>${esc(d.why[d.correct]||'')}</div>`;
 if(out==='missed')h+=`<div class="fb teach" role="status"><b class="h">${t.dgMissed}</b>${esc(d.why[last]||'')}<p>${esc(d.why[d.correct]||'')}</p></div>`;
 return h}
function bindDiag(c,card){$$('[data-dg]').forEach(b=>b.onclick=()=>{c.dg.picks.push(+b.dataset.dg);save(S);renderIdea()});$$('[data-dr]').forEach(b=>b.onclick=()=>{c.dg.rpick=+b.dataset.dr;save(S);renderIdea()})}
function diagDone(){const c=S.cur;c.dg.done=true;c.bi=0;save(S,true);renderIdea();scrollTo({top:0,behavior:'smooth'})}
function diagBar(c,card,why){const t=T(),{out}=diagState(c,card);const basics=[t.dgBasics,diagDone];
 if(out==='open')return bar(t.dgChoose,null,[basics,why],true);
 if(out==='reason')return bar(t.dgChooseWhy,null,[basics],true);
 if(out==='sound'||out==='right')return bar(t.dgHarder,()=>{c.dg.done=true;toTransfer(true)},[[t.dgShowExp,diagDone],why]);
 return bar(t.dgContinue,diagDone,[why])}
