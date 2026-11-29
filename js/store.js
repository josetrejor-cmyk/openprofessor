/* OpenProfessor · store.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= storage: your account (db) or this browser ================= */
const Store={mode:'local',db:null,uid:null,q:{},
async init(){try{if(window.claude&&claude.use){const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(db&&user){const id=await user.id();if(id){this.db=db;this.uid=id;this.mode='db'}}}}catch(e){}},
col(){return this.db.collection('data/users/'+this.uid)},lk:id=>'openprofessor.d.'+id,
async list(kind){if(this.mode==='db'){const s=await this.col().where('kind','==',kind).get();return s.docs.map(d=>d.data())}
const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^openprofessor\.d\.[sc]/.test(k)){const v=JSON.parse(localStorage.getItem(k));if(v&&v.kind===kind)out.push(v)}}}catch(e){}return out},
async get(id){if(this.mode==='db'){const d=await this.col().doc(id).get();return d.exists?JSON.parse(JSON.stringify(d.data())):null}try{return JSON.parse(localStorage.getItem(this.lk(id)))}catch(e){return null}},
put(id,obj){const body=JSON.parse(JSON.stringify(obj));const prev=this.q[id]||Promise.resolve();
const p=prev.then(async()=>{if(this.mode==='db'){try{await this.col().doc(id).set(body)}catch(e){if(e&&e.code==='unavailable'){await new Promise(r=>setTimeout(r,600+Math.random()*600));await this.col().doc(id).set(body)}else throw e}}else{try{localStorage.setItem(this.lk(id),JSON.stringify(body))}catch(e){e.quota=true;throw e}}}).catch(e=>{console.warn('save',e);this.warn(e&&e.quota?'quota':'saveFail')});
this.q[id]=p;return p},
_w:0,warn(k){if(Date.now()-this._w<30000)return;this._w=Date.now();try{toast(T()[k])}catch(e){}},
async del(id){if(this.mode==='db'){try{await this.col().doc(id).delete()}catch(e){}}else try{localStorage.removeItem(this.lk(id))}catch(e){}}};
const saveT={};
/* every save also refreshes that one entry of the library in memory, so the library never re-reads the whole store */
function save(s,now){s.updated=Date.now();clearTimeout(saveT[s.id]);libTouch(s);if(now)return Store.put(s.id,s);saveT[s.id]=setTimeout(()=>Store.put(s.id,s),500)}
function flush(){if(S)Store.put(S.id,S);if(C)Store.put(C.id,C)}
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
