/* OpenProfessor · dataq.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= table exercises the app checks itself =================
   A question about a small table ("how many rows…", "what does SUM(…) return…") can carry its tables as data and its
   answer as an explicit operation. The tables shown to the learner and the number the grader accepts then come from the
   same rows, and every number written in the question is computed here instead of being typed by the model.
   What is checked, deterministically:
   - data:    table and column names, one value per column in every row, a declared key (the table's grain) that is unique;
   - calc:    one aggregation (count, count of a column, count of distinct values, sum) over one table or one inner/left join
              on named key columns, with equality filters; every referenced table and column must exist;
   - wording: the join type, each filter value and the aggregation are stated in the question; facts written as {name}
              placeholders are filled from the data;
   - answer:  for choice questions exactly one option equals the computed value (numbers compared as numbers, so $1,000,
              1000 and 1,000.00 agree) and it is the option marked correct; the explanation states the computed value.
   claimIssues() is a narrower check for questions written without data: a sentence like "PO 100 has three items", or a
   "how many" question whose options all differ from the displayed rows, is flagged when a table on the same card says
   otherwise. It cannot certify other prose. */
const DQ_NAME=/^[A-Za-z_]\w{0,40}$/;
const DQ_WORDS={zero:0,none:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,cero:0,ninguno:0,ninguna:0,un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10};
const dqErr=msg=>({dq:true,msg});
function dqCell(v){if(v===null||v===undefined)return null;if(typeof v==='number')return isFinite(v)?v:null;if(typeof v==='boolean')return String(v);const s=str(v,160).trim();return s===''||/^null$/i.test(s)?null:s}
const dqNum=v=>typeof v==='number'?v:parseNum(v);
const dqKey=v=>v===null?'\u0000':(isFinite(dqNum(v))?'#'+(+dqNum(v)):'s'+String(v).trim().toLowerCase());
/* two cells are equal as in SQL: NULL never matches; numbers compare as numbers, text without case */
function dqEq(a,b){if(a===null||b===null)return false;const x=dqNum(a),y=dqNum(b);if(isFinite(x)&&isFinite(y))return close(x,y);return String(a).trim().toLowerCase()===String(b).trim().toLowerCase()}
/* {tables:[{name,title,cols,key,rows}], problems:[]} — problems lists everything that makes the data unusable */
function normData(d){if(!d||typeof d!=='object')return null;const tabs=Array.isArray(d.tables)?d.tables:Array.isArray(d)?d:null;if(!tabs||!tabs.length)return null;const out={tables:[],problems:[]};const P=out.problems;
 for(const t of tabs.slice(0,6)){if(!t||typeof t!=='object'||!DQ_NAME.test(String(t.name||''))){P.push('a table has no valid name');continue}
  const name=String(t.name);const cols=Array.isArray(t.cols)?t.cols.map(c=>String(c)):[];
  if(!cols.length||cols.length>8||!cols.every(c=>DQ_NAME.test(c))||new Set(cols).size!==cols.length){P.push(`columns of ${name}`);continue}
  const raw=Array.isArray(t.rows)?t.rows:[];if(!raw.length||raw.length>40){P.push(`rows of ${name}`);continue}
  if(raw.some(r=>!Array.isArray(r)||r.length!==cols.length)){P.push(`a row of ${name} does not have one value per column`);continue}
  const rows=raw.map(r=>r.map(dqCell));
  const key=(Array.isArray(t.key)?t.key:t.key?[t.key]:[]).map(String);
  if(!key.length)P.push(`${name} does not declare its key (what one row is)`);
  else if(key.some(k=>!cols.includes(k)))P.push(`key of ${name} names a missing column`);
  else{const ki=key.map(k=>cols.indexOf(k));const seen=new Set();for(const r of rows){if(ki.some(i=>r[i]===null)){P.push(`${name} has a row with an empty key`);break}const k=ki.map(i=>dqKey(r[i])).join('|');if(seen.has(k)){P.push(`${name} repeats the key ${ki.map(i=>r[i]).join(', ')}`);break}seen.add(k)}}
  out.tables.push({name,title:str(t.title,80),cols,key,rows})}
 if(new Set(out.tables.map(t=>t.name)).size!==out.tables.length)P.push('two tables share a name');
 return out}
const dqTable=(data,n)=>data.tables.find(t=>t.name===String(n));
/* the rows a calc reads from: one table, or one join of two tables on named key columns (USING semantics) */
function dqRel(data,from){
 if(typeof from==='string'){const t=dqTable(data,from);if(!t)throw dqErr(`no table named ${from}`);return{cols:t.cols.map(c=>({t:t.name,c})),rows:t.rows.map(r=>r.slice()),on:[],join:null}}
 if(from&&typeof from==='object'){const kind=String(from.join||'').toLowerCase();if(kind!=='inner'&&kind!=='left')throw dqErr('join must be "inner" or "left"');
  const L=dqTable(data,from.left),R=dqTable(data,from.right);if(!L||!R)throw dqErr('join names a missing table');if(L===R)throw dqErr('self-joins are not supported');
  const on=(Array.isArray(from.on)?from.on:[from.on]).filter(Boolean).map(String);if(!on.length)throw dqErr('join has no key columns');
  for(const k of on)if(!L.cols.includes(k)||!R.cols.includes(k))throw dqErr(`join key ${k} is not in both tables`);
  const li=on.map(k=>L.cols.indexOf(k)),ri=on.map(k=>R.cols.indexOf(k));const rows=[];
  for(const l of L.rows){let m=0;for(const r of R.rows)if(li.every((x,i)=>dqEq(l[x],r[ri[i]]))){rows.push([...l,...r]);m++}if(!m&&kind==='left')rows.push([...l,...R.cols.map(()=>null)])}
  return{cols:[...L.cols.map(c=>({t:L.name,c})),...R.cols.map(c=>({t:R.name,c}))],rows,on,join:kind}}
 throw dqErr('calc has no "from"')}
/* "col" or "table.col"; an unqualified name used by both joined tables is allowed only for a join key */
function dqCol(rel,ref){const s=String(ref||'');const m=s.match(/^([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/);
 const hits=rel.cols.map((x,i)=>({...x,i})).filter(x=>m?(x.t===m[1]&&x.c===m[2]):x.c===s);
 if(!hits.length)throw dqErr(`no column ${s}`);if(hits.length>1){if(!m&&rel.on.includes(s))return hits[0].i;throw dqErr(`column ${s} is ambiguous; write table.${s}`)}return hits[0].i}
const DQ_AGG=['count','count_col','count_distinct','sum'];
/* evaluates one calc: {agg, col, from, where:[{col, eq} | {col, null:true|false}]} → {value, rows, n} */
function dqEval(data,calc){if(!calc||typeof calc!=='object')throw dqErr('missing calc');const agg=String(calc.agg||'').toLowerCase();if(!DQ_AGG.includes(agg))throw dqErr(`aggregation ${agg||'(none)'} is not supported`);
 const rel=dqRel(data,calc.from);let idx=rel.rows.map((_,i)=>i);
 for(const w of(Array.isArray(calc.where)?calc.where:calc.where?[calc.where]:[]).slice(0,4)){const ci=dqCol(rel,w.col);
  if('null' in w)idx=idx.filter(i=>(rel.rows[i][ci]===null)===!!w.null);
  else if('eq' in w)idx=idx.filter(i=>dqEq(rel.rows[i][ci],dqCell(w.eq)));else throw dqErr('a filter needs "eq" or "null"')}
 const rows=idx.map(i=>rel.rows[i]);let value;
 if(agg==='count')value=rows.length;
 else{const ci=dqCol(rel,calc.col);const vals=rows.map(r=>r[ci]).filter(v=>v!==null);
  if(agg==='count_col')value=vals.length;
  else if(agg==='count_distinct')value=new Set(vals.map(dqKey)).size;
  else{if(!vals.length)throw dqErr('SUM over no values is NULL; ask about a case with rows');const ns=vals.map(dqNum);if(ns.some(n=>!isFinite(n)))throw dqErr(`column ${calc.col} is not numeric`);value=+ns.reduce((a,b)=>a+b,0).toFixed(6)}}
 return{value,n:rows.length,rows,rel}}
const dqFmt=(v,unit)=>{const n=(+(+v).toFixed(2)).toLocaleString(LANG==='es'?'es-MX':'en-US',{maximumFractionDigits:2});return/^[$€£]$/.test(unit||'')?unit+n:n+(unit?' '+unit:'')};
/* the one number written in an option or answer: "$1,000" → 1000, "3 rows" → 3, "one" → 1; NaN when there is none or several */
function optNum(s){s=String(s??'').trim();const w=s.toLowerCase().replace(/[.!]$/,'');if(w in DQ_WORDS)return DQ_WORDS[w];const v=parseNum(s);if(isFinite(v))return v;
 const m=s.match(/[-−]?[$€£]?\d[\d,.]*(?:\s?%)?/g);return m&&m.length===1?parseNum(m[0]):NaN}
const numsIn=s=>(String(s||'').match(/[-−]?[$€£]?\d[\d,]*(?:\.\d+)?/g)||[]).map(parseNum).filter(isFinite);
/* numbers in a learner's free answer: digits first ("3 filas", "$1,000"); number words only when there are no digits */
const DQ_ART=new Set(['one','un','una','uno']);
function ansNums(s){const d=numsIn(s);if(d.length)return d;const ws=String(s||'').toLowerCase().match(/\p{L}+/gu)||[];
 /* "one row per receipt", "una fila por recibo": in a sentence these are articles, not an answer */
 return ws.filter(w=>w in DQ_WORDS&&!(ws.length>3&&DQ_ART.has(w))).map(w=>DQ_WORDS[w])}
/* the computed answer has the last word: a model verdict can never mark as correct an answer whose number is not the computed one */
function dqWant(q){return q.kind==='choice'?optNum(q.options[q.correct]):q.num}
/* deterministic grade for a checked question: the computed value, or a known trap; null leaves the feedback to the model, then dqClamp */
function gradeData(q,ans){let v;if(q.kind==='choice')v=optNum(q.options[ans]);else{v=parseNum(ans);if(!isFinite(v)){const ns=ansNums(ans);if(new Set(ns).size===1)v=ns[0]}}if(!isFinite(v))return null;
 const want=dqWant(q);if(!isFinite(want))return null;
 if(close(v,want))return{verdict:'correct',affirm:q.answer.split(/(?<=[.!?])\s/)[0]};
 const tp=(q.traps||[]).find(t=>close(v,t.v));if(tp&&tp.hint)return{verdict:'wrong',diagnosis:tp.label?T().trapIs(dqFmt(v,q.unit),tp.label):'',hint:tp.hint,etype:'model',belief:tp.belief};
 return null}
function dqClamp(q,ans,r){if(!q||!q.dq||!r)return r;const want=dqWant(q);if(!isFinite(want))return r;
 const ns=q.kind==='choice'?[optNum(q.options[ans])].filter(isFinite):ansNums(ans);const hit=ns.some(n=>close(n,want));
 if(hit||r.verdict==='wrong')return r;
 if(!ns.length){if(r.verdict==='correct')return{...r,verdict:'partial',affirm:'',hint:r.hint||T().dqNoNum,clamped:true};return r}
 return{...r,verdict:'wrong',affirm:'',diagnosis:T().dqClampD,hint:(r.hint&&!numsIn(r.hint).some(n=>close(n,want)))?r.hint:T().dqClampH,etype:r.etype||'',clamped:true}}
const DQ_JOINWORD={inner:/\binner\s+join\b/i,left:/\bleft\s+(outer\s+)?join\b/i};
const DQ_AGGWORD={count:/\bcount\b|how many|cu[aá]nt[oa]s|n[uú]mero de/i,count_col:/\bcount\s*\(/i,count_distinct:/\bdistinct\b|distint[oa]s|different/i,sum:/\bsum\b|\btotal\b|\bsuma\b|add(s|ed)? up|sumar/i};
/* applies a question's data and calc to its normalized form o; sets o.bad to the list of problems, if any */
function dqApply(o,q,data){const P=[];o.dq=true;
 if(!data){o.bad=['question has a calc but no data'];return o}if(data.problems.length){o.bad=data.problems.slice();return o}
 o.data=data;o.calc=q.calc;const unit=str(q.unit,4).trim();o.unit=unit;let val=null,res=null;
 try{res=dqEval(data,q.calc);val=res.value}catch(e){P.push(e&&e.msg||'calc failed')}
 const facts={};for(const f of(Array.isArray(q.facts)?q.facts:[]).slice(0,6)){if(!f||!DQ_NAME.test(String(f.key||'')))continue;try{facts[f.key]=dqFmt(dqEval(data,f.calc).value,str(f.unit,4).trim())}catch(e){P.push(`fact ${f.key}: ${e&&e.msg||'failed'}`)}}
 const fill=s=>s.replace(/\{([A-Za-z_]\w*)\}/g,(m,k)=>k in facts?facts[k]:k==='answer'&&val!=null?dqFmt(val,unit):(P.push(`placeholder {${k}} has no fact`),m));
 o.prompt=fill(o.prompt);o.answer=fill(o.answer);o.options=o.options.map(fill);
 if(val!=null){
  if(res.rel.join&&!DQ_JOINWORD[res.rel.join].test(o.prompt))P.push(`the question does not say it is a ${res.rel.join.toUpperCase()} JOIN`);
  for(const w of(Array.isArray(q.calc.where)?q.calc.where:q.calc.where?[q.calc.where]:[]))if('eq' in w&&!new RegExp('(^|[^\\w])'+String(w.eq).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^\\w])','i').test(o.prompt))P.push(`the filter ${w.col} = ${w.eq} is not stated`);
  const ag=String(q.calc.agg).toLowerCase();if(!DQ_AGGWORD[ag].test(o.prompt)&&!(ag==='count_col'&&DQ_AGGWORD.count.test(o.prompt)))P.push(`the question does not name its aggregation (${ag})`);
  if(o.kind==='choice'){const hits=o.options.map((x,i)=>close(optNum(x),val)?i:-1).filter(i=>i>=0);
   if(hits.length!==1)P.push(hits.length?`the correct value appears in ${hits.length} options`:`no option equals the computed answer ${dqFmt(val,unit)}`);else if(hits[0]!==o.correct)P.push('the option marked correct disagrees with the data')}
  else o.num=val;
  const an=numsIn(o.answer);if(an.length&&!an.some(n=>close(n,val)))P.push(`the explanation never states the computed answer ${dqFmt(val,unit)}`);
  o.traps=[];for(const t of(Array.isArray(q.traps)?q.traps:[]).slice(0,3)){try{const v=dqEval(data,t.calc).value;if(close(v,val))continue;const hint=str(t.hint,300);
   o.traps.push({v,hint:numsIn(hint).some(n=>close(n,val))?'':hint,belief:str(t.belief,200),label:str(t.label,160)})}catch(e){}}}
 P.push(...claimIssues(o.prompt,data.tables,o.kind==='choice'?o.options:null));
 if(P.length)o.bad=P;return o}
/* ----- the narrower check for questions written as prose next to a displayed table ----- */
function mdTables(text){const out=[];const L=String(text||'').split('\n');for(let i=0;i+1<L.length;i++){if(!/^\s*\|.*\|\s*$/.test(L[i])||!/^\s*\|?\s*:?-{2,}/.test(L[i+1]))continue;
 const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());const cols=cells(L[i]);const rows=[];let j=i+2;
 for(;j<L.length&&/^\s*\|.*\|\s*$/.test(L[j]);j++)rows.push(cells(L[j]));if(rows.length)out.push({cols,rows});i=j}return out}
const ID_RE=/^(?:[A-Za-z]+\d[\w-]*|\d{2,}[\w-]*)$/;
/* how many rows of each displayed table hold the identifier, in any column */
function idCounts(id,tables){const out=[];const k=String(id).toLowerCase();for(const t of tables||[]){for(let c=0;c<(t.cols||[]).length;c++){const n=(t.rows||[]).filter(r=>String(r[c]??'').trim().toLowerCase()===k).length;if(n)out.push(n)}}return out}
const CLAIM_RE=/(?:^|[^\w])([A-Za-z]{0,12}[ #-]?(?:[A-Za-z]+\d[\w-]*|\d{2,}[\w-]*))\s+(?:has|have|had|contains|includes|carries|tiene|tienen|ten[ií]a|contiene|incluye|lleva)\s+(?:exactly\s+|only\s+|just\s+|solo\s+|s[oó]lo\s+|exactamente\s+)?(\d+|[a-záéíóú]+)\s+[\p{L}]+/giu;
function claimIssues(text,tables,options){const P=[];if(!tables||!tables.length)return P;const s=String(text||'');let m;CLAIM_RE.lastIndex=0;
 while((m=CLAIM_RE.exec(s))){const id=m[1].trim().split(/[ #-]/).pop();if(!ID_RE.test(id))continue;const w=m[2].toLowerCase();const n=/^\d+$/.test(w)?+w:DQ_WORDS[w];if(n===undefined)continue;
  const cs=idCounts(id,tables);if(cs.length&&!cs.includes(n))P.push(`the text says ${m[1].trim()} has ${n}, the table shows ${[...new Set(cs)].join(' or ')}`)}
 if(options&&options.length&&/how many|cu[aá]nt[oa]s/i.test(s)){const ns=options.map(optNum);if(ns.every(isFinite)){const ids=(s.match(/[A-Za-z]*\d[\w-]*/g)||[]).filter(x=>ID_RE.test(x));
  for(const id of ids){const cs=idCounts(id,tables);if(cs.length&&!ns.some(n=>cs.includes(n))){P.push(`no option matches the rows shown for ${id} (${[...new Set(cs)].join(' or ')})`);break}}}}
 return P}
/* every table a card shows: table visuals, markdown tables in its text, and its data */
function cardTables(c){const T=[];const add=v=>{if(v&&v.type==='table'&&Array.isArray(v.cols))T.push({cols:v.cols,rows:v.rows||[]})};const md=x=>T.push(...mdTables(x));
 (c.beats||[]).forEach(b=>{if(b&&typeof b==='object'){add(b.visual);md(b.text)}else md(b)});
 if(c.example){md(c.example.setup);(c.example.steps||[]).forEach(md)}md(c.body);if(c.guided)md(c.guided.setup);if(c.predict)md(c.predict.setup);
 for(const q of[c.check,c.transfer])if(q&&q.prompt){md(q.prompt);const qd=normData(q.data);if(qd)T.push(...qd.tables)}
 const d=normData(c.data);if(d)T.push(...d.tables);return T}
/* HTML for a question's tables: the same rows the grader reads */
function dataHTML(data,hl){if(!data)return'';return`<div class="dq">${data.tables.map(t=>`<div class="scroll"><table class="dt vt dqt"><caption>${esc(t.title||t.name)}</caption><thead><tr>${t.cols.map((c,j)=>`<th scope="col" class="${t.rows.every(r=>r[j]===null||isFinite(dqNum(r[j])))?'n':''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r,i)=>`<tr${hl&&hl(t,i)?' class="hl"':''}>${r.map(v=>`<td class="${v!==null&&isFinite(dqNum(v))?'n':''}">${v===null?'<span class="note">NULL</span>':esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}</div>`}
