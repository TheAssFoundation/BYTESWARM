(() => {
'use strict';
const GAME_VERSION='0.9.292';
const RUNTIME_BUILD=`${GAME_VERSION}+mod84`;
const BS_LAST_GOOD_TOKEN_KEY='byteSwarmLastGoodModuleTokenV1';
const BS_NETWORK_ONLINE=navigator.onLine!==false;
function bsReadLastGoodToken(){try{return localStorage.getItem(BS_LAST_GOOD_TOKEN_KEY)||''}catch(_){return''}}
function bsRememberLastGoodToken(token){try{if(token)localStorage.setItem(BS_LAST_GOOD_TOKEN_KEY,String(token))}catch(_){}}

// Online launches keep the normal fresh cache-bust. Offline launches never invent a URL
// the browser cannot possibly have cached: they reuse the exact token from the last good boot.
if((location.protocol==='http:'||location.protocol==='https:')&&BS_NETWORK_ONLINE){
 const k='byteSwarmFreshLaunch';
 if(!sessionStorage.getItem(k)){
  sessionStorage.setItem(k,'1');
  const u=new URL(location.href);u.searchParams.set('_bs',Date.now());location.replace(u.href);return
 }
 sessionStorage.removeItem(k)
}

const manifest=[
  "src/config.js",
  "src/asset-catalog.js",
  "src/modules/bundle-00-core-engine.js",
  "src/modules/bundle-01-run-progression.js",
  "src/modules/bundle-02-world-audio-ui.js",
  "src/vendor/qrcode-generator.min.js",
  "src/modules/bundle-03-cloud-render-status.js",
  "src/modules/bundle-04-callouts-pets-progression.js",
  "src/modules/bundle-05-combat-materials.js",
  "src/modules/bundle-06-animation-environment.js",
  "src/modules/bundle-07-boss-ai-release.js",
  "src/modules/bundle-08-world-tuning-review.js",
  "src/map-catalog.js",
  "src/modules/bundle-09-stage-floor-pets.js",
  "src/world-catalog-228.js",
  "src/shot-catalog-228.js",
  "src/modules/bundle-10-world-caves.js",
  "src/sfx-catalog-231.js",
  "src/modules/bundle-11-platform-fx-ui.js",
  "src/boot.js",
];
if(['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('animation-test'))manifest.splice(manifest.length-1,0,'tools/animation-lab.js');
if(['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('enemy-animation-test'))manifest.splice(manifest.length-1,0,'tools/enemy-animation-lab.js');
if(['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('combat-test'))manifest.splice(manifest.length-1,0,'tools/combat-lab.js');
if(['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('map-test'))manifest.splice(manifest.length-1,0,'tools/map-lab.js');
if(['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('world-test'))manifest.splice(manifest.length-1,0,'tools/world-lab-261.js');
const bsUrlToken=new URL(location.href).searchParams.get('_bs')||'';
const queryToken=BS_NETWORK_ONLINE?(bsUrlToken||RUNTIME_BUILD):(bsReadLastGoodToken()||bsUrlToken||RUNTIME_BUILD);
const rt=window.ByteSwarmRuntime={gameVersion:GAME_VERSION,build:RUNTIME_BUILD,manifest:[...manifest],loaded:[],failed:[],startedAt:performance.now(),inspect:null,actions:null};
// Native listeners capture their callbacks before the late profiler is installed.
// Resolve it at invocation time, preserving the callback receiver, result and errors.
rt.profileCallback=(label,fn)=>fn;

// === DIAGNOSTIC FLIGHT RECORDER =============================================
// Runtime faults are logged and execution is allowed to continue at the next safe
// event/frame boundary. Only boot/network failures that make the codebase incomplete
// still use the hard-stop screen because there is literally no valid game to resume.
const BS_DIAG_KEY='byteSwarmDiagnosticLogV1';
const BS_DIAG_FLUSH_MS=5000;
const BS_DIAG_MAX_CHARS=32768;
const BS_DIAG_MAX_ENTRIES=48;
const BS_DIAG_REPEAT_WINDOW_MS=4000;
const BS_DIAG_STACK_MAX=5000;
const bsDiagRunId=`${new Date().toISOString()}-${Math.random().toString(36).slice(2,8)}`;
let bsDiagEntries=[],bsDiagDirty=false,bsDiagPersistError='';
const BS_DIAG_PERSIST_RECEIPTS185=8;
const bsDiagPersistence185={attempts:0,successes:0,failures:0,totalMs:0,maxMs:0,serializationTrimMs:0,storageMs:0,removedEntries:0,receipts:[]};

function bsDiagPersistenceTiming185(){
 const p=bsDiagPersistence185;
 return{attempts:p.attempts,successes:p.successes,failures:p.failures,totalMs:p.totalMs,maxMs:p.maxMs,serializationTrimMs:p.serializationTrimMs,storageMs:p.storageMs,removedEntries:p.removedEntries,receiptLimit:BS_DIAG_PERSIST_RECEIPTS185,receipts:p.receipts.map(r=>({...r})),note:'Synchronous diagnostic persistence wall time on the performance clock; includes runtime/driver stalls, not CPU time. Receipts contain no log content.'}
}

function bsDiagLoad(){
 try{
  const raw=localStorage.getItem(BS_DIAG_KEY);if(!raw)return;
  const parsed=JSON.parse(raw);if(Array.isArray(parsed))bsDiagEntries=parsed.filter(v=>v&&(v.kind==='run'||v.kind==='error'))
 }catch(err){bsDiagPersistError=String(err?.message||err||'diagnostic log load failed')}
}
function bsDiagContext(){
 const base={hidden:!!document.hidden,online:navigator.onLine!==false,fullscreen:!!document.fullscreenElement};
 try{
  const q=typeof rt.inspect==='function'?rt.inspect():null;
  if(q)base.game={scene:q.scene,stage:q.stage,entities:q.entities,perf:q.perf,input:q.input,ngPlus:q.ngPlus}
 }catch(_){ }
 return base
}
function bsDiagNormalize(error){
 if(error instanceof Error)return error;
 if(error&&typeof error==='object'&&typeof error.message==='string')return new Error(error.message);
 return new Error(String(error??'Unknown error'))
}
function bsDiagSignature(level,scope,err){
 const first=String(err.stack||'').split('\n')[1]||'';return `${level}|${scope}|${err.message}|${first.trim()}`
}
function bsDiagRecord(level,scope,error,meta=null){
 const err=bsDiagNormalize(error),now=Date.now(),stack=typeof err.stack==='string'?err.stack.slice(0,BS_DIAG_STACK_MAX):'',sig=bsDiagSignature(level,scope,err),last=bsDiagEntries[bsDiagEntries.length-1];
 if(last?.kind==='error'&&last.sig===sig&&now-(last.lastAt||last.at)<=BS_DIAG_REPEAT_WINDOW_MS){
  last.count=(last.count||1)+1;last.lastAt=now;last.context=bsDiagContext();bsDiagDirty=true
 }else{
  bsDiagEntries.push({kind:'error',build:RUNTIME_BUILD,runId:bsDiagRunId,at:now,lastAt:now,level,scope:String(scope||'runtime'),message:err.message,stack,sig,count:1,meta:meta||undefined,context:bsDiagContext()});bsDiagDirty=true
 }
 if(!bsDiagSaveTimer207)bsDiagSaveTimer207=setTimeout(()=>{bsDiagSaveTimer207=0;bsDiagFlush(false)},BS_DIAG_FLUSH_MS);
 rt.failed.push({path:String(scope||'runtime'),error:err.message,at:now});if(rt.failed.length>120)rt.failed.splice(0,rt.failed.length-120);
 console.error(`BYTE SWARM ${level}:`,scope,err);
 return false
}
function bsDiagTrim(){
 while(bsDiagEntries.length>BS_DIAG_MAX_ENTRIES){
  const firstRun=bsDiagEntries[0]?.runId;
  if(firstRun&&firstRun!==bsDiagRunId){while(bsDiagEntries.length&&bsDiagEntries[0]?.runId===firstRun)bsDiagEntries.shift()}
  else if(bsDiagEntries.length>1)bsDiagEntries.splice(1,1);else break
 }
 let raw=JSON.stringify(bsDiagEntries);
 if(raw.length<=BS_DIAG_MAX_CHARS||bsDiagEntries.length<=1)return raw;
 // Serialize only once. Locate entry spans in that exact JSON so escaping, nested
 // metadata and toJSON results retain their original array serialization semantics.
 const spans=[];let start=1,depth=0,quoted=false;
 for(let i=1;i<raw.length-1;i++){
  const c=raw[i];
  if(quoted){if(c==='\\')i++;else if(c==='"')quoted=false;continue}
  if(c==='"')quoted=true;
  else if(c==='{'||c==='[')depth++;
  else if(c==='}'||c===']')depth--;
  else if(c===','&&depth===0){spans.push({start,end:i});start=i+1}
 }
 spans.push({start,end:raw.length-1});
 let chars=raw.length;
 while(chars>BS_DIAG_MAX_CHARS&&bsDiagEntries.length>1){
  const firstRun=bsDiagEntries[0]?.runId;
  let index=1,count=1;
  if(firstRun&&firstRun!==bsDiagRunId){index=0;while(count<bsDiagEntries.length&&bsDiagEntries[count]?.runId===firstRun)count++}
  const before=spans.length,removed=spans.splice(index,count);
  chars-=removed.reduce((n,s)=>n+s.end-s.start,0)+Math.min(count,before-1);
  bsDiagEntries.splice(index,count)
 }
 return '['+spans.map(s=>raw.slice(s.start,s.end)).join(',')+']'
}
function bsDiagFlush(force=false){
 if(!bsDiagDirty&&!force){return true}
 const profiler=window.ByteSwarmCallProfiler185,token=profiler?profiler.begin('diagnostics.flush'):-1;
 try{
 const atMs=performance.now(),before=bsDiagEntries.length;
 let serializationTrimMs=0,storageMs=0,storageAt=null,chars=0,success=false;
 try{
  const raw=bsDiagTrim();chars=raw.length;storageAt=performance.now();serializationTrimMs=storageAt-atMs;
  try{localStorage.setItem(BS_DIAG_KEY,raw)}finally{storageMs=performance.now()-storageAt}
  bsDiagDirty=false;bsDiagPersistError='';success=true;return true
 }catch(err){
  if(storageAt===null)serializationTrimMs=performance.now()-atMs;
  bsDiagPersistError=String(err?.message||err||'diagnostic log save failed');console.warn('BYTE SWARM diagnostic log persistence failed:',err);return false
 }finally{
  
  const totalMs=performance.now()-atMs,removedEntries=Math.max(0,before-bsDiagEntries.length),p=bsDiagPersistence185;
  p.attempts++;p[success?'successes':'failures']++;p.totalMs+=totalMs;p.maxMs=Math.max(p.maxMs,totalMs);p.serializationTrimMs+=serializationTrimMs;p.storageMs+=storageMs;p.removedEntries+=removedEntries;
  p.receipts.push({atMs,totalMs,serializationTrimMs,storageMs,chars,removedEntries,success});if(p.receipts.length>BS_DIAG_PERSIST_RECEIPTS185)p.receipts.shift()
 }
 }finally{if(profiler)profiler.end(token)}
}
function bsDiagFormatEntry(e){
 if(e.kind==='run'){
  return `\n================================================================\nBYTE SWARM RUN ${e.started}\nBUILD ${e.build}\nRUN ${e.runId}\nPLATFORM ${e.platform}\n================================================================`
 }
 const when=new Date(e.at).toISOString(),repeat=(e.count||1)>1?`  REPEATED x${e.count} THROUGH ${new Date(e.lastAt).toISOString()}`:'';
 const meta=e.meta?`\nMETA ${JSON.stringify(e.meta)}`:'',ctx=e.context?`\nCONTEXT ${JSON.stringify(e.context)}`:'';
 return `[${when}] ${e.level} ${e.scope}${repeat}\n${e.message}${e.stack?`\n${e.stack}`:''}${meta}${ctx}`
}
function bsDiagText(){
 const summary=bsDiagStats();
 let live=null;try{live=typeof rt.inspect==='function'?rt.inspect():null}catch(err){live={snapshotError:String(err?.message||err)}}
 if(live?.cloud?.diagnosticReceipts)live.cloud.diagnosticReceipts=live.cloud.diagnosticReceipts.slice(-8);
 const entries=bsDiagEntries.slice(),encode=new TextEncoder();let text,bytes;
 do{text=`CURRENT BUILD ${RUNTIME_BUILD}\nCURRENT BUILD ERRORS ${summary.errors} REPEATS ${summary.repeats}\nHISTORICAL ERRORS ${summary.historicalErrors} (excluded from the in-game counter)\nEntries below retain their original run/build headers.\n\n`+entries.map(bsDiagFormatEntry).join('\n\n').trim()+`\n\nLIVE SNAPSHOT\n${JSON.stringify(live,null,2)}\n\nLOG STATUS persistence=${bsDiagPersistError||'OK'} entries=${entries.length}\n`;bytes=encode.encode(text);if(bytes.length<=59000)break;entries.shift()}while(entries.length);
 return bytes.length<=59000?text:new TextDecoder().decode(bytes.slice(0,59000))+'\n[Oversized report shortened to fit the forum upload limit.]\n'
}
function bsDiagDownload(){
 
 bsDiagFlush(true);
 const blob=new Blob([bsDiagText()],{type:'text/plain;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`byte-swarm-diagnostics-${new Date().toISOString().replace(/[:.]/g,'-')}.log`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);return true
}
function bsDiagClear(){
 
 bsDiagEntries=bsDiagEntries.filter(e=>e.kind==='run'&&e.runId===bsDiagRunId);bsDiagDirty=true;bsDiagFlush(true);return true
}
function bsDiagStats(){
 // A new build starts with a clean counter; same-build errors survive relaunches.
 // Keep bounded older history for exported reports instead of deleting evidence.
 const builds=new Map(bsDiagEntries.filter(e=>e.kind==='run').map(e=>[e.runId,e.build]));
 let errors=0,repeats=0,historicalErrors=0,historicalRepeats=0;
 for(const e of bsDiagEntries)if(e.kind==='error'){
  const build=e.build||builds.get(e.runId)||(e.runId===bsDiagRunId?RUNTIME_BUILD:null),repeat=Math.max(0,(e.count||1)-1);
  if(build===RUNTIME_BUILD){errors++;repeats+=repeat}else{historicalErrors++;historicalRepeats+=repeat}
 }
 return{runId:bsDiagRunId,build:RUNTIME_BUILD,counterScope:'current-build',entries:bsDiagEntries.length,errors,repeats,historicalErrors,historicalRepeats,persistEveryMs:BS_DIAG_FLUSH_MS,maxChars:BS_DIAG_MAX_CHARS,persistenceError:bsDiagPersistError||null}
}
bsDiagLoad();
bsDiagEntries.push({kind:'run',runId:bsDiagRunId,at:Date.now(),started:new Date().toISOString(),build:RUNTIME_BUILD,platform:`${navigator.userAgent||'unknown'} | standalone=${navigator.standalone===true} | display=${typeof matchMedia==='function'&&matchMedia('(display-mode: standalone)').matches?'standalone':'browser'}`});bsDiagDirty=true;bsDiagFlush(true);
rt.diagnostics={key:BS_DIAG_KEY,runId:bsDiagRunId,record:bsDiagRecord,flush:()=>bsDiagFlush(true),text:bsDiagText,download:bsDiagDownload,clear:bsDiagClear,stats:bsDiagStats,persistenceTiming:bsDiagPersistenceTiming185};
rt.log=()=>{};
rt.diagnostics.sample=()=>{};
rt.halted=false;
let bsFatalState282=null,bsDiagSaveTimer207=0;

function bsFatalScreen282(scope,err){
 let snapshot=null;
 try{snapshot=typeof rt.inspect==='function'?rt.inspect():null}catch(snapshotErr){snapshot={snapshotError:String(snapshotErr?.message||snapshotErr)}}
 const stack=typeof err?.stack==='string'&&err.stack.trim()?err.stack.trim():'';
 const context={build:RUNTIME_BUILD,gameVersion:GAME_VERSION,runId:bsDiagRunId,scope:String(scope||'runtime'),scene:typeof scene!=='undefined'?scene:null,stage:typeof stage!=='undefined'?stage+1:null,snapshot};
 let root=document.querySelector('#bs-fatal-error');
 if(!root){
  root=document.createElement('section');root.id='bs-fatal-error';Object.assign(root.style,{position:'fixed',inset:'0',zIndex:999999,overflow:'auto',padding:'24px',background:'#05070d',color:'#ff8591',font:'14px ui-monospace,monospace'});
  const pre=document.createElement('pre');pre.id='bs-fatal-error-text';pre.style.whiteSpace='pre-wrap';pre.style.margin='0 0 18px';root.appendChild(pre);
  const button=document.createElement('button');button.type='button';button.textContent='DOWNLOAD DIAG LOG';Object.assign(button.style,{padding:'10px 14px',background:'#1a2435',color:'#fff',border:'1px solid #78d7ff',cursor:'pointer'});button.addEventListener('click',()=>rt.diagnostics?.download?.());root.appendChild(button);
  document.body.appendChild(root)
 }
 const pre=root.querySelector('#bs-fatal-error-text');
 if(pre)pre.textContent=`BYTE SWARM HALTED
BUILD ${RUNTIME_BUILD}
ACTION ${scope}

${err.message}${stack?`

STACK
${stack}`:''}

CONTEXT
${JSON.stringify(context,null,2)}

Execution stopped on the first required runtime failure. No fallback path was used.`;
}
function hardFail(scope,error,rethrow=true){
 const err=bsDiagNormalize(error);
 if(bsFatalState282){if(rethrow)throw err;return false}
 bsFatalState282={scope:String(scope||'runtime'),error:err,at:Date.now()};rt.halted=true;
 bsDiagRecord('FATAL',scope,err,{policy:'halt-first-error',build:RUNTIME_BUILD});bsDiagFlush(true);
 try{bsFatalScreen282(scope,err)}catch(screenErr){console.error('BYTE SWARM fatal screen failed',screenErr)}
 console.error('BYTE SWARM HALTED',scope,err);
 if(rethrow)throw err;
 return false
}
rt.guard=(scope,fn)=>{if(rt.halted)return undefined;try{return fn()}catch(err){return hardFail(scope,err,true)}};
rt.guardAsync=async(scope,fn)=>{if(rt.halted)return undefined;try{return await fn()}catch(err){return hardFail(scope,err,true)}};
rt.fatal=(scope,error)=>hardFail(scope,error,true);
rt.require=(condition,message,scope='runtime')=>condition?true:hardFail(scope,new Error(message),true);
rt.hardFail=(scope,error)=>hardFail(scope,error,true);

addEventListener('pagehide',()=>{bsDiagFlush(true)});
addEventListener('beforeunload',()=>{bsDiagFlush(true)});
addEventListener('visibilitychange',()=>{if(document.hidden)bsDiagFlush(true)});
addEventListener('error',e=>{
 const resource=e.target&&e.target!==window&&!e.error;
 if(resource){
  const src=e.target?.src||e.target?.href||e.target?.tagName||'unknown resource';
  if(/^https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js(?:\/|$)/i.test(String(src))){console.warn('BYTE SWARM optional analytics beacon unavailable:',src);e.preventDefault?.();return}
  e.preventDefault?.();hardFail('window:resource',new Error(`Required resource error: ${src}`),false);return
 }
 e.preventDefault?.();hardFail('window:error',e.error||new Error(e.message||'Uncaught window error'),false)
},true);
addEventListener('unhandledrejection',e=>{e.preventDefault?.();hardFail('window:promise',e.reason||new Error('Unhandled promise rejection'),false)});

function versioned(path){
 const u=new URL(path,location.href);u.searchParams.set('_bs',queryToken);return u.href
}
function bsIsExpectedOfflineResourceError(error){return navigator.onLine===false&&!!(error?.bsExpectedOfflineResource||/network|script load|required image|failed to load|fetch/i.test(String(error?.message||error||'')))}

let remaining=manifest.length,aborted=false;
function complete(path){
 rt.loaded.push(path);remaining--;
 if(!window.ByteSwarmBootstrap||typeof window.ByteSwarmBootstrap.progress!=='function')hardFail('bootstrap',new Error('Bootstrap progress hook is missing'));
 window.ByteSwarmBootstrap.progress(rt.loaded.length,manifest.length,path);
 if(remaining===0&&!aborted){
  rt.loadedAt=performance.now();
  if(!window.ByteSwarmBoot?.start){hardFail('src/boot.js',new Error('Boot module did not register'));return}
  window.ByteSwarmBoot.start().then(()=>{rt.bootedAt=performance.now();rt.ready=true;bsRememberLastGoodToken(queryToken);bsDiagFlush(true)}).catch(err=>hardFail('boot',err))
 }
}

// Dynamic classic scripts with async=false preserve execution order while allowing the
// browser to fetch ahead. That keeps legacy override ordering exact without a 30-request
// serial waterfall.
for(const path of manifest){
 const s=document.createElement('script');s.async=false;s.src=versioned(path);s.dataset.bsModule=path;
 s.onload=()=>complete(path);
 s.onerror=()=>{aborted=true;let err=new Error('Network/script load error');if(navigator.onLine===false)err.bsExpectedOfflineResource=true;hardFail(path,err)};
 document.head.appendChild(s)
}
})();
