/* Sokra · migrate.js — runs first. Moves data saved under the app's old name ("may.") to the "sokra." names, once.
   Settings keep their name (may.lang -> sokra.lang); saved paths, sessions and materials move under sokra.d.
   Backups made before the rename (app "mayeutica") still import: see importAll in home.js. */
(function migrateStorage(){
  const SETTINGS=['lang','theme','mode','adhd','q','model','dskey','arate'];
  try{
    if(localStorage.getItem('sokra.migrated'))return;
    const old=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('may.'))old.push(k)}
    for(const k of old){const rest=k.slice(4);const to=SETTINGS.includes(rest)?'sokra.'+rest:'sokra.d.'+rest;
      if(localStorage.getItem(to)===null)localStorage.setItem(to,localStorage.getItem(k))}
    /* old keys are removed only after every copy succeeded, so a full browser never loses data halfway */
    for(const k of old)localStorage.removeItem(k);
    localStorage.setItem('sokra.migrated','1');
  }catch(e){console.warn('Sokra: could not move data saved under the old name',e)}
})();
