/* OpenProfessor · state.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= state ================= */
let S=null,C=null,MAT=null,busy=null,view='home',pendingMat=null,MODE=(()=>{try{return localStorage.getItem('openprofessor.mode')||'quick'}catch(e){return'quick'}})(),ADHD=(()=>{try{return localStorage.getItem('openprofessor.adhd')==='1'}catch(e){return false}})();
const inflight={};
const idea=id=>S.ideas.find(x=>x.id===id);
const stOf=id=>{const v=S.st[id];if(!v)return'pending';if(v.s==='mastered'&&Date.now()-v.ts>3*DAY)return'reconfirm';return v.s};
function setSt(id,s){const cur=S.st[id]?.s||'pending';if(s==='seen'&&cur!=='pending')return;S.st[id]={s,ts:Date.now()}}
async function matPages(id){id=id||(S&&S.matId)||(C&&C.matId);if(!id)return null;if(MAT&&MAT.id===id)return MAT.pages;const m=await Store.get(id);MAT=m?{id,name:m.name,pages:m.pages}:{id,pages:[]};return MAT.pages}
const levelName=n=>(C&&C.levels[n]&&C.levels[n].name)||T().lv[n];
const modTitle=id=>(C&&C.modules.find(m=>m.id===id)||{}).title||'';
