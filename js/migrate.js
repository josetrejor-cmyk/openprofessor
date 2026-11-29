/* OpenProfessor · migrate.js — runs first. Moves data saved under the app's earlier names to "openprofessor.", once.
   Earlier names: "may." (first versions) and "sokra." (before the project was renamed OpenProfessor).
   Settings keep their name (sokra.lang -> openprofessor.lang); saved paths, sessions and materials live under
   openprofessor.d. Backups made under the earlier names still import: see importAll in home.js. */
(function migrateStorage(){
  const SETTINGS=['lang','theme','mode','adhd','q','model','dskey','arate','prov'];
  const NEW='openprofessor.';
  try{
    if(localStorage.getItem(NEW+'migrated'))return;
    const moves=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k)continue;
      if(k.startsWith('sokra.')){const rest=k.slice(6);if(rest==='migrated')continue;
        /* sokra.d.<id> already holds documents; other sokra.<x> are settings */
        moves.push([k,rest.startsWith('d.')?NEW+rest:NEW+rest])}
      else if(k.startsWith('may.')){const rest=k.slice(4);moves.push([k,SETTINGS.includes(rest)?NEW+rest:NEW+'d.'+rest])}}
    /* newer names win: copy sokra.* before may.*, never overwrite what is already there */
    moves.sort((a,b)=>(a[0].startsWith('sokra.')?0:1)-(b[0].startsWith('sokra.')?0:1));
    for(const[from,to]of moves)if(localStorage.getItem(to)===null)localStorage.setItem(to,localStorage.getItem(from));
    /* old keys are removed only after every copy succeeded, so a full browser never loses data halfway */
    for(const[from]of moves)localStorage.removeItem(from);
    localStorage.removeItem('sokra.migrated');localStorage.setItem(NEW+'migrated','1');
  }catch(e){console.warn('OpenProfessor: could not move data saved under an earlier name',e)}
})();
