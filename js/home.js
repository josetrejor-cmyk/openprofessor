/* OpenProfessor · home.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= home ================= */
let homeDraft=(()=>{try{return sessionStorage.getItem('openprofessor.draft')||''}catch(e){return''}})(),homeExK=-1;
let booted=false,LIB={courses:[],sessions:[],loaded:false},libQ='',libF='all',UI=null,libT=0;const pendingDel=new Set();
const ICON={target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',pin:'<path d="M12 17v5M9 3h6l-1 6 4 4v2H6v-2l4-4z"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',mail:'<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/>',code:'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',plug:'<path d="M9 3v5M15 3v5M7 8h10v3a5 5 0 01-10 0zM12 16v5"/>',clip:'<path d="M21 11.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l8.6-8.6a3.7 3.7 0 015.2 5.2l-8.6 8.6a1.8 1.8 0 01-2.6-2.6l7.9-7.9"/>'};
const ic=n=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const ring=p=>`<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="3"/>${p>0?`<circle cx="18" cy="18" r="15" fill="none" stroke="var(--ok)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(p*.9425).toFixed(1)} 100" transform="rotate(-90 18 18)"/>`:''}</svg>`;
function ago(ts){const rt=new Intl.RelativeTimeFormat(LANG,{numeric:'auto'});const m=Math.round((Date.now()-ts)/6e4);if(m<60)return rt.format(-m,'minute');const h=Math.round(m/60);if(h<24)return rt.format(-h,'hour');return rt.format(-Math.round(h/24),'day')}
const sessPct=s=>s.ideas&&s.ideas.length?Math.round(100*s.ideas.filter(i=>s.st&&s.st[i.id]&&s.st[i.id].s==='mastered').length/s.ideas.length):0;
async function refreshLib(){try{const[c,s]=await Promise.all([Store.list('course'),Store.list('session')]);LIB={courses:c.filter(x=>x.modules&&x.modules.length&&!pendingDel.has(x.id)),sessions:s.filter(x=>x.ideas&&x.ideas.length&&!pendingDel.has(x.id)),loaded:true}}catch(e){LIB.loaded=true}renderRail();if(view==='home')renderLibrary()}
/* keeps one library entry current after a save; the full read above runs only at start, after an import and after an undo */
function libTouch(o){if(!o||!LIB.loaded||pendingDel.has(o.id))return;const arr=o.kind==='course'?LIB.courses:o.kind==='session'?LIB.sessions:null;if(!arr)return;
 const show=o.kind==='course'?!!(o.modules&&o.modules.length):!!(o.ideas&&o.ideas.length);const i=arr.findIndex(x=>x.id===o.id);
 if(!show){if(i>=0)arr.splice(i,1)}else if(i>=0)arr[i]=o;else arr.push(o);
 clearTimeout(libT);libT=setTimeout(()=>{renderRail();if(view==='home')renderLibrary()},300)}
function libItems(){const t=T();const live=o=>(C&&C.id===o.id)?C:(S&&S.id===o.id)?S:o;
const cs=LIB.courses.map(live).map(c=>{const nx=nextModule(c),d=dueOf(c).length;return{id:c.id,kind:'course',pro:!!c.pro,title:c.title||c.goal,pct:coursePct(c),done:!nx,pin:!!c.pin,updated:c.updated||c.created||0,klabel:c.pro?t.kPro:t.kPath,sub:(nx?t.nextUp(nx.title):t.allDoneS)+(d?', '+t.reviewN(d).toLowerCase():'')}});
const ss=LIB.sessions.filter(s=>!s.courseId).map(live).map(s=>({id:s.id,kind:'session',pro:false,title:s.title||s.goal,pct:sessPct(s),done:!!s.done,pin:!!s.pin,updated:s.updated||s.created||0,klabel:t.kSess,sub:s.done?t.finished:t.ideaOf(Math.min((s.pos||0)+1,s.order.length),s.order.length)}));
return[...cs,...ss].sort((a,b)=>(b.pin-a.pin)||(b.updated-a.updated))}
function openItem(kind,id){document.body.classList.remove('rail-open');if(busy?.ctl)busy.ctl.abort();busy=null;flush();UI=null;if(kind==='course'){S=null;openCourse(id)}else openSession(id)}
function bindOpen(root){$$('[data-open]',root).forEach(b=>b.onclick=()=>{const[k,id]=b.dataset.open.split(':');openItem(k,id)})}
function renderRail(){const el=$('#railList');if(!el)return;const t=T();document.body.classList.toggle('lib-none',LIB.loaded&&!libItems().length);const cur=(view==='course'&&C&&C.id)||(view==='session'&&S&&(S.courseId||S.id))||'';
const items=libItems().filter(i=>!libQ||norm(i.title).includes(norm(libQ)));
const row=i=>`<button class="ri ${cur===i.id?'on':''}" type="button" data-open="${i.kind}:${i.id}" ${cur===i.id?'aria-current="page"':''}>${ring(i.pct||0)}<span class="rx"><span class="rt">${esc(i.title)}</span><span class="rm">${i.klabel}, ${i.kind==='course'?t.mastered(i.pct):i.sub}</span></span></button>`;
const es=LANG==='es';const groups=[[es?'Fijados':'Pinned',items.filter(i=>i.pin)],[t.paths,items.filter(i=>!i.pin&&i.kind==='course')],[t.sessions,items.filter(i=>!i.pin&&i.kind!=='course')]].filter(g=>g[1].length);
el.innerHTML=items.length?groups.map(g=>`<div class="rg" role="presentation">${esc(g[0])}<b>${g[1].length}</b></div>`+g[1].map(row).join('')).join(''):`<p class="note" style="margin:8px">${LIB.loaded?(libQ?t.noMatch:t.libEmpty):''}</p>`;bindOpen(el);const on=$('.ri.on',el);if(on)on.scrollIntoView({block:'nearest'})}
/* home, in reading and keyboard order: the goal, the kind of study, the action that kind starts, and a sample lesson that
   needs no setup. A returning learner's work comes right after the board; the library shows only when it holds something. */
const MODES=()=>{const t=T();return[['quick',t.quick,t.quickD],['route',t.route,t.routeD],['pro',t.pro,t.proD]]};
async function renderHome(){view='home';document.body.dataset.view='home';$('#mapB').hidden=true;document.title='OpenProfessor';const t=T();
const old=$('#goal');if(old)homeDraft=old.value;if(homeExK<0)homeExK=Math.floor(Math.random()*t.ex.length);const ex=t.ex[homeExK%t.ex.length];const focused=document.activeElement===old;
app.innerHTML=`<section class="board" aria-labelledby="homeH"><h1 id="homeH">${t.h1}</h1>
<div class="askbox"><textarea id="goal" rows="1" placeholder="${esc(ex)}" aria-label="${esc(t.h1)}"></textarea></div>
<div class="arow"><button class="attach" id="att" type="button">${ic('clip')}${t.attach}</button></div><div id="matBox"></div>
<fieldset class="bmodes"><legend class="sr">${t.modesL}</legend>${MODES().map(m=>`<label class="bmode" data-mode="${m[0]}"><input type="radio" name="mode" value="${m[0]}" ${MODE===m[0]?'checked':''}><span class="bx"><b>${m[1]}</b><small>${m[2]}</small></span></label>`).join('')}</fieldset>
<div id="proBox" ${MODE==='pro'?'':'hidden'}><label class="sr" for="bench">${esc(t.benchPh)}</label><input class="field" id="bench" placeholder="${esc(t.benchPh)}" autocomplete="off"><p class="bnote">${t.proTip}</p></div>
<div class="brow"><button class="start" id="startB" type="button"></button><button class="sampleb" id="sampleB" type="button"><b>${t.sampleB}</b><small>${t.sampleD}</small></button></div>
<p class="bnote" id="startNote"></p></section>
<div id="cont"></div>
<div class="hopts"><label class="easy"><input type="checkbox" id="adhdT" ${ADHD?'checked':''}><span class="sw" aria-hidden="true"></span><span class="tx"><b>${t.easyT}</b><span>${t.easyD}</span></span></label>
<details class="est"><summary>${t.estH}</summary><p class="note" id="estLine"></p></details></div>
<section class="lib" id="libS" hidden><div class="libh"><h2>${t.library}</h2><div class="filters" id="filters" role="group" aria-label="${esc(t.filtersL)}"></div></div><ul class="lrows" id="lrows"></ul>
<div class="libf"><button class="lnk" id="bk2" type="button" style="margin-left:-8px">${t.backup}</button><button class="lnk" id="lg2" type="button">${t.lgB}</button><span class="note">${Store.mode==='db'?t.savedDb:t.savedLocal}</span></div></section>`;
const g=$('#goal');g.value=homeDraft;if(pendingMat&&!homeDraft)g.placeholder=t.matGoal;const grow=()=>{homeDraft=g.value;try{sessionStorage.setItem('openprofessor.draft',homeDraft)}catch(e){}g.style.height='auto';g.style.height=g.scrollHeight+'px';homeCTA()};
g.addEventListener('input',grow);g.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!$('#startB').disabled)start()}});
$('#startB').onclick=start;$('#sampleB').onclick=openSample;$('#bk2').onclick=()=>{UI={k:'backup'};renderSheet()};$('#lg2').onclick=()=>{UI={k:'ledger'};renderSheet()};
{const a=$('#adhdT');if(a)a.onchange=()=>{ADHD=a.checked;try{localStorage.setItem('openprofessor.adhd',ADHD?'1':'0')}catch(e){}}}
$$('input[name=mode]').forEach(r=>r.onchange=()=>{if(!r.checked)return;MODE=r.value;try{localStorage.setItem('openprofessor.mode',MODE)}catch(e){}$('#proBox').hidden=MODE!=='pro';homeCTA();refreshEst()});
$('#att').onclick=()=>$('#file').click();Usage.load().then(refreshEst);refreshEst();renderMat();grow();bar('',null);renderRail();renderLibrary();
if(focused||matchMedia('(min-width:1024px)').matches)setTimeout(()=>{if(view!=='home')return;g.focus();const n=g.value.length;try{g.setSelectionRange(n,n)}catch(e){}},focused?0:60);
if(!LIB.loaded)await refreshLib()}
/* the main button says what it will do: start the chosen kind of study, or connect a model first */
function homeCTA(){const b=$('#startB');if(!b)return;const t=T();const need=booted&&!LLM.provider;const g=$('#goal');const has=!!(g&&g.value.trim())||!!pendingMat;
 b.textContent=need?t.startConnect:{quick:t.startQ,route:t.startR,pro:t.startP}[MODE]||t.start;b.disabled=!need&&!has;
 const n=$('#startNote');if(n)n.textContent=need?t.connectNote:''}
function renderLibrary(){const rows=$('#lrows');if(!rows)return;const t=T();const all=libItems();$('#libS').hidden=!all.length;
const F={all:()=>true,paths:i=>i.kind==='course'&&!i.pro,pro:i=>i.pro,sessions:i=>i.kind==='session',finished:i=>i.done};
$('#filters').innerHTML=[['all',t.fAll],['paths',t.fPaths],['pro','Pro'],['sessions',t.fSess],['finished',t.fDone]].map(f=>`<button type="button" data-f="${f[0]}" aria-pressed="${libF===f[0]}">${f[1]}</button>`).join('');
$$('[data-f]').forEach(b=>b.onclick=()=>{libF=b.dataset.f;renderLibrary()});
const next=[...all].sort((a,b)=>b.updated-a.updated).find(i=>!i.done);
$('#cont').innerHTML=next?`<button class="resume" type="button" data-open="${next.kind}:${next.id}">${ring(next.pct)}<span class="tx"><small>${t.resume}</small><b>${esc(next.title)}</b><small>${esc(next.sub)}, ${ago(next.updated)}</small></span><span class="go">${t.continueT}</span></button>`:'';
const items=all.filter(F[libF]);
rows.innerHTML=items.length?items.map(i=>`<li class="lrow" data-id="${i.id}"><button class="t" type="button" data-open="${i.kind}:${i.id}">${ring(i.pct)}<span class="tx"><b>${esc(i.title)}</b><span>${i.klabel}, ${i.pct}%. ${esc(i.sub)}</span></span><time>${ago(i.updated)}</time></button>
<span class="acts"><button class="icb" type="button" data-act="pin" aria-pressed="${i.pin}" aria-label="${i.pin?t.unpinT:t.pinT}" title="${i.pin?t.unpinT:t.pinT}">${ic('pin')}</button><button class="icb" type="button" data-act="rename" aria-label="${t.renameT}" title="${t.renameT}">${ic('edit')}</button><button class="icb" type="button" data-act="del" aria-label="${t.deleteT}" title="${t.deleteT}">${ic('trash')}</button></span>
<button class="icb more" type="button" data-more aria-label="${t.more}">${ic('more')}</button></li>`).join(''):`<li class="empty">${!LIB.loaded?'':all.length?t.noMatch:t.libEmpty}</li>`;
bindOpen($('#cont'));bindOpen(rows);
$$('[data-more]',rows).forEach(b=>b.onclick=()=>b.closest('.lrow').classList.toggle('open'));
$$('[data-act]',rows).forEach(b=>b.onclick=()=>{const i=all.find(x=>x.id===b.closest('.lrow').dataset.id);if(!i)return;if(b.dataset.act==='pin')patchItem(i,o=>{o.pin=!o.pin});if(b.dataset.act==='rename'){UI={k:'rename',item:i};renderSheet()}if(b.dataset.act==='del')delItem(i)})}
async function patchItem(i,fn){const o=await Store.get(i.id);if(!o)return;fn(o);if(C&&C.id===i.id)fn(C);if(S&&S.id===i.id)fn(S);await Store.put(i.id,o);libTouch((C&&C.id===i.id)?C:(S&&S.id===i.id)?S:o)}
function delItem(i){const t=T();pendingDel.add(i.id);LIB.courses=LIB.courses.filter(x=>x.id!==i.id);LIB.sessions=LIB.sessions.filter(x=>x.id!==i.id);renderRail();renderLibrary();
const run=async()=>{delRuns.delete(i.id);const o=await Store.get(i.id);if(o){if(o.kind==='course')for(const m of o.modules||[])for(const sid of m.sids||[])Store.del(sid);if(o.matId)Store.del(o.matId)}await Store.del(i.id);pendingDel.delete(i.id)};
const tm=setTimeout(run,6000);delRuns.set(i.id,()=>{clearTimeout(tm);run()});
toast(t.deleted(i.title.length>32?i.title.slice(0,30)+'…':i.title),t.undo,()=>{clearTimeout(tm);delRuns.delete(i.id);pendingDel.delete(i.id);refreshLib()})}
/* a delete still inside its undo window is carried out if the page closes, so it does not come back */
const delRuns=new Map();addEventListener('pagehide',()=>{for(const f of[...delRuns.values()])f()});
async function exportAll(){const[c,s]=await Promise.all([Store.list('course'),Store.list('session')]);const ids=[...new Set([...c,...s].map(o=>o.matId).filter(Boolean))];const m=(await Promise.all(ids.map(async id=>{const o=await Store.get(id);return o?{...o,id,kind:'material'}:null}))).filter(Boolean);return JSON.stringify({app:'openprofessor',v:1,exported:new Date().toISOString(),items:[...c,...s,...m,...(Ledger.doc&&Ledger.doc.items.length?[Ledger.doc]:[])]})}
async function importAll(text){const d=JSON.parse(text);if(!d||!['openprofessor','sokra','mayeutica'].includes(d.app)||!Array.isArray(d.items))throw Error('format');let n=0;
for(const o of d.items){if(!o||typeof o!=='object')continue;const id=o.id||o._id;if(o.kind==='ledger'&&Array.isArray(o.items)){await Ledger.merge(o.items);continue}if(!['course','session','material'].includes(o.kind))continue;if(o.kind==='material'&&!id)continue;if(!/^[csm][a-z0-9]{6,20}$/.test(String(id)))continue;await Store.put(String(id),o);if(o.kind!=='material'&&!(o.kind==='session'&&o.courseId))n++}
await refreshLib();return n}
function dotsHTML(s){return`<span class="dots">${(s.ideas||[]).map(i=>{const v=s.st&&s.st[i.id];return`<i class="${v?v.s:''}"></i>`}).join('')}</span>`}
function renderMat(){const b=$('#matBox');if(!b)return;const t=T();b.innerHTML=pendingMat?`<div class="mat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/></svg><span>${t.matLine(esc(pendingMat.name),pendingMat.pages.length)}${pendingMat.capped?' '+t.capped(pendingMat.capped):''}${pendingMat.keep<100?' '+t.trimmed(pendingMat.keep):''}</span><button class="lnk x" id="rmMat" type="button">${t.remove}</button></div>`:'';
if(pendingMat)$('#rmMat').onclick=()=>{pendingMat=null;renderMat();$('#goal').dispatchEvent(new Event('input'))}}
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const b=$('#matBox');const t=T();b.innerHTML=`<div class="think"><span class="orb"></span>${t.reading} ${esc(f.name)}…</div>`;
try{const m=await readFile(f);if(!m.pages.length)throw Error('empty');pendingMat=m;renderMat();const g=$('#goal');if(!g.value.trim())g.placeholder=t.matGoal;g.dispatchEvent(new Event('input'))}
catch(err){b.innerHTML=`<div class="err">${t.fileErr}</div>`}};
/* kept for providers.js: after connecting or disconnecting, the home button updates */
function renderProv(){homeCTA()}
