/* OpenProfessor · wayfinding.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= wayfinding ================= */
{const ctxEl=$('#ctx'),tprog=$('#tprog'),mainEl=$('#app');let lastKey='',raf=0;
const plain=x=>String(x||'').replace(/\$+/g,'').replace(/\s+/g,' ').trim();
const CHEV='<svg class="sep" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
function renderCtx(){const t=T();const cr=[];let p=0,show=false;
 if(view==='course'&&C){cr.push([plain(C.title||C.goal||t.path),null]);p=coursePct(C);show=true}
 else if(view==='session'&&S){
  if(S.courseId&&C)cr.push([plain(C.title||t.path),()=>{flush();const id=S.courseId;S=null;openCourse(id)}]);
  const i=S.cur&&S.ideas&&S.ideas.find(x=>x.id===S.cur.id);
  cr.push([plain(S.done?t.sessDone:(S.cards&&S.cur&&S.cards[S.cur.id]&&!(S.cur.phase==='learn'&&diagOn(S.cur,S.cards[S.cur.id]))&&S.cards[S.cur.id].title)||(i&&i.label)||S.title||''),null]);
  p=S.done?100:(S.ideas&&S.ideas.length?Math.round(100*(S.pos||0)/S.ideas.length):0);show=true}
 const key=view+'|'+(S&&S.id)+'|'+(S&&S.cur&&S.cur.id)+'|'+(S&&S.cur&&S.cur.phase)+'|'+(C&&C.id)+'|'+(C&&C.run?1:0)+'|'+(S&&S.done?1:0)+'|'+LANG;
 const html=cr.length?cr.map((c,k)=>c[1]?`<button class="cb" type="button" data-c="${k}">${esc(c[0])}</button>${CHEV}`:`<span class="cur" aria-current="page" title="${esc(c[0])}">${esc(c[0])}</span>`).join(''):'';
 const back=cr.length?(cr.length>1?cr[0][1]:goHome):null;
 const full=cr.length?`<button class="ctxb" type="button" aria-label="${esc(t.backB||'Back')}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>`+html:'';
 if(ctxEl.dataset.k!==key+full.length){ctxEl.dataset.k=key+full.length;ctxEl.innerHTML=full;$$('[data-c]',ctxEl).forEach(b=>b.onclick=cr[+b.dataset.c][1]);const bb=$('.ctxb',ctxEl);if(bb)bb.onclick=back}
 tprog.style.setProperty('--p',p);tprog.style.setProperty('--po',show&&p>0?1:0);
 if(key!==lastKey){lastKey=key;mainEl.classList.remove('enter');void mainEl.offsetWidth;mainEl.classList.add('enter')}}
new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(renderCtx)}).observe(mainEl,{childList:true});renderCtx();
document.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const el=document.activeElement,typing=el&&(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||el.isContentEditable);if(typing)return;
 if(e.key==='/'){e.preventDefault();document.body.classList.add('rail-open');$('#libSearch').focus()}
 else if(e.key.toLowerCase()==='n'){e.preventDefault();$('#newB').click()}
 else if(e.key.toLowerCase()==='h'&&view!=='home'){e.preventDefault();goHome()}});
}
