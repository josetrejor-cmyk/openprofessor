/* OpenProfessor · boot.js — part of the app; loaded as a classic script, in the order listed in index.html. */
/* ================= boot ================= */
applyLang();render();
(async()=>{await Promise.all([LLM.init(),Store.init()]);booted=true;await refreshLib();Ledger.load().then(lgLabel).catch(()=>{});if(view==='home')renderHome()})();
window.__openprofessor={parseNum,mathScan,demath,deepPlain,normVis,visHTML,mountVis,md,get S(){return S},get C(){return C},LLM,Store,compileExpr,retrieve,normCard,findQuote,setLang:l=>{LANG=l;applyLang();render()}};
