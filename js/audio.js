/* OpenProfessor · audio.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= audio lessons ================= */
const AUD={gen:null,playing:false,paused:false,line:-1,id:null,rate:(()=>{try{return+localStorage.getItem('openprofessor.arate')||1}catch(e){return 1}})(),err:null,errId:null,tok:0,heard:false,wd:0};let TTSP=null,TTSE=null;
function webTts(){const ss=window.speechSynthesis;if(!ss||typeof SpeechSynthesisUtterance==='undefined')return null;let stopped=false;
 return{web:true,speak(lines){return new Promise((res,rej)=>{stopped=false;if(ss.speaking||ss.pending)ss.cancel();try{ss.resume()}catch(e){}let i=0;const next=()=>{if(stopped)return rej({code:'stopped'});if(i>=lines.length)return res();const L=lines[i];const u=new SpeechSynthesisUtterance(L.text);u.lang=L.language==='es'?'es-MX':'en-US';u.rate=L.rate||1;u.onstart=()=>{AUD.line=i;audMark()};u.onend=()=>{i++;next()};u.onerror=e=>rej({code:(e&&(e.error==='canceled'||e.error==='interrupted'))?'stopped':'error'});ss.speak(u)};next()})},
 pause(){ss.pause();AUD.paused=true;audRefresh()},resume(){ss.resume();AUD.paused=false;audRefresh()},stop(){stopped=true;ss.cancel()},setRate(){}}}
function getTts(){return TTSP||(TTSP=(async()=>{try{if(window.claude&&claude.use){const t=await claude.use('tts');if(t){t.onState(({state})=>{AUD.playing=state==='speaking'||state==='paused';AUD.paused=state==='paused';if(!AUD.playing)AUD.line=-1;audRefresh()});t.onLine(({id,line})=>{AUD.line=Number.isInteger(id)?id:line;audMark()});TTSE=t;return t}}}catch(e){}const w=webTts();TTSE=w;return w})())}
const SPK='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>';
function audBtn(id){const t=T();return`<button class="ghost audb" type="button" data-audio="${esc(id)}">${SPK}<span data-audl>${AUD.playing&&AUD.id===id?t.audPlaying:t.audioB}</span></button>`}
app.addEventListener('click',e=>{const b=e.target.closest('[data-audio]');if(b&&S)openSheet({k:'audio',id:b.dataset.audio})});
const cleanSpeech=s=>String(s||'').replace(/\s*[—–]\s*/g,', ').replace(/\p{Extended_Pictographic}/gu,'').replace(/\[p\.?\s*\d+\]/gi,'').replace(/[*#`\\]/g,'').replace(/[ \t]+/g,' ').trim();
const cleanList=x=>Array.isArray(x)?x.map(y=>cleanSpeech(y)).filter(Boolean).slice(0,6):[];
function lessonText(card,it){const L=[`Lesson title: ${card.title||it.label}`,`Idea to apply: ${it.label}. Applying it means: ${it.apply||''}`];
 (card.beats||[]).forEach((b,k)=>L.push(`Beat ${k+1}: ${b.text}`+(b.tap?` (quick check: ${b.tap.q} Right answer: ${b.tap.options[b.tap.correct]}. ${b.tap.why})`:'')));
 if(card.example)L.push(`Worked example: ${card.example.setup} Steps: ${card.example.steps.join(' | ')} Result: ${card.example.result}`);
 if(card.compare){const k=card.compare;L.push(`Comparison. ${k.a.title}: ${k.a.points.join('; ')}. ${k.b.title}: ${k.b.points.join('; ')}. Takeaway: ${k.takeaway}`)}
 if(card.predict)L.push(`Prediction case: ${card.predict.setup} Answer: ${card.predict.options[card.predict.correct]}. ${card.predict.reveal}`);
 if(card.explore)L.push(`Interactive: ${card.explore.intro}`);
 if(card.guided)L.push(`Guided practice: ${card.guided.setup} Steps: ${card.guided.steps.map(s=>s.q+' '+(s.why||'')).join(' | ')}`);
 const mc=[...((card.check&&card.check.misconceptions)||[]),...((card.transfer&&card.transfer.misconceptions)||[])];if(mc.length)L.push(`Common confusions: ${mc.join('; ')}`);
 return L.join('\n').slice(0,6500)}
function pAudio(s,it,card,pages){return`Role: tactical knowledge extractor and narrative translator. The source I give you is ONE lesson from a learning app (below), not a whole book. You extract only what is operationally useful and deliver it as spoken prose, like a knowledgeable friend talking on a long drive. Not a summary. Not a lecture.
Goal of the learner: «${s.goal}».
LESSON (source):
${lessonText(card,it)}
${pages.length?`\nThe learner's own material (closed source; facts from it are "the material says"):\n${pagesBlock(pages)}\n`:''}
Process:
Read the whole lesson. Keep only ideas a reader can use in real life. Cut filler anecdotes, redundant examples, historical context that leads nowhere, and repetition. A lesson usually holds one core idea: then say "one idea", and do not pad it. Use several ideas only if the lesson really holds several usable ones.
For each kept idea, run this scaffold internally. Never publish it:
1. Concept stripped: core idea and mechanics, 100 words max.
2. Symptom: the real-world friction that signals this idea is needed now.
3. Action rule: "When faced with [X], do [Y]." Max 3 numbered steps.
4. Hidden trap: the single most dangerous failure at the moment of application.
Hard caps:
- Max 5 concepts, ranked by usefulness. Extras go to the held-back list. Do not drop them silently.
- Each concept runs 150 words spoken or less.
- Total spoken output: 8 minutes or less (about 1000 words at most).
Spoken output order (prose paragraphs, no headers, no bullets, no numbered lists in the narration):
1. First sentence: the single most useful action in the whole lesson. Say it plainly, as something to do.
2. Operational map, 60 seconds: the core problem the lesson solves, why it matters now, and what the listener will be able to do afterward. State the total, for example "One idea, about three minutes." or "Three ideas, about six minutes."
3. Each concept in this order: the action first, then the symptom that tells you to use it, then the trap. Open each one with its position, for example "Idea one of three." Close each with a one-sentence bridge that is literal, not decorative.
4. Closing, 3 sentences max: the one thing to remember, then ONE action doable in under two minutes this week, with a concrete time estimate for it.
Restrictions:
- No jargon, no em dashes, no emojis. No math symbols or LaTeX: say numbers and formulas in words so they can be read aloud.
- Banned phrases: "it is worth noting," "in conclusion," "this highlights the importance of," "let me," "great question," "hope this helps." Ban the same phrases in any other language.
- No idioms or figurative phrases. Say the literal action.
- No hedging words unless the uncertainty is real.
- If a part of the lesson has no actionable idea, cut it without softening.
- Facts from the lesson and your own inferences stay clearly separated. Say "the lesson says" versus "my read".
- If the source is unclear or too short, speak 2 likely readings of the request. Do not ask questions.
- The output must be readable aloud in one pass. Calm, intelligent tone. Do not mirror the lesson wording.
Write everything in ${s.ul==='es'?'Spanish':'English'}.
After the spoken output, give two plain audit lists, for reading only, never spoken:
- discarded: parts of the lesson you cut, grouped by reason, max 5 lines, one line each.
- held: ideas cut by the 5-concept cap, one line each (empty if none).
Exact JSON only: {"spoken":["paragraph 1","paragraph 2"],"discarded":["..."],"held":["..."]}
Each spoken paragraph is one natural spoken block of 40 to 160 words.`}
async function genAudio(id){if(AUD.gen)return;const sess=S;AUD.gen=id;AUD.err=null;audRefresh();
 try{const it=idea(id),card=sess.cards[id];const pages=sess.matId?retrieve(await matPages(),it.label+' '+sess.goal,3,9000):[];
  const r=await LLM.json(pAudio(sess,it,card,pages),{feat:'audio',tier:'default'});
  let paras=Array.isArray(r.spoken)?r.spoken:String(r.spoken||'').split(/\n\s*\n/);paras=paras.map(x=>cleanSpeech(typeof x==='string'?x:'')).filter(Boolean);
  const out=[];for(const p of paras){if(p.length<=1800){out.push(p);continue}let cur='';for(const sn of p.split(/(?<=[.!?])\s+/)){if(cur&&(cur+' '+sn).length>1800){out.push(cur);cur=sn}else cur=cur?cur+' '+sn:sn}if(cur)out.push(cur)}
  if(!out.length)throw{code:'invalid_json'};
  sess.audio=sess.audio||{};sess.audio[id]={lang:sess.ul,paras:out,discarded:cleanList(r.discarded),held:cleanList(r.held),ts:Date.now()};save(sess,true)}
 catch(e){AUD.err=errMsg(e);AUD.errId=id}
 AUD.gen=null;audRefresh()}
async function audToggle(id){const t=TTSE||await getTts();if(!t)return;const d=(S.audio||{})[id];if(!d)return;
 if(AUD.id===id&&AUD.playing){AUD.paused?t.resume():t.pause();return}
 const tok=++AUD.tok;AUD.id=id;AUD.line=0;AUD.playing=true;AUD.paused=false;AUD.err=null;AUD.heard=false;clearTimeout(AUD.wd);AUD.wd=setTimeout(()=>{if(AUD.tok===tok&&AUD.playing&&!AUD.heard){AUD.err=T().audSilent;AUD.errId=id;audRefresh()}},5000);audRefresh();
 try{await t.speak(d.paras.map((p,k)=>({text:p,id:k,rate:AUD.rate,voice:'buttery',language:d.lang==='es'?'es':'en'})))}
 catch(e){const c=e&&e.code;if(c==='rate_limited'||c==='busy'||c==='not_granted'){AUD.err=c==='busy'?T().audBusy:errMsg(e);AUD.errId=id}}
 if(tok===AUD.tok){AUD.playing=false;AUD.paused=false;AUD.line=-1}audRefresh()}
function audStop(){if(!AUD.playing)return;AUD.tok++;AUD.playing=false;AUD.paused=false;AUD.line=-1;if(TTSP)TTSP.then(t=>{try{t&&t.stop()}catch(e){}});audRefresh()}
function audRefresh(){const t=T();$$('[data-audl]').forEach(el=>{const b=el.closest('[data-audio]');el.textContent=AUD.playing&&b&&AUD.id===b.dataset.audio?t.audPlaying:t.audioB});if(!UI&&S&&S.sheet&&S.sheet.k==='audio'&&sheet.classList.contains('open'))renderSheet()}
function audMark(){AUD.heard=true;$$('.audtx [data-l]',sheet).forEach(p=>{const on=+p.dataset.l===AUD.line;p.classList.toggle('on',on);if(on)p.scrollIntoView({block:'nearest',behavior:'smooth'})})}
function audioHTML(id){const t=T(),d=(S.audio||{})[id],it=idea(id);let h=`<p class="note">${esc(it?it.label:'')}</p>`;
 if(AUD.gen===id)return h+`<div class="think"><span class="orb"></span>${t.audWrite}</div>`;
 if(AUD.err&&AUD.errId===id)h+=`<div class="err">${esc(AUD.err)}</div>`;
 if(!d)return h+`<p class="note">${t.audWhat}</p><div class="row"><button class="pri" id="audGen" type="button">${t.audGen}</button></div>`;
 const mine=AUD.id===id&&AUD.playing;const li=a=>a&&a.length?a.map(x=>`<li><span>${esc(x)}</span></li>`).join(''):`<li class="note">${t.audNone}</li>`;
 h+=`<div class="row"><button class="pri" id="audPlay" type="button">${mine?(AUD.paused?t.audResume:t.audPause):t.audPlay}</button>${mine?`<button class="ghost" id="audStop" type="button">${t.audStop}</button>`:''}</div>
<div class="row" id="audRate" role="group" aria-label="${esc(t.audRate)}">${[.85,1,1.2,1.4].map(r=>`<button class="chip" type="button" data-rate="${r}" aria-pressed="${AUD.rate===r}">${r}x</button>`).join('')}</div>
<div class="prose audtx">${d.paras.map((p,k)=>`<p data-l="${k}" class="${mine&&AUD.line===k?'on':''}">${esc(p)}</p>`).join('')}</div>
<details class="dtab"><summary>${t.audAudit}</summary><h4>${t.audDisc}</h4><ul class="plist">${li(d.discarded)}</ul><h4>${t.audHeld}</h4><ul class="plist">${li(d.held)}</ul></details>
<div class="row"><button class="lnk" id="audRegen" type="button">${t.audRegen}</button></div>`;return h}
function bindAudio(x){const id=x.id;const g=$('#audGen',sheet);if(g)g.onclick=()=>genAudio(id);const p=$('#audPlay',sheet);if(p)p.onclick=()=>audToggle(id);const s=$('#audStop',sheet);if(s)s.onclick=audStop;
 const rg=$('#audRegen',sheet);if(rg)rg.onclick=()=>{audStop();if(S.audio)delete S.audio[id];save(S,true);genAudio(id)};
 $$('[data-rate]',sheet).forEach(b=>b.onclick=async()=>{AUD.rate=+b.dataset.rate;try{localStorage.setItem('openprofessor.arate',AUD.rate)}catch(e){}const t=await getTts();if(t&&AUD.playing&&t.setRate)t.setRate(AUD.rate);renderSheet()});
 if(p)getTts().then(t=>{if(t)return;p.hidden=true;const r=$('#audRate',sheet);if(r)r.hidden=true;if(!$('#audNv',sheet))sheet.insertAdjacentHTML('beforeend',`<p class="note" id="audNv">${T().audNoVoice}</p>`)})}
