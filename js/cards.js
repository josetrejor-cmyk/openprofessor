/* OpenProfessor · cards.js — part of the app; loaded as a classic script, in the order listed in index.html. */
function beatsFrom(body){const ss=String(body||'').replace(/\s+/g,' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean);const out=[];let cur='';
for(const x of ss){if(cur&&(cur+' '+x).split(' ').length>38){out.push({text:cur});cur=x}else cur=cur?cur+' '+x:x}if(cur)out.push({text:cur});return out}
function ensureBeats(card){if(!card.beats||!card.beats.length)card.beats=beatsFrom(card.body);if(!card.beats.length)card.beats=[{text:card.title||''}];return card}
const hasVis=card=>!!((card.format==='example'&&card.example)||(card.format==='compare'&&card.compare)||(card.format==='explore'&&card.explore)||(card.format==='predict'&&card.predict));
const learnN=card=>ensureBeats(card).beats.length+(hasVis(card)?1:0);
function normCard(c,pages){const fm=['example','compare','explore','predict'].includes(c.format)?c.format:'example';
const card={format:fm,title:str(c.title,200),body:str(c.body,1400),check:normQ(c.check),transfer:normQ(c.transfer),sources:[]};
if(Array.isArray(c.beats))card.beats=c.beats.slice(0,8).map(b=>{const x={text:str(typeof b==='string'?b:b&&b.text,600)};const vv=b&&normVis(b.visual);if(vv)x.visual=vv;const tp=b&&b.tap;if(tp&&tp.q&&Array.isArray(tp.options)&&tp.options.length>=2){const o=tp.options.map(y=>str(y,200)).slice(0,4);const k=+tp.correct;if(k>=0&&k<o.length)x.tap={q:str(tp.q,300),options:o,correct:k,why:str(tp.why,300)}}return x}).filter(b=>b.text);
card.guided=normGuided(c.guided);ensureBeats(card);
if(fm==='example'&&c.example){card.example={setup:str(c.example.setup,600),steps:(c.example.steps||[]).map(x=>str(x,400)).slice(0,8),result:str(c.example.result,400)}}
if(fm==='compare'&&c.compare&&c.compare.a&&c.compare.b){const side=x=>({title:str(x.title,120),points:(x.points||[]).map(y=>str(y,240)).slice(0,6)});card.compare={a:side(c.compare.a),b:side(c.compare.b),takeaway:str(c.compare.takeaway,400)}}
if(fm==='explore'&&c.explore&&c.explore.param){const pm=c.explore.param;const nm=/^[A-Za-z_]\w*$/.test(pm.name||'')?pm.name:'x';
const P={name:nm,label:str(pm.label,80)||nm,min:+pm.min||0,max:+pm.max||10,step:+pm.step||0,value:+pm.value,unit:str(pm.unit,20)};if(!(P.max>P.min)){P.min=0;P.max=10}if(!(P.step>0))P.step=(P.max-P.min)/100;if(!(P.value>=P.min&&P.value<=P.max))P.value=(P.min+P.max)/2;
const outs=(c.explore.outputs||[]).slice(0,3).map(o=>({label:str(o.label,80),expr:str(o.expr,300),unit:str(o.unit,20)})).filter(o=>{try{const f=compileExpr(o.expr,[nm]);return isFinite(f({[nm]:P.value}))}catch(e){return false}});
if(outs.length)card.explore={intro:str(c.explore.intro,400),param:P,outputs:outs};else card.format='example'}
if(fm==='predict'&&c.predict&&Array.isArray(c.predict.options)&&c.predict.options.length>=2){card.predict={setup:str(c.predict.setup,500),options:c.predict.options.map(x=>str(x,240)).slice(0,5),correct:+c.predict.correct||0,reveal:str(c.predict.reveal,600)}}
if(card.format==='example'&&!card.example)card.example=null;if(card.format==='compare'&&!card.compare)card.format='example';if(card.format==='predict'&&!card.predict)card.format='example';
if(pages&&Array.isArray(c.sources))card.sources=c.sources.slice(0,6).map(x=>{const n=findQuote(pages,x.p,x.quote);return{p:n||+x.p||null,quote:str(x.quote,400),ok:!!n}}).filter(x=>x.quote);
if(!card.check&&card.transfer)card.check=card.transfer;if(!card.check)throw{code:'invalid_json'};if(!card.transfer)card.transfer=card.check;return card}
