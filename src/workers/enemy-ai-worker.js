'use strict';
const bsWorkerStarted180=performance.now();
self.postMessage({type:'enemy-thread-phase',phase:'script-started'});
try{importScripts('enemy-ai-kernel.js?v=0.9.178')}catch(e){self.postMessage({type:'enemy-thread-phase',phase:'import-failed',message:String(e?.message||e).slice(0,240)});throw e}
let bsWorkerFirst180=true;
self.onmessage=({data:m})=>{
 const start=performance.now(),data=new Float64Array(m.buffer);
 const receivedAbsolute=Number.isFinite(performance.timeOrigin)?performance.timeOrigin+start:null;
 if(bsWorkerFirst180){bsWorkerFirst180=false;self.postMessage({type:'enemy-thread-phase',phase:'first-job-received',id:m.id})}
 const computeStart=performance.now();
 bsEnemyAiKernel178(data,m.count,m.px,m.py,m.pvx,m.pvy,m.clock);
 const end=performance.now();
 self.postMessage({id:m.id,epoch:m.epoch,count:m.count,buffer:data.buffer,computeMs:end-computeStart,receivedAbsolute,finishedAbsolute:Number.isFinite(performance.timeOrigin)?performance.timeOrigin+end:null},[data.buffer]);
};
const bsWorkerImportMs180=performance.now()-bsWorkerStarted180;
let bsWorkerResources180=[];
try{bsWorkerResources180=(performance.getEntriesByType?.('resource')||[]).filter(e=>e.name.includes('enemy-ai-kernel.js')).slice(-1).map(e=>({file:'enemy-ai-kernel.js',durationMs:e.duration,transferBytes:e.transferSize,responseStatus:e.responseStatus??null}))}catch(_){}
self.postMessage({type:'enemy-thread-phase',phase:'ready',importMs:bsWorkerImportMs180,resources:bsWorkerResources180});
