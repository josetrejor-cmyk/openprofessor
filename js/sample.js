/* OpenProfessor · sample.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= the sample lesson: no model, no key, no network =================
   An authored lesson that shows the teaching loop before anyone connects a model: a prediction, the specific
   misconception behind a plausible wrong answer, a hint, a retry and a new case in another domain. Every number the
   learner is graded on is computed from the tables on screen by dataq.js. Progress stays out of the library and out of
   "Mistakes to revisit"; only "sample finished" is remembered (localStorage openprofessor.sample). */
let SP=null;
const SAMPLE_CALC={
 q1:{agg:'sum',col:'line_amount',from:{join:'inner',left:'po_lines',right:'receipts',on:['po_id','line_no']},where:[{col:'po_id',eq:100},{col:'line_no',eq:1}]},
 q1rows:{agg:'count',from:{join:'inner',left:'po_lines',right:'receipts',on:['po_id','line_no']},where:[{col:'po_id',eq:100},{col:'line_no',eq:1}]},
 srcAll:{agg:'sum',col:'line_amount',from:'po_lines'},
 innerAll:{agg:'sum',col:'line_amount',from:{join:'inner',left:'po_lines',right:'receipts',on:['po_id','line_no']}},
 trQuery:{agg:'sum',col:'amount',from:{join:'inner',left:'bookings',right:'guests',on:['booking_id']},where:[{col:'booking_id',eq:'B7'}]},
 trWorth:{agg:'sum',col:'amount',from:'bookings',where:[{col:'booking_id',eq:'B7'}]}};
function sampleData(){const t=T().sp;return{
 po:normData({tables:[{name:'po_lines',title:t.tPo,cols:['po_id','line_no','line_amount'],key:['po_id','line_no'],rows:[[100,1,500],[100,2,300],[101,1,200]]},
  {name:'receipts',title:t.tRc,cols:['receipt_id','po_id','line_no','qty_received'],key:['receipt_id'],rows:[['R1',100,1,60],['R2',100,1,40],['R3',100,2,50]]}]}),
 hotel:normData({tables:[{name:'bookings',title:t.tBk,cols:['booking_id','amount'],key:['booking_id'],rows:[['B7',120],['B8',90]]},
  {name:'guests',title:t.tGu,cols:['booking_id','guest'],key:['booking_id','guest'],rows:[['B7','Ana'],['B7','Luis'],['B7','Mei'],['B8','Omar']]}]})}}
const spVal=(set,k)=>dqEval(sampleData()[set],SAMPLE_CALC[k]).value;
const money=v=>dqFmt(v,'$');
function openSample(){const g=$('#goal');if(g)homeDraft=g.value;audStop();if(busy?.ctl)busy.ctl.abort();busy=null;flush();S=null;C=null;UI=null;closeSheet(true);
 SP={step:'q1',tries:0,msg:'',sub:false,subMsg:'',hl:false,basics:false,first:true,a:'',s:'',a1:'',a2:'',trTries:0,trMsg:'',trOk:[false,false]};view='sample';render();scrollTo(0,0);setTimeout(()=>$('#spIn')?.focus({preventScroll:true}),60)}
/* the joined rows for PO 100, line 1, as one more table: the rows SUM actually adds */
function joinedHTML(){const d=sampleData().po;const r=dqEval(d,SAMPLE_CALC.q1);const cols=r.rel.cols.map(c=>r.rel.on.includes(c.c)&&c.t==='receipts'?null:c.c);
 const keep=cols.map((c,i)=>c?i:-1).filter(i=>i>=0);
 const tab=normData({tables:[{name:'joined',title:T().sp.tJoin,cols:keep.map(i=>cols[i]),key:['receipt_id'],rows:r.rows.map(row=>keep.map(i=>row[i]))}]});
 return dataHTML(tab,SP.hl?(()=>true):null)}
function renderSample(){document.body.dataset.view='sample';$('#mapB').hidden=true;const t=T(),p=T().sp,d=sampleData();document.title=p.title+' · OpenProfessor';
 let h=`<p class="spk">${p.kick}</p><h2 class="idea">${p.title}</h2>`;
 if(SP.step==='q1'){h+=`<div class="prose"><p>${p.lead}</p></div><div class="q"><p class="lab">${t.qLab}</p><div class="prompt">${md(p.q1)}</div></div>${dataHTML(d.po)}`;
  if(SP.basics)h+=`<div class="panel"><div class="prose">${md(p.basicsT)}</div></div>`;
  h+=`<label class="note" for="spIn">${p.in1}</label><div class="gnumrow"><input class="field gnum" id="spIn" inputmode="decimal" autocomplete="off" value="${esc(SP.a)}"></div>`;
  if(SP.msg)h+=`<div class="fb hint" role="status"><b class="h">${p.notYet}</b>${esc(SP.msg)}</div>`;
  if(SP.sub)h+=`<label class="note" for="spSub">${p.sub}</label><div class="gnumrow"><input class="field gnum" id="spSub" inputmode="numeric" autocomplete="off" value="${esc(SP.s)}" aria-label="${esc(p.subIn)}"><button class="ghost" id="spSubB" type="button">${p.check}</button></div>`;
  if(SP.subMsg)h+=`<p class="tapfb ${SP.subOk?'ok':'no'}" role="status">${esc(SP.subMsg)}</p>`;
  if(SP.hl)h+=joinedHTML()}
 if(SP.step==='exp'){h+=`<div class="q"><p class="lab">${t.qLab}</p><div class="prompt">${md(p.q1)}</div></div>`;
  h+=`<div class="fb ${SP.first?'ok':SP.revealed?'teach':'ok'}" role="status"><b class="h">${SP.revealed?p.reveal:p.right}</b>${SP.first||SP.revealed?'':esc(p.helped)}</div>`;
  SP.hl=true;h+=`<h3 class="sec-h">${p.expH}</h3>${joinedHTML()}<div class="prose"><p>${esc(p.exp)}</p><p>${esc(p.expAll(money(spVal('po','srcAll')),money(spVal('po','innerAll'))))}</p></div>`}
 if(SP.step==='tr'){h+=`<div class="prose"><p>${p.trLead}</p></div><div class="q"><p class="lab">${p.trKick}</p><div class="prompt">${md(p.trQ)}</div></div>${dataHTML(d.hotel)}`;
  for(const[k,lab]of[['a1',p.a1],['a2',p.a2]]){const i=k==='a1'?0:1;h+=`<label class="note" for="sp${k}">${lab}</label><div class="gnumrow"><input class="field gnum" id="sp${k}" inputmode="decimal" autocomplete="off" value="${esc(SP[k])}">${SP.trTries&&SP.trOk[i]?`<span class="tag ok">${p.okPart}</span>`:''}</div>`}
  if(SP.trMsg)h+=`<div class="fb hint" role="status"><b class="h">${p.notYet}</b>${esc(SP.trMsg)}</div>`}
 if(SP.step==='done'){const ok=SP.trPass;h+=`<div class="fb ${SP.trPass?'ok':'teach'}" role="status"><b class="h">${ok?p.doneOk:p.doneHelp}</b>${SP.trPass?'':esc(p.trAns)}</div><div class="prose"><p>${esc(ok?p.evOk:p.evHelp)}</p></div><p class="note">${p.notSaved}</p>`}
 app.innerHTML=h;bindSample()}
function bindSample(){const t=T(),p=t.sp;const home=[p.home,goHome];
 if(SP.step==='q1'){const i=$('#spIn');const can=()=>isFinite(parseNum(SP.a));
  i.oninput=()=>{SP.a=i.value;pri.disabled=!can()};i.onkeydown=e=>{if(e.key==='Enter'&&can()){e.preventDefault();spCheck1()}};
  const sb=$('#spSub');if(sb){const go=()=>spSub();sb.oninput=()=>{SP.s=sb.value};sb.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};$('#spSubB').onclick=go}
  return bar(p.check,spCheck1,SP.basics?[home]:[[p.basics,()=>{SP.basics=true;renderSample()}],home],!can())}
 if(SP.step==='exp')return bar(p.toTr,()=>{SP.step='tr';renderSample();scrollTo({top:0,behavior:'smooth'});setTimeout(()=>$('#spa1')?.focus({preventScroll:true}),60)},[home]);
 if(SP.step==='tr'){const can=()=>isFinite(parseNum(SP.a1))&&isFinite(parseNum(SP.a2));
  for(const k of['a1','a2']){const i=$('#sp'+k);i.oninput=()=>{SP[k]=i.value;pri.disabled=!can()};i.onkeydown=e=>{if(e.key==='Enter'&&can()){e.preventDefault();spCheck2()}}}
  return bar(p.check,spCheck2,[home],!can())}
 bar(p.own,()=>{goHome();setTimeout(()=>$('#goal')?.focus(),80)},[[p.again,openSample]])}
/* first answer: right, a wrong number the data explains (a hint aimed at it), or one it does not (a question that tells causes apart) */
function spCheck1(){const p=T().sp;const v=parseNum(SP.a);if(!isFinite(v))return;const want=spVal('po','q1');
 if(close(v,want)){SP.step='exp';return spDone1()}
 SP.tries++;SP.first=false;if(SP.tries>=3){SP.revealed=true;SP.step='exp';return spDone1()}
 const own=dqEval(sampleData().po,{agg:'sum',col:'line_amount',from:'po_lines',where:SAMPLE_CALC.q1.where}).value;
 if(close(v,own)){SP.msg=p.h500;SP.hl=true;SP.sub=false}
 else{const k=Object.keys(p.slip).find(x=>close(v,+x));if(k){SP.msg=p.slip[k];SP.sub=false}else{SP.msg='';SP.sub=true;SP.subMsg=''}}
 SP.a='';renderSample();setTimeout(()=>($('#spSub')||$('#spIn'))?.focus({preventScroll:true}),40)}
function spSub(){const p=T().sp;const v=parseNum(SP.s);if(!isFinite(v))return;SP.subOk=close(v,spVal('po','q1rows'));SP.subMsg=SP.subOk?p.subOk:p.subNo;SP.hl=true;renderSample();setTimeout(()=>$('#spIn')?.focus({preventScroll:true}),40)}
function spDone1(){renderSample();scrollTo({top:0,behavior:'smooth'})}
/* the new case is graded on both numbers: the query result and what the booking is worth */
function spCheck2(){const p=T().sp;const a=parseNum(SP.a1),b=parseNum(SP.a2);if(!isFinite(a)||!isFinite(b))return;const q=spVal('hotel','trQuery'),w=spVal('hotel','trWorth');
 SP.trOk=[close(a,q),close(b,w)];if(SP.trOk[0]&&SP.trOk[1]){SP.trPass=SP.trTries===0;return spFinish()}
 SP.trTries++;if(SP.trTries>=2){SP.trPass=false;return spFinish()}
 SP.trMsg=close(a,w)&&close(b,q)?p.trBoth:!SP.trOk[0]&&close(a,w)?p.tr1:!SP.trOk[1]&&close(b,q)?p.tr2:p.trOther;
 if(!SP.trOk[0])SP.a1='';if(!SP.trOk[1])SP.a2='';renderSample();setTimeout(()=>$(!SP.trOk[0]?'#spa1':'#spa2')?.focus({preventScroll:true}),40)}
function spFinish(){SP.step='done';try{localStorage.setItem('openprofessor.sample',JSON.stringify({ts:Date.now(),passed:!!SP.trPass,firstTry:!!SP.first}))}catch(e){}renderSample();scrollTo({top:0,behavior:'smooth'});setTimeout(()=>pri.focus({preventScroll:true}),60)}
