/* OpenProfessor · material.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= your material: PDF / txt / md, parsed here ================= */
let pdfReady=null;
function loadPdf(){if(pdfReady)return pdfReady;pdfReady=new Promise((res,rej)=>{const s=document.createElement('script');s.src='lib/pdf.min.js';s.onload=()=>{try{pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';res(pdfjsLib)}catch(e){rej(e)}};s.onerror=()=>rej(Error('pdf.js'));document.head.appendChild(s)});return pdfReady}
async function readFile(f){if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){const lib=await loadPdf();const doc=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;const pages=[];
for(let i=1;i<=Math.min(doc.numPages,300);i++){const pg=await doc.getPage(i);const tc=await pg.getTextContent();let t='';for(const it of tc.items){t+=it.str+(it.hasEOL?'\n':' ')}t=t.replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim();if(t)pages.push({n:i,text:t})}
return matInfo({name:f.name,pages,total:doc.numPages})}
const text=await f.text();return matInfo({name:f.name,pages:splitPages(text)})}
const MATCAP=230000;
function matInfo(m){const size=JSON.stringify(m.pages).length;m.keep=size>MATCAP?Math.max(1,Math.floor(100*MATCAP/size)):100;m.capped=m.total>300?m.total:0;return m}
function splitPages(text){const lines=text.replace(/\r/g,'').split('\n');const head=/^\s*(#{1,3}\s+|(slide|page|diapositiva|p[aá]gina)\s*\d+)/i;const out=[];let cur=null;
for(const l of lines){if(head.test(l)||/^\s*---+\s*$/.test(l)){cur={t:''};out.push(cur)}if(!cur){cur={t:''};out.push(cur)}cur.t+=l+'\n'}
let pages=out.map(p=>p.t.trim()).filter(Boolean);if(pages.length<2&&text.length>2400){pages=[];let buf='';for(const para of text.split(/\n\s*\n/)){if((buf+para).length>1800&&buf){pages.push(buf.trim());buf=''}buf+=para+'\n\n'}if(buf.trim())pages.push(buf.trim())}
return pages.map((t,i)=>({n:i+1,text:t}))}
const STOP=new Set('the and for that with this from are was were have has not but you your una unos unas los las del por para con que como esta este estos estas son ser sus mas pero sin sobre entre cuando donde'.split(' '));
const toks=s=>norm(s).split(/[^a-z0-9]+/).filter(w=>w.length>2&&!STOP.has(w));
function retrieve(pages,query,k=4,cap=14000){if(!pages||!pages.length)return[];const q=new Set(toks(query));const N=pages.length;const df={};const tf=pages.map(p=>{const m={};for(const w of toks(p.text)){m[w]=(m[w]||0)+1}for(const w in m)df[w]=(df[w]||0)+1;return m});
const sc=pages.map((p,i)=>{let s=0;for(const w of q)if(tf[i][w])s+=Math.log(1+N/df[w])*tf[i][w]/(tf[i][w]+1.2);return{p,s}}).sort((a,b)=>b.s-a.s);
const pick=[];let len=0;for(const{p,s}of sc){if(pick.length>=k)break;if(s<=0&&pick.length)break;if(len+p.text.length>cap&&pick.length)continue;pick.push(p);len+=p.text.length}return pick.sort((a,b)=>a.n-b.n)}
const pagesBlock=ps=>ps.map(p=>`[p.${p.n}]\n${p.text.slice(0,4000)}`).join('\n\n');
function findQuote(pages,p,quote){const q=norm(quote);if(q.length<8)return null;const tryP=x=>x&&norm(x.text).includes(q);const pg=pages.find(x=>x.n===+p);if(tryP(pg))return pg.n;const o=pages.find(tryP);return o?o.n:null}
async function storeMat(m){const id='m'+rid();let pages=m.pages.map(p=>({n:p.n,text:p.text}));const size=JSON.stringify(pages).length;if(size>MATCAP){const k=MATCAP/size;pages=pages.map(p=>({n:p.n,text:p.text.slice(0,Math.floor(p.text.length*k))}))}
MAT={id,name:m.name,pages};await Store.put(id,{id,kind:'material',name:m.name,pages});return id}
