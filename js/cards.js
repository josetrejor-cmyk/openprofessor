/* OpenProfessor · cards.js — part of the app; loaded as a classic script, in the order listed in index.html. */
function beatsFrom(body){const ss=String(body||'').replace(/\s+/g,' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean);const out=[];let cur='';
for(const x of ss){if(cur&&(cur+' '+x).split(' ').length>38){out.push({text:cur});cur=x}else cur=cur?cur+' '+x:x}if(cur)out.push({text:cur});return out}
function ensureBeats(card){if(!card.beats||!card.beats.length)card.beats=beatsFrom(card.body);if(!card.beats.length)card.beats=[{text:card.title||''}];return card}
const hasVis=card=>!!((card.format==='example'&&card.example)||(card.format==='compare'&&card.compare)||(card.format==='explore'&&card.explore)||(card.format==='predict'&&card.predict));
const learnN=card=>ensureBeats(card).beats.length+(hasVis(card)?1:0);
/* consecutive beats that only reveal text are joined while they stay short; taps and visuals keep their own beat.
   With "Easier to read" on, every beat stays separate, as the learner asked for small steps. */
function mergeBeats(B){const out=[];for(const b of B){const p=out[out.length-1];
 if(p&&!p.tap&&!p.visual&&!b.tap&&!b.visual&&(p.text+' '+b.text).split(/\s+/).length<=60)p.text=p.text+'\n\n'+b.text;else out.push({...b})}return out}
/* the opening prediction: options, the right one, a reason for each option, and an optional second question about why */
function normDiag(d,tables){if(!d||!d.q||!Array.isArray(d.options))return null;const op=d.options.map(x=>str(x,200)).filter(Boolean).slice(0,4);const k=+d.correct;if(op.length<2||!(k>=0&&k<op.length))return null;
 if(op.filter(x=>norm(x)===norm(op[k])).length>1)return null;if(claimIssues(d.q,tables,op).length)return null;
 const why=op.map((_,i)=>str(Array.isArray(d.why)?d.why[i]:'',300));const o={q:str(d.q,400),options:op,correct:k,why};
 const r=d.reason;if(r&&r.q&&Array.isArray(r.options)){const ro=r.options.map(x=>str(x,200)).filter(Boolean).slice(0,4);const rk=+r.correct;if(ro.length>=2&&rk>=0&&rk<ro.length)o.reason={q:str(r.q,300),options:ro,correct:rk,why:ro.map((_,i)=>str(Array.isArray(r.why)?r.why[i]:'',300))}}
 return o}
function normCard(c,pages,opt={}){const fm=['example','compare','explore','predict'].includes(c.format)?c.format:'example';
const tables=cardTables(c);const data=normData(c.data);const ctx={data,tables};
const card={format:fm,title:str(c.title,200),body:str(c.body,1400),check:normQ(c.check,ctx),transfer:normQ(c.transfer,ctx),sources:[]};
if(Array.isArray(c.beats))card.beats=c.beats.slice(0,8).map(b=>{const x={text:str(typeof b==='string'?b:b&&b.text,600)};const vv=b&&normVis(b.visual);if(vv)x.visual=vv;const tp=b&&b.tap;if(tp&&tp.q&&Array.isArray(tp.options)&&tp.options.length>=2){const o=tp.options.map(y=>str(y,200)).slice(0,4);const k=+tp.correct;
 /* a tap whose question contradicts a table on the card, or whose right option repeats, is dropped: the beat stays */
 if(k>=0&&k<o.length&&o.filter(y=>norm(y)===norm(o[k])).length===1&&!claimIssues(tp.q,tables,o).length)x.tap={q:str(tp.q,300),options:o,correct:k,why:str(tp.why,300)}}return x}).filter(b=>b.text);
if(card.beats&&!opt.adhd)card.beats=mergeBeats(card.beats);
const dg=normDiag(c.diagnostic,tables);if(dg)card.diag=dg;
card.guided=normGuided(c.guided);ensureBeats(card);
if(fm==='example'&&c.example){card.example={setup:str(c.example.setup,600),steps:(c.example.steps||[]).map(x=>str(x,400)).slice(0,8),result:str(c.example.result,400)}}
if(fm==='compare'&&c.compare&&c.compare.a&&c.compare.b){const side=x=>({title:str(x.title,120),points:(x.points||[]).map(y=>str(y,240)).slice(0,6)});card.compare={a:side(c.compare.a),b:side(c.compare.b),takeaway:str(c.compare.takeaway,400)}}
if(fm==='explore'&&c.explore&&c.explore.param){const pm=c.explore.param;const nm=/^[A-Za-z_]\w*$/.test(pm.name||'')?pm.name:'x';
const P={name:nm,label:str(pm.label,80)||nm,min:+pm.min||0,max:+pm.max||10,step:+pm.step||0,value:+pm.value,unit:str(pm.unit,20)};if(!(P.max>P.min)){P.min=0;P.max=10}if(!(P.step>0))P.step=(P.max-P.min)/100;if(!(P.value>=P.min&&P.value<=P.max))P.value=(P.min+P.max)/2;
const outs=(c.explore.outputs||[]).slice(0,3).map(o=>({label:str(o.label,80),expr:str(o.expr,300),unit:str(o.unit,20)})).filter(o=>{try{const f=compileExpr(o.expr,[nm]);return isFinite(f({[nm]:P.value}))}catch(e){return false}});
if(outs.length)card.explore={intro:str(c.explore.intro,400),param:P,outputs:outs};else card.format='example'}
if(fm==='predict'&&c.predict&&Array.isArray(c.predict.options)&&c.predict.options.length>=2&&!claimIssues(c.predict.setup,tables,c.predict.options).length){card.predict={setup:str(c.predict.setup,500),options:c.predict.options.map(x=>str(x,240)).slice(0,5),correct:+c.predict.correct||0,reveal:str(c.predict.reveal,600)}}
if(card.format==='example'&&!card.example)card.example=null;if(card.format==='compare'&&!card.compare)card.format='example';if(card.format==='predict'&&!card.predict)card.format='example';
if(pages&&Array.isArray(c.sources))card.sources=c.sources.slice(0,6).map(x=>{const n=findQuote(pages,x.p,x.quote);return{p:n||+x.p||null,quote:str(x.quote,400),ok:!!n}}).filter(x=>x.quote);
if(!card.check&&card.transfer&&!card.transfer.bad)card.check=card.transfer;if(!card.check&&!card.transfer)throw{code:'invalid_json'};if(!card.transfer&&card.check&&!card.check.bad)card.transfer=card.check;
/* a question that failed its checks is never shown as a scored question: cardBad() asks for one rewrite, then
   dropBad() removes it and the lesson goes on (see session.js) */
return card}
const cardBad=c=>!!((c.check&&c.check.bad)||(c.transfer&&c.transfer.bad));
function dropBad(c){const issues=[];for(const k of['check','transfer'])if(c[k]&&c[k].bad){issues.push(...c[k].bad);c[k]=null}if(issues.length)c.dropped=issues.slice(0,6);return c}
