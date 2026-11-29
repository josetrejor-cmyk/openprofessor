/* Sokra · util.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= utilities ================= */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const DAY=864e5;const str=(v,n=2000)=>String(v??'').slice(0,n);
function toast(m,al,fn){$$('.toast').forEach(x=>x.remove());const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');const sp=document.createElement('span');sp.textContent=m;d.appendChild(sp);if(al){const b=document.createElement('button');b.type='button';b.textContent=al;b.onclick=()=>{fn();d.remove()};d.appendChild(b)}document.body.appendChild(d);setTimeout(()=>d.remove(),al?6000:3200)}
function inline(s){return s.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g,'$1<em>$2</em>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[p\.?\s*(\d+)\]/gi,'<button class="cite" data-p="$1" type="button">p.$1</button>')}
function texHTML(tex,disp){try{if(window.katex)return katex.renderToString(tex,{throwOnError:false,displayMode:disp,output:'html'})}catch(e){}return'<code>'+esc(tex)+'</code>'}
const plainTex=t=>{const ar=t.replace(/\\times/g,'×').replace(/\\div/g,'÷').replace(/\\cdot/g,'·').replace(/\\(?:text|mathrm)\{([^}]*)\}/g,'$1').replace(/\{,\}/g,',').replace(/\\\$/g,'$').replace(/\\%/g,'%').replace(/\\[,;!: ]/g,' ').replace(/\s+/g,' ').trim();
if(/\d/.test(ar)&&/[=+×÷·\-−]/.test(ar)&&/^[\d\s.,$€£¥%()=+×÷·\-−kKMB]+$/.test(ar))return ar.replace(/(\d|\)) ?- ?(?=[\d($])/g,'$1 − ').replace(/ ?([=+×÷]) ?/g,' $1 ');
const x=t.replace(/\\(?:text|mathrm)\{([^}]*)\}/g,'$1').replace(/\{,\}/g,',').replace(/\\[,;!: ]/g,' ').replace(/\\\$/g,'$').replace(/\\%/g,'%').replace(/\s+/g,' ').trim();return /\d/.test(x)&&/^[$€£¥]?\s?[−\-+]?[$€£¥]?[\d.,\s]+%?\s?(?:k|K|M|B|USD|MXN|EUR|million|millones|mil)?\.?$/.test(x)?x:null};
function demath(v){if(typeof v!=='string'||!v.includes('\\'))return v;return v.split(/(\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\))/).map((seg,k)=>{if(k%2){const inner=seg.slice(2,-2);const pl=plainTex(inner);return pl??seg}return seg.replace(/\\\$/g,'$').replace(/\{,\}/g,',')}).join('')}
const deepPlain=v=>typeof v==='string'?demath(v):Array.isArray(v)?v.map(deepPlain):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,deepPlain(x)])):v;
function mathScan(root){if(!root||!window.katex)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>/\\[([]/.test(n.nodeValue)&&!n.parentElement.closest('.katex,code,pre,textarea,script,style')?1:3});const L=[];while(w.nextNode())L.push(w.currentNode);
for(const n of L){const v=demath(n.nodeValue);if(!/\\\(|\\\[/.test(v)){n.nodeValue=v;continue}const o=mathOut(v);if(!o.M.length){n.nodeValue=v;continue}const sp=document.createElement('span');sp.innerHTML=mathIn(esc(o.s),o.M);n.replaceWith(...sp.childNodes)}
document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(e=>{for(const a of['title','aria-label','placeholder']){const x=e.getAttribute(a);if(x&&x.includes('\\'))e.setAttribute(a,demath(x).replace(/\\\(|\\\)|\\\[|\\\]/g,''))}})}
let _ms=0;new MutationObserver(()=>{if(_ms)return;_ms=requestAnimationFrame(()=>{_ms=0;mathScan(document.body)})}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
function mathOut(src){const M=[];const s=String(src??'').replace(/\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g,(m,d,i)=>{M.push(texHTML(d!=null?d:i,d!=null));return'\u0000'+(M.length-1)+'\u0000'});return{s,M}}
const mathIn=(h,M)=>M.length?h.replace(/\u0000(\d+)\u0000/g,(_,k)=>M[k]):h;
function md(src){const o=mathOut(src);return mathIn(md0(o.s),o.M)}
function richI(src){const o=mathOut(src);return mathIn(inline(esc(o.s)),o.M)}
function md0(src){const L=esc(src||'').replace(/\r/g,'').split('\n');let h='',list=null,para=[],tb=0;const ft=()=>{if(tb){h+='</tbody></table></div>';tb=0}};
const fp=()=>{if(para.length){h+='<p>'+inline(para.join(' '))+'</p>';para=[]}},fl=()=>{if(list){h+='</'+list+'>';list=null}};
for(const raw of L){const l=raw.trim();let m;if(!l){fp();fl();ft();continue}
if(/^\|.*\|$/.test(l)){fp();fl();if(/^\|[\s:|-]+\|$/.test(l))continue;const cells=l.slice(1,-1).split('|').map(x=>inline(x.trim()));if(!tb){h+='<div class="scroll"><table class="dt"><thead><tr>'+cells.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>';tb=1}else h+='<tr>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>';continue}ft();
if(m=l.match(/^#{1,4}\s+(.*)$/)){fp();fl();h+='<h4>'+inline(m[1])+'</h4>';continue}
if(/^\*\*[^*]{2,50}\*\*:?$/.test(l)){fp();fl();h+='<h4>'+inline(l.replace(/\*\*/g,'').replace(/:$/,''))+'</h4>';continue}
if(m=l.match(/^([-*•]|\d+[.)])\s+(.*)$/)){fp();const t=/^\d/.test(m[1])?'ol':'ul';if(list!==t){fl();h+='<'+t+'>';list=t}h+='<li>'+inline(m[2])+'</li>';continue}
fl();para.push(l)}fp();fl();ft();return h}
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[“”«»"']/g,'').replace(/\s+/g,' ').trim().toLowerCase();

/* ================= safe math for manipulable visuals ================= */
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sqrt:Math.sqrt,log:Math.log,ln:Math.log,log10:Math.log10,log2:Math.log2,exp:Math.exp,abs:Math.abs,min:Math.min,max:Math.max,pow:Math.pow,round:Math.round,floor:Math.floor,ceil:Math.ceil,rad:x=>x*Math.PI/180,deg:x=>x*180/Math.PI,sind:x=>Math.sin(x*Math.PI/180),cosd:x=>Math.cos(x*Math.PI/180),tand:x=>Math.tan(x*Math.PI/180)};
function compileExpr(src,vars){const t=String(src).match(/\d*\.?\d+(?:e[+-]?\d+)?|[A-Za-z_]\w*|\*\*|[-+*/^(),]|\S/gi)||[];let p=0;
const peek=()=>t[p],eat=x=>{if(t[p]!==x)throw Error('expr');p++};
const ex=()=>{let a=te();while(peek()==='+'||peek()==='-'){const o=t[p++],b=te(),A=a;a=o==='+'?s=>A(s)+b(s):s=>A(s)-b(s)}return a};
const te=()=>{let a=po();while(peek()==='*'||peek()==='/'){const o=t[p++],b=po(),A=a;a=o==='*'?s=>A(s)*b(s):s=>A(s)/b(s)}return a};
const po=()=>{const a=un();if(peek()==='^'||peek()==='**'){p++;const b=po();return s=>Math.pow(a(s),b(s))}return a};
const un=()=>{if(peek()==='-'){p++;const a=un();return s=>-a(s)}if(peek()==='+'){p++;return un()}return pr()};
const pr=()=>{const k=t[p++];if(k===undefined)throw Error('expr');
if(/^\d|^\./.test(k)){const v=parseFloat(k);return()=>v}
if(k==='('){const a=ex();eat(')');return a}
if(/^[A-Za-z_]/.test(k)){const n=k.toLowerCase();if(peek()==='('){p++;const f=FN[n];if(!f)throw Error('fn');const args=[];if(peek()!==')'){args.push(ex());while(peek()===','){p++;args.push(ex())}}eat(')');return s=>f(...args.map(g=>g(s)))}
if(n==='pi')return()=>Math.PI;if(n==='e')return()=>Math.E;if(!vars.includes(k))throw Error('var');return s=>s[k]}
throw Error('expr')};
const f=ex();if(p!==t.length)throw Error('expr');return f}
const fmt=v=>!isFinite(v)?'—':Math.abs(v)>=1e5||(Math.abs(v)<1e-3&&v!==0)?v.toExponential(2):(+v.toPrecision(4)).toLocaleString(LANG==='es'?'es-MX':'en-US',{maximumFractionDigits:4});
