/* OpenProfessor · shell.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= bar, language, sheet ================= */
const app=$('#app'),pri=$('#pri'),sec=$('#sec'),sheet=$('#sheet'),shade=$('#shade');let priFn=null;
function bar(label,fn,secs=[],dis=false){$('#bar').hidden=!label;pri.textContent=label||'';pri.disabled=dis;priFn=fn;sec.innerHTML=secs.map((s,i)=>`<button class="lnk ${s[2]||''}" data-i="${i}" type="button">${esc(s[0])}</button>`).join('');sec._f=secs.map(s=>s[1])}
pri.onclick=()=>priFn&&!pri.disabled&&priFn();
sec.onclick=e=>{const b=e.target.closest('button');if(b)sec._f[+b.dataset.i]()};
let THEME=(()=>{try{const v=localStorage.getItem('openprofessor.theme');if(v==='light'||v==='dark')return v}catch(e){}return'auto'})();
function applyTheme(){const r=document.documentElement;if(THEME==='auto')r.removeAttribute('data-scheme');else r.setAttribute('data-scheme',THEME);const t=T();$('#themeSw').setAttribute('aria-label',t.thT);$$('[data-th]').forEach(b=>{const l={auto:t.thAuto,light:t.thLight,dark:t.thDark}[b.dataset.th];b.setAttribute('aria-pressed',String(b.dataset.th===THEME));b.setAttribute('aria-label',l);b.title=l})}
$$('[data-th]').forEach(b=>b.onclick=()=>{THEME=b.dataset.th;try{localStorage.setItem('openprofessor.theme',THEME)}catch(e){}applyTheme()});
function applyLang(){applyTheme();document.documentElement.lang=LANG;$('.skip').textContent=T().skip;$$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===LANG)));const t=T();$('#mapB').textContent=t.progress;$('#newB').innerHTML=esc(t.newB)+'<kbd aria-hidden="true">N</kbd>';$('#libSearch').placeholder=t.search;$('#libSearch').setAttribute('aria-label',t.search);$('#menuB').setAttribute('aria-label',t.menu);$('#bkB').innerHTML=ic('clip')+esc(t.backup);$('#srcL').innerHTML=ic('code')+esc(t.srcL);$('#fbL').innerHTML=ic('chat')+esc(t.fbL);$('#ctL').href='mailto:'+t.ctMail;$('#ctL').innerHTML=ic('mail')+esc(t.ctMail);$('#usB').innerHTML=ic('more')+esc(t.usageB);$('#mdB').innerHTML=ic('plug')+esc(t.mdB);lgLabel();$('#railNote').textContent=Store.mode==='db'?t.savedDb:t.savedLocal}
$$('[data-lang]').forEach(b=>b.onclick=()=>{LANG=b.dataset.lang;try{localStorage.setItem('openprofessor.lang',LANG)}catch(e){}applyLang();render()});
function goHome(){audStop();document.body.classList.remove('rail-open');if(busy?.ctl)busy.ctl.abort();busy=null;flush();S=null;C=null;UI=null;view='home';closeSheet(true);render()}
$('#newB').onclick=()=>{goHome();setTimeout(()=>$('#goal')?.focus(),80)};$('#menuB').onclick=()=>document.body.classList.toggle('rail-open');$('#rshade').onclick=()=>document.body.classList.remove('rail-open');
$('#libSearch').oninput=e=>{libQ=e.target.value;renderRail()};$('#usB').onclick=()=>{document.body.classList.remove('rail-open');UI={k:'usage'};renderSheet()};$('#mchip').onclick=()=>{UI={k:'usage'};renderSheet()};
$('#bkB').onclick=()=>{document.body.classList.remove('rail-open');UI={k:'backup'};renderSheet()};
$('#mdB').onclick=()=>{document.body.classList.remove('rail-open');UI={k:'model'};renderSheet()};
$('#lgB').onclick=()=>{document.body.classList.remove('rail-open');UI={k:'ledger'};renderSheet()};
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();document.body.classList.add('rail-open');$('#libSearch').focus()}});
$('#homeB').onclick=goHome;
/* the off-canvas library: unreachable by Tab while closed on small screens, and the menu button reports its state */
{const rail=$('#rail'),mb=$('#menuB'),mq=matchMedia('(min-width:1024px)');mb.setAttribute('aria-controls','rail');
const sync=()=>{const open=document.body.classList.contains('rail-open');const off=!mq.matches||document.body.classList.contains('lib-none');rail.inert=off&&!open;mb.setAttribute('aria-expanded',String(open));if(open&&off&&!rail.contains(document.activeElement))setTimeout(()=>{if(document.body.classList.contains('rail-open')&&!rail.contains(document.activeElement))$('#newB').focus({preventScroll:true})},30)};
new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});mq.addEventListener('change',sync);sync()}
$('#mapB').onclick=()=>openSheet({k:'map'});
shade.onclick=()=>closeSheet();document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(UI||(S&&S.sheet))closeSheet();document.body.classList.remove('rail-open')}});
function openSheet(x){if(!S)return;S.sheet=x;save(S);renderSheet()}
function closeSheet(silent){if(UI)UI=null;else if(S){S.sheet=null;if(!silent)save(S)}renderSheet()}
app.addEventListener('click',e=>{const c=e.target.closest('.cite');if(c&&S){const p=+c.dataset.p;const src=(S.cards[S.cur?.id]?.sources||[]).find(x=>x.p===p);openSheet({k:'src',p,quote:src?src.quote:''})}});
sheet.addEventListener('click',e=>{const c=e.target.closest('.cite');if(c&&S)openSheet({k:'src',p:+c.dataset.p,quote:''})});
const whyRun=new Set();
let sheetRet=null;
async function renderSheet(){const x=UI||(S&&S.sheet);const open=!!x;const was=sheet.classList.contains('open');sheet.classList.toggle('open',open);shade.classList.toggle('open',open);document.body.classList.toggle('side',open);
if(!open){const inside=sheet.contains(document.activeElement);sheet.innerHTML='';if(was&&sheetRet&&(inside||document.activeElement===document.body)&&document.contains(sheetRet))try{sheetRet.focus({preventScroll:true})}catch(e){}sheetRet=null;return}
if(!was){sheetRet=document.activeElement;sheet._fresh=true}
const t=T();const head=h=>`<header><h3 id="sheetH">${esc(h)}</h3><button class="ghost" id="closeS" type="button">${t.close}</button></header>`;let h='';
if(x.k==='map')h=head(t.progress)+progressHTML();
if(x.k==='why')h=head(t.whyT)+`<p class="note">${esc(idea(x.id)?.label||'')}</p><div class="prose" id="whyBody">${x.text?md(x.text):`<div class="think"><span class="orb"></span>${t.whyLoad}</div>`}</div><p class="note" style="margin-top:18px">${t.whyNote}</p>`;
if(x.k==='src'){const pages=await matPages()||[];const pg=pages.find(p=>p.n===x.p);let body=`<p>${t.noPage}</p>`;
if(pg){let tx=esc(pg.text);if(x.quote){const words=esc(x.quote).split(/\s+/).filter(Boolean).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));try{const re=new RegExp(words.join('\\s+'),'i');tx=tx.replace(re,m=>'<mark id="hl">'+m+'</mark>')}catch(e){}}
body=`<p class="note">${esc(MAT?.name||'')} · ${t.page} ${pg.n}</p><div class="page">${tx.replace(/\n/g,'<br>')}</div><p class="note">${t.hlNote}</p>`}h=head(t.src(x.p))+body}
if(x.k==='reread'){const cd=S&&S.cards[x.id];h=head(t.rereadT)+(cd?`<p class="note">${esc(cd.title)}</p>${rereadHTML(cd)}${srcHTML(cd)}`:'')}
if(x.k==='usage'){await Usage.load();h=head(t.usageB)+usageHTML()}
if(x.k==='model')h=head(t.mdT)+modelHTML();
if(x.k==='audio')h=head(t.audT)+audioHTML(x.id);
if(x.k==='ledger'){await Ledger.load();h=head(t.lgT)+ledgerHTML()}
if(x.k==='report')h=head(t.reportT)+`<p class="note">${t.reportD}</p><textarea class="ans" id="rpIn" placeholder="${esc(t.reportPh)}"></textarea><div class="row"><button class="pri" id="rpOk" type="button">${t.reportSend}</button></div>`;
if(x.k==='rename')h=head(t.renameT)+`<input class="field" id="rnIn" value="${esc(x.item.title)}" maxlength="140"><div class="row"><button class="pri" id="rnOk" type="button">${t.save}</button></div>`;
if(x.k==='backup')h=head(t.backup)+`<p class="note">${t.backupD}</p><div class="row"><button class="pri" id="bkCopy" type="button">${t.copyB}</button></div><h4>${t.importB}</h4><p class="note">${t.importD}</p><textarea class="ans" id="bkIn" spellcheck="false" style="font:13px var(--mono)"></textarea><div class="row"><input type="file" id="bkFile" accept=".json,.txt,application/json,text/plain"><button class="ghost" id="bkImp" type="button">${t.importB}</button></div><p class="note" id="bkMsg" role="status"></p>`;
sheet.innerHTML=h;mountVis(sheet);$('#closeS').onclick=()=>closeSheet();
if(sheet._fresh){sheet._fresh=false;if(!['report','rename'].includes(x.k))setTimeout(()=>{const c=$('#closeS',sheet);if(c&&!sheet.contains(document.activeElement))c.focus({preventScroll:true})},40)}
if(x.k==='usage')bindUsage();
if(x.k==='model')bindModel();
if(x.k==='audio')bindAudio(x);
if(x.k==='ledger')bindLedger();
if(x.k==='report'){$('#rpOk').onclick=async()=>{const reason=$('#rpIn').value.trim();const t=T();
 if(x.where==='run'&&C&&C.run){const R=C.run,it=R.qs[R.i];await saveReport({where:R.type,path:C.title,prompt:it.q.prompt,answer:it.q.answer,reason});R.res[R.i]={v:'excluded',ans:'',diag:'',affirm:''};saveC(true);UI=null;renderSheet();renderRun();toast(t.reportedR);return}
 if(S&&S.cur){const c=S.cur,cd=S.cards[c.id];await saveReport({where:'lesson',path:S.title,idea:idea(c.id).label,prompt:c.q&&c.q.prompt,answer:c.q&&c.q.answer,reason});delete S.cards[c.id];S.cur=null;UI=null;renderSheet();save(S,true);enterIdea();toast(t.reported)}};setTimeout(()=>$('#rpIn')?.focus(),60)}
if(x.k==='rename'){const inp=$('#rnIn');const ok=async()=>{const v=inp.value.trim();if(!v)return;await patchItem(x.item,o=>{o.title=v});closeSheet();toast(t.renamed)};$('#rnOk').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter')ok()};setTimeout(()=>{inp.focus();inp.select()},60)}
if(x.k==='backup'){$('#bkCopy').onclick=async()=>{const j=await exportAll();$('#bkIn').value=j;try{await navigator.clipboard.writeText(j);$('#bkMsg').textContent=t.copied}catch(e){$('#bkIn').select();$('#bkMsg').textContent=t.copyFail}};
$('#bkFile').onchange=async e=>{const f=e.target.files[0];if(f)$('#bkIn').value=await f.text()};
$('#bkImp').onclick=async()=>{try{const n=await importAll($('#bkIn').value);$('#bkMsg').textContent=t.importOk(n)}catch(e){$('#bkMsg').textContent=t.importBad}}}
$('#hl')?.scrollIntoView({block:'center'});
if(x.k==='why'&&!x.text)runWhy(x)}
async function runWhy(x){const id=x.id;if(whyRun.has(id))return;whyRun.add(id);const pages=S.matId?retrieve(await matPages(),idea(id).label+' '+S.goal,3,9000):[];
try{const tx=await LLM.text(pWhy(S,idea(id),pages),{feat:'why',tier:'default',onText:({text})=>{const b=$('#whyBody');if(b&&S.sheet===x)b.innerHTML=md(text)}});x.text=tx;whyRun.delete(id);S.whyCache=S.whyCache||{};S.whyCache[id]=tx;save(S)}
catch(e){whyRun.delete(id);const b=$('#whyBody');if(b)b.innerHTML=`<div class="err">${esc(errMsg(e))}</div>`}}
function progressHTML(){const t=T();const g={can:[],work:[],miss:[]};S.ideas.forEach(i=>{const s=stOf(i.id);(s==='mastered'||s==='reconfirm'?g.can:s==='pending'?g.miss:g.work).push([i,s])});
const li=(a,lab)=>a.length?a.map(([i,s])=>`<li><span class="tag ${s==='mastered'?'ok':s==='friction'||s==='reconfirm'?'exception':''}">${lab(s)}</span><span>${richI(i.label)}</span></li>`).join(''):`<li class="note">${t.nothing}</li>`;
return`<h4>${t.canDo}</h4><ul class="plist">${li(g.can,s=>s==='reconfirm'?t.reconfirm:t.appliedNoHelp)}</ul>
<h4>${t.inProg}</h4><ul class="plist">${li(g.work,s=>s==='friction'?t.withHelp:t.readOnly)}</ul>
<h4>${t.missing}</h4><ul class="plist">${li(g.miss,()=>t.notSeen)}${(S.pending||[]).map(p=>`<li><span class="tag">${S.courseId?t.modLeft:t.outside}</span><span>${esc(p)}</span></li>`).join('')}</ul>
<p class="note">${t.progNote}</p>`}
