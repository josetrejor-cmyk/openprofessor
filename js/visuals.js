/* OpenProfessor · visuals.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= normalizers ================= */
function normQ(q,ctx){if(!q||!q.prompt)return null;const o={prompt:str(q.prompt,900),kind:q.kind==='choice'?'choice':'open',options:Array.isArray(q.options)?q.options.map(x=>str(x,300)).filter(Boolean).slice(0,5):[],correct:Number.isInteger(+q.correct)?+q.correct:-1,answer:str(q.answer,900),misconceptions:Array.isArray(q.misconceptions)?q.misconceptions.map(x=>str(x,200)).slice(0,4):[]};
if(o.kind==='choice'&&(o.options.length<2||o.correct<0||o.correct>=o.options.length)){o.kind='open';o.options=[]}const vf=verifyFigs(q.figures);if(vf){o.figures=vf.figs;o.vstate=vf.state}
/* the right option must appear exactly once: a duplicate of it, in words or as the same number, makes the item unscorable */
if(o.kind==='choice'){const k=o.options.map(x=>{const n=optNum(x);return isFinite(n)?'#'+n:norm(x)});if(k.filter(x=>x===k[o.correct]).length>1)o.bad=['the correct option appears more than once']}
/* ctx.data: the question's tables, checked and computed in dataq.js; ctx.tables: tables shown next to it, for the claim check */
if(q.calc){const d=normData(q.data)||(ctx&&ctx.data)||null;dqApply(o,q,d)}
else if(ctx&&ctx.tables&&ctx.tables.length){const p=claimIssues(o.prompt,ctx.tables,o.kind==='choice'?o.options:null);if(p.length)o.bad=(o.bad||[]).concat(p)}
return o}
/* ================= visual language: typed visuals the tutor can request, drawn here ================= */
const VTYPES=['chart','table','flow','timeline','tree','hierarchy','kpis','calc'];
const num=v=>v===null||v===undefined||v===''?null:(isFinite(+v)?+v:null);
function normVis(v){if(!v||typeof v!=='object'||!VTYPES.includes(v.type))return null;const o={type:v.type,title:str(v.title,140),note:str(v.note,300),data:['real','estimated','illustrative'].includes(v.data)?v.data:null,source:str(v.source,200)};
try{switch(v.type){
case'chart':{o.kind=['line','bar','donut'].includes(v.kind)?v.kind:'bar';o.unit=str(v.unit,24);o.x=(v.x||[]).map(x=>str(x,40)).slice(0,40);
 o.series=(v.series||[]).slice(0,o.kind==='donut'?1:5).map(s=>({name:str(s.name,60),values:(s.values||[]).slice(0,o.x.length).map(num)})).filter(s=>s.values.some(x=>x!=null));
 if(!o.x.length||!o.series.length)return null;o.series.forEach(s=>{while(s.values.length<o.x.length)s.values.push(null)});if(!o.data)o.data='illustrative';break}
case'table':{o.cols=(v.cols||[]).map(x=>str(x,60)).slice(0,6);o.rows=(v.rows||[]).slice(0,14).map(r=>(r||[]).slice(0,o.cols.length).map(x=>str(x,160)));if(!o.cols.length||!o.rows.length)return null;o.hl=Number.isInteger(+v.highlight)&&+v.highlight>=0&&+v.highlight<o.cols.length?+v.highlight:null;break}
case'flow':o.steps=(v.steps||[]).slice(0,8).map(x=>({title:str(x.title,80),text:str(x.text,200)})).filter(x=>x.title);if(o.steps.length<2)return null;break;
case'timeline':o.items=(v.items||[]).slice(0,10).map(x=>({when:str(x.when,40),title:str(x.title,90),text:str(x.text,200)})).filter(x=>x.title);if(o.items.length<2)return null;break;
case'tree':{const N={};let n=0;for(const[k,x]of Object.entries(v.nodes||{})){if(++n>16)break;N[str(k,20)]={text:str(x&&x.text,240),options:((x&&x.options)||[]).slice(0,4).map(y=>({label:str(y.label,60),next:str(y.next,20)}))}}
 o.nodes=N;o.start=N[v.start]?v.start:Object.keys(N)[0];if(!o.start||!N[o.start].options.length)return null;break}
case'hierarchy':{let n=0;const walk=(x,d)=>{if(!x||n>=30||d>4)return null;n++;return{label:str(x.label,90),note:str(x.note,160),children:(x.children||[]).map(y=>walk(y,d+1)).filter(Boolean)}};o.root=walk(v.root,0);if(!o.root||!o.root.children.length)return null;break}
case'kpis':o.items=(v.items||[]).slice(0,4).map(x=>({label:str(x.label,60),value:str(x.value,20),unit:str(x.unit,16),note:str(x.note,100)})).filter(x=>x.label&&x.value);if(!o.items.length)return null;if(!o.data)o.data='illustrative';break;
case'calc':{const ps=(v.params||[]).slice(0,4).map(p=>{const P={name:/^[A-Za-z_]\w*$/.test(p.name||'')?p.name:null,label:str(p.label,60),min:+p.min||0,max:+p.max,step:+p.step,value:+p.value,unit:str(p.unit,16)};if(!(P.max>P.min))P.max=P.min+10;if(!(P.step>0))P.step=(P.max-P.min)/100;if(!(P.value>=P.min&&P.value<=P.max))P.value=(P.min+P.max)/2;return P}).filter(p=>p.name);
 if(!ps.length)return null;const names=ps.map(p=>p.name);const st=Object.fromEntries(ps.map(p=>[p.name,p.value]));
 o.params=ps;o.outputs=(v.outputs||[]).slice(0,4).map(x=>({label:str(x.label,60),expr:str(x.expr,300),unit:str(x.unit,16),digits:Math.min(6,Math.max(0,Number.isInteger(+x.digits)?+x.digits:2))})).filter(x=>{try{return isFinite(compileExpr(x.expr,names)(st))}catch(e){return false}});
 if(!o.outputs.length)return null;const pl=v.plot;o.plot=pl&&names.includes(pl.x)&&o.outputs[+pl.y||0]?{x:pl.x,y:+pl.y||0}:{x:names[0],y:0};break}}}catch(e){return null}return o}
const vRun={};let vSeq=0;
function visHTML(v,st){if(!v)return'';const t=T();const id='v'+(++vSeq);vRun[id]={v,st};
const tag=v.data==='illustrative'?t.dIllus:v.data==='estimated'?t.dEst:v.data==='real'?t.dReal:'';
const foot=(tag||v.source||v.note)?`<p class="vfoot">${tag?`<span class="tag ${v.data==='real'?'ok':'gen'}">${tag}</span> `:''}${v.source?esc(t.srcL+': '+v.source)+' ':''}${v.note?esc(v.note):''}</p>`:'';
const head=v.title?`<p class="vtitle">${richI(v.title)}</p>`:'';let body='';
switch(v.type){
case'chart':body=v.kind==='bar'&&v.series.length===1?barRows(v):`<div class="vchart" data-v="${id}" style="height:${v.kind==='donut'?220:240}px"></div>${v.kind==='donut'?donutLegend(v):v.series.length>1?`<p class="vleg">${v.series.map((s,i)=>`<span><i style="background:${sCol(i)}"></i>${esc(s.name)}</span>`).join('')}</p>`:''}`;break;
case'table':body=`<div class="scroll"><table class="dt vt"><thead><tr>${v.cols.map((c,i)=>`<th class="${i===v.hl?'hl':''}">${richI(c)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r=>`<tr>${v.cols.map((_,i)=>`<td class="${i===v.hl?'hl':''}${/^[-+$€£]?[\d.,]+\s?[%a-zA-Z]{0,3}$/.test(r[i]||'')?' n':''}">${richI(r[i]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;break;
case'flow':body=`<ol class="vflow">${v.steps.map(s=>`<li><b>${richI(s.title)}</b>${s.text?`<span>${richI(s.text)}</span>`:''}</li>`).join('')}</ol>`;break;
case'timeline':body=`<ol class="vtime">${v.items.map(s=>`<li><time>${esc(s.when)}</time><div><b>${richI(s.title)}</b>${s.text?`<span>${richI(s.text)}</span>`:''}</div></li>`).join('')}</ol>`;break;
case'tree':body=`<div class="vtree" data-v="${id}"></div>`;break;
case'hierarchy':{const node=(n,d)=>n.children.length?`<li><details ${d<1?'open':''}><summary><b>${richI(n.label)}</b>${n.note?`<span>${richI(n.note)}</span>`:''}</summary><ul>${n.children.map(c=>node(c,d+1)).join('')}</ul></details></li>`:`<li><div class="leaf"><b>${richI(n.label)}</b>${n.note?`<span>${richI(n.note)}</span>`:''}</div></li>`;body=`<ul class="vhier">${node(v.root,0)}</ul>`;break}
case'kpis':body=`<div class="vkpis">${v.items.map(k=>`<div><span>${esc(k.label)}</span><b class="big">${esc(k.value)}<small>${esc(k.unit)}</small></b>${k.note?`<em>${esc(k.note)}</em>`:''}</div>`).join('')}</div>`;break;
case'calc':body=`<div class="vcalc" data-v="${id}"></div>`;break}
return`<figure class="vis vis-${v.type}">${head}${body}${foot}</figure>`}
const sCol=i=>['var(--acc)','var(--ink)','var(--faint)','var(--hint)','var(--ok)'][i%5];
function barRows(v){const s=v.series[0];const vals=s.values;const mx=Math.max(...vals.filter(x=>x!=null).map(Math.abs),1e-9);
return`<div class="vbars">${v.x.map((x,i)=>{const val=vals[i];return`<div class="row"><span class="l">${esc(x)}</span><span class="track">${val==null?'':`<i style="width:${Math.max(1,Math.abs(val)/mx*100).toFixed(1)}%;${val<0?'background:var(--hint)':''}"></i>`}</span><span class="n">${val==null?'—':fmt(val)}${val==null?'':' '+esc(v.unit)}</span></div>`}).join('')}</div>`}
function donutLegend(v){const s=v.series[0].values;const tot=s.reduce((a,b)=>a+(b>0?b:0),0)||1;return`<ul class="vleg2">${v.x.map((x,i)=>s[i]==null?'':`<li><i style="background:${dCol(i)}"></i><span>${esc(x)}</span><b>${fmt(s[i])} ${esc(v.unit)}</b><em>${Math.round(100*Math.max(0,s[i])/tot)}%</em></li>`).join('')}</ul>`}
const dCol=i=>['var(--acc)','var(--ink)','var(--hint)','var(--faint)','color-mix(in srgb,var(--acc) 45%,var(--bg))','color-mix(in srgb,var(--ink) 35%,var(--bg))'][i%7];
const visRO=new ResizeObserver(es=>es.forEach(e=>e.target._draw&&e.target._draw()));
function mountVis(root){$$('[data-v]',root).forEach(el=>{const r=vRun[el.dataset.v];if(!r||el._m)return;el._m=1;delete vRun[el.dataset.v];const v=r.v;
 if(v.type==='chart'){el._draw=()=>drawChart(el,v);visRO.observe(el);el._draw()}
 if(v.type==='tree')mountTree(el,v,r.st);if(v.type==='calc')mountCalc(el,v,r.st)})}
function niceTicks(lo,hi,n=4){if(lo===hi){lo-=1;hi+=1}const span=hi-lo,step0=span/n,mag=10**Math.floor(Math.log10(step0)),err=step0/mag,step=(err>=7.5?10:err>=3.5?5:err>=1.5?2:1)*mag;const a=Math.floor(lo/step)*step,b=Math.ceil(hi/step)*step;const out=[];for(let x=a;x<=b+step/2;x+=step)out.push(+x.toPrecision(12));return out}
function drawChart(el,v){const W=el.clientWidth,H=el.clientHeight;if(!W)return;const sm=W<520;
if(v.kind==='donut'){const s=v.series[0].values;const tot=s.reduce((a,b)=>a+(b>0?b:0),0);const R=Math.min(H,W)/2-6,r=R*.62,cx=W/2,cy=H/2;let a=-Math.PI/2,p='';
 s.forEach((x,i)=>{if(!(x>0))return;const da=x/tot*Math.PI*2,a2=a+da,l=da>Math.PI?1:0;const P=(rr,aa)=>`${(cx+rr*Math.cos(aa)).toFixed(1)} ${(cy+rr*Math.sin(aa)).toFixed(1)}`;
 p+=da>=Math.PI*2-1e-6?`<circle cx="${cx}" cy="${cy}" r="${(R+r)/2}" fill="none" stroke="${dCol(i)}" stroke-width="${R-r}"/>`:`<path d="M${P(R,a)}A${R} ${R} 0 ${l} 1 ${P(R,a2)}L${P(r,a2)}A${r} ${r} 0 ${l} 0 ${P(r,a)}Z" fill="${dCol(i)}" stroke="var(--surface)" stroke-width="2"/>`;a=a2});
 el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}">${p}<text x="${cx}" y="${cy-2}" text-anchor="middle" font-size="22" font-weight="600" fill="currentColor">${esc(fmt(tot))}</text><text x="${cx}" y="${cy+18}" text-anchor="middle" font-size="12" fill="var(--mute)">${esc(v.unit||T().totalL)}</text></svg>`;return}
const all=v.series.flatMap(s=>s.values).filter(x=>x!=null);const ticks=niceTicks(Math.min(0,...all),Math.max(0,...all));const lo=ticks[0],hi=ticks[ticks.length-1];
const L=sm?40:52,Rr=v.kind==='line'&&v.series.length>1&&!sm?96:16,Tp=12,B=sm?36:30;const iw=W-L-Rr,ih=H-Tp-B;const Y=y=>Tp+ih-(y-lo)/(hi-lo)*ih;
let g=ticks.map(tk=>`<line x1="${L}" x2="${W-Rr}" y1="${Y(tk)}" y2="${Y(tk)}" stroke="currentColor" stroke-opacity="${tk===0?.35:.1}"/><text x="${L-8}" y="${Y(tk)+4}" text-anchor="end" font-size="11" fill="var(--mute)" font-family="var(--mono)">${esc(fmt(tk))}</text>`).join('');
const n=v.x.length,every=Math.max(1,Math.ceil(n/(sm?5:10)));let marks='';
if(v.kind==='line'){const X=i=>L+(n===1?iw/2:i*iw/(n-1));
 v.series.forEach((s,k)=>{let d='',pen=false;s.values.forEach((y,i)=>{if(y==null){pen=false;return}d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(y).toFixed(1);pen=true});
 const li=s.values.map((y,i)=>y==null?-1:i).filter(i=>i>=0).pop();marks+=`<path d="${d}" fill="none" stroke="${sCol(k)}" stroke-width="${k?1.75:2.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
 if(li!=null){marks+=`<circle cx="${X(li)}" cy="${Y(s.values[li])}" r="4" fill="${sCol(k)}"/>`;if(v.series.length>1&&!sm)marks+=`<text x="${X(li)+8}" y="${Y(s.values[li])+4}" font-size="12" fill="${sCol(k)}">${esc(s.name.slice(0,12))}</text>`}});
 g+=v.x.map((x,i)=>(v.ends?i&&i!==n-1:i%every&&i!==n-1)?'':`<text x="${X(i)}" y="${H-B+18}" text-anchor="middle" font-size="11" fill="var(--mute)">${esc(x.slice(0,sm?6:12))}</text>`).join('')}
else{const gw=iw/n,bw=Math.min(36,gw*.8/v.series.length);
 v.series.forEach((s,k)=>s.values.forEach((y,i)=>{if(y==null)return;const x=L+i*gw+gw/2-bw*v.series.length/2+k*bw;const y0=Y(0),y1=Y(y);marks+=`<rect x="${x.toFixed(1)}" y="${Math.min(y0,y1).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${Math.max(1,Math.abs(y1-y0)).toFixed(1)}" rx="2" fill="${y<0?'var(--hint)':sCol(k)}"/>`}));
 g+=v.x.map((x,i)=>i%every?'':`<text x="${L+i*gw+gw/2}" y="${H-B+18}" text-anchor="middle" font-size="11" fill="var(--mute)">${esc(x.slice(0,sm?6:12))}</text>`).join('')}
el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}">${g}${marks}${v.unit?`<text x="${L}" y="${Tp-2}" font-size="11" fill="var(--mute)">${esc(v.unit)}</text>`:''}</svg>`}
function mountTree(el,v,st){st=st||{};const draw=()=>{const path=st.path&&st.path.length?st.path:[v.start];const t=T();const cur=path[path.length-1];const nd=v.nodes[cur]||{text:'',options:[]};
 el.innerHTML=`${path.length>1?`<ol class="tpath">${path.slice(0,-1).map((id,i)=>`<li>${richI(v.nodes[id].text)} <b>${esc((v.nodes[id].options.find(o=>o.next===path[i+1])||{}).label||'')}</b></li>`).join('')}</ol>`:''}
 <div class="tnode ${nd.options.length?'':'end'}"><p>${richI(nd.text)}</p>${nd.options.length?`<div class="topts">${nd.options.map((o,i)=>`<button class="chip" type="button" data-to="${i}">${esc(o.label)}</button>`).join('')}</div>`:''}</div>${path.length>1?`<button class="lnk" type="button" data-restart>${t.restartT}</button>`:''}`;
 $$('[data-to]',el).forEach(b=>b.onclick=()=>{const nx=nd.options[+b.dataset.to].next;if(!v.nodes[nx])return;st.path=[...path,nx];if(S)save(S);draw()});
 const rs=$('[data-restart]',el);if(rs)rs.onclick=()=>{st.path=[v.start];if(S)save(S);draw()}};draw()}
function mountCalc(el,v,st){st=st||{};st.vals=st.vals||{};const names=v.params.map(p=>p.name);const fns=v.outputs.map(o=>compileExpr(o.expr,names));const val=()=>Object.fromEntries(v.params.map(p=>[p.name,st.vals[p.name]??p.value]));
 el.innerHTML=`<div class="cparams">${v.params.map((p,i)=>`<label><span>${richI(p.label)}</span><b data-pl="${i}"></b><input type="range" data-p="${i}" min="${p.min}" max="${p.max}" step="${p.step}" value="${st.vals[p.name]??p.value}" aria-label="${esc(p.label)}"></label>`).join('')}</div><div class="outs" data-outs></div>${v.plot?`<div class="vchart sm" data-plot style="height:160px"></div>`:''}<p class="vfoot">${v.outputs.map(o=>texOrCode(o.label,o.expr)).join('<br>')}</p>`;
 const plotEl=$('[data-plot]',el);const pi=v.params.findIndex(p=>p.name===v.plot.x);
 const draw=()=>{const s=val();v.params.forEach((p,i)=>{$(`[data-pl="${i}"]`,el).textContent=fmt(s[p.name])+(p.unit?' '+p.unit:'')});
 $('[data-outs]',el).innerHTML=v.outputs.map((o,i)=>{let y;try{y=fns[i](s)}catch(e){y=NaN}const pre=/^[$€£¥]$/.test(o.unit);const nn=isFinite(y)?(+y.toFixed(o.digits)).toLocaleString(LANG==='es'?'es-MX':'en-US',{maximumFractionDigits:o.digits}):'—';return`<div><span>${richI(o.label)}</span><span class="big">${pre?esc(o.unit):''}${nn}</span> ${pre?'':esc(o.unit)}</div>`}).join('');
 if(plotEl&&pi>=0){const p=v.params[pi];const xs=[...Array(41)].map((_,k)=>p.min+(p.max-p.min)*k/40);const ys=xs.map(x=>{try{const y=fns[v.plot.y]({...s,[p.name]:x});return isFinite(y)?y:null}catch(e){return null}});
  const spec={ends:true,kind:'line',unit:v.outputs[v.plot.y].unit,x:xs.map(x=>fmt(x)),series:[{name:v.outputs[v.plot.y].label,values:ys}],title:''};plotEl._draw=()=>{drawChart(plotEl,spec);const W=plotEl.clientWidth;const svg=plotEl.querySelector('svg');if(!svg)return;const L=W<520?40:52,iw=W-L-16;const x=L+(s[p.name]-p.min)/(p.max-p.min)*iw;svg.insertAdjacentHTML('beforeend',`<line x1="${x}" x2="${x}" y1="12" y2="${plotEl.clientHeight-30}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 4"/>`)};
  if(!plotEl._ro){plotEl._ro=1;visRO.observe(plotEl)}plotEl._draw()}};
 $$('[data-p]',el).forEach(inp=>inp.oninput=()=>{st.vals[v.params[+inp.dataset.p].name]=+inp.value;draw();if(S)save(S)});draw()}
function texOrCode(label,expr){return`${esc(label)}: <code>${esc(expr)}</code>`}
