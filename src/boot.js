'use strict';
// Final boot gate. Base initialization (load/migration setup) happens in the same relative
// order as the monolith; only the first animation frame is delayed until all modules exist.

async function bsWarmOfflineCache(){
 if(!('serviceWorker'in navigator))return false;
 try{
  const reg=await navigator.serviceWorker.ready;
  const worker=navigator.serviceWorker.controller||reg.active;
  worker?.postMessage({type:'BYTE_SWARM_WARM_OFFLINE'});
  return !!worker
 }catch(_){return false}
}

window.ByteSwarmBoot={
 started:false,
 async start(){
  if(this.started)return;
  this.started=true;
  await bsWaitRequiredAssets();
  bsRequire(window.ByteSwarmAssetStreaming&&typeof window.ByteSwarmAssetStreaming.ensureTitlePreviewAssets==='function','Stage asset streaming module is missing','boot');
  await window.ByteSwarmAssetStreaming.ensureTitlePreviewAssets(stage,{boot:true});
  bsRequire(window.ByteSwarmBootstrap&&typeof window.ByteSwarmBootstrap.finish==='function','Bootstrap loader finish hook is missing','boot');
  bsInstallInput199();last=performance.now();
  requestAnimationFrame(loop);
  requestAnimationFrame(()=>requestAnimationFrame(()=>window.ByteSwarmBootstrap.finish()));
  bsWarmOfflineCache();
 }
};
