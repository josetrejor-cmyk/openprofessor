/* OpenProfessor · practice.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= verification + guided practice ================= */
const close=(a,b)=>isFinite(a)&&isFinite(b)&&Math.abs(a-b)<=Math.max(Math.abs(b)*0.005,0.011);
const evalArith=s=>{try{return compileExpr(String(s||'').replace(/,/g,''),[])({})}catch(e){return NaN}};
function verifyFigs(fs){if(!Array.isArray(fs)||!fs.length)return null;let bad=false;const figs=fs.slice(0,8).map(f=>{const v=evalArith(f&&f.expr);const ok=close(v,+(f&&f.value));if(!ok)bad=true;return{label:str(f&&f.label,80),expr:str(f&&f.expr,120),value:+(f&&f.value),calc:v,ok}});return{figs,state:bad?'bad':'ok'}}
function parseNum(s){s=String(s||'').trim().toLowerCase().replace(/[−–—]/g,'-').replace(/[$€£\s  ]/g,'');if(!s)return NaN;let m=1;if(/k$/.test(s)){m=1e3;s=s.slice(0,-1)}else if(/m$/.test(s)){m=1e6;s=s.slice(0,-1)}const neg=/^\(.*\)$/.test(s);s=s.replace(/[()%]/g,'');
 /* decimal comma: "2,5" and "1.234,56" are Spanish-style numbers; "1,500" stays a thousands separator */
 if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d*,\d{1,2}$/.test(s))s=s.replace(',','.');else s=s.replace(/,/g,'');
 if(!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(s))return NaN;const v=parseFloat(s);return isFinite(v)?(neg?-v:v)*m:NaN}
function normGuided(g){if(!g||!Array.isArray(g.steps))return null;let dropped=0;
 const steps=g.steps.slice(0,5).map(s=>{if(!s||!s.q)return null;const o={q:str(s.q,300),why:str(s.why,240),unit:str(s.unit,12)};
  if(s.kind==='choice'){const op=(s.options||[]).map(x=>str(x,160)).slice(0,4);const k=+s.correct;if(op.length<2||!(k>=0&&k<op.length))return null;return{...o,kind:'choice',options:op,correct:k}}
  const v=evalArith(s.expr);if(!close(v,+s.answer)){dropped++;return null}const ans=+v.toPrecision(10);const hint=str(s.hint,240);return{...o,kind:'number',expr:str(s.expr,120),answer:ans,hint:numsIn(hint).some(n=>close(n,ans))?'':hint}}).filter(Boolean);
 if(steps.length<2)return null;return{setup:str(g.setup,900),steps,dropped}}
const fmtAns=s=>{const pre=/^[$€£]$/.test(s.unit);const n=(+s.answer.toFixed(4)).toLocaleString(LANG==='es'?'es-MX':'en-US');return pre?s.unit+n:n+(s.unit?' '+s.unit:'')};
function guidedHTML(c,card){const g=card.guided,t=T(),gi=c.gi||0;c.ga=c.ga||{};
 let h=`<div class="panel guided"><p class="kick"><span class="tag gen">${t.guidedT}</span>${gi<g.steps.length?t.stepOf(gi+1,g.steps.length):''}${g.dropped?`<span class="tag">${t.gDropped(g.dropped)}</span>`:''}</p><div class="prose">${md(g.setup)}</div><ol class="gsteps">`;
 g.steps.forEach((s,k)=>{if(k>gi)return;const a=c.ga[k]||{};
  h+=`<li class="${a.done?(a.first?'ok':'helped'):'cur'}"><p>${richI(s.q)}</p>`;
  if(a.done)h+=`<p class="gans"><b>${s.kind==='number'?esc(fmtAns(s)):richI(s.options[s.correct])}</b>${s.why?` <span class="note">${richI(s.why)}</span>`:''}</p>`;
  else{if(s.kind==='number')h+=`<div class="gnumrow"><button class="ghost gsign" id="gSign" type="button" aria-label="${esc(t.gSign)}" title="${esc(t.gSign)}">±</button><input class="field gnum" id="gIn" inputmode="decimal" autocomplete="off" value="${esc(a.draft||'')}" aria-label="${esc(s.q)}" placeholder="${esc(s.unit||t.gNum)}"></div>`;
   else h+=`<div class="opts">${s.options.map((o,i)=>`<button class="opt ${(a.picked||[]).includes(i)?'wrong':''}" type="button" data-gp="${i}" ${(a.picked||[]).includes(i)?'disabled':''}>${richI(o)}</button>`).join('')}</div>`;
   if(a.tries)h+=`<p class="tapfb no" role="status"><b>${t.tapWrong}</b> ${esc(a.msg||t.gTry)}</p>`}
  h+='</li>'});
 h+='</ol>';if(gi>=g.steps.length){const first=g.steps.filter((_,k)=>(c.ga[k]||{}).first).length;h+=`<p class="tapfb ok"><b>${t.gDone(first,g.steps.length)}</b></p>`}return h+'</div>'}
function gResolve(c,k,first){const a=c.ga[k]||(c.ga[k]={});a.done=true;a.first=first;c.gi=k+1;save(S,true);renderIdea()}
function gCheck(){const c=S.cur,card=S.cards[c.id],k=c.gi||0,s=card.guided.steps[k];if(!s||s.kind!=='number')return;const a=c.ga[k]||(c.ga[k]={});
 const v=parseNum(a.draft);if(!isFinite(v))return;a.tries=(a.tries||0)+1;
 const ok=close(v,s.answer)||(s.unit==='%'&&close(v/100,s.answer))||(s.unit==='%'&&close(v,s.answer*100));
 if(ok)return gResolve(c,k,a.tries===1);if(a.tries>=2)return gResolve(c,k,false);a.msg=numHint(v,s);a.draft='';save(S);renderIdea()}
/* the first wrong number gets a hint: a slip the number itself proves (sign, percent scale), the step's own Socratic
   question, or else a question that tells the possible causes apart instead of guessing which one it was */
function numHint(v,s){const t=T(),x=s.answer;if(x!==0&&close(v,-x))return t.gHintSign;if(x!==0&&(close(v,x*100)||close(v*100,x)))return t.gHintPct;if(x!==0&&(close(v,x*1000)||close(v*1000,x)))return t.gHintScale;return s.hint||t.gHintAsk}
function gPick(i){const c=S.cur,card=S.cards[c.id],k=c.gi||0,s=card.guided.steps[k];const a=c.ga[k]||(c.ga[k]={});a.picked=a.picked||[];
 if(i===s.correct)return gResolve(c,k,!a.picked.length);a.picked.push(i);a.tries=(a.tries||0)+1;if(a.tries>=2)return gResolve(c,k,false);save(S);renderIdea()}
/* ================= error reports ================= */
async function saveReport(item){const d=(await Store.get('reports').catch(()=>null))||{id:'reports',kind:'reports',items:[]};d.items.push({ts:Date.now(),...item});if(d.items.length>200)d.items=d.items.slice(-200);await Store.put('reports',d)}
function vTag(q){const t=T();return q&&q.vstate?`<p class="vstate"><span class="tag ${q.vstate==='ok'?'ok':'exception'}">${q.vstate==='ok'?t.vOk:t.vBad}</span></p>`:''}
