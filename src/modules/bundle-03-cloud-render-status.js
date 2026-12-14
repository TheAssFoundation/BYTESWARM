'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-03-cloud-render-status.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/31-cloud-save-core.js
// ============================================================================
// Provider-neutral cloud-save coordinator.
// Local storage remains authoritative while offline. Cloud providers only move the
// existing BYTE-SWARM-SAVE payload; they never know about gameplay internals.

const BS_CLOUD_STATE_KEY='byteSwarmCloudSync';
const BS_CLOUD_DIAG_KEY='byteSwarmCloudDiagnosticReceiptsV1';
const BS_CLOUD_DIAG_MAX=96;
let bsCloudProvider=null,bsCloudOverlay=null,bsCloudBusy=false,bsCloudConflict=null,bsCloudAutoTimer=0,bsCloudApplyingRemote=false,bsCloudLinkInput=null,bsCloudRestoreArmedUntil=0;
let bsCloudFocusIndex=0,bsCloudFocusAction=null,bsCloudFocusable=[],bsCloudLastTouchActivate=0;
let bsCloudState=(()=>{const defaults={enabled:true,provider:'byteswarm-cloud',fileId:null,lastSyncedHash:null,lastSyncAt:0,lastCloudVersion:null,dirty:true,lastError:'',nativeCloudV1:true};try{let saved=Object.assign({},defaults,JSON.parse(localStorage.getItem(BS_CLOUD_STATE_KEY)||'{}'));if(saved.provider!=='byteswarm-cloud'||!saved.nativeCloudV1)return defaults;return saved}catch(_){return defaults}})();
let bsCloudDiagReceipts=(()=>{try{const v=JSON.parse(localStorage.getItem(BS_CLOUD_DIAG_KEY)||'[]');return Array.isArray(v)?v.slice(-BS_CLOUD_DIAG_MAX):[]}catch(_){return[]}})();

function bsCloudDiagRedact(value,key=''){
 if(/secret|token|recovery|authorization|cipher|payload|content/i.test(key))return'[REDACTED]';
 if(value instanceof Error)return{name:value.name||'Error',status:Number(value.status)||undefined,message:bsCloudDiagRedact(String(value.message||value),'message')};
 if(typeof value==='string')return value.replace(/[A-Fa-f0-9]{24,}/g,v=>`${v.slice(0,10)}...`).replace(/BS1(?:-[A-Z0-9]{4}){10,}/gi,'BS1-[REDACTED]').slice(0,320);
 if(Array.isArray(value))return value.slice(0,12).map(v=>bsCloudDiagRedact(v));
 if(value&&typeof value==='object'){let out={};for(const [k,v]of Object.entries(value))out[k]=bsCloudDiagRedact(v,k);return out}
 return value
}
function bsCloudDiagFingerprint(value){return value?`${String(value).slice(0,10)}...`:null}
function bsCloudDiagHash(value){return value?`${String(value).slice(0,12)}...`:null}
function bsCloudDiagBytes(value){try{return new TextEncoder().encode(typeof value==='string'?value:JSON.stringify(value)).byteLength}catch(_){return null}}
function bsCloudDiag(event,detail={}){
 const receipt={at:new Date().toISOString(),event:String(event),detail:bsCloudDiagRedact(detail)};
 bsCloudDiagReceipts.push(receipt);if(bsCloudDiagReceipts.length>BS_CLOUD_DIAG_MAX)bsCloudDiagReceipts.splice(0,bsCloudDiagReceipts.length-BS_CLOUD_DIAG_MAX);
 try{localStorage.setItem(BS_CLOUD_DIAG_KEY,JSON.stringify(bsCloudDiagReceipts))}catch(_){}
 return receipt
}
function bsCloudDiagPayload(payload){return{bytes:bsCloudDiagBytes(payload),format:payload?.format||null,...bsCloudPayloadSummary(payload)}}

function bsCloudPersistState(patch=null){if(patch&&typeof patch==='object')Object.assign(bsCloudState,patch);try{localStorage.setItem(BS_CLOUD_STATE_KEY,JSON.stringify(bsCloudState))}catch(_){};bsCloudRenderOverlay()}
function bsCloudRegisterProvider(provider){bsCloudProvider=provider;bsCloudState.provider=provider?.id||bsCloudState.provider;const pending=provider?.pendingRecoveryCode?.()||'';bsCloudDiag('provider.registered',{provider:provider?.id||null,configured:!!provider?.isConfigured?.(),supportedOrigin:!!provider?.isSupportedOrigin?.(),authorized:!!provider?.isAuthorized?.(),enabled:!!bsCloudState.enabled,dirty:!!bsCloudState.dirty,pendingQrLink:!!pending});bsCloudPersistState();bsCloudRenderOverlay();if(pending)setTimeout(()=>bsCloudLinkAndAdopt(pending,'qr'),0);else if(bsCloudState.enabled&&provider?.isAuthorized?.())bsCloudScheduleAutoSync(1200)}
function bsCloudCanonical(value){if(Array.isArray(value))return value.map(bsCloudCanonical);if(value&&typeof value==='object'){let out={};for(const k of Object.keys(value).sort())out[k]=bsCloudCanonical(value[k]);return out}return value}
async function bsCloudPayloadHash(payload){bsRequire(globalThis.crypto?.subtle,'Web Crypto SHA-256 is unavailable','cloud');let clone=JSON.parse(JSON.stringify(payload||{}));delete clone.exportedAt;delete clone.cloud;let raw=JSON.stringify(bsCloudCanonical(clone)),data=new TextEncoder().encode(raw),dig=await crypto.subtle.digest('SHA-256',data);return [...new Uint8Array(dig)].map(v=>v.toString(16).padStart(2,'0')).join('')}
function bsCloudLocalPayload(){_saveCloudCore();return makeSavePayload()}
function bsCloudPayloadSummary(payload,modifiedTime=null){let m=payload?.meta||{},p=payload?.progress||{};return{stage:Math.max(+m.stageUnlock||1,+p.stageUnlock||1),coins:+m.coins||0,bosses:Math.max(+m.bosses||0,+p.bosses||0),kills:Math.max(+m.maxKills||0,+p.maxKills||0),checkpoint:!!payload?.checkpoint,when:modifiedTime||payload?.exportedAt||'UNKNOWN'}}
function bsCloudWhen(v){if(!v)return'UNKNOWN';try{return new Date(v).toLocaleString()}catch(_){return String(v)}}
function bsCloudGameplayActive(){return scene==='play'||scene==='level'||scene==='chest'}

function bsCloudEnabledButtons(){return bsCloudFocusable.filter(b=>b&&b.isConnected&&!b.disabled)}
function bsCloudPaintFocus(){
 const list=bsCloudEnabledButtons();if(!list.length)return;
 let byAction=bsCloudFocusAction?list.findIndex(b=>b.dataset.bsCloudAction===bsCloudFocusAction):-1;
 if(byAction>=0)bsCloudFocusIndex=byAction;
 else if(bsCloudConflict){
  // A newly detected conflict must never silently default to a destructive overwrite choice.
  // Keep a prior LOCAL/DRIVE choice if it still exists; otherwise focus CLOSE.
  let safe=list.findIndex(b=>b.dataset.bsCloudAction==='close');
  bsCloudFocusIndex=safe>=0?safe:Math.max(0,Math.min(bsCloudFocusIndex,list.length-1));
 }else bsCloudFocusIndex=Math.max(0,Math.min(bsCloudFocusIndex,list.length-1));
 for(const b of bsCloudFocusable)b.classList.remove('bs-active');
 const b=list[bsCloudFocusIndex];if(!b)return;b.classList.add('bs-active')
}
function bsCloudMoveFocus(delta){
 if(bsCloudScanner)return;
 const list=bsCloudEnabledButtons();if(!list.length)return;
 bsCloudFocusIndex=(bsCloudFocusIndex+delta+list.length)%list.length;
 bsCloudFocusAction=list[bsCloudFocusIndex]?.dataset.bsCloudAction||null;
 bsCloudPaintFocus();uiBlip()
}
function bsCloudActivateFocused(){if(bsCloudScanner)return;const list=bsCloudEnabledButtons();if(list.length)list[bsCloudFocusIndex]?.click()}

function bsCloudMakeButton(label,accent='#69d7ff',action=null){
 let b=document.createElement('button');b.type='button';b.tabIndex=-1;b.className='bs-mech-button';b.textContent=label;b.dataset.bsCloudAction=action||label;Object.assign(b.style,{width:'100%',minHeight:'48px',padding:'9px 12px',borderColor:accent,color:accent});
 bsCloudFocusable.push(b);
 bsBindCloudFocus199(b);
  return b
}
let bsCloudScanner=null;
function bsCloudStopScanner(){const session=bsCloudScanner;bsCloudScanner=null;if(!session)return;session.scanner?.destroy();session.overlay.remove()}
function bsCloudScannedKey(value){
 let raw=String(value||'').trim();
 if(!/^BS1-/i.test(raw)){
  let url;try{url=new URL(raw)}catch(_){throw new Error('Scan a Byte Swarm cloud-save QR code.')}
  if(url.protocol!=='https:'||!(url.hostname==='byteswarm.net'||url.hostname==='www.byteswarm.net'||url.origin===location.origin)||!url.hash.startsWith('#bs-cloud='))throw new Error('Scan a Byte Swarm cloud-save QR code.');
  try{raw=decodeURIComponent(url.hash.slice(10))}catch(_){throw new Error('This cloud-save QR code is invalid.')}
 }
 try{return bsFirstCloudFormat(bsFirstCloudParse(raw))}catch(_){throw new Error('This cloud-save QR code is invalid.')}
}
async function bsCloudStartScanner(){
 if(bsCloudBusy||bsCloudScanner)return;
 const overlay=document.createElement('div');overlay.className='bs-mech-overlay';overlay.style.zIndex='100002';
 const panel=document.createElement('div');panel.className='bs-mech-panel';Object.assign(panel.style,{width:'min(460px,94vw)',maxHeight:'92dvh',overflow:'auto',padding:'14px'});overlay.appendChild(panel);
 const title=document.createElement('div');title.className='bs-mech-title';title.textContent='SCAN QR TO LINK';panel.appendChild(title);
 const status=document.createElement('p');status.textContent='Point the camera at the cloud-save QR on your other device.';panel.appendChild(status);
 const video=document.createElement('video');video.muted=true;video.setAttribute('playsinline','');Object.assign(video.style,{width:'100%',maxHeight:'48dvh',objectFit:'cover'});panel.appendChild(video);
 const photo=document.createElement('input');photo.type='file';photo.accept='image/*';photo.setAttribute('aria-label','Choose a QR image');panel.appendChild(photo);
 const cancel=document.createElement('button');cancel.type='button';cancel.className='bs-mech-button';cancel.textContent='CANCEL SCAN';Object.assign(cancel.style,{display:'block',width:'100%',minHeight:'48px',marginTop:'10px'});cancel.onclick=bsCloudStopScanner;panel.appendChild(cancel);
 const session={overlay,scanner:null,reading:false};bsCloudScanner=session;document.body.appendChild(overlay);
 const accept=async value=>{
  if(bsCloudScanner!==session||session.reading)return;
  let key;try{key=bsCloudScannedKey(value)}catch(err){status.textContent=err.message;return}
  session.reading=true;bsCloudStopScanner();await bsCloudLinkAndAdopt(key,'in-app-qr');
 };
 try{
  const {default:QrScanner}=await import(new URL('src/vendor/qr-scanner/qr-scanner.min.js',document.baseURI).href);
  if(bsCloudScanner!==session)return;
  photo.onchange=async()=>{const file=photo.files?.[0];if(!file)return;try{const result=await QrScanner.scanImage(file,{returnDetailedScanResult:true});await accept(result.data)}catch(_){if(bsCloudScanner===session)status.textContent='No readable QR code found. Choose another image or use the camera.'}};
  session.scanner=new QrScanner(video,result=>accept(result.data),{preferredCamera:'environment',maxScansPerSecond:8,returnDetailedScanResult:true});
  await session.scanner.start();
  if(bsCloudScanner!==session)session.scanner.destroy();
 }catch(_){if(bsCloudScanner===session)status.textContent='Camera unavailable or permission denied. Choose a QR image below, or cancel and paste the Recovery Key.'}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)bsCloudStopScanner()});
window.addEventListener('pagehide',bsCloudStopScanner);
function bsCloudCloseOverlay(){bsCloudStopScanner();if(bsCloudOverlay){bsCloudOverlay.remove();bsCloudOverlay=null}bsCloudConflict=null;bsCloudLinkInput=null;bsCloudFocusable=[];bsCloudFocusIndex=0;bsCloudFocusAction=null}
function bsCloudOpenOverlay(){titleSaveOpen=false;uiBlip();if(bsCloudOverlay)bsCloudOverlay.remove();bsCloudFocusIndex=0;bsCloudFocusAction=null;let o=document.createElement('div');bsCloudOverlay=o;o.className='bs-mech-overlay';o.style.zIndex='100001';o.addEventListener('click',e=>{if(e.target===o)bsCloudCloseOverlay()});document.body.appendChild(o);bsCloudRenderOverlay()}
function bsCloudRenderOverlay(){
 if(!bsCloudOverlay)return;
 bsCloudFocusable=[];
 let o=bsCloudOverlay;while(o.firstChild)o.removeChild(o.firstChild);let panel=document.createElement('div');panel.className='bs-mech-panel';Object.assign(panel.style,{width:'min(520px,94vw)',maxHeight:'90vh',overflow:'auto',padding:'18px'});o.appendChild(panel);
 let h=document.createElement('div');h.className='bs-mech-title';h.textContent='BYTE SWARM CLOUD SAVE';Object.assign(h.style,{fontSize:'18px',marginBottom:'8px'});panel.appendChild(h);
 let note=document.createElement('div');note.textContent='Automatic, no-account, and encrypted before upload. Your Recovery Key links devices; Byte Swarm cannot recover it for you.';Object.assign(note.style,{fontSize:'11px',lineHeight:'1.45',color:'#b7c3df',marginBottom:'12px',textAlign:'center'});panel.appendChild(note);
 let status=document.createElement('div'),configured=!!bsCloudProvider?.isConfigured?.(),supported=!!bsCloudProvider?.isSupportedOrigin?.(),authorized=!!bsCloudProvider?.isAuthorized?.();
 let statusText=bsCloudBusy?'SYNCING…':bsCloudConflict?'CONFLICT — PICK A SAVE':!configured?'CLOUD ENDPOINT IS NOT CONFIGURED':!supported?'CLOUD SAVE NEEDS HTTPS OR LOCALHOST':authorized?'ENCRYPTED CLOUD CONNECTED':bsCloudState.enabled?'RECOVERY KEY NEEDED':'CLOUD SAVE OFF';
 status.className='bs-mech-status';status.textContent=statusText;Object.assign(status.style,{padding:'8px',marginBottom:'12px',color:bsCloudConflict?'#ffeb70':authorized?'#80e890':'#ffc66d',fontSize:'11px',textAlign:'center'});panel.appendChild(status);
 if(bsCloudState.lastSyncAt){let last=document.createElement('div');last.textContent=`LAST SYNC: ${bsCloudWhen(bsCloudState.lastSyncAt)}${bsCloudState.dirty?' · LOCAL CHANGES PENDING':''}`;Object.assign(last.style,{fontSize:'10px',color:'#8895b8',textAlign:'center',marginBottom:'12px'});panel.appendChild(last)}
 if(bsCloudState.lastError){let err=document.createElement('div');err.textContent=bsCloudState.lastError;Object.assign(err.style,{fontSize:'10px',lineHeight:'1.35',color:'#ff8d9a',marginBottom:'12px',wordBreak:'break-word'});panel.appendChild(err)}
 if(bsCloudConflict){
  let grid=document.createElement('div');Object.assign(grid.style,{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px',marginBottom:'12px'});for(const [label,s,col] of [['LOCAL',bsCloudConflict.localSummary,'#69d7ff'],['CLOUD',bsCloudConflict.cloudSummary,'#80e890']]){let card=document.createElement('div'),head=document.createElement('div'),body=document.createElement('div');Object.assign(card.style,{border:`1px solid ${col}`,padding:'9px',background:'#080a12',fontSize:'10px',lineHeight:'1.5'});head.textContent=label;head.style.color=col;head.style.fontWeight='700';body.textContent=`Stage ${s.stage}\nCoins ${s.coins}\nBoss Cores ${s.bosses}\nBest Kills ${s.kills}\nCheckpoint ${s.checkpoint?'YES':'NO'}\n${bsCloudWhen(s.when)}`;body.style.whiteSpace='pre-line';card.append(head,body);grid.appendChild(card)}panel.appendChild(grid);
  let useLocal=bsCloudMakeButton('USE LOCAL → CLOUD','#ffeb70','conflict-local');bsCloudBindActivate(useLocal,()=>bsCloudResolveConflict('local'));panel.appendChild(useLocal);
  let useCloud=bsCloudMakeButton('USE CLOUD → THIS DEVICE','#80e890','conflict-cloud');useCloud.style.marginTop='8px';bsCloudBindActivate(useCloud,()=>bsCloudResolveConflict('cloud'));panel.appendChild(useCloud)
 }else if(configured&&supported){
  let sync=bsCloudMakeButton(authorized?'SYNC NOW':'CREATE RECOVERY KEY + SYNC','#69d7ff','sync');sync.disabled=bsCloudBusy;bsCloudBindActivate(sync,()=>bsCloudConnectAndSync());panel.appendChild(sync);
  if(authorized){let pair=bsCloudProvider.pairingUrl?.()||'';if(pair&&typeof qrcode==='function'){let qr=qrcode(0,'M');qr.addData(pair);qr.make();let img=document.createElement('img');img.src=qr.createDataURL(4,4);img.alt='Cloud-save pairing QR code';Object.assign(img.style,{display:'block',width:'152px',height:'152px',margin:'10px auto 5px',imageRendering:'pixelated',background:'#fff',padding:'5px'});panel.appendChild(img);let ql=document.createElement('div');ql.textContent='ON YOUR OTHER DEVICE: CLOUD SAVE → SCAN QR TO LINK';Object.assign(ql.style,{fontSize:'9px',color:'#80e890',textAlign:'center'});panel.appendChild(ql)}let key=document.createElement('div');key.textContent=bsCloudProvider.recoveryCode?.()||'';Object.assign(key.style,{marginTop:'10px',padding:'9px',border:'1px solid #26345c',color:'#ffeb70',fontSize:'9px',lineHeight:'1.45',overflowWrap:'anywhere',userSelect:'all',textAlign:'center'});panel.appendChild(key);let copy=bsCloudMakeButton('COPY RECOVERY KEY','#80e890','copy-key');copy.style.marginTop='8px';bsCloudBindActivate(copy,async()=>{try{await bsCloudProvider.copyRecoveryCode();bsCloudPersistState({lastError:'Recovery Key copied. Keep it private.'})}catch(err){bsCloudError(err)}});panel.appendChild(copy)}
  let scan=bsCloudMakeButton('SCAN QR TO LINK','#80e890','scan-qr');scan.style.marginTop='10px';scan.disabled=bsCloudBusy;bsCloudBindActivate(scan,bsCloudStartScanner);panel.appendChild(scan);
  let input=document.createElement('input');bsCloudLinkInput=input;input.type='text';input.autocomplete='off';input.spellcheck=false;input.placeholder='PASTE RECOVERY KEY FROM ANOTHER DEVICE';input.value=bsCloudProvider.pendingRecoveryCode?.()||'';input.setAttribute('aria-label','Recovery Key');Object.assign(input.style,{width:'100%',marginTop:'10px',padding:'11px',background:'#060a16',border:'1px solid #33416d',color:'#edf7ff',font:'11px ui-monospace,Consolas,monospace'});panel.appendChild(input);
  let link=bsCloudMakeButton('LINK THIS DEVICE','#ff6ba6','link-key');link.style.marginTop='8px';link.disabled=bsCloudBusy;bsCloudBindActivate(link,()=>bsCloudLinkAndAdopt(input.value,'manual'));panel.appendChild(link);
  if(authorized&&typeof bsCloudProvider.downloadPrevious==='function'){
   let armed=performance.now()<bsCloudRestoreArmedUntil,restore=bsCloudMakeButton(armed?'PRESS AGAIN · RESTORE PREVIOUS':'RESTORE PREVIOUS CLOUD SAVE',armed?'#ff5265':'#ffc66d','restore-previous');restore.style.marginTop='8px';restore.disabled=bsCloudBusy;bsCloudBindActivate(restore,()=>bsCloudRestorePrevious());panel.appendChild(restore)
  }
  if(authorized){let remove=bsCloudMakeButton('DELETE CLOUD SAVE EVERYWHERE','#ff5265','delete-cloud');remove.style.marginTop='8px';remove.disabled=bsCloudBusy;bsCloudBindActivate(remove,()=>bsCloudDeleteRemote());panel.appendChild(remove)}
  if(bsCloudState.enabled||authorized){let disconnect=bsCloudMakeButton('FORGET KEY ON THIS DEVICE','#ffc66d','disconnect');disconnect.style.marginTop='8px';disconnect.disabled=bsCloudBusy;bsCloudBindActivate(disconnect,()=>bsCloudDisconnect());panel.appendChild(disconnect)}
 }
 let close=bsCloudMakeButton('CLOSE','#8895b8','close');close.style.marginTop='10px';bsCloudBindActivate(close,()=>{bsCloudCloseOverlay();uiBlip()});panel.appendChild(close);
 let hint=document.createElement('div');hint.textContent=activeInput==='touch'?'TAP A BUTTON TO CHOOSE · CLOSE TO BACK':activeInput==='controller'?'D-PAD / EITHER STICK: MOVE · A / LB: SELECT · B / LT: BACK':'WASD / ARROWS: MOVE · ENTER: SELECT · P / ESC: BACK';Object.assign(hint.style,{fontSize:'9px',color:'#8895b8',textAlign:'center',marginTop:'10px',lineHeight:'1.35'});panel.appendChild(hint);
 bsCloudPaintFocus()
}
function bsCloudError(err){let message=String(err?.message||err||'Cloud save error');bsCloudDiag('sync.error',{error:err,state:{enabled:!!bsCloudState.enabled,dirty:!!bsCloudState.dirty,version:bsCloudState.lastCloudVersion||null,lastHash:bsCloudDiagHash(bsCloudState.lastSyncedHash)}});console.error('BYTE SWARM cloud save:',err);bsCloudPersistState({lastError:message});return false}

async function bsCloudConnectAndSync(){
 if(bsCloudBusy)return false;if(!bsCloudProvider)return bsCloudError('Cloud provider module is not loaded.');if(!bsCloudProvider.isConfigured())return bsCloudError('Byte Swarm Cloud endpoint is not configured.');if(!bsCloudProvider.isSupportedOrigin())return bsCloudError('Byte Swarm Cloud saves require HTTPS or localhost.');
 bsCloudDiag('connect.begin',{authorized:!!bsCloudProvider.isAuthorized(),manual:true});
 bsCloudBusy=true;bsCloudConflict=null;bsCloudPersistState({lastError:''});
 try{if(!bsCloudProvider.isAuthorized())await bsCloudProvider.authorize(true);bsCloudDiag('connect.authorized',{authorized:!!bsCloudProvider.isAuthorized()});bsCloudPersistState({enabled:true,lastError:''});return await bsCloudSyncNow(true)}catch(err){return bsCloudError(err)}finally{bsCloudBusy=false;bsCloudRenderOverlay()}
}
async function bsCloudLinkAndAdopt(value,source='manual'){
 if(bsCloudBusy)return false;
 if(!String(value||'').trim())return bsCloudError('Paste a Recovery Key first.');
 bsCloudBusy=true;bsCloudConflict=null;bsCloudDiag('pair.adopt-begin',{source});bsCloudPersistState({lastError:''});
 try{
  const linked=await bsCloudProvider.linkRecoveryCode(value),file=linked?.file,payload=linked?.payload;
  if(!file||!payload||payload.format!=='BYTE-SWARM-SAVE')throw new Error('Recovery Key did not return a valid Byte Swarm save.');
  const cloudHash=await bsCloudPayloadHash(payload);bsCloudDiag('pair.adopt-verified',{source,vault:bsCloudDiagFingerprint(file.id),version:file.version||null,cloudHash:bsCloudDiagHash(cloudHash),cloud:bsCloudDiagPayload(payload)});
  bsCloudPersistState({enabled:true,fileId:file.id,lastSyncedHash:null,lastCloudVersion:file.version||null,dirty:false,lastError:''});
  await bsCloudApplyRemote(file,payload,cloudHash);bsCloudProvider.clearPendingRecoveryCode?.();bsCloudDiag('pair.adopt-complete',{source,vault:bsCloudDiagFingerprint(file.id),version:bsCloudState.lastCloudVersion||file.version||null,local:bsCloudDiagPayload(makeSavePayload())});bsCloudScheduleAutoSync();return true
 }catch(err){return bsCloudError(err)}finally{bsCloudBusy=false;bsCloudRenderOverlay()}
}
async function bsCloudSyncNow(manual=false){
 // Same gates as a manual connect: no endpoint or an origin the cloud can't serve (desktop app://, file://) means local saves only.
 if(bsCloudProvider&&(bsCloudProvider.isConfigured?.()===false||bsCloudProvider.isSupportedOrigin?.()===false)){if(manual)return bsCloudConnectAndSync();return false}
 if(!bsCloudProvider?.isAuthorized?.()){if(manual)return bsCloudConnectAndSync();return false}
 if(bsCloudBusy&&!manual)return false;
 let ownBusy=!bsCloudBusy;if(ownBusy)bsCloudBusy=true;bsCloudConflict=null;bsCloudRenderOverlay();
 try{
  const local=bsCloudLocalPayload(),localHash=await bsCloudPayloadHash(local);bsCloudDiag('sync.begin',{manual:!!manual,local:bsCloudDiagPayload(local),localHash:bsCloudDiagHash(localHash),baseHash:bsCloudDiagHash(bsCloudState.lastSyncedHash),knownVersion:bsCloudState.lastCloudVersion||null,dirty:!!bsCloudState.dirty});
  const file=await bsCloudProvider.findFile(bsCloudState.fileId);bsCloudDiag('remote.lookup',{found:!!file,vault:bsCloudDiagFingerprint(file?.id),version:file?.version||null,size:file?.size||null,modifiedTime:file?.modifiedTime||null});
  if(!file){let created=await bsCloudProvider.create(local);bsCloudDiag('sync.created',{vault:bsCloudDiagFingerprint(created?.id),version:created?.version||null,localHash:bsCloudDiagHash(localHash)});bsCloudPersistState({enabled:true,fileId:created.id,lastCloudVersion:created.version||null,lastSyncedHash:localHash,lastSyncAt:Date.now(),dirty:false,lastError:''});return true}
  const cloud=await bsCloudProvider.download(file.id);if(!cloud||cloud.format!=='BYTE-SWARM-SAVE')throw new Error('Cloud save is not a valid BYTE SWARM save.');
  const cloudHash=await bsCloudPayloadHash(cloud);bsCloudDiag('remote.decoded',{cloud:bsCloudDiagPayload(cloud),cloudHash:bsCloudDiagHash(cloudHash),version:file.version||null});
  // The player may have entered gameplay while Drive requests were in flight.
  // Abort automatic resolution rather than uploading stale state or applying a remote save mid-run.
  if(!manual&&bsCloudGameplayActive()){bsCloudDiag('sync.deferred-gameplay',{scene});bsCloudPersistState({dirty:true});bsCloudScheduleAutoSync(5000);return false}
  if(localHash===cloudHash){bsCloudDiag('sync.identical',{hash:bsCloudDiagHash(localHash),version:file.version||null});bsCloudPersistState({enabled:true,fileId:file.id,lastCloudVersion:file.version||null,lastSyncedHash:localHash,lastSyncAt:Date.now(),dirty:false,lastError:''});return true}
  const base=bsCloudState.lastSyncedHash;
  if(base&&base===cloudHash&&base!==localHash){let updated=await bsCloudProvider.update(file.id,local);bsCloudDiag('sync.uploaded-local',{fromVersion:file.version||null,toVersion:updated.version||null,localHash:bsCloudDiagHash(localHash)});bsCloudPersistState({enabled:true,fileId:file.id,lastCloudVersion:updated.version||file.version||null,lastSyncedHash:localHash,lastSyncAt:Date.now(),dirty:false,lastError:''});return true}
  if(base&&base===localHash&&base!==cloudHash){bsCloudDiag('sync.applying-cloud',{baseHash:bsCloudDiagHash(base),cloudHash:bsCloudDiagHash(cloudHash)});return await bsCloudApplyRemote(file,cloud,cloudHash)}
  bsCloudDiag('sync.conflict',{baseHash:bsCloudDiagHash(base),localHash:bsCloudDiagHash(localHash),cloudHash:bsCloudDiagHash(cloudHash),local:bsCloudDiagPayload(local),cloud:bsCloudDiagPayload(cloud)});bsCloudConflict={file,localPayload:local,cloudPayload:cloud,localHash,cloudHash,localSummary:bsCloudPayloadSummary(local),cloudSummary:bsCloudPayloadSummary(cloud,file.modifiedTime)};bsCloudPersistState({enabled:true,fileId:file.id,lastCloudVersion:file.version||null,lastError:''});return false
 }catch(err){if(bsCloudProvider?.isAuthError?.(err))bsCloudProvider.clearAuthorization?.();return bsCloudError(err)}finally{if(ownBusy)bsCloudBusy=false;bsCloudRenderOverlay()}
}
async function bsCloudApplyRemote(file,payload,cloudHash){
 const before=bsCloudLocalPayload();bsCloudDiag('apply.begin',{before:bsCloudDiagPayload(before),incoming:bsCloudDiagPayload(payload),incomingHash:bsCloudDiagHash(cloudHash)});
 bsCloudApplyingRemote=true;try{applyImportedSave(payload)}finally{bsCloudApplyingRemote=false}
 const normalized=makeSavePayload(),normalizedHash=await bsCloudPayloadHash(normalized);let version=file.version||null;bsCloudDiag('apply.complete',{after:bsCloudDiagPayload(normalized),afterHash:bsCloudDiagHash(normalizedHash),matchesIncoming:normalizedHash===cloudHash});
 if(normalizedHash!==cloudHash){let updated=await bsCloudProvider.update(file.id,normalized);version=updated.version||version;cloudHash=normalizedHash;bsCloudDiag('apply.normalized-upload',{version,normalizedHash:bsCloudDiagHash(normalizedHash)})}
 bsCloudPersistState({enabled:true,fileId:file.id,lastCloudVersion:version,lastSyncedHash:cloudHash,lastSyncAt:Date.now(),dirty:false,lastError:''});return true
}
async function bsCloudResolveConflict(choice){
 if(!bsCloudConflict||bsCloudBusy)return;bsCloudBusy=true;let c=bsCloudConflict;bsCloudRenderOverlay();
 try{
  bsCloudDiag('conflict.choice',{choice});
  if(choice==='local'){let updated=await bsCloudProvider.update(c.file.id,c.localPayload);bsCloudDiag('conflict.local-uploaded',{version:updated.version||null,hash:bsCloudDiagHash(c.localHash)});bsCloudPersistState({fileId:c.file.id,lastCloudVersion:updated.version||c.file.version||null,lastSyncedHash:c.localHash,lastSyncAt:Date.now(),dirty:false,lastError:''})}
  else await bsCloudApplyRemote(c.file,c.cloudPayload,c.cloudHash);
  bsCloudConflict=null;uiBlip()
 }catch(err){bsCloudError(err)}finally{bsCloudBusy=false;bsCloudRenderOverlay()}
}
function bsCloudDisconnect(){if(bsCloudAutoTimer){clearTimeout(bsCloudAutoTimer);bsCloudAutoTimer=0}try{bsCloudProvider?.clearAuthorization?.()}catch(_){}bsCloudPersistState({enabled:false,fileId:'',lastSyncedHash:'',lastCloudVersion:0,lastSyncAt:0,lastError:'',dirty:true});bsCloudConflict=null;uiBlip()}
async function bsCloudDeleteRemote(){
 if(bsCloudBusy||!bsCloudProvider?.isAuthorized?.())return false;
 if(!confirm('Permanently delete this encrypted cloud save and its previous revision? The local save on this device will stay.'))return false;
 bsCloudBusy=true;bsCloudDiag('delete.begin',{});bsCloudPersistState({lastError:''});
 try{await bsCloudProvider.deleteRemote();if(bsCloudAutoTimer){clearTimeout(bsCloudAutoTimer);bsCloudAutoTimer=0}bsCloudPersistState({enabled:false,fileId:'',lastSyncedHash:'',lastCloudVersion:0,lastSyncAt:0,lastError:'Cloud copy deleted. Local save kept.',dirty:true});bsCloudConflict=null;uiBlip();return true}
 catch(err){return bsCloudError(err)}finally{bsCloudBusy=false;bsCloudRenderOverlay()}
}
async function bsCloudRestorePrevious(){
 if(bsCloudBusy||!bsCloudProvider?.isAuthorized?.()||typeof bsCloudProvider.downloadPrevious!=='function')return false;
 if(performance.now()>=bsCloudRestoreArmedUntil){bsCloudRestoreArmedUntil=performance.now()+5000;bsCloudPersistState({lastError:'Press restore again within 5 seconds. Current local and cloud saves will be replaced by the retained previous revision.'});return false}
 bsCloudRestoreArmedUntil=0;bsCloudBusy=true;bsCloudConflict=null;bsCloudDiag('restore-previous.begin',{});bsCloudPersistState({lastError:''});
 try{
  const file=await bsCloudProvider.findFile(bsCloudState.fileId);if(!file)throw new Error('No cloud save exists to restore.');
  const payload=await bsCloudProvider.downloadPrevious(file.id);if(!payload||payload.format!=='BYTE-SWARM-SAVE')throw new Error('Previous cloud revision is not a valid Byte Swarm save.');
  const incomingHash=await bsCloudPayloadHash(payload);bsCloudApplyingRemote=true;try{applyImportedSave(payload)}finally{bsCloudApplyingRemote=false}
  const normalized=makeSavePayload(),normalizedHash=await bsCloudPayloadHash(normalized),updated=await bsCloudProvider.update(file.id,normalized);
  bsCloudDiag('restore-previous.complete',{fromVersion:file.version||null,toVersion:updated.version||null,incomingHash:bsCloudDiagHash(incomingHash),normalizedHash:bsCloudDiagHash(normalizedHash),restored:bsCloudDiagPayload(normalized)});
  bsCloudPersistState({enabled:true,fileId:file.id,lastCloudVersion:updated.version||file.version||null,lastSyncedHash:normalizedHash,lastSyncAt:Date.now(),dirty:false,lastError:'Previous cloud revision restored on this device and promoted to current.'});uiBlip();return true
 }catch(err){return bsCloudError(err)}finally{bsCloudBusy=false;bsCloudRenderOverlay()}
}
function bsCloudMarkDirty(){if(bsCloudApplyingRemote)return;if(!bsCloudState.dirty)bsCloudPersistState({dirty:true});if(bsCloudState.enabled&&bsCloudProvider?.isAuthorized?.()&&!bsCloudGameplayActive())bsCloudScheduleAutoSync()}
function bsCloudScheduleAutoSync(delay=null){
 if(bsCloudAutoTimer||!bsCloudState.enabled||!bsCloudProvider?.isAuthorized?.())return;
 let min=Math.max(15000,+window.ByteSwarmConfig?.cloud?.byteSwarm?.autoSyncMinMs||60000),elapsed=Date.now()-(+bsCloudState.lastSyncAt||0),wait=delay==null?Math.max(1500,min-elapsed):Math.max(500,delay);
 bsCloudAutoTimer=setTimeout(()=>{
  bsCloudAutoTimer=0;
  // Never run cloud I/O or apply a remote save in the middle of an active run.
  // Gameplay saves remain local immediately; cloud catches up once the player reaches a safe menu/pause state.
  if(bsCloudGameplayActive()){bsCloudScheduleAutoSync(5000);return}
  Promise.resolve(bsCloudSyncNow(false)).finally(()=>bsCloudScheduleAutoSync())
 },wait)
}

// Save-system hooks: mark dirty, never hit the network synchronously.
const _saveCloudCore=save;
save=(...args)=>{let r=_saveCloudCore(...args);bsCloudMarkDirty();return r};
const _checkpointCloudCore=checkpoint;
checkpoint=(...args)=>{let r=_checkpointCloudCore(...args);bsCloudMarkDirty();return r};

// Plug into the existing save menu without teaching core UI about provider details.
window.ByteSwarmSaveActionHandlers=window.ByteSwarmSaveActionHandlers||{};
window.ByteSwarmSaveActionHandlers.byteSwarmCloud=()=>bsCloudOpenOverlay();
if(!titleSaveActions.some(v=>v[1]==='byteSwarmCloud'))titleSaveActions.push(['CLOUD SAVE','byteSwarmCloud']);

// Surface cloud-save status directly on the title screen.
// If cloud was never enabled, leave the normal SAVE DATA label alone.
const _titleMenuItemsCloudStatus = titleMenuItems;

titleMenuItems = (...args) => {
 const items = _titleMenuItemsCloudStatus(...args);

 if(bsCloudState.enabled){
  const saveItem = items.find(v => v[1] === 'save');

  if(saveItem){
   const connected = !!bsCloudProvider?.isAuthorized?.();

   saveItem[0] = connected&&bsCloudState.lastSyncedHash&&!bsCloudState.dirty&&!bsCloudState.lastError
    ? 'SAVE DATA · CLOUD SYNCED'
    : connected?'SAVE DATA · CLOUD PENDING':'SAVE DATA · CLOUD KEY NEEDED';
  }
 }

 return items;
};

// Keep the DOM cloud overlay on the same keyboard/gamepad contract as every other Byte Swarm menu.
// Gamepad already maps D-pad/either stick -> arrows, A/LB -> Enter, and B/LT -> P.

// Prevent native focused-button Enter/Space behavior from double-firing our game input.

// Diagnostics/actions are additive so other providers can reuse this module later.
if(window.ByteSwarmRuntime){
 const oldInspect=window.ByteSwarmRuntime.inspect;
 window.ByteSwarmRuntime.inspect=()=>{let v=oldInspect?oldInspect():{};return{...v,cloud:{provider:bsCloudProvider?.id||null,configured:!!bsCloudProvider?.isConfigured?.(),authorized:!!bsCloudProvider?.isAuthorized?.(),enabled:!!bsCloudState.enabled,dirty:!!bsCloudState.dirty,lastSyncAt:bsCloudState.lastSyncAt||0,fileId:bsCloudDiagFingerprint(bsCloudState.fileId),lastCloudVersion:bsCloudState.lastCloudVersion||null,lastSyncedHash:bsCloudDiagHash(bsCloudState.lastSyncedHash),conflict:!!bsCloudConflict,lastError:bsCloudDiagRedact(bsCloudState.lastError||''),diagnosticReceipts:bsCloudDiagReceipts.slice()}}};
 window.ByteSwarmRuntime.actions=window.ByteSwarmRuntime.actions||{};
 const oldClear=window.ByteSwarmRuntime.diagnostics?.clear;if(oldClear)window.ByteSwarmRuntime.diagnostics.clear=()=>{bsCloudDiagReceipts=[];try{localStorage.removeItem(BS_CLOUD_DIAG_KEY)}catch(_){}return oldClear()};
 Object.assign(window.ByteSwarmRuntime.actions,{cloudOpen:()=>bsCloudOpenOverlay(),cloudSync:()=>bsCloudConnectAndSync(),cloudDisconnect:()=>bsCloudDisconnect()})
}

// ============================================================================
// MERGED FROM: src/modules/32-cloud-save-byteswarm.js
// ============================================================================
// Anonymous first-party cloud saves. A random recovery key stays on the player's
// devices. Separate SHA-256 derivations produce the vault ID, bearer credential,
// and AES-256-GCM key so the Worker never receives the decryption key.

const BS_FIRST_CLOUD_CONFIG=window.ByteSwarmConfig?.cloud?.byteSwarm||{};
const BS_FIRST_CLOUD_KEY='byteSwarmRecoveryKeyV1';
const BS_FIRST_CLOUD_ALPHABET='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
let bsFirstCloudSecret='',bsFirstCloudCached=null,bsFirstCloudRevision=0,bsFirstCloudPendingSecret='';

function bsFirstCloudBytesToBase64(bytes){let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function bsFirstCloudBytesToHex(bytes){return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
function bsFirstCloudBase32Encode(bytes){let out='',bits=0,value=0;for(const b of bytes){value=(value<<8)|b;bits+=8;while(bits>=5){out+=BS_FIRST_CLOUD_ALPHABET[(value>>>(bits-5))&31];bits-=5}}if(bits)out+=BS_FIRST_CLOUD_ALPHABET[(value<<(5-bits))&31];return out}
function bsFirstCloudBase32Decode(value){let bits=0,acc=0,out=[];for(const c of value){const n=BS_FIRST_CLOUD_ALPHABET.indexOf(c);if(n<0)throw new Error('Recovery key contains an invalid character.');acc=(acc<<5)|n;bits+=5;if(bits>=8){out.push((acc>>>(bits-8))&255);bits-=8}}if(out.length!==32)throw new Error('Recovery key must contain all 52 characters.');return new Uint8Array(out)}
function bsFirstCloudFormat(bytes){const raw=bsFirstCloudBase32Encode(bytes);return `BS1-${raw.match(/.{1,4}/g).join('-')}`}
function bsFirstCloudParse(value){let raw=String(value||'').toUpperCase().replace(/^BS1[- ]?/,'').replace(/[\s-]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');if(raw.length!==52)throw new Error('Recovery key must contain all 52 characters.');return bsFirstCloudBase32Decode(raw)}
function bsFirstCloudLoad(){try{const value=localStorage.getItem(BS_FIRST_CLOUD_KEY)||'';if(value){bsFirstCloudParse(value);bsFirstCloudSecret=value;return true}}catch(_){}return false}
function bsFirstCloudCreate(){const bytes=crypto.getRandomValues(new Uint8Array(32));bsFirstCloudSecret=bsFirstCloudFormat(bytes);localStorage.setItem(BS_FIRST_CLOUD_KEY,bsFirstCloudSecret);return bsFirstCloudSecret}
async function bsFirstCloudDigest(label,secret=bsFirstCloudSecret){const bytes=bsFirstCloudParse(secret),prefix=new TextEncoder().encode(`BYTE-SWARM-${label}-V1\0`),input=new Uint8Array(prefix.length+bytes.length);input.set(prefix);input.set(bytes,prefix.length);return new Uint8Array(await crypto.subtle.digest('SHA-256',input))}
async function bsFirstCloudIdentity(secret=bsFirstCloudSecret){return{vaultId:bsFirstCloudBytesToHex(await bsFirstCloudDigest('VAULT-ID',secret)),token:bsFirstCloudBytesToBase64(await bsFirstCloudDigest('AUTH',secret))}}
async function bsFirstCloudAesKey(secret=bsFirstCloudSecret){return crypto.subtle.importKey('raw',await bsFirstCloudDigest('ENCRYPTION',secret),'AES-GCM',false,['encrypt','decrypt'])}
async function bsFirstCloudEncrypt(payload,secret=bsFirstCloudSecret){const iv=crypto.getRandomValues(new Uint8Array(12)),plain=new TextEncoder().encode(JSON.stringify(payload)),data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await bsFirstCloudAesKey(secret),plain)),envelope=JSON.stringify({v:1,iv:bsFirstCloudBytesToBase64(iv),data:bsFirstCloudBytesToBase64(data)});bsCloudDiag('crypto.encrypted',{plainBytes:plain.byteLength,encryptedBytes:data.byteLength,envelopeBytes:bsCloudDiagBytes(envelope),version:1});return envelope}
function bsFirstCloudBase64ToBytes(value){let s=String(value).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const raw=atob(s);return Uint8Array.from(raw,c=>c.charCodeAt(0))}
async function bsFirstCloudDecrypt(envelope,secret=bsFirstCloudSecret){const envelopeBytes=bsCloudDiagBytes(envelope);try{const parsed=typeof envelope==='string'?JSON.parse(envelope):envelope;if(parsed?.v!==1)throw new Error('Cloud save encryption version is unsupported.');const iv=bsFirstCloudBase64ToBytes(parsed.iv),data=bsFirstCloudBase64ToBytes(parsed.data),plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},await bsFirstCloudAesKey(secret),data),payload=JSON.parse(new TextDecoder().decode(plain));bsCloudDiag('crypto.decrypted',{envelopeBytes,encryptedBytes:data.byteLength,plainBytes:plain.byteLength,version:parsed.v,decoded:bsCloudDiagPayload(payload)});return payload}catch(err){bsCloudDiag('crypto.decrypt-failed',{envelopeBytes,error:err});throw err}}
function bsFirstCloudConfigured(){return /^https:\/\//.test(BS_FIRST_CLOUD_CONFIG.endpoint||'')}
function bsFirstCloudSupportedOrigin(){return location.protocol==='https:'||(location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname))}
function bsFirstCloudAuthorized(){return !!bsFirstCloudSecret}
function bsFirstCloudClearAuthorization(){bsFirstCloudSecret='';bsFirstCloudCached=null;bsFirstCloudRevision=0;try{localStorage.removeItem(BS_FIRST_CLOUD_KEY)}catch(_){}}
async function bsFirstCloudRequest(method,secret=bsFirstCloudSecret,body=null,previous=false){
 if(navigator.onLine===false)throw new Error('Byte Swarm Cloud is unavailable offline. Local save still works.');
 const identity=await bsFirstCloudIdentity(secret),url=`${BS_FIRST_CLOUD_CONFIG.endpoint}/${identity.vaultId}${previous?'?previous=1':''}`,headers={'Authorization':`Bearer ${identity.token}`,'X-ByteSwarm-Cloud':'cloud-save-v1'};
 const requestBody=body==null?null:JSON.stringify(body);bsCloudDiag('network.request',{method,previous:!!previous,vault:bsCloudDiagFingerprint(identity.vaultId),bodyBytes:bsCloudDiagBytes(requestBody),expectedRevision:body?.expectedRevision??null,online:navigator.onLine!==false});
 if(body!=null)headers['Content-Type']='application/json';let response,text;try{response=await fetch(url,{method,headers,body:requestBody==null?undefined:requestBody});text=await response.text()}catch(err){bsCloudDiag('network.failed',{method,previous:!!previous,vault:bsCloudDiagFingerprint(identity.vaultId),error:err});throw err}let data={};try{data=text?JSON.parse(text):{}}catch(_){bsCloudDiag('network.non-json',{method,status:response.status,responseBytes:bsCloudDiagBytes(text)})}
 bsCloudDiag('network.response',{method,previous:!!previous,vault:bsCloudDiagFingerprint(identity.vaultId),status:response.status,ok:response.ok,responseBytes:bsCloudDiagBytes(text),version:data?.version||null,size:data?.size||null,modifiedTime:data?.modifiedTime||null});
 if(!response.ok){const err=new Error(data.error||`Byte Swarm Cloud request failed [${response.status}]`);err.status=response.status;throw err}return{...data,id:identity.vaultId}
}
async function bsFirstCloudAuthorize(){if(!bsFirstCloudSecret)bsFirstCloudCreate();return true}
async function bsFirstCloudFindFile(){
 if(!bsFirstCloudSecret)return null;
 try{const data=await bsFirstCloudRequest('GET');bsFirstCloudCached=data;bsFirstCloudRevision=Number(data.version)||0;return{id:data.id,name:'Byte Swarm Cloud Save',version:data.version,modifiedTime:data.modifiedTime,size:data.size}}
 catch(err){if(err.status===404){bsFirstCloudCached=null;bsFirstCloudRevision=0;return null}throw err}
}
async function bsFirstCloudDownload(){
 let data=bsFirstCloudCached||await bsFirstCloudRequest('GET');
 bsCloudDiag('download.begin',{cached:!!bsFirstCloudCached,vault:bsCloudDiagFingerprint(data?.id),version:data?.version||null,size:data?.size||null});
 try{return await bsFirstCloudDecrypt(data.ciphertext)}catch(currentError){
  bsCloudDiag('download.current-failed',{error:currentError,tryingPrevious:true});
  try{const previous=await bsFirstCloudRequest('GET',bsFirstCloudSecret,null,true),payload=await bsFirstCloudDecrypt(previous.ciphertext);if(payload?.format==='BYTE-SWARM-SAVE'){bsCloudDiag('download.previous-recovered',{version:previous?.version||null,decoded:bsCloudDiagPayload(payload)});return payload}}catch(previousError){bsCloudDiag('download.previous-failed',{error:previousError})}
  throw new Error(`Cloud save could not be decrypted. Keep this device's local save. ${currentError?.message||''}`.trim())
 }
}
async function bsFirstCloudDownloadPrevious(){
 const data=await bsFirstCloudRequest('GET',bsFirstCloudSecret,null,true);bsCloudDiag('download.previous-begin',{vault:bsCloudDiagFingerprint(data?.id),version:data?.version||null,size:data?.size||null});
 const payload=await bsFirstCloudDecrypt(data.ciphertext);if(payload?.format!=='BYTE-SWARM-SAVE')throw new Error('Previous cloud revision is not a valid Byte Swarm save.');return payload
}
async function bsFirstCloudCreateRemote(payload){const data=await bsFirstCloudRequest('PUT',bsFirstCloudSecret,{ciphertext:await bsFirstCloudEncrypt(payload),expectedRevision:0});bsFirstCloudRevision=Number(data.version)||1;bsFirstCloudCached=null;return{id:data.id,version:data.version,modifiedTime:data.modifiedTime}}
async function bsFirstCloudUpdateRemote(_id,payload){const data=await bsFirstCloudRequest('PUT',bsFirstCloudSecret,{ciphertext:await bsFirstCloudEncrypt(payload),expectedRevision:bsFirstCloudRevision});bsFirstCloudRevision=Number(data.version)||bsFirstCloudRevision+1;bsFirstCloudCached=null;return{id:data.id,version:data.version,modifiedTime:data.modifiedTime}}
async function bsFirstCloudDeleteRemote(){if(!bsFirstCloudSecret)throw new Error('No cloud Recovery Key exists on this device.');const data=await bsFirstCloudRequest('DELETE');bsCloudDiag('delete.complete',{vault:bsCloudDiagFingerprint(data?.id),deleted:!!data?.deleted});bsFirstCloudClearAuthorization();return data}
function bsFirstCloudRecoveryCode(){return bsFirstCloudSecret||''}
function bsFirstCloudPairingUrl(){return bsFirstCloudSecret?`${location.origin}${location.pathname}#bs-cloud=${encodeURIComponent(bsFirstCloudSecret)}`:''}
async function bsFirstCloudCopyRecoveryCode(){if(!bsFirstCloudSecret)throw new Error('No recovery key exists on this device.');await navigator.clipboard.writeText(bsFirstCloudSecret);return true}
async function bsFirstCloudLinkRecoveryCode(value){
 bsCloudDiag('pair.begin',{providedChars:String(value||'').replace(/[\s-]/g,'').length});const bytes=bsFirstCloudParse(value),candidate=bsFirstCloudFormat(bytes),data=await bsFirstCloudRequest('GET',candidate),payload=await bsFirstCloudDecrypt(data.ciphertext,candidate);
 if(payload?.format!=='BYTE-SWARM-SAVE')throw new Error('That recovery key does not contain a valid Byte Swarm save.');
 localStorage.setItem(BS_FIRST_CLOUD_KEY,candidate);bsFirstCloudSecret=candidate;bsFirstCloudCached=data;bsFirstCloudRevision=Number(data.version)||0;bsCloudDiag('pair.linked',{vault:bsCloudDiagFingerprint(data?.id),version:bsFirstCloudRevision,remote:bsCloudDiagPayload(payload)});return{file:{id:data.id,name:'Byte Swarm Cloud Save',version:data.version,modifiedTime:data.modifiedTime,size:data.size},payload}
}
function bsFirstCloudClearPendingSecret(){bsFirstCloudPendingSecret=''}

try{const match=location.hash.match(/^#bs-cloud=(.+)$/);if(match){bsFirstCloudPendingSecret=bsFirstCloudFormat(bsFirstCloudParse(decodeURIComponent(match[1])));history.replaceState(null,'',location.pathname+location.search)}}catch(_){}
bsFirstCloudLoad();
if(bsCloudState.enabled&&!bsFirstCloudSecret&&!bsFirstCloudPendingSecret)bsFirstCloudCreate();
bsCloudRegisterProvider({
 id:'byteswarm-cloud',name:'BYTE SWARM CLOUD',isConfigured:bsFirstCloudConfigured,isSupportedOrigin:bsFirstCloudSupportedOrigin,isAuthorized:bsFirstCloudAuthorized,authorize:bsFirstCloudAuthorize,clearAuthorization:bsFirstCloudClearAuthorization,
 isAuthError:err=>err?.status===401||err?.status===403,findFile:bsFirstCloudFindFile,download:bsFirstCloudDownload,downloadPrevious:bsFirstCloudDownloadPrevious,create:bsFirstCloudCreateRemote,update:bsFirstCloudUpdateRemote,deleteRemote:bsFirstCloudDeleteRemote,
 recoveryCode:bsFirstCloudRecoveryCode,pairingUrl:bsFirstCloudPairingUrl,pendingRecoveryCode:()=>bsFirstCloudPendingSecret,clearPendingRecoveryCode:bsFirstCloudClearPendingSecret,copyRecoveryCode:bsFirstCloudCopyRecoveryCode,linkRecoveryCode:bsFirstCloudLinkRecoveryCode
});

// ============================================================================
// MERGED FROM: src/modules/33-experimental-webgl2-presenter.js
// ============================================================================
// 0.9.120 native WebGL2 renderer + post-processing backend.
// Gameplay composition now happens directly on the GPU at the selected render scale.
// There is no Canvas2D game framebuffer and no per-frame Canvas -> GPU texture upload.

const BS_WEBGL_HEALTHY_FRAMES=60;
const BS_WEBGL_HEALTHY_MS=1200;
let bsRendererActive='initializing',bsWebglCanvas=c,bsGl=bsGpu.gl,bsGlProgram=null,bsGlUniforms=null;
let bsWebglStartedAt=performance.now(),bsWebglFrames=0,bsWebglHealthy=false;
const bsLampPosScratch=new Float32Array(24),bsLampColorScratch=new Float32Array(18);
function bsWebglFatal(error){return bsRuntime.fatal('webgl2',error instanceof Error?error:new Error(String(error)))}
function bsCompileGlShader(gl,type,source){
 const sh=gl.createShader(type);if(!sh)throw new Error('shader allocation failed');
 gl.shaderSource(sh,source);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(sh)||'shader compile failed';gl.deleteShader(sh);throw new Error(msg)}
 return sh
}
function bsCreateGlProgram(gl){
 const vs=bsCompileGlShader(gl,gl.VERTEX_SHADER,'#version 300 es\nin vec2 aPos;in vec2 aUv;out vec2 vUv;void main(){vUv=aUv;gl_Position=vec4(aPos,0.0,1.0);}');
 const fs=bsCompileGlShader(gl,gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uResolution;
uniform float uTime;
uniform float uWeather;
uniform float uGameplay;
uniform float uSharpen;
uniform float uSwarmScale;
uniform float uGlitch;
uniform float uHeat;
uniform float uSummon;
uniform float uEffects;
uniform vec4 uShock;
uniform vec4 uDayCycle;
uniform int uLampCount;
uniform vec4 uLampPos[6];
uniform vec3 uLampColor[6];
in vec2 vUv;
out vec4 outColor;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float satv(vec3 c){return max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));}
void main(){
 vec2 texel=1.0/uResolution,uv=vUv;
 if(uGameplay>.5){
  if(uGlitch>.001){
   // Quantized timing makes the corruption snap between rigid signal faults instead of
   // reading as heat haze. Everything remains in this presenter pass: no copied canvas.
   float g=uGlitch,tick=floor(uTime*14.0),row=floor(uv.y*46.0),lane=hash21(vec2(row,tick));
   float wave=sin(uv.y*92.0+tick*2.07)+sin(uv.y*37.0-tick*1.31);
   float rowTear=step(.78,lane)*(hash21(vec2(row+17.0,tick))-0.5)*.105*g;
   vec2 block=floor(uv*vec2(11.0,17.0));float blockGate=hash21(block+vec2(tick,tick*3.0));
   float blockTear=step(.89,blockGate)*(hash21(block+vec2(tick*5.0,9.0))-0.5)*.16*g;
   uv.x+=(wave*.0075*g)+rowTear+blockTear;
   uv.y+=step(.94,lane)*(hash21(vec2(tick,row+31.0))-.5)*.035*g;
  }
  if(uEffects>.5&&uHeat>.001){float haze=sin(uv.y*81.0+uTime*7.0)+sin(uv.x*53.0-uTime*5.1);uv+=vec2(haze,-haze*.22)*.00075*uHeat;}
  if(uSummon>.001){
   vec2 sa=vec2(uResolution.x/uResolution.y,1.0),sd=(uv-vec2(.5))*sa;float sr=length(sd),sn=hash21(floor(uv*uResolution/5.0)+floor(uTime*14.0));
   float band=exp(-pow((sr-(1.0-uSummon)*.62)*34.0,2.0)),tear=sin(sr*97.0-uTime*19.0+sn*6.283);if(sr>.0001)uv+=normalize(sd)/sa*band*tear*.011*uSummon;
  }
  if(uEffects>.5&&uWeather<.5){
   float shimmer=sin((uv.y*34.0)+(uTime*.85))+sin((uv.y*71.0)-(uTime*.43));
   uv.x+=shimmer*.00055;
  }
  vec2 aspect=vec2(uResolution.x/uResolution.y,1.0),delta=(uv-uShock.xy)*aspect;
  float d=length(delta),ring=exp(-pow((d-uShock.z)*120.0,2.0))*uShock.w*uEffects;
  if(d>.0001)uv+=normalize(delta)/aspect*ring*.010;
 }
 uv=clamp(uv,texel*.5,vec2(1.0)-texel*.5);
 // SWARM SCALE: palette-lossless edge reconstruction. It only ever chooses an
 // existing source texel; it never invents scaler colors. Five exact texelFetch samples
 // feed both the scaler and the existing glow/sharpen path, keeping the GPU cost tiny.
 ivec2 dims=ivec2(uResolution),ip=clamp(ivec2(floor(uv*uResolution)),ivec2(0),dims-ivec2(1));
 ivec2 ir=ivec2(min(ip.x+1,dims.x-1),ip.y),il=ivec2(max(ip.x-1,0),ip.y),idn=ivec2(ip.x,min(ip.y+1,dims.y-1)),iup=ivec2(ip.x,max(ip.y-1,0));
 vec3 c=texture(uTex,uv).rgb;
 vec3 n1=c,n2=c,n3=c,n4=c;
 if(uEffects>.5||uSharpen>.001){
 n1=texture(uTex,uv+vec2(texel.x,0.0)).rgb;
 n2=texture(uTex,uv-vec2(texel.x,0.0)).rgb;
 n3=texture(uTex,uv+vec2(0.0,texel.y)).rgb;
 n4=texture(uTex,uv-vec2(0.0,texel.y)).rgb;
 }
 if(uSwarmScale>.5){
  vec3 e=texelFetch(uTex,ip,0).rgb,r=texelFetch(uTex,ir,0).rgb,l=texelFetch(uTex,il,0).rgb,dn=texelFetch(uTex,idn,0).rgb,up=texelFetch(uTex,iup,0).rgb;
  vec2 f=fract(uv*uResolution);float tol=uSwarmScale>1.5?.095:.020;c=e;
  bool tl=distance(l,up)<tol&&distance(l,dn)>tol&&distance(up,r)>tol;
  bool tr=distance(up,r)<tol&&distance(up,l)>tol&&distance(r,dn)>tol;
  bool bl=distance(l,dn)<tol&&distance(l,up)>tol&&distance(dn,r)>tol;
  bool br=distance(r,dn)<tol&&distance(r,up)>tol&&distance(dn,l)>tol;
  if(f.x<.5&&f.y<.5&&tl)c=l;else if(f.x>=.5&&f.y<.5&&tr)c=r;else if(f.x<.5&&f.y>=.5&&bl)c=l;else if(f.x>=.5&&f.y>=.5&&br)c=r;
  n1=r;n2=l;n3=dn;n4=up;
 }
 vec3 glow=max(n1-max(vec3(.58),n1*.64),vec3(0.0))+max(n2-max(vec3(.58),n2*.64),vec3(0.0))+max(n3-max(vec3(.58),n3*.64),vec3(0.0))+max(n4-max(vec3(.58),n4*.64),vec3(0.0));
 if(uEffects>.5)c+=glow*.11;
 if(uSharpen>.001){vec3 blur=(n1+n2+n3+n4)*.25;c=clamp(c+(c-blur)*uSharpen,0.0,1.0);}
 if(uGameplay>.5&&uEffects>.5){
  float l=lum(c),sat=satv(c),edge=length(c-(n1+n2+n3+n4)*.25);
  // Sparse sub-pixel sparkle on bright/emissive material instead of spawning particles.
  vec2 sc=floor(vUv*vec2(190.0,108.0));float rnd=hash21(sc),tw=pow(max(0.0,sin(uTime*(3.2+rnd*2.0)+rnd*31.0)),18.0);
  float sparkle=tw*smoothstep(.60,.93,max(l,sat))*step(.84,rnd);c+=vec3(1.0,.96,.88)*sparkle*.34;
  // Moving white glint prefers bright, low-saturation pixels: metal rims/panels catch light.
  float stripe=1.0-smoothstep(0.0,.018,abs(fract(vUv.x*.72+vUv.y*.48-uTime*.075)-.5));
  float metal=stripe*smoothstep(.45,.84,l)*(1.0-smoothstep(.18,.56,sat))*smoothstep(.015,.16,edge);c+=vec3(.90,.97,1.0)*metal*.18;
  // Saturated emissives gain a tiny phase-shifting surface color, preserving source identity.
  vec3 iri=.5+.5*cos(vec3(0.0,2.094,4.188)+(vUv.x-vUv.y)*16.0+uTime*.8);float im=smoothstep(.40,.88,sat)*smoothstep(.42,.88,l)*smoothstep(.01,.12,edge);c=mix(c,c+iri*.10,im*.28);
  // Procedural electrical crawl lives only on already-bright neon edges.
  float crawl=sin((vUv.x*147.0+vUv.y*211.0)+(sin(vUv.y*73.0-uTime*2.1)*4.0)-uTime*18.0);crawl=pow(max(0.0,crawl),10.0);
  c+=vec3(.28,.92,1.0)*crawl*smoothstep(.50,.92,sat)*smoothstep(.018,.12,edge)*.16;
 }
 if(uGameplay>.5&&uGlitch>.001){
  float g=uGlitch,tick=floor(uTime*14.0),row=floor(vUv.y*46.0),lane=hash21(vec2(row,tick));
  float splitBurst=.35+.65*step(.67,lane),splitPx=(2.0+g*9.0)*splitBurst;
  vec2 off=vec2(texel.x*splitPx,0.0);vec3 split=c;
  split.r=texture(uTex,clamp(uv+off,texel*.5,vec2(1.0)-texel*.5)).r;
  split.b=texture(uTex,clamp(uv-off,texel*.5,vec2(1.0)-texel*.5)).b;
  c=mix(c,split,min(.88,g*(.46+splitBurst*.32)));
  vec2 cell=floor(vUv*vec2(24.0,15.0));float fault=hash21(cell+vec2(tick*3.0,tick));
  float dropout=step(.935,fault)*step(.22,hash21(vec2(tick,cell.y+4.0)))*g;
  vec3 dropoutColor=mix(vec3(.005,.008,.016),vec3(.08,.92,1.0),step(.985,fault));
  c=mix(c,dropoutColor,dropout*.88);
  float crushGate=step(.73,hash21(vec2(floor(uTime*7.0),5.0)))*g,levels=mix(32.0,7.0,crushGate);
  c=mix(c,floor(c*levels+.5)/levels,crushGate*.68);
  float grain=hash21(floor(vUv*uResolution*.42)+vec2(tick,tick*7.0))-.5;
  c+=vec3(grain*.20*g)*(1.0-dropout);
 }
 // A negative daylight sentinel skips environmental grading without disabling combat FX.
 if(uGameplay>.5&&uDayCycle.x>=0.0){
  if(uWeather<.5)c*=vec3(1.035,1.018,.965);
  else if(uWeather<1.5)c*=vec3(.955,.975,1.015);
  else if(uWeather<2.5)c=mix(c,c*vec3(.82,.93,1.08),.20);
  else if(uWeather<3.5)c=mix(c,vec3(lum(c))*.96+vec3(.04,.055,.06),.12);
  else if(uWeather<4.5){float l=lum(c);c=mix(c,vec3(l)*vec3(.91,.98,1.04)+vec3(.045,.055,.06),.20);c*=1.025;}
  else if(uWeather<5.5)c=mix(c,c*vec3(.82,.94,1.08)+vec3(.025,.035,.04),.24);
  float daylight=uDayCycle.x,nightAmount=uDayCycle.y,twilight=uDayCycle.z;
  // Continuous timer-driven ambient grade: broad blue nights with warm dawn/dusk shoulders.
  c*=mix(vec3(.69,.76,.98),vec3(1.025,1.01,.985),daylight);
  c=mix(c,c*vec3(1.075,.91,.82),twilight*.15);
  c*=mix(.76,1.0,daylight);
  // A tiny fixed-budget local-light loop. Positions/radii are screen-space and sourced from
  // existing emissive PCG props, so no light textures, shadow maps, or extra draw calls exist.
  vec2 aspect=vec2(uResolution.x/uResolution.y,1.0);
  for(int i=0;i<6;i++){
   if(i>=uLampCount)continue;
   vec4 lp=uLampPos[i];vec2 d=(vUv-lp.xy)*aspect;float fall=smoothstep(lp.z,0.0,length(d));fall*=fall;
   c+=uLampColor[i]*fall*lp.w*(.18+nightAmount*.82);
  }
 }
 float vig=1.0-smoothstep(.48,.82,length((vUv-.5)*vec2(1.0,.72)));
 c*=mix(.93,1.0,vig);
 float scan=.992+.008*sin(vUv.y*uResolution.y*3.14159265);
 c*=scan;
 outColor=vec4(c,1.0);
}`);
 const program=gl.createProgram();if(!program)throw new Error('program allocation failed');
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){const msg=gl.getProgramInfoLog(program)||'program link failed';gl.deleteProgram(program);throw new Error(msg)}
 return program
}
function bsWeatherShaderId(){
 if(typeof bsPcgBackgroundEnabled183==='function'&&!bsPcgBackgroundEnabled183())return 6;
 const st=bsWeatherStateAt(time||0);bsRequire(st&&typeof st.weather==='string','Weather state is missing','webgl2');
 const ids={sun:0,cloud:1,rain:2,fog:3,snow:4,hail:5,night:6};
 bsRequire(Object.prototype.hasOwnProperty.call(ids,st.weather),`Unknown weather state: ${st.weather}`,'webgl2');return ids[st.weather]
}
function bsDayCycleUniform(){
 if(typeof bsPcgBackgroundEnabled183==='function'&&!bsPcgBackgroundEnabled183())return[-1,0,0,0];
 const st=bsWeatherStateAt(time||0);bsRequire(st,'Day-cycle state is missing','webgl2');
 for(const k of ['daylight','nightAmount','twilight','phase'])bsRequire(Number.isFinite(st[k]),`Day-cycle value missing: ${k}`,'webgl2');
 return[st.daylight,st.nightAmount,st.twilight,st.phase]
}
function bsHexRgb01(hex){
 const m=String(hex).match(/^#([0-9a-f]{6})$/i);bsRequire(m,`Invalid light color: ${hex}`,'webgl2');const n=parseInt(m[1],16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]
}
function bsFillLightingUniforms(){
 bsLampPosScratch.fill(0);bsLampColorScratch.fill(0);if(scene!=='play'||!bsEffectsEnabled())return 0;
 if(typeof bsPcgBackgroundEnabled183==='function'&&!bsPcgBackgroundEnabled183())return 0;
 const q=bsVisualScale(),max=q<.72?3:q<.9?4:6,st=bsWeatherStateAt(time||0),night=st.nightAmount,lights=bsVisiblePcgLights(max),aspect=W/H;
 bsRequire(Array.isArray(lights),'Visible PCG light list is missing','webgl2');const count=Math.min(6,lights.length);
 for(let i=0;i<count;i++){let L=lights[i];bsRequire(L&&Number.isFinite(L.wx)&&Number.isFinite(L.wy)&&Number.isFinite(L.radius)&&Number.isFinite(L.intensity),`Invalid PCG light at index ${i}`,'webgl2');let pulse=.94+.06*Math.sin((time||0)*2.2+(L.phase||0)),rgb=bsHexRgb01(L.color),o=i*4,c0=i*3;bsLampPosScratch[o]=(L.wx-camX)/W;bsLampPosScratch[o+1]=1-(L.wy-camY)/H;bsLampPosScratch[o+2]=(L.radius/W)*aspect;bsLampPosScratch[o+3]=L.intensity*pulse*(.42+.58*night);bsLampColorScratch[c0]=rgb[0];bsLampColorScratch[c0+1]=rgb[1];bsLampColorScratch[c0+2]=rgb[2]}
 return count
}
function bsStrongestShockUniform(){
 if(scene!=='play'||!bsExplosionFx.length)return[.5,.5,0,0];let best=null,bestPower=0;
 for(const fx of bsExplosionFx){let elapsed=fx.maxLife-fx.life,p=Math.min(1,Math.max(0,elapsed/Math.max(.001,BS_EXPLOSION_EFFECT_TIME))),power=(1-p)*Math.max(1,fx.radius);if(power>bestPower){bestPower=power;best=fx}}
 if(!best)return[.5,.5,0,0];let elapsed=best.maxLife-best.life,p=Math.min(1,Math.max(0,elapsed/Math.max(.001,BS_EXPLOSION_EFFECT_TIME))),ring=Math.max(.02,(best.radius*(.12+Math.max(0,Math.min(1,(p-.07)/.93))*.92))/W);
 return[(best.x-camX)/W,1-(best.y-camY)/H,ring,Math.max(0,1-p)*.9]
}

function bsNativeRenderScale(){let q=+saved?.pixelSharpenScale;if(typeof bsMobileEffectsDisabled==='function'&&bsMobileEffectsDisabled())return q===0?1:q===3?3:q===4||q===8?4:2;return q===8?Math.min(8,bsGpu.maxRenderScale):q===2||q===3||q===4?q:1}
let bsPresenterImageRendering188=null;
function bsSyncWebglPresenterRect(force=false){
 const scale=bsNativeRenderScale();if(force||scale!==bsGpu.renderScale)bsGpu.resize(scale)
 const rendering=saved?.pixelSmooth===false?'pixelated':'auto';
 if(force||rendering!==bsPresenterImageRendering188){c.style.imageRendering=rendering;bsPresenterImageRendering188=rendering}return true
}
function bsInitWebglPresenter(){
 const gl=bsGl;bsRequire(gl,'Native WebGL2 context unavailable','webgl2');bsGlProgram=bsCreateGlProgram(gl);gl.useProgram(bsGlProgram);
 bsGlUniforms={tex:gl.getUniformLocation(bsGlProgram,'uTex'),resolution:gl.getUniformLocation(bsGlProgram,'uResolution'),time:gl.getUniformLocation(bsGlProgram,'uTime'),weather:gl.getUniformLocation(bsGlProgram,'uWeather'),gameplay:gl.getUniformLocation(bsGlProgram,'uGameplay'),sharpen:gl.getUniformLocation(bsGlProgram,'uSharpen'),swarmScale:gl.getUniformLocation(bsGlProgram,'uSwarmScale'),glitch:gl.getUniformLocation(bsGlProgram,'uGlitch'),heat:gl.getUniformLocation(bsGlProgram,'uHeat'),summon:gl.getUniformLocation(bsGlProgram,'uSummon'),effects:gl.getUniformLocation(bsGlProgram,'uEffects'),shock:gl.getUniformLocation(bsGlProgram,'uShock'),dayCycle:gl.getUniformLocation(bsGlProgram,'uDayCycle'),lampCount:gl.getUniformLocation(bsGlProgram,'uLampCount'),lampPos:gl.getUniformLocation(bsGlProgram,'uLampPos[0]'),lampColor:gl.getUniformLocation(bsGlProgram,'uLampColor[0]')};
 for(const [name,loc] of Object.entries(bsGlUniforms))bsRequire(loc!==null,`WebGL2 uniform missing: ${name}`,'webgl2');
 const vao=gl.createVertexArray(),buf=gl.createBuffer();bsRequire(vao&&buf,'Native WebGL2 presenter buffer allocation failed','webgl2');gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,0,1,-1,1,0,-1,1,0,1,1,1,1,1]),gl.STATIC_DRAW);const aPos=gl.getAttribLocation(bsGlProgram,'aPos'),aUv=gl.getAttribLocation(bsGlProgram,'aUv');bsRequire(aPos>=0&&aUv>=0,'Native WebGL2 presenter attributes missing','webgl2');gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,2,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(aUv);gl.vertexAttribPointer(aUv,2,gl.FLOAT,false,16,8);bsWebglCanvas._bsPresentVao=vao;
 bsWebglCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();bsWebglFatal(new Error('WebGL2 context lost'))},{passive:false});
 return true
}
function bsWebglPresent(){
 try{
  const gl=bsGl;bsRequire(gl&&!gl.isContextLost(),'Native WebGL2 context lost','webgl2');bsGpu.endScene();bsGpu.bindDefault();
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.useProgram(bsGlProgram);gl.bindVertexArray(bsWebglCanvas._bsPresentVao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bsGpu.sceneTexture);let smooth=saved.pixelSmooth?1:0;gl.bindSampler(0,smooth?bsGpu.info().linearSampler:bsGpu.info().nearestSampler);
  let sharpScale=+saved.pixelSharpenScale;bsRequire(sharpScale===0||sharpScale===2||sharpScale===3||sharpScale===4||sharpScale===8,`Invalid native render scale: ${sharpScale}`,'webgl2');let swarmScale=+saved.pixelSwarmScale;bsRequire(swarmScale===0||swarmScale===1||swarmScale===2,`Invalid Swarm Scale mode: ${swarmScale}`,'webgl2');
  const effectsOn=bsEffectsEnabled(),mobileFxOff=bsMobileEffectsDisabled()&&!effectsOn;
  const visualEvent=(typeof bsSystemGlitchFreeze==='number'&&bsSystemGlitchFreeze>0)||(typeof bsEliteSummonFx144==='number'&&bsEliteSummonFx144>0);
  gl.uniform1i(bsGlUniforms.tex,0);gl.uniform2f(bsGlUniforms.resolution,bsGpu.renderW,bsGpu.renderH);gl.uniform1f(bsGlUniforms.time,visualEvent?performance.now()*.001:(time||0));gl.uniform1f(bsGlUniforms.weather,bsWeatherShaderId());gl.uniform1f(bsGlUniforms.gameplay,scene==='play'?1:0);
  // Native composition no longer needs the old aggressive upscale sharpening. Keep a
  // deliberately mild per-resolution polish so the setting still has a visible identity.
  gl.uniform1f(bsGlUniforms.sharpen,mobileFxOff?0:sharpScale===2?.08:sharpScale===3?.11:sharpScale===4?.14:0);gl.uniform1f(bsGlUniforms.swarmScale,swarmScale);gl.uniform1f(bsGlUniforms.glitch,bsSystemGlitchAmount());gl.uniform1f(bsGlUniforms.heat,effectsOn?bsClamp(fxState?.heat||0,0,1):0);gl.uniform1f(bsGlUniforms.summon,typeof bsEliteSummonFx144==='number'?bsClamp(bsEliteSummonFx144,0,1):0);gl.uniform1f(bsGlUniforms.effects,effectsOn?1:0);const sh=effectsOn?bsStrongestShockUniform():[.5,.5,0,0];gl.uniform4f(bsGlUniforms.shock,sh[0],sh[1],sh[2],sh[3]);const dc=bsDayCycleUniform();gl.uniform4f(bsGlUniforms.dayCycle,dc[0],dc[1],dc[2],dc[3]);const lightCount=bsFillLightingUniforms();gl.uniform1i(bsGlUniforms.lampCount,lightCount);gl.uniform4fv(bsGlUniforms.lampPos,bsLampPosScratch);gl.uniform3fv(bsGlUniforms.lampColor,bsLampColorScratch);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindSampler(0,null);
  // Validate once at startup. Repeated getError polls can synchronously stall the
  // GPU process; context-loss events and normal runtime failure reporting remain.
  if(bsWebglFrames===0){const err=gl.getError();bsRequire(err===gl.NO_ERROR,`WebGL2 error 0x${err.toString(16)}`,'webgl2')}
  bsWebglFrames++;if(bsWebglFrames>=3&&bsRendererActive!=='webgl2-native'){bsRendererActive='webgl2-native';bsRuntime.renderer={requested:'webgl2-native',active:'webgl2-native',healthy:false,frames:bsWebglFrames,composition:'gpu-direct',renderScale:bsGpu.renderScale,renderSize:[bsGpu.renderW,bsGpu.renderH]}}
  if(!bsWebglHealthy&&bsWebglFrames>=BS_WEBGL_HEALTHY_FRAMES&&performance.now()-bsWebglStartedAt>=BS_WEBGL_HEALTHY_MS){bsWebglHealthy=true;bsRuntime.renderer={requested:'webgl2-native',active:'webgl2-native',healthy:true,frames:bsWebglFrames,composition:'gpu-direct',renderScale:bsGpu.renderScale,renderSize:[bsGpu.renderW,bsGpu.renderH]}}else if(bsRuntime.renderer){bsRuntime.renderer.frames=bsWebglFrames;bsRuntime.renderer.renderScale=bsGpu.renderScale;bsRuntime.renderer.renderSize=[bsGpu.renderW,bsGpu.renderH]}
 }catch(err){bsWebglFatal(err)}
}

bsInitWebglPresenter();bsRuntime.renderer={requested:'webgl2-native',active:'initializing',healthy:false,frames:0,composition:'gpu-direct'};
// Sparse asynchronous GPU queries: never wait, read pixels, or force completion.
// Unsupported browsers report null, not a misleading zero-cost GPU.
function bsDrawNativeFrame(){try{bsSyncWebglPresenterRect();bsGpu.beginFrame(bsNativeRenderScale());draw();bsWebglPresent()}catch(err){bsWebglFatal(err)}}

// ============================================================================
// MERGED FROM: src/modules/34-gpu-weather-fx.js
// ============================================================================
// v0.8.88 GPU/weather art pass. Weather decoration is generated in world space so camera
// movement reveals the same puddles, snow cover, cloud clumps and sun-ray lanes instead of
// dragging a viewport sticker across the screen. WebGL2 handles the final glow/grade/shock pass.
let bsWeatherWetness=0,bsWeatherSnowCover=0,bsWeatherFxStamp=performance.now();
function bsWeatherFxStep(state){
 const now=performance.now(),dt=Math.min(.08,Math.max(0,(now-bsWeatherFxStamp)/1000));bsWeatherFxStamp=now;
 bsWeatherWetness=bsClamp(bsWeatherWetness+(state.weather==='rain'?dt*.23:-dt*.055),0,1);
 bsWeatherSnowCover=bsClamp(bsWeatherSnowCover+(state.weather==='snow'?dt*.12:-dt*.025),0,1);
}
function bsDrawWeatherGroundAccumulation(state){
 bsWeatherFxStep(state);const wet=bsWeatherWetness,snow=bsWeatherSnowCover;if(wet<.01&&snow<.01)return;
 const cell=74,pad=80,fromX=Math.floor((camX-pad)/cell)-1,toX=Math.floor((camX+W+pad)/cell)+1,fromY=Math.floor((camY-pad)/cell)-1,toY=Math.floor((camY+H+pad)/cell)+1,seed=23000+stage*211;
 x.save();x.imageSmoothingEnabled=false;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){
  const roll=bgHash(gx,gy,seed),wx=gx*cell+cell*(.18+.64*bgHash(gx,gy,seed+3)),wy=gy*cell+cell*(.18+.64*bgHash(gx,gy,seed+7)),sx=Math.round(wx-camX),sy=Math.round(wy-camY);
  if(wet>.015&&roll>.38){
   const w=8+Math.floor(bgHash(gx,gy,seed+11)*21),h=2+Math.floor(bgHash(gx,gy,seed+13)*5),a=wet*(.10+.10*bgHash(gx,gy,seed+17));
   x.globalAlpha=a;x.fillStyle='#4fa6c9';x.fillRect(sx-Math.floor(w/2),sy-Math.floor(h/2),w,h);x.globalAlpha=a*.85;x.fillStyle='#c7f2ff';x.fillRect(sx-Math.floor(w*.28),sy-Math.floor(h/2),Math.max(2,Math.floor(w*.32)),1);
   if(bgHash(gx,gy,seed+19)>.58){x.globalAlpha=a*.55;x.fillStyle='#173b59';x.fillRect(sx-Math.floor(w*.40),sy+Math.floor(h/2),Math.floor(w*.7),1)}
  }
  if(snow>.015&&roll>.22){
   const a=snow*(.12+.15*bgHash(gx,gy,seed+23)),w=10+Math.floor(bgHash(gx,gy,seed+29)*25),h=3+Math.floor(bgHash(gx,gy,seed+31)*8);
   x.globalAlpha=a;x.fillStyle='#eafcff';x.fillRect(sx-Math.floor(w/2),sy-Math.floor(h/2),w,h);x.fillRect(sx-Math.floor(w*.34),sy-Math.floor(h/2)-2,Math.floor(w*.42),2);x.globalAlpha=a*.55;x.fillStyle='#9fd8e8';x.fillRect(sx-Math.floor(w*.48),sy+Math.floor(h/2),Math.floor(w*.65),1)
  }
 }
 x.restore()
}
// Fixed sprite masks and bounded world-cell traversal; camera movement cannot
// alter a cloud's world position or grow the amount of work with run duration.
let bsCloudMask213=null,bsCloudShadow213=null;
function bsGetCloudMask213(){
 if(bsCloudMask213)return bsCloudMask213;
 const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#ffffff';
 for(const [px,py,rx,ry]of [[27,36,23,13],[46,26,24,20],[75,25,25,19],[99,37,24,13],[65,41,43,13]]){g.beginPath();g.ellipse(px,py,rx,ry,0,0,Math.PI*2);g.fill()}
 bsCloudMask213=c;const d=document.createElement('canvas');d.width=128;d.height=64;const dg=d.getContext('2d');dg.drawImage(c,0,0);dg.globalCompositeOperation='source-in';dg.fillStyle='#07101d';dg.fillRect(0,0,128,64);bsCloudShadow213=d;return c;
}
function bsDrawCloudField213(t,shadow){
 const drift=t*6,cellX=168,cellY=112,seed=26000+stage*157;
 x.save();x.globalAlpha=shadow?.15:.09;
 for(let gx=Math.floor((camX-drift-128)/cellX);gx<=Math.ceil((camX+W-drift+128)/cellX);gx++)
 for(let gy=Math.floor((camY-80)/cellY);gy<=Math.ceil((camY+H+80)/cellY);gy++){
  if(bgHash(gx,gy,seed)>.65)continue;
  const px=gx*cellX+bgHash(gx,gy,seed+3)*80+drift-camX,py=gy*cellY+bgHash(gx,gy,seed+7)*50-camY;
  bsGetCloudMask213();x.globalCompositeOperation='source-over';x.drawImage(shadow?bsCloudShadow213:bsCloudMask213,px-64,py-32,128,64);
 }x.restore()
}
bsWeatherGroundShadow=function(state){
 if(!bsWeatherEffectsEnabled212()||!['cloud','rain'].includes(state.weather)||state.cloudShade<=.01)return;
 // A dark mask uses the same geometry as the white atmospheric cloud mask.
 bsDrawCloudField213(time||0,true);
};
bsDrawPixelFog=function(t){
 if(!bsPcgBackgroundEnabled183())return;
 bsDrawCloudField213(t,false);x.save();x.globalAlpha=.045;x.fillStyle='#d9edf2';x.fillRect(0,0,W,H);x.restore();
};
bsDrawSunGodRays=function(t,state){
 if(state.weather!=='sun')return;
 const lean=.28,drift=Math.sin(t*.08)*8,spacing=138,offset=camY*lean,from=Math.floor((camX-offset-drift-100)/spacing),to=Math.ceil((camX+W-offset-drift+100)/spacing);
 x.save();x.globalCompositeOperation='screen';x.fillStyle='#ffedba';
 for(let gx=from;gx<=to;gx++){
  if(bgHash(gx,stage,29000+stage*43)>.72)continue;
  const px=gx*spacing+offset+drift-camX,half=12+bgHash(gx,stage,29017)*12;
  x.globalAlpha=.045+.02*Math.sin(t*.35+gx);x.beginPath();x.moveTo(px-half,0);x.lineTo(px+half,0);x.lineTo(px+H*lean+half,H);x.lineTo(px+H*lean-half,H);x.closePath();x.fill();
 }x.restore();
};
bsDrawRainLayer=function(t,count,speed,len,alpha,seed){
 count=bsPerfCount(count,8);x.save();x.globalAlpha=alpha;x.fillStyle='#9fdcff';
 for(let i=0;i<count;i++){
  const px=bsWeatherWrap(i*(37+seed*3)+seed*71+t*speed*.22-camX,W+96)-48,py=bsWeatherWrap(i*(53+seed*5)+seed*29+t*speed-camY,H+64)-32,l=len+i%3;
  x.beginPath();x.moveTo(px,py);x.lineTo(px-1.2,py-2);x.lineTo(px-l*.22,py-l);x.lineTo(px+.8,py-2);x.closePath();x.fill();
 }x.restore();
};
function bsWeatherWrap(v,span){return((v%span)+span)%span}
function bsDrawSnowLayer(t,count=52){
 const n=bsPerfCount(count,18),spanX=W+72,spanY=H+72,seed=31000+stage*193;
 x.save();x.globalCompositeOperation='screen';x.fillStyle='#f7fbff';
 for(let i=0;i<n;i++){
  const depth=i%3,hx=bgHash(i,stage,seed+3),hy=bgHash(i,stage,seed+7),phase=bgHash(i,stage,seed+11)*Math.PI*2,
        fall=8+depth*3.6+hy*3.2,wind=1.8+depth*1.1+hx*1.6,
        baseX=i*83+hx*spanX,baseY=i*59+hy*spanY,
        px=bsWeatherWrap(baseX+t*wind+Math.sin(t*.21+phase)*3.5-camX,spanX)-36,
        py=bsWeatherWrap(baseY+t*fall-camY,spanY)-36,size=depth===2?2:1;
  x.globalAlpha=.30+depth*.12+hx*.10;x.fillRect(Math.floor(px),Math.floor(py),size,size);
  if(size===2){x.globalAlpha=.20+hy*.12;x.fillRect(Math.floor(px-1),Math.floor(py+2),1,1)}
 }
 x.restore()
}
if(window.ByteSwarmRuntime)window.ByteSwarmRuntime.graphics={gpuFx:true,worldWeather:true,puddles:true,snowCover:true,cloudPcg:true,sunRayPcg:true};

// ============================================================================
// MERGED FROM: src/modules/35-weapon-identity-smoothing.js
// ============================================================================
// v0.9.22 weapon identity correction + pixel smoothing/sharpen controls.
// Every established weapon now owns a mechanically distinct attack pattern.
// Ring-family mechanics stay in combat-core 0.9.21 because they are already finalized.

const BS_RING_WEAPONS=new Set(['aura','flame','rose','void','mushroom']);
const bsShootBase0922=shoot;
let bsWeaponPatternSerial=0;
const bsWeaponPatternQueue=[];
// Cache velocity-derived values, not movement or targeting. Compare the actual
// vector so every steering/bounce/return path (including later modules) invalidates it.
const bsProjectileMath179={hits:0,refreshes:0};
function bsProjectileMotion179(b){
 const vx=b.vx??0,vy=b.vy??0;
 let c=b._bsMotion179;
 if(c&&Object.is(c.vx,vx)&&Object.is(c.vy,vy)){bsProjectileMath179.hits++;return c}
 if(!c)c=b._bsMotion179={};
 c.vx=vx;c.vy=vy;c.speed=Math.hypot(vx,vy);c.angle=Math.atan2(vy,vx);
 bsProjectileMath179.refreshes++;return c
}
function bsProjectileCap(){return typeof BS_WEAPON_PROJECTILE_CAP==='number'?BS_WEAPON_PROJECTILE_CAP:10}

function bsWeaponTarget(){
 let target=null,best=Infinity;
 for(const e of bsWeaponTargets245()){if(!(e?.hp>0))continue;if(e.boss)return e;let dx=e.x-player.x,dy=e.y-player.y,d=dx*dx+dy*dy;if(d<best){best=d;target=e}}
 return target
}
function bsWeaponDamage(w){return w.damage+saved.power*2+items.power.level*3+(w.level-1)*3}
function bsPatternBullet(w,target,ang,opt={}){
 if(typeof bsCanSpawnWeaponProjectile==='function'&&!bsCanSpawnWeaponProjectile(w?.key))return null;
 let b=bsPoolTake('bullet'),speed=w.speed*player.velocity*(opt.speed??1),life=(opt.life??1.25)*player.duration;
 b.x=opt.x??(player.x+(opt.ox||0));b.y=opt.y??(player.y+(opt.oy||0));b.vx=Math.cos(ang)*speed;b.vy=Math.sin(ang)*speed;
 b.r=(opt.r??(w.mode==='axe'?5:w.mode==='wave'?4:3))*player.radius;b.life=life;b.damage=bsWeaponDamage(w)*(opt.damage??1);
 b.type=opt.type||((w.mode==='axe')?'axe':'wand');b.asset=w.key;b.col=opt.col||w.col;b.angle=ang;b.spin=opt.spin||0;b.heal=w.key==='tooth';
 b.targetBoss=opt.freeTarget?null:(target?.boss?target:null);b.evo=w.evolved;b.pierce=bsExplosiveConfig(w.key)?0:(opt.pierce??(player.pierce+(w.evolved?1:0)));b.exploded=false;
 b.bsAge=0;b.bsTurn=opt.turn||0;b.bsWave=opt.wave||0;b.bsWaveFreq=opt.waveFreq||7;b.bsAccel=opt.accel||0;b.bsHome=opt.home||0;b.bsHomeTarget=(b.bsHome||opt.wandGuide)?target:null;
 b.bsWandGuide=!!opt.wandGuide;b.bsGuideTick=opt.guidePhase??0;b.bsRetargetTick=opt.retargetPhase??0;b.bsDesiredAngle=ang;b.bsLaunchTurn=opt.launchTurn||0;b.bsLaunchCurveTime=opt.launchCurveTime||0;b.bsTargetSampleX=target?.x??0;b.bsTargetSampleY=target?.y??0;
 b.bsReturnAt=opt.returnAt||0;b.bsReturned=false;b.bsZigzag=opt.zigzag||0;b.bsZigClock=opt.zigClock||0;b.bsZigPeriod=opt.zigPeriod||.12;
 b.bsBounceLeft=Math.max(0,opt.bounces||0);b.bsBouncePeriod=opt.bouncePeriod||0;b.bsBounceClock=b.bsBouncePeriod;b.bsBounceAngle=opt.bounceAngle||0;b.bsBounceDir=opt.bounceDir||1;
 b.bsSplitAt=opt.splitAt||0;b.bsSplitDone=false;b.bsSplitCount=opt.splitCount||0;b.bsSplitSpread=opt.splitSpread||.55;b.bsSplitDamage=opt.splitDamage||.55;
 b.bsGrow=opt.grow||0;b.bsMaxR=opt.maxR||0;b.bsBrakeAt=opt.brakeAt||0;b.bsPuddle=!!opt.puddle;b.bsTick=0;
 b.bsTether=opt.tether||0;b.bsTetherBase=opt.tetherBase||ang;b.bsTetherAmp=opt.tetherAmp||0;b.bsTetherFreq=opt.tetherFreq||4;b.bsTetherPhase=opt.tetherPhase||0;
 b.bsRay=!!opt.ray;b.bsRayAngle=opt.rayAngle??ang;b.bsTrail=opt.trail||0;b.bsTrailCol=opt.trailCol||b.col;b.bsSkipArt=!!opt.skipArt;b.bsShield=!!opt.shield;b.bsMirror=!!opt.mirror;
 b.bsLightning=!!opt.lightning;b.bsLightningBranch=opt.lightningBranch||0;b.bsLightningSeed=opt.lightningSeed??(Math.random()*Math.PI*2);b.bsLightningPath=b.bsLightning?[b.x,b.y]:null;b.bsLightningPathMax=opt.lightningPathMax||32;b.bsLightningDecaying=false;b.bsLightningScorch=!!opt.lightningScorch;b.bsLightningTravel=0;b.bsLightningSplitDistance=opt.lightningSplitDistance||0;
 bullets.push(b);return b
}
function bsOrbitBullet(w,i,count,opt={}){
 if(typeof bsCanSpawnWeaponProjectile==='function'&&!bsCanSpawnWeaponProjectile(w?.key))return null;
 let b=bsPoolTake('bullet');b.x=player.x;b.y=player.y;b.r=(opt.r||5)*player.radius;b.life=opt.life||5;b.damage=(w.damage+(w.level-1)*4)*(opt.damage||1);b.type='orb';b.asset=w.key;b.col=w.col;
 b.spin=(opt.phase||0)+i*Math.PI*2/count;b.orbitRadius=opt.radius||31;b.orbitSpeed=opt.speed||12;b.hit=0;b.evo=w.evolved;b.angle=0;b.vx=0;b.vy=0;b.heal=false;b.targetBoss=null;b.pierce=0;b.bsShield=!!opt.shield;bullets.push(b);return b
}
function bsQueue(kind,delay,data){bsWeaponPatternQueue.push({kind,delay,...data})}
function bsQueueTick(dt){
 for(let i=bsWeaponPatternQueue.length-1;i>=0;i--){let q=bsWeaponPatternQueue[i];q.delay-=dt;if(q.delay>0)continue;bsWeaponPatternQueue.splice(i,1);let w=weapons[q.key],t=q.target;if(!w||!(w.level>0))continue;
  if(q.kind==='needle'){let wob=(q.index%3-1)*.012;bsPatternBullet(w,t,q.base+wob,{speed:1.72,life:.72,r:1.7,pierce:player.pierce+(w.evolved?2:0),damage:.78})}
  else if(q.kind==='bass'){let n=q.count,phase=q.phase;for(let k=0;k<n;k++)bsPatternBullet(w,t,phase+k*Math.PI*2/n,{speed:q.speed,life:1.45,freeTarget:true,r:3.5,damage:q.damage,wave:.07,waveFreq:5.5,trail:1,trailCol:'#ff6fe7'})}
  else if(q.kind==='laser'){let d=q.dist,a=q.base;bsPatternBullet(w,t,a,{x:player.x+Math.cos(a)*d,y:player.y+Math.sin(a)*d,speed:0,life:.11,r:2.4,pierce:99,damage:q.damage,freeTarget:true,ray:true,rayAngle:a,skipArt:true,trailCol:'#ff62d8'})}
  else if(q.kind==='rainbow'){let d=q.dist,a=q.base,col=q.col;bsPatternBullet(w,t,a,{x:player.x+Math.cos(a)*d,y:player.y+Math.sin(a)*d,speed:0,life:.14,r:2.7,pierce:99,damage:q.damage,freeTarget:true,ray:true,rayAngle:a,skipArt:true,col,trailCol:col})}
 }
}
function bsRadial(w,t,count,phase,opt={}){for(let i=0;i<count;i++)bsPatternBullet(w,t,phase+i*Math.PI*2/count,opt)}

// LIGHTNING FORK is fully procedural: a moving arcing beam records its path,
// damages along the travelled segment, then forks once. The evolution tops out
// at three damaging branches; the extra tiny fractal twigs are visual only.
function bsLightningRememberPoint(b){
 if(!b?.bsLightning)return;
 let p=b.bsLightningPath||(b.bsLightningPath=[b.x,b.y]),n=p.length;
 let lx=p[n-2],ly=p[n-1],dx=b.x-lx,dy=b.y-ly;
 if(dx*dx+dy*dy<30)return;
 p.push(b.x,b.y);
 let max=Math.max(6,b.bsLightningPathMax||32)*2;
 if(p.length>max)p.splice(0,p.length-max);
 if(b.bsLightningScorch){
  bsPushParticle(b.x,b.y,0,0,.72,'#4a261d');
  if(((p.length>>1)+Math.floor(b.bsLightningSeed*10))%4===0)bsPushParticle(b.x,b.y,0,0,.32,'#ff9a3d')
 }
}
function bsLightningDamageSegment(b,x0,y0,x1,y1){
 if(!b?.bsLightning||b.bsLightningDecaying||!(b.damage>0))return;
 let dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy;if(l2<.01)return;
 let mx=(x0+x1)*.5,my=(y0+y1)*.5,reach=Math.sqrt(l2)*.5+24;
 for(const e of bsWeaponCandidates245(mx,my,reach)){
  if(!(e?.hp>0)||b.hits?.includes(e))continue;
  let t=Math.max(0,Math.min(1,((e.x-x0)*dx+(e.y-y0)*dy)/l2)),px=x0+dx*t,py=y0+dy*t,ex=e.x-px,ey=e.y-py,rr=(e.r||5)+4.5;
  if(ex*ex+ey*ey>rr*rr)continue;
  (b.hits||(b.hits=[])).push(e);damage(e,b.damage,b.col,false,'fork');
  bsPushParticle(px,py,0,0,.28,C.yellow)
 }
}
function bsLightningSplit(b){
 if(!b?.bsLightning||b.bsLightningBranch!==0)return false;
 let w=weapons[b.asset];if(!w)return false;
 let count=b.evo?3:2,cur=Math.atan2(b.vy||0,b.vx||0),spread=b.evo?.62:.52;
 for(let i=0;i<count;i++){
  let slot=i-(count-1)/2,side=slot===0?(((Math.floor(b.bsLightningSeed*100)&1)?1:-1)):Math.sign(slot),a=cur+slot*spread;
  bsPatternBullet(w,null,a,{x:b.x,y:b.y,speed:.90,life:.78,r:2.6,damage:.42,freeTarget:true,pierce:99,skipArt:true,lightning:true,lightningBranch:1,lightningPathMax:34,lightningScorch:true,turn:side*.20,wave:side*.72,waveFreq:6.2+Math.abs(slot)*.7,col:C.yellow})
 }
 // Keep the travelled trunk alive just long enough to visibly decay while the forks move on.
 b.bsLightningDecaying=true;b.bsVisualOnly=true;b.bsSplitAt=0;b.damage=0;b.vx=0;b.vy=0;b.life=Math.min(b.life,.48);b.targetBoss=null;return true
}
function bsLightningTracePoint(b,p,i,count,phase){
 let isHead=i===count-1,px=isHead?b.x:p[i*2],py=isHead?b.y:p[i*2+1],pi=Math.max(0,i-1),ni=Math.min(count-1,i+1),ax=pi===count-1?b.x:p[pi*2],ay=pi===count-1?b.y:p[pi*2+1],bx=ni===count-1?b.x:p[ni*2],by=ni===count-1?b.y:p[ni*2+1],tx=bx-ax,ty=by-ay,tl=Math.hypot(tx,ty)||1,nx=-ty/tl,ny=tx/tl;
 let edge=(i===0||isHead)?0:1,j=Math.sin(time*18+b.bsLightningSeed+i*2.31+phase)*1.45*edge;
 return [px+nx*j,py+ny*j,nx,ny]
}
function bsDrawLightningFork(b){
 let p=b.bsLightningPath||[b.x,b.y],count=(p.length>>1)+1,fade=Math.max(0,Math.min(1,b.life/.26));if(count<2)return;
 // Burn/scorch pass sits under the electricity and fades with the spent channel.
 x.save();x.globalCompositeOperation='source-over';x.lineCap='round';x.lineJoin='round';
 for(let i=1;i<count-1;i+=2){let q=bsLightningTracePoint(b,p,i,count,0),r=1.6+((i+Math.floor(b.bsLightningSeed*7))%3)*.55;x.globalAlpha=.18*fade;x.fillStyle='#130d12';x.beginPath();x.ellipse(q[0],q[1],r*1.5,r,.25,0,Math.PI*2);x.fill();x.globalAlpha=.16*fade;x.strokeStyle='#7a3d22';x.lineWidth=.7;x.beginPath();x.moveTo(q[0]-q[2]*3,q[1]-q[3]*3);x.lineTo(q[0]+q[2]*3,q[1]+q[3]*3);x.stroke()}
 x.restore();
 function stroke(col,width,alpha,phase,blur){x.save();x.globalCompositeOperation='lighter';x.globalAlpha=alpha*fade;x.strokeStyle=col;x.lineWidth=width;x.lineCap='round';x.lineJoin='round';x.shadowColor=col;x.shadowBlur=blur;x.beginPath();for(let i=0;i<count;i++){let q=bsLightningTracePoint(b,p,i,count,phase);if(i)x.lineTo(q[0],q[1]);else x.moveTo(q[0],q[1])}x.stroke();x.restore()}
 // Two chromatic ghost channels phase in opposite directions around the hot core.
 stroke('#b85cff',5.4,.18,1.7,8);stroke('#35dfff',4.2,.30,-1.3,7);stroke('#ffd941',2.7,.78,.15,6);stroke('#fff8d8',1.05,.92,.0,3);
 // Small recursive-looking forks are visual only; damaging branch count stays capped at 2/3.
 x.save();x.globalCompositeOperation='lighter';x.lineCap='round';for(let i=4;i<count-2;i+=5){let q=bsLightningTracePoint(b,p,i,count,.5),side=((i+Math.floor(b.bsLightningSeed*13))&1)?1:-1,len=5+((i*7)%5),sx=q[0],sy=q[1],ex=sx+q[2]*side*len,ey=sy+q[3]*side*len,mx=sx+q[2]*side*len*.52+q[3]*2,my=sy+q[3]*side*len*.52-q[2]*2;x.globalAlpha=.48*fade;x.strokeStyle='#66ecff';x.shadowColor='#7b5cff';x.shadowBlur=4;x.lineWidth=1.1;x.beginPath();x.moveTo(sx,sy);x.lineTo(mx,my);x.lineTo(ex,ey);x.stroke();x.globalAlpha=.55*fade;x.strokeStyle='#fff36a';x.lineWidth=.55;x.stroke()}
 x.restore();
 let head=bsLightningTracePoint(b,p,count-1,count,0);x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.9*fade;x.fillStyle='#fffde8';x.shadowColor='#5ff5ff';x.shadowBlur=8;x.beginPath();x.arc(head[0],head[1],2.2,0,Math.PI*2);x.fill();x.restore()
}
function bsFireUnique(w){
 if(BS_RING_WEAPONS.has(w.key))return bsShootBase0922(w);
 let t=bsWeaponTarget();if(!t)return;let base=Math.atan2(t.y-player.y,t.x-player.x),e=w.evolved?1:0,s=Math.max(1,w.shots),serial=bsWeaponPatternSerial++;
 switch(w.key){
  // Compact guided energy beads. BYTESTORM adds exactly one real impact ricochet.
  case 'wand':{let n=Math.min(4,s),side=(serial&1?1:-1);for(let i=0;i<n;i++){let off=(i-(n-1)/2)*7,a=base+side*(.26+.045*i),phase=((serial*3+i)%10)/60,retarget=.35+((serial*5+i*7)%12)/20,b=bsPatternBullet(w,t,a,{ox:-Math.sin(base)*off,oy:Math.cos(base)*off,speed:.58,life:2.75,wandGuide:true,guidePhase:phase,retargetPhase:retarget,launchTurn:-side*.92,launchCurveTime:.38,r:2.35,trail:0});if(b&&e){b.bsImpactBounce='wand';b.bsImpactBounceLeft=1;b.bsImpactSeen=0}}break}
  // Heavy alternating crescent sweeps.
  case 'axe':{let n=Math.min(4,1+Math.ceil(s/2)+e),dir=serial&1?1:-1;for(let i=0;i<n;i++)bsPatternBullet(w,t,base+dir*(.62+i*.10),{type:'axe',speed:.86,life:1.9,turn:-dir*(.72+i*.05),damage:1.18,r:5.5,trail:1,trailCol:C.orange});break}
  // True satellite weapon: staggered nested orbital disks.
  case 'orb':{let n=Math.min(8,s+1+e*2);for(let i=0;i<n;i++)bsOrbitBullet(w,i,n,{radius:25+(i&1?14:0)+e*5,speed:(i&1?-1:1)*(7.5+e*1.6),life:5.8,r:5.5});break}
  // Corkscrewing accelerating fireballs.
  case 'fireball':{let n=Math.min(4,s+e);for(let i=0;i<n;i++){let side=i&1?1:-1;bsPatternBullet(w,t,base+side*.11,{speed:.88,life:1.55,wave:side*(.72+e*.12),waveFreq:8.2,accel:.28,damage:1.08,r:4.2,trail:1,trailCol:C.orange})}break}
  // Parallel piercing ice rails: lane offsets, no fan.
  case 'ice':{let n=bsReviewCount212(w),gap=7;for(let i=0;i<n;i++){let off=(i-(n-1)/2)*gap;bsPatternBullet(w,t,base,{ox:-Math.sin(base)*off,oy:Math.cos(base)*off,speed:1.38,life:1.3,r:2.4,pierce:player.pierce+3+e*2,damage:.88,trail:1,trailCol:C.cyan})}break}
  // Electrical zig-zag bolts switch steering direction repeatedly.
  case 'spark':{let n=Math.min(5,2+s+e);for(let i=0;i<n;i++)bsPatternBullet(w,t,base+(i-(n-1)/2)*.08,{speed:1.18,life:1.08,zigzag:(i&1?1:-1)*(2.2+e*.35),zigPeriod:.085+(i%2)*.02,home:.12,damage:.92,trail:1,trailCol:C.yellow});break}
  // Machine-gun burst: shots are time-separated down one barrel, not spatially fanned.
  case 'needle':{let n=Math.min(8,3+s+e*2);for(let i=0;i<n;i++)bsQueue('needle',i*.035,{key:w.key,target:t,base,index:i});break}
  // Pinwheel: fires in all directions while the wheel orientation advances each volley.
  case 'shuriken':{let n=Math.min(10,5+s+e*2),phase=serial*.41;for(let i=0;i<n;i++)bsPatternBullet(w,t,phase+i*Math.PI*2/n,{speed:.98,life:1.62,turn:(serial&1?1:-1)*.38,freeTarget:true,damage:.9,trail:1,trailCol:C.green});break}
  // Expanding nova: radial launch starts slow then accelerates outward.
  case 'holy':{let n=8+s+(e?4:0);bsRadial(w,t,n,serial*.17,{speed:.34,life:1.9,freeTarget:true,pierce:player.pierce+2,accel:1.15,damage:.82,trail:1,trailCol:C.cyan});break}
  // Bomb Satchel already owns randomized independent lob vectors + fake ballistic arc.
  case 'bomb':return bsShootBase0922(w);
  // Hitscan illusion: a very short-lived segmented line appears in one frame-scale burst.
  case 'laser':{let segments=Math.min(bsProjectileCap(),10+(e?4:0)),spacing=11*player.radius,damage=(.42/(Math.max(1,s*.45)));for(let i=1;i<=segments;i++)bsQueue('laser',i*.001,{key:w.key,target:t,base,dist:i*spacing,damage});break}
  // One code-drawn arcing channel travels first, then forks once and decays.
  // Base = two branches; THUNDER JUDGMENT = three branches maximum.
  case 'fork':{let curve=(serial&1)?1:-1;bsPatternBullet(w,t,base+curve*.035,{speed:1.04,life:1.20,splitCount:e?3:2,pierce:99,r:3.2,damage:.62,skipArt:true,lightning:true,lightningBranch:0,lightningPathMax:28,lightningScorch:true,lightningSplitDistance:62,turn:curve*.16,wave:curve*.62,waveFreq:4.4,col:C.yellow});break}
  // Wide dangerous saw halo, alternating rotation direction between volleys.
  case 'saw':{let n=Math.min(7,s+2+e),dir=serial&1?-1:1;for(let i=0;i<n;i++)bsOrbitBullet(w,i,n,{radius:48+e*8,speed:dir*(5.4+e*1.2),r:6.2,life:6.2,damage:1.12});break}
  // Tight defensive drones: damaging orbit + actual interception of enemy projectiles.
  case 'shield':{let n=Math.min(6,2+s+e);for(let i=0;i<n;i++)bsOrbitBullet(w,i,n,{radius:21+e*4,speed:3.4+e*.8,r:7,life:7.2,damage:.72,shield:true});break}
  // Player-anchored pendulum maces sweep an arc in front instead of flying away.
  case 'mace':{let n=Math.min(4,1+Math.ceil(s/2)+e);for(let i=0;i<n;i++)bsPatternBullet(w,t,base,{speed:0,life:2.25,type:'axe',r:6.2,damage:1.22,tether:34+i*9,tetherBase:base,tetherAmp:.85,tetherFreq:3.1+i*.22,tetherPhase:i*Math.PI*.7,freeTarget:true,trail:1,trailCol:C.pink});break}
  // Comets originate above/behind the target and dive into the battlefield.
  case 'comet':{let n=Math.min(4,1+s+e);for(let i=0;i<n;i++){let tx=t.x+(i-(n-1)/2)*28,ty=t.y-115-i*18,a=Math.atan2(t.y-ty,t.x-tx);bsPatternBullet(w,t,a,{x:tx,y:ty,speed:1.06,life:1.8,accel:.22,r:5.3,damage:1.16,freeTarget:true,trail:1,trailCol:C.white})}break}
  // Glob lob brakes into a lingering re-hitting acid puddle.
  case 'slime':{let n=Math.min(4,1+Math.ceil(s/2)+e);for(let i=0;i<n;i++)bsPatternBullet(w,t,base+(i-(n-1)/2)*.16,{speed:.82,life:2.45,r:4.2,brakeAt:.48+i*.05,puddle:true,grow:8,maxR:10+e*2,damage:.62,trail:1,trailCol:C.green});break}
  // Bone Toss uses three discrete fixed-angle ricochets instead of smooth zig-zag steering.
  // Start 30 degrees off the aim line, then reflect across it with exact 60 degree turns:
  // +30 -> -30 -> +30 -> -30 (or the mirrored sequence for the opposite side).
  case 'bone':{let n=Math.min(4,1+Math.ceil(s/2)+e),half=Math.PI/6,bounce=Math.PI/3;for(let i=0;i<n;i++){let side=((serial+i)&1)?1:-1,spread=(i-(n-1)/2)*.055;bsPatternBullet(w,t,base+side*half+spread,{type:'axe',speed:1.02,life:1.7,bounces:3,bouncePeriod:.34,bounceAngle:bounce,bounceDir:-side,damage:1.08,trail:1,trailCol:C.white})}break}
  // Wide outbound side-casts physically reverse and return to the player.
  case 'boomer':{let n=Math.min(5,1+s+e),dir=serial&1?1:-1;for(let i=0;i<n;i++)bsPatternBullet(w,t,base+dir*(.30+i*.12),{type:'axe',speed:1.08,life:2.2,turn:-dir*.22,returnAt:.68+i*.035,freeTarget:true,r:5.2,damage:1.06,trail:1,trailCol:C.yellow});break}
  // Drill is a tiny number of dead-straight accelerating high-pierce penetrators.
  case 'drill':{let n=Math.min(3,1+Math.floor((s-1)/2)+e);for(let i=0;i<n;i++){let off=(i-(n-1)/2)*6;bsPatternBullet(w,t,base,{ox:-Math.sin(base)*off,oy:Math.cos(base)*off,speed:.72,life:1.85,pierce:player.pierce+7+e*4,r:3.8,accel:.85,damage:1.2,trail:1,trailCol:C.orange})}break}
  // Falling Star attacks the target area from the sky instead of firing from the player.
  case 'star':{let n=Math.min(6,2+s+e*2);for(let i=0;i<n;i++){let tx=t.x+((i*53+serial*29)%110)-55,ty=t.y-100-((i*31)%55),a=Math.atan2((t.y+((i*17)%36)-18)-ty,(t.x+((i*23)%42)-21)-tx);bsPatternBullet(w,t,a,{x:tx,y:ty,speed:1.18,life:1.35,r:5.1,damage:.92,freeTarget:true,trail:1,trailCol:C.yellow})}break}
  // Buoyant growing bubbles drift, then pop into small radial droplets.
  case 'bubble':{let n=Math.min(5,2+s+e);for(let i=0;i<n;i++)bsPatternBullet(w,t,base+(i-(n-1)/2)*.24,{speed:.62,life:1.75,r:2.8,wave:(i&1?.34:-.34),waveFreq:3.7,grow:4.5,maxR:7.5+e,splitAt:.92,splitCount:e?6:4,splitSpread:Math.PI*2,splitDamage:.34,damage:.72,trail:1,trailCol:C.blue});break}
  // Fang aggressively homes out, then recalls to the player like a blood-seeking familiar.
  case 'tooth':{let n=Math.min(3,1+Math.floor((s-1)/2)+e);for(let i=0;i<n;i++)bsPatternBullet(w,t,base+(i-(n-1)/2)*.12,{speed:1.18,life:1.95,home:1.8+e*.55,returnAt:.78+i*.06,pierce:player.pierce+1+e,damage:1.04,trail:1,trailCol:C.red});break}
  // Rotating cardinal cross; orientation advances each volley and ignores nearest-target fan logic.
  case 'cross':{let arms=e?8:4,phase=serial*.29;for(let i=0;i<arms;i++)bsPatternBullet(w,t,phase+i*Math.PI*2/arms,{speed:1.04,life:1.55,freeTarget:true,pierce:player.pierce+2,turn:(serial&1?1:-1)*.12,damage:1.0,trail:1,trailCol:C.white});break}
  // Pixel Cannon is deliberately one giant shell. Levels improve cadence/damage, not fan width.
  case 'cannon':{let n=e?2:1;for(let i=0;i<n;i++)bsPatternBullet(w,t,base+(i-(n-1)/2)*.045,{speed:.88,life:1.85,r:7.2,damage:1.35,trail:1,trailCol:C.orange});shake=Math.max(shake,1.8);break}
  // Bass Blaster emits sequential concentric beats with alternating propagation speed.
  case 'boombox':{let beats=3+(e?1:0),count=Math.min(bsProjectileCap(),6+s);for(let q=0;q<beats;q++)bsQueue('bass',q*.11,{key:w.key,target:t,count,phase:serial*.13+q*.21,speed:.52+q*.16,damage:.34});break}
  // Mirror weapon fires from opposite sides of the player; pairs cross through the same target point.
  case 'mirror':{let pairs=Math.min(4,1+Math.ceil(s/2)+e),side=22+e*5;for(let i=0;i<pairs;i++){let spread=(i-(pairs-1)/2)*8;for(const sign of [-1,1]){let ox=-Math.sin(base)*(side*sign)+Math.cos(base)*spread,oy=Math.cos(base)*(side*sign)+Math.sin(base)*spread,a=Math.atan2(t.y-(player.y+oy),t.x-(player.x+ox));bsPatternBullet(w,t,a,{ox,oy,speed:1.02,life:1.55,home:.18,damage:.72,mirror:true,trail:1,trailCol:C.cyan})}}break}
  // Phoenix feathers draw two wing arcs: they launch outward then curl back toward the victim.
  case 'phoenix':{let perWing=Math.min(4,2+Math.floor(s/2)+e);for(const sign of [-1,1])for(let i=0;i<perWing;i++)bsPatternBullet(w,t,base+sign*(.38+i*.14),{speed:.94+i*.04,life:1.55,turn:-sign*(.62+i*.08),home:.16,damage:.72,trail:1,trailCol:C.red});break}
  // Rainbow Ray is a continuously sweeping segmented beam, not a pink fan.
  case 'rainbow':{let sweep=Math.sin(time*2.35)*.52,a=base+sweep,segments=Math.min(bsProjectileCap(),12+(e?4:0)),spacing=10*player.radius,cols=['#ff4fd8','#ff7b54','#ffe85b','#70ff76','#5be7ff','#8875ff'];for(let i=1;i<=segments;i++)bsQueue('rainbow',i*.001,{key:w.key,target:t,base:a,dist:i*spacing,damage:.34,col:cols[(i+serial)%cols.length]});break}
  default:return bsShootBase0922(w)
 }
 weaponBlip(w)
}
shoot=bsFireUnique;

// Byte Wand guidance deliberately separates expensive target acquisition from cheap steering.
// Desired intercept is refreshed ~6 Hz, target selection ~0.9 Hz, and each projectile's
// checks are staggered. Actual heading rotates every frame in radians/sec, so reacquisition
// never snaps the bolt.
const BS_WAND_GUIDE_INTERVAL=1/6,BS_WAND_RETARGET_INTERVAL=1.1;
const bsWandDiagnostics={guidanceCalls:0,acquisitions:0,candidates:0,emptyAcquisitions:0,acquisitionWallMs:0};
function bsWandNearestTarget(b){
 const started=performance.now();bsWandDiagnostics.acquisitions++;
 let cur=b.bsHomeTarget,curAlive=!!(cur?.hp>0),dx=curAlive?cur.x-b.x:0,dy=curAlive?cur.y-b.y:0,curD=curAlive?dx*dx+dy*dy:Infinity,best=curAlive?cur:null,bestD=curD;
 const nearby=bsWeaponCandidates245(b.x,b.y,520);
 bsWandDiagnostics.candidates+=nearby.length;
 for(const e of nearby){if(!(e?.hp>0))continue;let dx=e.x-b.x,dy=e.y-b.y,d=dx*dx+dy*dy;if(d<bestD){best=e;bestD=d}}
 if(!best)bsWandDiagnostics.emptyAcquisitions++;
 bsWandDiagnostics.acquisitionWallMs+=performance.now()-started;
 if(!curAlive)return best;
 // Squared-distance equivalent of the original 25% closer hysteresis.
 return best!==cur&&bestD<curD*.5625?best:cur
}
function bsWandGuidance(b,dt,vx,vy,speed){
 bsWandDiagnostics.guidanceCalls++;
 b.bsGuideTick-=dt;b.bsRetargetTick-=dt;
 // A newly dead target is replaced immediately. Once cleared, an empty search
 // retries at 6 Hz, not every frame; reset the timer instead of accruing debt.
 if(b.bsRetargetTick<=0||(b.bsHomeTarget&&!(b.bsHomeTarget.hp>0))){b.bsHomeTarget=bsWandNearestTarget(b);let t=b.bsHomeTarget;b.bsRetargetTick=t?BS_WAND_RETARGET_INTERVAL:BS_WAND_GUIDE_INTERVAL;if(t){b.bsTargetSampleX=t.x;b.bsTargetSampleY=t.y}}
 if(b.bsGuideTick<=0){let elapsed=BS_WAND_GUIDE_INTERVAL-b.bsGuideTick;b.bsGuideTick+=BS_WAND_GUIDE_INTERVAL;let t=b.bsHomeTarget;if(t?.hp>0){let tvx=(t.x-(b.bsTargetSampleX??t.x))/Math.max(.05,elapsed),tvy=(t.y-(b.bsTargetSampleY??t.y))/Math.max(.05,elapsed);b.bsTargetSampleX=t.x;b.bsTargetSampleY=t.y;let d=Math.hypot(t.x-b.x,t.y-b.y),lead=Math.min(.34,Math.max(.06,d/Math.max(1,speed)*.22)),ax=t.x+tvx*lead,ay=t.y+tvy*lead;b.bsDesiredAngle=Math.atan2(ay-b.y,ax-b.x)}}
 let cur=Math.atan2(vy,vx),want=Number.isFinite(b.bsDesiredAngle)?b.bsDesiredAngle:cur,diff=Math.atan2(Math.sin(want-cur),Math.cos(want-cur)),t=b.bsHomeTarget,d=t?.hp>0?Math.hypot(t.x-b.x,t.y-b.y):999,near=Math.max(0,Math.min(1,(105-d)/75)),turnRate=3.15+(7.4-3.15)*near,maxTurn=turnRate*dt,delta=Math.max(-maxTurn,Math.min(maxTurn,diff));
 let launch=0;if(b.bsLaunchCurveTime>0&&b.bsAge<b.bsLaunchCurveTime)launch=b.bsLaunchTurn*(1-b.bsAge/b.bsLaunchCurveTime)*dt;let a=delta+launch,cs=Math.cos(a),sn=Math.sin(a);b.vx=vx*cs-vy*sn;b.vy=vx*sn+vy*cs;return true
}

// Custom motion pass. Core collision/damage/pooling remains authoritative.
const bsUpdateWeaponPatternBase=update;
update=(dt)=>{
 if(scene!=='play'&&bsWeaponPatternQueue.length)bsWeaponPatternQueue.length=0;
 if(scene==='play'){
  bsQueueTick(dt);
  // Shield interception predicts the enemy shot's next position, avoiding a new collision system.
  for(const b of bullets)if(b?.bsShield&&b.life>0)for(const s of enemyShots){if(!(s?.life>0))continue;let nx=s.x+(s.vx||0)*dt,ny=s.y+(s.vy||0)*dt,dx=nx-b.x,dy=ny-b.y,rr=(b.r||5)+(s.r||3)+2;if(dx*dx+dy*dy<=rr*rr){s.life=0;bsPushParticle(b.x,b.y,0,0,.18,C.cyan)}}
  for(const b of bullets){
   if(!b||b.type==='orb'||!(b.life>0))continue;b.bsAge=(b.bsAge||0)+dt;
   if(b.bsTether){let a=b.bsTetherBase+Math.sin(time*b.bsTetherFreq+b.bsTetherPhase)*b.bsTetherAmp;b.x=player.x+Math.cos(a)*b.bsTether;b.y=player.y+Math.sin(a)*b.bsTether;b.vx=0;b.vy=0;b.angle=a+Math.PI/2;continue}
   if(b.bsGrow&&(!b.bsMaxR||b.r<b.bsMaxR))b.r=Math.min(b.bsMaxR||99,b.r+b.bsGrow*dt);
   if(b.bsBrakeAt&&b.bsAge>=b.bsBrakeAt){let f=Math.pow(.035,dt);b.vx=(b.vx||0)*f;b.vy=(b.vy||0)*f;if(Math.hypot(b.vx,b.vy)<8){b.vx=0;b.vy=0}if(b.bsPuddle){b.bsTick-=dt;if(b.bsTick<=0){b.bsTick=.32;if(Array.isArray(b.hits))b.hits.length=0}}}
   let motion179=bsProjectileMotion179(b),vx=b.vx||0,vy=b.vy||0,speed=motion179.speed;if(!(speed>0))continue;
   if(b.bsBounceLeft>0&&b.bsBouncePeriod>0&&b.bsBounceAngle){b.bsBounceClock-=dt;while(b.bsBounceLeft>0&&b.bsBounceClock<=0){let a=b.bsBounceAngle*b.bsBounceDir,cs=Math.cos(a),sn=Math.sin(a),ovx=b.vx,ovy=b.vy;b.vx=ovx*cs-ovy*sn;b.vy=ovx*sn+ovy*cs;b.bsBounceDir*=-1;b.bsBounceLeft--;b.bsBounceClock+=b.bsBouncePeriod;b.angle=Math.atan2(b.vy,b.vx)}vx=b.vx||0;vy=b.vy||0;speed=Math.hypot(vx,vy)}
   if(b.bsZigzag){b.bsZigClock-=dt;if(b.bsZigClock<=0){b.bsZigClock+=b.bsZigPeriod;b.bsZigzag=-b.bsZigzag}b.bsTurn=b.bsZigzag}
   let turn=(b.bsTurn||0)+(b.bsWave?Math.sin(b.bsAge*(b.bsWaveFreq||7))*b.bsWave:0);
   if(b.bsWandGuide){bsWandGuidance(b,dt,vx,vy,speed);vx=b.vx||0;vy=b.vy||0;turn=0}
   else if(b.bsHome&&b.bsHomeTarget?.hp>0){let t=b.bsHomeTarget,want=Math.atan2(t.y-b.y,t.x-b.x),cur=Math.atan2(vy,vx),diff=Math.atan2(Math.sin(want-cur),Math.cos(want-cur)),max=b.bsHome*dt;turn+=Math.max(-max,Math.min(max,diff))/Math.max(dt,.001)}
   if(turn){let a=turn*dt,cs=Math.cos(a),sn=Math.sin(a);b.vx=vx*cs-vy*sn;b.vy=vx*sn+vy*cs}
   if(b.bsAccel){let f=Math.max(.2,1+b.bsAccel*dt);b.vx*=f;b.vy*=f}
   if(b.bsLightning){bsLightningRememberPoint(b);let step=Math.hypot(b.vx||0,b.vy||0)*dt;b.bsLightningTravel=(b.bsLightningTravel||0)+step;let nx=b.x+(b.vx||0)*dt,ny=b.y+(b.vy||0)*dt;bsLightningDamageSegment(b,b.x,b.y,nx,ny)}
   let splitReady=(b.bsSplitAt&&b.bsAge>=b.bsSplitAt)||(b.bsLightning&&b.bsLightningSplitDistance>0&&b.bsLightningTravel>=b.bsLightningSplitDistance);
   if(!b.bsSplitDone&&splitReady){b.bsSplitDone=true;if(!bsLightningSplit(b)){let count=b.bsSplitCount||3,cur=Math.atan2(b.vy,b.vx),full=b.bsSplitSpread>=Math.PI*1.9;for(let i=0;i<count;i++){let a=full?i*Math.PI*2/count:(cur+(i-(count-1)/2)*b.bsSplitSpread/(Math.max(1,count-1)));let w=weapons[b.asset];if(w)bsPatternBullet(w,null,a,{x:b.x,y:b.y,speed:.72,life:.72,r:Math.max(1.8,(b.r||3)*.58),damage:b.bsSplitDamage||.5,freeTarget:true,pierce:0,trail:1,trailCol:b.col})}if(b.asset==='bubble')b.life=0}}
   if(b.bsReturnAt&&!b.bsReturned&&b.bsAge>=b.bsReturnAt){b.bsReturned=true;b.bsHome=0;let a=Math.atan2(player.y-b.y,player.x-b.x),sp=Math.max(70,Math.hypot(b.vx,b.vy));b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;b.targetBoss=null;b.angle=a}
   else b.angle=(Object.is(motion179.vx,b.vx)&&Object.is(motion179.vy,b.vy)?motion179:bsProjectileMotion179(b)).angle
  }
 }
 bsUpdateWeaponPatternBase(dt)
};

// Cheap art pass: only weapons that request trails/rays draw extra procedural pixels.
const bsDrawWeaponPatternBase=drawShot;
drawShot=(b)=>{
 if(b?.bsLightning&&b.life>0){bsDrawLightningFork(b);return}
 if(b?.bsTrail&&b.life>0){let motion=bsProjectileMotion179(b),a=motion.angle,len=b.bsRay?10:Math.min(10,3+motion.speed*.035);x.save();x.globalAlpha=b.bsRay?.72:.28;x.strokeStyle=b.bsTrailCol||b.col||C.white;x.lineWidth=b.bsRay?2:1;x.beginPath();x.moveTo(b.x-Math.cos(a)*len,b.y-Math.sin(a)*len);x.lineTo(b.x,b.y);x.stroke();x.restore()}
 if(b?.bsRay){let ra=b.bsRayAngle||0;x.save();x.translate(b.x,b.y);x.rotate(ra);x.globalCompositeOperation='lighter';x.globalAlpha=.9;x.fillStyle=b.col||C.white;x.shadowColor=b.col||C.white;x.shadowBlur=5;x.fillRect(-7,-1.5,14,3);x.globalAlpha=.85;x.fillStyle=C.white;x.fillRect(-5,-.5,10,1);x.restore();if(b.bsSkipArt)return}
 bsDrawWeaponPatternBase(b)
};

function bsApplyPixelSmoothing(){
 let on=!!saved?.pixelSmooth;c.style.imageRendering=on?'auto':'pixelated';
 const present=document.querySelector('#webgl-present');if(present)present.style.imageRendering=on?'auto':'pixelated';
}
function bsSharpenScale(){let v=+saved?.pixelSharpenScale;return v===2||v===3||v===4||v===8?v:0}
function bsCycleSharpen(dir=1){
 const vals=typeof bsMobileEffectsDisabled==='function'&&bsMobileEffectsDisabled()?[0,2,3,4]:typeof bsGpu!=='undefined'&&bsGpu.maxRenderScale>=8?[0,2,3,4,8]:[0,2,3,4],cur=vals.indexOf(bsSharpenScale()),next=vals[(cur+(dir<0?-1:1)+vals.length)%vals.length];
 saved.pixelSharpenScale=next;save();uiBlip()
}
function bsSwarmScaleMode(){let v=+saved?.pixelSwarmScale;return v===1||v===2?v:0}
function bsCycleSwarmScale(dir=1){
 const vals=[0,1,2],cur=vals.indexOf(bsSwarmScaleMode()),next=vals[(cur+(dir<0?-1:1)+vals.length)%vals.length];
 saved.pixelSwarmScale=next;save();uiBlip()
}
bsApplyPixelSmoothing();
bsRequire(typeof settingsRows==='function','Settings row provider is missing','ui');{
 const base=settingsRows;settingsRows=()=>{
  const rows=base();
  const smoothRow={label:'PIXEL SMOOTHING',type:'toggle',value:()=>saved.pixelSmooth?'ON':'OFF',confirm(){saved.pixelSmooth=!saved.pixelSmooth;save();bsApplyPixelSmoothing();uiBlip()}};
  const sharpenRow={label:'RENDER SCALE',type:'cycle',value:()=>bsSharpenScale()===8?'8X / 4K (HIGH)':`${bsSharpenScale()||1}X`,adjust(dir=1){bsCycleSharpen(dir)},confirm(){bsCycleSharpen(1)}};
  const swarmScaleRow={label:'SWARM SCALE',type:'cycle',value:()=>['OFF','STRICT','SMART'][bsSwarmScaleMode()],adjust(dir=1){bsCycleSwarmScale(dir)},confirm(){bsCycleSwarmScale(1)}};
  let i=rows.findIndex(r=>r?.label==='RENDERER');if(i<0)i=rows.findIndex(r=>r?.label==='FULLSCREEN');if(i<0)i=rows.length;
  rows.splice(i,0,smoothRow,sharpenRow,swarmScaleRow);return rows
 }
}

// ============================================================================
// MERGED FROM: src/modules/36-player-status-hazards.js
// ============================================================================

'use strict';
// v0.9.20 PLAYER STATUS + HAZARD PASS
// Rare elite/boss modifiers and weather hazards share one bounded status system.
// The expensive-looking bits are presentation tricks: no per-hailstone collision, no
// full-screen CPU image filters, and SYSTEM GLITCH is a single WebGL uniform.

const BS_PLAYER_STATUS_DEFS=Object.freeze({
 poison:{label:'POISON',col:'#a96fe8',duration:5.2},
 confuse:{label:'CONFUSION',col:'#ff70d5',duration:3.2},
 stun:{label:'STUN',col:'#ffe66d',duration:2},
 shock:{label:'SHOCK',col:'#ffe66d',duration:3.8},
 burn:{label:'BURN',col:'#ff8b46',duration:3.5},
 chill:{label:'CHILL',col:'#74ddff',duration:4.8},
 corrupt:{label:'CORRUPTION',col:'#d778ff',duration:4.0}
});
let bsPlayerStatuses=Object.create(null),bsStatusSourceSeq=1,bsStatusProcCooldown=new Map(),bsGlitchTriggered=new Set();
let bsSystemGlitchFx=0,bsSystemGlitchFreeze=0,bsHailIntensity=0,bsHailRollT=2.5,bsHailTelegraph=null,bsHailImpactFx=0;

function bsClearPlayerStatuses(){bsPlayerStatuses=Object.create(null);bsStatusProcCooldown.clear();bsGlitchTriggered.clear();bsSystemGlitchFx=0;bsSystemGlitchFreeze=0;bsHailIntensity=0;bsHailRollT=2.5;bsHailTelegraph=null;bsHailImpactFx=0}
function bsSystemGlitchAmount(){return bsClamp(Math.max(bsSystemGlitchFx,bsStatusActive('corrupt')?.08*Math.min(1,bsPlayerStatuses.corrupt.t):0),0,1)}
function bsStatusActive(key){return (bsPlayerStatuses[key]?.t||0)>0}
function bsPlayerStatusSpeedMult(){if(bsStatusActive('stun'))return 0;let m=1;if(bsStatusActive('chill'))m*=.68;if(bsStatusActive('corrupt'))m*=.92;return m}
function bsPlayerStatusInput(dx,dy){
 if(!bsStatusActive('confuse'))return{x:dx,y:dy};
 // Predictable, not random: one fixed quarter-turn for each confusion application.
 let dir=bsPlayerStatuses.confuse.dir||1;return{x:-dy*dir,y:dx*dir}
}
function bsPlayerCanFire(){
 let t=time||0;if(bsStatusActive('stun'))return false;if(bsStatusActive('shock')&&(t*6.5%1)<=.22)return false;
 // Corruption adds only a tiny deterministic dropout, while Shock is deliberately stronger.
 if(bsStatusActive('corrupt')&&(t*4.1%1)<=.08)return false;return true
}
function bsStatusApply(key,strength=1,duration=0){
 let def=BS_PLAYER_STATUS_DEFS[key];if(!def||scene!=='play')return false;
 let prev=bsPlayerStatuses[key],d=duration||def.duration;
 bsPlayerStatuses[key]={t:Math.max(prev?.t||0,d),strength:Math.max(prev?.strength||0,strength),tick:Math.min(prev?.tick??.35,.35),dir:key==='confuse'?(prev?.dir||((Math.random()<.5)?-1:1)):0};
 bsPushText(player.x,player.y-24,.85,def.label,def.col);beep(key==='shock'?1180:key==='burn'?210:key==='chill'?720:key==='poison'?340:520,.08,'square',.065);return true
}
function bsStatusSourcePayload(src){
 if(!src)return null;return{bsSourceId:src.bsSourceId||0,bsPlayerStatusKeys:src.bsPlayerStatusKeys||null,bsSystemGlitch:!!src.bsSystemGlitch,bsBossSource:!!src.boss}
}
function bsAnnotateEnemyShot(s,e){let p=bsStatusSourcePayload(e);if(!p||!s)return s;s.bsSourceId=p.bsSourceId;s.bsPlayerStatusKeys=p.bsPlayerStatusKeys;s.bsSystemGlitch=p.bsSystemGlitch;s.bsBossSource=p.bsBossSource;return s}
function bsApplySourceStatus(src){
 if(!src||scene!=='play')return;let id=src.bsSourceId||0,now=time||0;
 if(src.bsSystemGlitch&&id&&!bsGlitchTriggered.has(id)){
  bsGlitchTriggered.add(id);bsSystemGlitchFx=1;bsSystemGlitchFreeze=0;bsStatusApply('stun',1,2);shake=Math.max(shake,5);bossCall('SYSTEM GLITCH',2.0,C.pink);bsStatusApply('corrupt',1,4.5);bsPlaySfx('systemGlitch',.92,0)
 }
 let keys=src.bsPlayerStatusKeys;if(!keys?.length)return;let next=bsStatusProcCooldown.get(id)||0;if(now<next)return;
 // A tagged source applies at most one of its thematic rare statuses per proc window.
 let key=keys[Math.floor(Math.random()*keys.length)];if(bsStatusApply(key,1))bsStatusProcCooldown.set(id,now+8)
}

function bsThematicStatusKeys(e){
 // Each applicable category rolls at 1%. Pools stay thematic instead of every elite doing everything.
 let pool=e?.boss?['poison','confuse','shock','burn','chill','corrupt']:
  e?.type==='storeElite'?['poison','confuse','corrupt']:
  e?.type==='knifeElite'?['poison','burn','shock']:
  e?.type==='bikeElite'||e?.type==='scooterElite'?['shock','chill','confuse']:
  ['poison','burn','chill','confuse'];
 let out=[];for(const key of pool)if(Math.random()<.01)out.push(key);return out
}
function bsClearStatusSource(e){if(!e)return e;e.bsSourceId=0;e.bsStatusTagged=false;e.bsPlayerStatusKeys=null;e.bsSystemGlitch=false;return e}
function bsSystemGlitchSpawnChance(e){
 let base=e?.boss?.20:.05,mult=typeof adaptiveGlitchMult==='function'?adaptiveGlitchMult():1;return bsClamp(base*mult,0,.40)
}
function bsTagStatusSource(e){
 if(!e)return e;e.bsSourceId=bsStatusSourceSeq++;e.bsStatusTagged=true;e.bsPlayerStatusKeys=bsThematicStatusKeys(e);e.bsSystemGlitch=Math.random()<bsSystemGlitchSpawnChance(e);return e
}
function bsTagNewestEnemy(){let e=enemies[enemies.length-1];if(e&&(e.elite||e.boss))bsTagStatusSource(e);return e}

// Wrap every elite/boss creation path once. Minute elites flow through enemy(true).
const _bsEnemyStatus=enemy;enemy=(...a)=>{let n=enemies.length,r=_bsEnemyStatus(...a),e=enemies[enemies.length-1];if(enemies.length>n){bsClearStatusSource(e);if(e?.elite)bsTagStatusSource(e)}return r};
const _bsStoreEliteStatus=storeElite;storeElite=(...a)=>{let n=enemies.length,r=_bsStoreEliteStatus(...a);if(enemies.length>n)bsTagNewestEnemy();return r};
const _bsKnifeEliteStatus=knifeElite;knifeElite=(...a)=>{let n=enemies.length,r=_bsKnifeEliteStatus(...a);if(enemies.length>n)bsTagNewestEnemy();return r};
const _bsBikeEliteStatus=bikeElite;bikeElite=(...a)=>{let n=enemies.length,r=_bsBikeEliteStatus(...a);if(enemies.length>n)bsTagNewestEnemy();return r};
const _bsScooterEliteStatus=scooterElite;scooterElite=(...a)=>{let n=enemies.length,r=_bsScooterEliteStatus(...a);if(enemies.length>n)bsTagNewestEnemy();return r};
const _bsBossStatus=boss;boss=(...a)=>{let n=enemies.length,r=_bsBossStatus(...a);if(enemies.length>n)bsTagNewestEnemy();return r};
const _bsStartStatus=start;start=(...a)=>{bsClearPlayerStatuses();return _bsStartStatus(...a)};

// Source-aware hurt wrapper. Base damage/invulnerability semantics remain untouched.
const _bsHurtStatus=hurt;hurt=(n,src=null)=>{let before=player?.hp??0;_bsHurtStatus(n);if(player&&player.hp<before&&src)bsApplySourceStatus(src)};

function bsTickPlayerStatuses(dt){
 for(const [key,s] of Object.entries(bsPlayerStatuses)){
  s.t=Math.max(0,s.t-dt);s.tick-=dt;
  if((key==='poison'||key==='burn')&&s.t>0&&s.tick<=0){s.tick=key==='burn'?.58:.82;let dmg=(key==='burn'?2.4:1.45)*s.strength;bsHurtWithContext217(_bsHurtStatus,dmg,{type:'status',bsOrigin217:s.origin217,damageLabel217:key.toUpperCase()+' DAMAGE OVER TIME'})}
  if(s.t<=0)delete bsPlayerStatuses[key]
 }
 bsSystemGlitchFx=Math.max(0,bsSystemGlitchFx-dt);bsHailImpactFx=Math.max(0,bsHailImpactFx-dt*2.8)
}
function bsTickHail(dt){
 if(!bsPcgElementsEnabled193())return;
 let hail=scene==='play'&&bsWeatherStateAt(time||0)?.weather==='hail';
 bsHailIntensity=bsClamp(bsHailIntensity+(hail?dt*.75:-dt*.52),0,1);
 if(!hail||bsHailIntensity<.62){bsHailRollT=Math.max(.4,bsHailRollT-dt*.25);if(bsHailTelegraph){bsHailTelegraph=null}return}
 if(bsHailTelegraph){bsHailTelegraph.t-=dt;if(bsHailTelegraph.t<=0){let h=bsHailTelegraph;bsHailTelegraph=null;bsHailImpactFx=1;bsReviewBurst212(h.x,h.y,'#d8f6ff',16,.4);if(Math.hypot(player.x-h.x,player.y-h.y)<18){bsHurtWithContext217(_bsHurtStatus,4+Math.random()*4,{type:'weather',damageLabel217:'HAIL STRIKE'});bsPushText(player.x,player.y-19,.65,'HAIL!', '#d8f6ff')}shake=Math.max(shake,1.5)}return}
 bsHailRollT-=dt;if(bsHailRollT<=0){bsHailRollT=2.4+Math.random()*2.4;if(Math.random()<.22){let a=Math.random()*Math.PI*2,r=Math.random()*14;bsHailTelegraph={x:player.x+Math.cos(a)*r,y:player.y+Math.sin(a)*r,t:.48}}}
}
const _bsUpdateStatus=update;update=(dt)=>{if(scene==='play'){bsTickPlayerStatuses(dt);bsTickHail(dt)}return _bsUpdateStatus(dt)};

function bsDrawHailLayer(t){
 let k=bsHailIntensity;if(k<=.01)return;x.save();x.globalAlpha=.20+.55*k;x.fillStyle='#e9fbff';
 for(let i=0,n=bsPerfCount(76,20);i<n;i++){let px=((i*41+t*(94+(i%5)*11))%(W+54))-27,py=((i*67+t*(156+(i%4)*16))%(H+42))-21,r=i%4===0?2:1;x.fillRect(Math.floor(px),Math.floor(py),r,r+1)}
 x.restore();
 if(bsHailTelegraph){let px=bsHailTelegraph.x-camX,py=bsHailTelegraph.y-camY,p=bsClamp(bsHailTelegraph.t/.48,0,1);x.save();x.globalAlpha=.35+.45*(1-p);x.strokeStyle='#e9fbff';bsDrawHailWarning213(px,py,p);x.restore()}
}
function bsDrawPlayerStatusHud(){
 if(scene!=='play')return;let entries=Object.entries(bsPlayerStatuses).filter(([,s])=>s.t>0);if(!entries.length)return;
 let y=54;x.save();bsLegacyTextPush();try{for(const [key,s] of entries){let d=BS_PLAYER_STATUS_DEFS[key];rect(8,y,62,9,C.ink);rect(9,y+1,60*bsClamp(s.t/d.duration,0,1),7,d.col);text(d.label,75,y+5,6,d.col);y+=11}}finally{bsLegacyTextPop()}x.restore()
}
const _bsDrawStatus=drawGame;drawGame=()=>{_bsDrawStatus();bsDrawPlayerStatusHud()};

// ============================================================================
// MERGED FROM: src/modules/37-stage-asset-streaming.js
// ============================================================================
// Stage-aware asset streaming. Keep the link click cheap; load the selected stage only when needed.

let bsAssetLoadBusy=false,bsAssetLoadSeq=0;
const bsBossAtlasFiles=['assets/boss-atlases/boss-atlas.png','assets/boss-atlases/boss-pack-2.png','assets/boss-atlases/boss-pack-3.png'];

function bsStageIndex(v=stage){let si=Number(v);bsRequire(Number.isInteger(si)&&si>=0&&si<20,`Invalid stage asset request: ${v}`,'asset-stream');return si}
function bsStageAtlasIndex(si){return Math.floor(bsStageIndex(si)/6)}
function bsStageTilePath(si){return `assets/stage-atlases/stage-atlas-${bsStageAtlasIndex(si)+1}.png`}
function bsBossAssetEntryForStage(si){
 si=bsStageIndex(si);if(si<2)return null;
 const bossId=si-2,sheet=Math.floor(bossId/6),img=[art.bosses,art.bosses2,art.bosses3][sheet],path=bsBossAtlasFiles[sheet];
 bsRequire(img&&path,`Boss atlas mapping missing for stage ${si+1}`,'asset-stream');
 return{img,path,onload:null}
}
function bsEntry(img,path,onload=null){return{img,path,onload}}
function bsAssetEntryReady(e){return bsImageReady(e.img)}

function bsStreamOverlay(){
 let root=document.querySelector('#bs-stream-loader');if(root)return root;
 root=document.createElement('div');root.id='bs-stream-loader';root.setAttribute('aria-live','polite');
 root.className='bs-mech-overlay';Object.assign(root.style,{zIndex:'99998',display:'none',touchAction:'none'});
 root.innerHTML='<div class="bs-mech-panel" style="width:min(520px,88vw);text-align:center;padding:28px 24px"><div id="bs-stream-title" class="bs-mech-title" style="font-size:clamp(21px,5vw,38px)">LOADING</div><div id="bs-stream-sub" style="margin-top:8px;color:var(--bs-pink);font-size:13px;letter-spacing:.08em">STREAMING STAGE ASSETS</div><div class="bs-mech-status" style="height:12px;margin:24px 0 10px;overflow:hidden"><div id="bs-stream-bar" style="width:0;height:100%;background:linear-gradient(90deg,var(--bs-cyan),var(--bs-pink));transition:width .10s linear"></div></div><div id="bs-stream-status" style="min-height:18px;color:var(--bs-muted);font-size:12px">PREPARING</div></div>';
 document.body.appendChild(root);return root
}
function bsShowStreamOverlay(label,total){
 const root=bsStreamOverlay();root.style.display='flex';
 root.querySelector('#bs-stream-title').textContent=label;
 root.querySelector('#bs-stream-sub').textContent='STREAMING ONLY WHAT THIS SCREEN NEEDS';
 root.querySelector('#bs-stream-bar').style.width='0%';
 root.querySelector('#bs-stream-status').textContent=`0/${Math.max(1,total)} ASSETS`;
}
function bsStreamProgress(label,done,total,path,boot=false){
 if(boot){
  const fn=window.ByteSwarmBootstrap?.assetProgress;bsRequire(typeof fn==='function','Bootstrap asset progress hook is missing','asset-stream');fn(label,done,total,path);return
 }
 const root=bsStreamOverlay(),pct=Math.round(done/Math.max(1,total)*100);root.querySelector('#bs-stream-bar').style.width=`${pct}%`;root.querySelector('#bs-stream-status').textContent=`${done}/${total} · ${String(path).split('/').pop()}`
}
function bsHideStreamOverlay(){let root=document.querySelector('#bs-stream-loader');if(root)root.style.display='none'}

async function bsLoadAssetBatch(label,entries,{boot=false}={}){
 const unique=[],seen=new Set();
 for(const e of entries){
  bsRequire(e?.img instanceof Image&&typeof e.path==='string'&&e.path.length>0,`Invalid asset entry in ${label}`,'asset-stream');
  if(seen.has(e.img))continue;seen.add(e.img);unique.push(e)
 }
 const pending=unique.filter(e=>!bsAssetEntryReady(e));
 if(!pending.length){if(boot)bsStreamProgress(label,1,1,'cached',true);return}
 if(!boot)bsShowStreamOverlay(label,pending.length);
 let done=0;
 try{
  await Promise.all(pending.map(async e=>{
   await bsLoadRequiredImage(e.img,e.path,e.onload);done++;bsStreamProgress(label,done,pending.length,e.path,boot)
  }))
 }catch(err){
  if(!boot)bsHideStreamOverlay();bsRuntime.fatal(`asset-stream:${label}`,err)
 }
 if(!boot){let root=bsStreamOverlay();root.querySelector('#bs-stream-bar').style.width='100%';root.querySelector('#bs-stream-status').textContent='READY';await new Promise(r=>setTimeout(r,90));bsHideStreamOverlay()}
}

function bsTitleAssetEntries(si){
 si=bsStageIndex(si);return[bsEntry(stageTileAtlases[bsStageAtlasIndex(si)],bsStageTilePath(si))]
}
async function bsEnsureTitlePreviewAssets(si=stage,{boot=false}={}){
 si=bsStageIndex(si);await bsLoadAssetBatch(`STAGE ${si+1} PREVIEW`,bsTitleAssetEntries(si),{boot})
}

function bsGameplayCommonAssetEntries(){
 const entries=[
  bsEntry(interactableArt,bsAssetPath('interactable.candelabraAtlas'),()=>{interactableArtReady=true;bsRuntime.diagnostics?.sample?.('candelabra:asset-load-call',{path:bsAssetPath('interactable.candelabraAtlas'),width:interactableArt.naturalWidth,height:interactableArt.naturalHeight,complete:interactableArt.complete});}),
  bsEntry(breakableDropArt,'assets/breakable-drops-atlas.png',()=>breakableDropArtReady=true),
  bsEntry(art.chest,'assets/chest-atlas.png',()=>art.chestReady=true),
  bsEntry(dangerIndicatorArt,'assets/elite-atlases/elite-boss-indicator.png',()=>dangerIndicatorArtReady=true),
  bsEntry(elementalEffectsArt,'assets/weapon-atlases/elemental-effects-atlas.png',()=>elementalEffectsArtReady=true),
  bsEntry(bsSlimeSplashArt,'assets/weapon-atlases/slime-splash-animation.png'),
  bsEntry(explosionFrameArt[0],'assets/weapon-atlases/explosion-frame-1.png',()=>explosionFrameArtReady[0]=true),
  bsEntry(explosionFrameArt[1],'assets/weapon-atlases/explosion-frame-2.png',()=>explosionFrameArtReady[1]=true),
  bsEntry(poisonDotArt,'assets/poison-dot.png',()=>poisonDotArtReady=true),
  bsEntry(itemArt,'assets/item-atlases/item-atlas-v2-source.png',()=>itemArtReady=true),
  bsEntry(deathPoopArt,'assets/item-atlases/poop-tech/dancing-turd-atlas.png'),
  bsEntry(poopTechArt.stinkSensor,'assets/item-atlases/poop-tech/stink-sensor.png'),
  bsEntry(poopTechArt.biohazardBoots,'assets/item-atlases/poop-tech/biohazard-boots.png'),
  bsEntry(poopTechArt.turdHerder,'assets/item-atlases/poop-tech/turd-herder.png'),
  bsEntry(poopTechArt.sewerSovereign,'assets/item-atlases/poop-tech/sewer-sovereign.png')
 ];
 for(let i=0;i<weaponArt.length;i++)entries.push(bsEntry(weaponArt[i],`assets/weapon-atlases/weapon-atlas-${i+1}.png`,()=>weaponArtReady=weaponArt.every(bsImageReady)));
 for(let i=0;i<evolutionArt.length;i++)entries.push(bsEntry(evolutionArt[i],EVOLUTION_ATLAS_FILES[i],()=>evolutionArtReady=evolutionArt.every(bsImageReady)));
 return entries
}
function bsStageGameplayAssetEntries(si){
 si=bsStageIndex(si);let entries=[...bsGameplayCommonAssetEntries(),...bsTitleAssetEntries(si)],boss=bsBossAssetEntryForStage(si);if(boss)entries.push(boss);return entries
}
async function bsEnsureGameplayAssets(si=stage){
 si=bsStageIndex(si);wakeAudio();const sounds=bsWarmSfx187();
 await bsLoadAssetBatch(`LOADING STAGE ${si+1}`,bsStageGameplayAssetEntries(si));
 if(bsSfxBufferStats187.ready+bsSfxBufferStats187.failures<Object.keys(BS_SFX_PATHS).length&&saved?.sound!==false&&(saved?.soundVolume??10)>0&&location.protocol!=='file:')bsShowStreamOverlay('PREPARING SOUND',Object.keys(BS_SFX_PATHS).length);
 try{await sounds}finally{bsHideStreamOverlay()}
 bsRequire(bsStageTileReady(si),`Stage ${si+1} environment atlas did not become ready`,'asset-stream');
 bsRequire(bsStageEnemyReady(si),`Stage ${si+1} enemy atlas did not become ready`,'asset-stream');
 bsRequire(weaponArtReady&&itemArtReady&&evolutionArtReady,'Gameplay UI atlases did not become ready','asset-stream');
 if(si>=2)bsRequire(bsBossArtReadyForId(si-2),`Stage ${si+1} boss atlas did not become ready`,'asset-stream')
}
function bsCheckpointStage(){
 try{const d=JSON.parse(localStorage.byteSwarmRun||'null');if(!d)return stage;return bsStageIndex(Number(d.stage??stage))}catch(err){bsRuntime.fatal('asset-stream:checkpoint',err)}
}

async function bsRunAfterAssets(si,fn){
 if(bsAssetLoadBusy)return;bsAssetLoadBusy=true;const seq=++bsAssetLoadSeq;
 try{await bsEnsureGameplayAssets(si);if(seq!==bsAssetLoadSeq)return;fn()}catch(err){if(!String(err?.message||'').includes('BYTE SWARM'))bsRuntime.fatal('asset-stream:run',err)}finally{if(seq===bsAssetLoadSeq)bsAssetLoadBusy=false}
}
const _start0930=start;
start=()=>bsRunAfterAssets(stage,_start0930);
const _resume0930=resume;
resume=()=>bsRunAfterAssets(bsCheckpointStage(),_resume0930);

// Title PCG follows the selected stage. Crossing into a not-yet-loaded 6-stage environment sheet
// intentionally shows a real load screen instead of drawing a substitute background.
let bsTitlePreviewRequested=-1;
const _draw0930=draw;
draw=()=>{
 if(scene==='title'){
  let si=bsStageIndex(stage);
  if(!bsStageTileReady(si)){
   if(!bsAssetLoadBusy&&bsTitlePreviewRequested!==si){bsTitlePreviewRequested=si;bsAssetLoadBusy=true;bsLoadAssetBatch(`STAGE ${si+1} PREVIEW`,bsTitleAssetEntries(si)).then(()=>{bsTitlePreviewRequested=-1;bsAssetLoadBusy=false}).catch(err=>bsRuntime.fatal('asset-stream:title-preview',err))}
   return
  }
 }
 _draw0930()
};

window.ByteSwarmAssetStreaming={
 ensureTitlePreviewAssets:bsEnsureTitlePreviewAssets,
 ensureGameplayAssets:bsEnsureGameplayAssets,
 stageTilePath:bsStageTilePath
};

// ============================================================================
// MERGED FROM: src/modules/38-asshole-director.js
// ============================================================================
// v0.9.50 ASSHOLE DIRECTOR PASS
// Adds SYSTEM GLITCH as an adaptive-pressure output, tougher boss defaults, and
// rare regular-enemy status attackers. The special regular variant roll happens
// once per normal enemy() spawn call, not once per enemy created by NG+ density.

const BS_ASSHOLE_STATUS_VARIANT_CHANCE=1/50;
const BS_ASSHOLE_STATUS_KEYS=Object.freeze(['poison','burn','chill','shock']);
let bsAssholeVariants=[];
const BS_ASSHOLE_STATUS_STYLE=Object.freeze({
 poison:{label:'TOXIC',col:'#b86cff'},
 burn:{label:'IGNITE',col:'#ff7a3c'},
 chill:{label:'CRYO',col:'#62dcff'},
 shock:{label:'VOLT',col:'#ffe45c'}
});
function bsAssholeStyle(key){let d=BS_ASSHOLE_STATUS_STYLE[key];bsRequire(d,`Unknown asshole status key: ${key}`,'asshole-director');return d}
// SYSTEM GLITCH odds are owned by the existing status system; v0.9.50 feeds that
// system the adaptive director's new glitch multiplier instead of layering another spawn wrapper.

// Boss HP was already the intended 200% DEV_DEFAULTS baseline. Re-assert it once for
// old saves that can still carry the untouched historical 100% value, while preserving
// any actual custom tuning above/below that exact old default.
function bsAssholeBossHpMigration(){
 ensureDevConfig();
 if(saved.bossHp200Default0950Migrated)return;
 if(Number(saved.dev?.bossHp)===100)saved.dev.bossHp=200;
 saved.bossHp200Default0950Migrated=true;save()
}
bsAssholeBossHpMigration();

function bsAssholeSourcePayload(e){
 return{bsSourceId:e.bsAssholeSourceId||0,bsPlayerStatusKeys:[e.bsAssholeStatusKey],bsSystemGlitch:false,bsBossSource:false}
}
function bsMakeAssholeRegular(e){
 if(!e||e.boss||e.elite||e.rareBurstVariant||e.bsAssholeVariant)return false;
 let key=BS_ASSHOLE_STATUS_KEYS[Math.floor(Math.random()*BS_ASSHOLE_STATUS_KEYS.length)],mode=Math.random()<.5?'ranged':'thrust';
 bsAssholeStyle(key);
 e.bsAssholeVariant=true;e.bsAssholeMode=mode;e.bsAssholeStatusKey=key;e.bsAssholeSourceId=bsStatusSourceSeq++;
 e.bsAssholeState='idle';e.bsAssholeT=0;e.bsAssholeCd=rand(1.2,2.8);e.bsAssholeThrustAngle=0;e.bsAssholeThrustHit=false;
 bsAssholeVariants.push(e);return true
}

// Exactly one 1-in-50 roll per ordinary spawn call. NG+ may create several enemies
// inside that call, but at most one of them is promoted to a status attacker.
const _bsEnemy0950=enemy;
enemy=(forceElite=false)=>{
 let before=enemies.length,r=_bsEnemy0950(forceElite);
 if(!forceElite&&enemies.length>before&&Math.random()<BS_ASSHOLE_STATUS_VARIANT_CHANCE){
  let eligible=[];for(let i=before;i<enemies.length;i++){let e=enemies[i];if(e&&!e.boss&&!e.elite&&!e.rareBurstVariant)eligible.push(e)}
  if(eligible.length)bsMakeAssholeRegular(eligible[Math.floor(Math.random()*eligible.length)])
 }
 return r
};

function bsAssholeFireStatusShot(e){
 let a=Math.atan2(player.y-e.y,player.x-e.x),s=bsPoolTake('enemyShot'),style=bsAssholeStyle(e.bsAssholeStatusKey),payload=bsAssholeSourcePayload(e);
 s.x=e.x;s.y=e.y;s.vx=Math.cos(a)*94;s.vy=Math.sin(a)*94;s.r=4;s.life=3.4;s.type='shot';s.spin=a;s.damage=Math.max(4,(e.damage||8)*.72);s.blockable=true;
 s.bsAssholeStatusShot=true;s.bsAssholeStatusKey=e.bsAssholeStatusKey;s.bsAssholeCol=style.col;s.bsAssholeWaveAge=0;s.bsAssholeWavePhase=rand(0,Math.PI*2);
 s.bsSourceId=payload.bsSourceId;s.bsPlayerStatusKeys=payload.bsPlayerStatusKeys;s.bsSystemGlitch=false;s.bsBossSource=false;
 enemyShots.push(s);for(let i=0;i<5;i++)bsPushParticle(e.x,e.y,rand(-22,22),rand(-22,22),.24,style.col);beep(430,.06,'triangle',.055)
}
function bsAssholeTickRanged(e,dt){
 e.bsAssholeCd-=dt;
 if(e.bsAssholeState==='idle'){
  if(e.bsAssholeCd<=0&&Math.hypot(player.x-e.x,player.y-e.y)<190){e.bsAssholeState='charge';e.bsAssholeT=.52}
  return
 }
 if(e.bsAssholeState==='charge'){
  e.bsAssholeT-=dt;if(e.bsAssholeT<=0){bsAssholeFireStatusShot(e);e.bsAssholeState='idle';e.bsAssholeCd=rand(2.8,4.4)}
 }
}
function bsAssholeTickThrust(e,dt){
 e.bsAssholeCd-=dt;
 if(e.bsAssholeState==='idle'){
  let d=Math.hypot(player.x-e.x,player.y-e.y);
  if(e.bsAssholeCd<=0&&d<135){e.bsAssholeState='telegraph';e.bsAssholeT=.42;e.bsAssholeThrustAngle=Math.atan2(player.y-e.y,player.x-e.x);e.bsAssholeThrustHit=false}
  return
 }
 if(e.bsAssholeState==='telegraph'){
  e.bsAssholeT-=dt;if(e.bsAssholeT<=0){e.bsAssholeState='thrust';e.bsAssholeT=.24;beep(185,.055,'square',.06)}
  return
 }
 if(e.bsAssholeState==='thrust'){
  let speed=Math.max(105,(e.speed||20)*5.2),a=e.bsAssholeThrustAngle;e.x+=Math.cos(a)*speed*dt;e.y+=Math.sin(a)*speed*dt;
  if(!e.bsAssholeThrustHit&&Math.hypot(player.x-e.x,player.y-e.y)<e.r+player.r+5){e.bsAssholeThrustHit=true;hurt(Math.max(5,(e.damage||8)*1.08),bsAssholeSourcePayload(e))}
  e.bsAssholeT-=dt;if(e.bsAssholeT<=0){e.bsAssholeState='recover';e.bsAssholeT=.32}
  return
 }
 if(e.bsAssholeState==='recover'){
  e.bsAssholeT-=dt;if(e.bsAssholeT<=0){e.bsAssholeState='idle';e.bsAssholeCd=rand(2.6,4.1)}
 }
}
function bsAssholeTickStatusShots(dt){
 for(const s of enemyShots){
  if(!s?.bsAssholeStatusShot||s.life<=0)continue;
  s.bsAssholeWaveAge=(s.bsAssholeWaveAge||0)+dt;
  let speed=Math.hypot(s.vx||0,s.vy||0)||1,a=Math.atan2(s.vy,s.vx),turn=Math.sin(s.bsAssholeWaveAge*8.5+(s.bsAssholeWavePhase||0))*1.05*dt;
  a+=turn;s.vx=Math.cos(a)*speed;s.vy=Math.sin(a)*speed;s.spin=a
 }
}
function bsAssholeTickVariants(dt){
 let w=0;for(let i=0;i<bsAssholeVariants.length;i++){
  let e=bsAssholeVariants[i];if(!e?.bsAssholeVariant||e._bsPooled||!(e.hp>0)||e.boss||e.elite)continue;
  bsAssholeVariants[w++]=e;
  if(e.bsAssholeMode==='ranged')bsAssholeTickRanged(e,dt);else if(e.bsAssholeMode==='thrust')bsAssholeTickThrust(e,dt);else bsRequire(false,`Unknown asshole variant mode: ${e.bsAssholeMode}`,'asshole-director')
 }
 bsAssholeVariants.length=w;bsAssholeTickStatusShots(dt)
}
const _bsStart0950=start;start=(...a)=>{bsAssholeVariants.length=0;return _bsStart0950(...a)};
const _bsResume0950=resume;resume=(...a)=>{bsAssholeVariants.length=0;return _bsResume0950(...a)};
const _bsUpdate0950=update;
update=(dt)=>{let r=_bsUpdate0950(dt);if(scene==='play'&&player)bsAssholeTickVariants(dt);return r};

// Variant art is procedural and cheap: one status sigil plus attack telegraph. The
// authored enemy sprite remains untouched, so stage identity stays readable.
const _bsDrawArtBug0950=drawArtBug;
drawArtBug=(e)=>{
 _bsDrawArtBug0950(e);if(!e?.bsAssholeVariant)return;
 let d=bsAssholeStyle(e.bsAssholeStatusKey),pulse=.55+.45*Math.sin((time||0)*7+(e.wiggle||0)),cy=e.y-e.r-12;
 x.save();x.globalCompositeOperation='lighter';x.shadowColor=d.col;x.shadowBlur=5;x.globalAlpha=.55+.35*pulse;x.strokeStyle=d.col;x.lineWidth=1.5;x.beginPath();x.moveTo(e.x,cy-4);x.lineTo(e.x+4,cy);x.lineTo(e.x,cy+4);x.lineTo(e.x-4,cy);x.closePath();x.stroke();
 if(e.bsAssholeMode==='ranged'&&e.bsAssholeState==='charge'){let q=bsClamp(1-(e.bsAssholeT||0)/.52,0,1);x.globalAlpha=.3+.5*q;x.beginPath();x.arc(e.x,e.y,8+8*q,0,Math.PI*2);x.stroke()}
 if(e.bsAssholeMode==='thrust'&&(e.bsAssholeState==='telegraph'||e.bsAssholeState==='thrust')){let a=e.bsAssholeThrustAngle||0,len=e.bsAssholeState==='thrust'?22:14;x.globalAlpha=e.bsAssholeState==='thrust'?.9:.45;x.lineWidth=e.bsAssholeState==='thrust'?3:1;x.beginPath();x.moveTo(e.x,e.y);x.lineTo(e.x+Math.cos(a)*len,e.y+Math.sin(a)*len);x.stroke()}
 x.restore()
};

window.ByteSwarmAssholeDirector={regularStatusVariantChance:BS_ASSHOLE_STATUS_VARIANT_CHANCE,glitchChance:bsSystemGlitchSpawnChance,glitchMultiplier:adaptiveGlitchMult};

// ============================================================================
// MERGED FROM: src/modules/39-environment-traps-neon.js
// ============================================================================
// v0.9.60 ENVIRONMENT TRAPS + NEON TECH PCG
// Twenty stage-specific trap profiles and a third deterministic animated cyber-tech layer.
// Traps are player-only hazards. Enemy/projectile flow is intentionally untouched.
// Runtime work stays bounded: collision checks only inspect the few trap cells surrounding
// the player, while drawing only visits cells intersecting the visible camera rectangle.

const BS_STAGE_TRAPS=Object.freeze([
 {name:'HOSTILE TAKEOVER AUDIT',kind:'auditSweep',status:'stun',stun:1,damage:5,period:6.2,cell:330,density:.52},
 {name:'BACKPRESSURE SHITSTORM',kind:'backpressure',status:'poison',damage:7,period:6.8,cell:310,density:.54},
 {name:"QUEEN'S PACKET WEB",kind:'webGrid',status:'chill',damage:6,period:6.4,cell:300,density:.58},
 {name:'SCRAP KNIGHT RAMMER',kind:'rammer',status:'burn',damage:10,period:6.9,cell:350,density:.48},
 {name:'IDOL DESYNC BLOOM',kind:'glitchBloom',status:'corrupt',damage:7,period:6.3,cell:300,density:.58},
 {name:'ORACLE QUARTER-BEAM',kind:'oracleCross',status:'confuse',damage:9,period:7.1,cell:350,density:.48},
 {name:'TYRANT SPORE FURNACE',kind:'sporeFurnace',status:'poison',damage:8,period:6.7,cell:315,density:.56},
 {name:'DRAGON FREEZER BREATH',kind:'cryoCone',status:'chill',damage:8,period:7.0,cell:360,density:.46},
 {name:'LOBSTER PACKET PINCER',kind:'pincer',status:'stun',stun:1,damage:9,period:6.4,cell:315,density:.54},
 {name:'PALADIN CRT SMITE',kind:'crtRing',status:'stun',stun:1,damage:10,period:6.5,cell:320,density:.55},
 {name:'NECRO SOLAR REANIMATOR',kind:'solarFlare',status:'burn',damage:10,period:7.4,cell:380,density:.44},
 {name:'LANDLORD VOID RENT',kind:'voidWell',status:'corrupt',damage:7,period:7.0,cell:345,density:.50},
 {name:'TITAN MYCELIUM BUS',kind:'wireSerpent',status:'poison',stun:1,damage:7,period:6.2,cell:300,density:.60},
 {name:'WYRM FIREWALL TOLL',kind:'firewallGate',status:'burn',damage:11,period:6.9,cell:350,density:.52},
 {name:'WIDOW HOLO SNARE',kind:'holoPrism',status:'confuse',damage:8,period:6.4,cell:315,density:.58},
 {name:'FORTRESS NULL COMPACTOR',kind:'compactor',status:'corrupt',damage:12,period:7.5,cell:390,density:.43},
 {name:'PHARAOH BIOCHIP NEEDLES',kind:'needleBloom',status:'poison',damage:8,period:6.3,cell:315,density:.57},
 {name:'MONARCH NULL CROSS',kind:'cathedralCross',status:'corrupt',damage:10,period:7.1,cell:365,density:.48},
 {name:'PLAGUE QUANTUM PETALS',kind:'quantumPetals',status:'poison',damage:8,period:6.1,cell:300,density:.61},
 {name:'LEVIATHAN DATA TIDE',kind:'dataTide',status:'stun',stun:2,damage:20,period:7.2,cell:370,density:.50}
]);
const BS_TRAP_KINDS=new Set(BS_STAGE_TRAPS.map(v=>v.kind));
bsRequire(BS_STAGE_TRAPS.length===20&&BS_TRAP_KINDS.size===20,'Stage trap table must contain 20 unique trap kinds','traps');

let bsTrapHitCycles=new Map();
function bsTrapCfg(si=stage){let q=BS_STAGE_TRAPS[((si%20)+20)%20];bsRequire(q,'Missing stage trap profile','traps');return q}
function bsTrapAnchor(gx,gy,si=stage){
 const cfg=bsTrapCfg(si),seed=19000+si*521,roll=bgHash(gx,gy,seed);if(roll>=Math.min(1,cfg.density*bsPcgTuning208.traps))return null;
 const cell=cfg.cell,jx=(bgHash(gx,gy,seed+11)-.5)*cell*.50,jy=(bgHash(gx,gy,seed+17)-.5)*cell*.50,
       wx=gx*cell+cell*.5+jx,wy=gy*cell+cell*.5+jy;
 // Keep the initial spawn pocket honest. Once the player leaves it, hazards are fully procedural.
 if(Math.hypot(wx,wy)<118)return null;
 return{gx,gy,wx,wy,phase: bgHash(gx,gy,seed+23)*cfg.period,variant:Math.floor(bgHash(gx,gy,seed+29)*4),key:`trap:${si}:${gx}:${gy}`}
}
function bsTrapPhase(a,cfg){let z=((time||0)+a.phase)/cfg.period,cycle=Math.floor(z),p=z-cycle;return{cycle,p}}
function bsTrapDamage(base){return Math.max(0,base*devPct('trapDamage'))}
function bsTrapRememberHit(key,stamp){
 if(bsTrapHitCycles.get(key)===stamp)return false;bsTrapHitCycles.set(key,stamp);
 if(bsTrapHitCycles.size>256)bsTrapHitCycles.delete(bsTrapHitCycles.keys().next().value);return true
}
function bsTrapStrike(a,cfg,stamp,mult=1,status=cfg.status){
 if(!bsTrapRememberHit(a.key,stamp))return false;let before=player.hp,dmg=bsTrapDamage(Math.max(5,cfg.damage*mult));if(dmg>0)hurt(dmg,{type:'trap',stage});
 if(player.hp<before){if(status&&status!=='stun')bsStatusApply(status,1);if(cfg.stun)bsStatusApply('stun',1,cfg.stun);bsPushText(player.x,player.y-19,.68,cfg.name,cfg.status&&BS_PLAYER_STATUS_DEFS[cfg.status]?BS_PLAYER_STATUS_DEFS[cfg.status].col:C.yellow);shake=Math.max(shake,2.2);beep(88+stage*7,.07,'square',.055);return true}return false
}
function bsLineDistance(px,py,ax,ay,bx,by){let vx=bx-ax,vy=by-ay,wx=px-ax,wy=py-ay,d=vx*vx+vy*vy,t=d>0?bsClamp((wx*vx+wy*vy)/d,0,1):0;return Math.hypot(px-(ax+vx*t),py-(ay+vy*t))}
function bsRotLocal(dx,dy,a){let ca=Math.cos(a),sa=Math.sin(a);return{x:dx*ca+dy*sa,y:-dx*sa+dy*ca}}
function bsTrapActiveWindow(p,a=.58,b=.78){return p>=a&&p<=b}

function bsTrapHitsPlayer(a,cfg,ph,dt){
 const dx=player.x-a.wx,dy=player.y-a.wy,d=Math.hypot(dx,dy),p=ph.p,t=time||0,va=a.variant,pr=Math.max(4,+player.r||7);
 const linePad=pr*.85;
 switch(cfg.kind){
  case'auditSweep':{
   if(!bsTrapActiveWindow(p,.58,.72)||d>95+pr)return false;let ang=-1.15+(p-.58)/.14*2.30+va*Math.PI*.5,q=bsRotLocal(dx,dy,ang);return Math.abs(q.y)<4+linePad&&Math.abs(q.x)<92+pr}
  case'backpressure': return bsTrapActiveWindow(p,.63,.74)&&d<34+(va&1)*5+pr;
  case'webGrid': return bsTrapActiveWindow(p,.58,.80)&&d<62+pr&&(Math.abs(dx)<3.5+linePad||Math.abs(dy)<3.5+linePad||Math.abs(dx-dy)<4.5+linePad||Math.abs(dx+dy)<4.5+linePad);
  case'rammer':{
   if(!bsTrapActiveWindow(p,.62,.76))return false;let q=bsRotLocal(dx,dy,(va&1)?Math.PI*.5:0),gap=46-bsClamp((p-.62)/.14,0,1)*39;return Math.abs(q.y)<15+pr&&Math.abs(Math.abs(q.x)-gap)<10+linePad}
  case'glitchBloom':{
   if(!bsTrapActiveWindow(p,.58,.80))return false;for(let i=0;i<5;i++){let ang=i*Math.PI*2/5+t*.8+a.phase,r=18+18*bsClamp((p-.58)/.22,0,1);if(Math.hypot(dx-Math.cos(ang)*r,dy-Math.sin(ang)*r)<9+pr)return true}return false}
  case'oracleCross':{
   if(!bsTrapActiveWindow(p,.60,.75)||d>72+pr)return false;let q=bsRotLocal(dx,dy,t*.34+a.phase);return Math.abs(q.x)<3.5+linePad||Math.abs(q.y)<3.5+linePad}
  case'sporeFurnace':{
   if(!bsTrapActiveWindow(p,.55,.83))return false;let r=10+50*bsClamp((p-.55)/.28,0,1);return Math.abs(d-r)<7+pr}
  case'cryoCone':{
   if(!bsTrapActiveWindow(p,.63,.79)||d>86+pr||d<Math.max(0,8-pr))return false;let ang=a.phase*.73+va*Math.PI*.5,da=Math.atan2(dy,dx)-ang;da=Math.atan2(Math.sin(da),Math.cos(da));return Math.abs(da)<.31+Math.asin(Math.min(.9,pr/Math.max(10,d)))}
  case'pincer':{
   if(!bsTrapActiveWindow(p,.60,.76)||d>76+pr)return false;let base=a.phase*.41+va*Math.PI*.5,len=72;return bsLineDistance(player.x,player.y,a.wx,a.wy,a.wx+Math.cos(base+.48)*len,a.wy+Math.sin(base+.48)*len)<4+linePad||bsLineDistance(player.x,player.y,a.wx,a.wy,a.wx+Math.cos(base-.48)*len,a.wy+Math.sin(base-.48)*len)<4+linePad}
  case'crtRing':{
   if(!bsTrapActiveWindow(p,.58,.78))return false;let r=8+62*bsClamp((p-.58)/.20,0,1);return Math.abs(d-r)<6+pr}
  case'solarFlare':{
   if(!bsTrapActiveWindow(p,.61,.75))return false;let ang=a.phase*.29-1.0+2.0*bsClamp((p-.61)/.14,0,1),q=bsRotLocal(dx,dy,ang);return q.x>-pr&&q.x<98+pr&&Math.abs(q.y)<5+linePad}
  case'voidWell':{
   if(bsTrapActiveWindow(p,.50,.88)&&d<76&&d>8){let pull=(1-d/76)*18;player.x-=dx/d*pull*dt;player.y-=dy/d*pull*dt}return bsTrapActiveWindow(p,.69,.86)&&d<19+pr}
  case'wireSerpent':{
   if(!bsTrapActiveWindow(p,.57,.83))return false;let q=bsRotLocal(dx,dy,a.phase*.33+va*.7);return Math.abs(q.x)<70+pr&&Math.abs(q.y-Math.sin(q.x*.13+t*7+a.phase)*11)<4+linePad}
  case'firewallGate':{
   if(!bsTrapActiveWindow(p,.60,.81))return false;let q=bsRotLocal(dx,dy,(va&1)?Math.PI*.5:0),wall=-58+116*bsClamp((p-.60)/.21,0,1);return Math.abs(q.x-wall)<6+linePad&&Math.abs(q.y)<54+pr}
  case'holoPrism':{
   if(!bsTrapActiveWindow(p,.61,.79))return false;let r=50,ang=t*.28+a.phase,pts=[];for(let i=0;i<3;i++)pts.push([a.wx+Math.cos(ang+i*Math.PI*2/3)*r,a.wy+Math.sin(ang+i*Math.PI*2/3)*r]);return bsLineDistance(player.x,player.y,...pts[0],...pts[1])<4+linePad||bsLineDistance(player.x,player.y,...pts[1],...pts[2])<4+linePad||bsLineDistance(player.x,player.y,...pts[2],...pts[0])<4+linePad}
  case'compactor': return bsTrapActiveWindow(p,.68,.79)&&Math.abs(dx)<30+pr&&Math.abs(dy)<21+pr;
  case'needleBloom':{
   if(!bsTrapActiveWindow(p,.60,.75)||d<Math.max(0,12-pr)||d>62+pr)return false;let a0=Math.atan2(dy,dx)-a.phase,step=Math.PI/4,near=Math.abs(Math.atan2(Math.sin(a0-Math.round(a0/step)*step),Math.cos(a0-Math.round(a0/step)*step)));return near<.045+Math.asin(Math.min(.9,pr/Math.max(12,d)))}
  case'cathedralCross': return bsTrapActiveWindow(p,.60,.80)&&d<82+pr&&(Math.abs(dx)<5+linePad||Math.abs(dy)<5+linePad);
  case'quantumPetals':{
   if(!bsTrapActiveWindow(p,.57,.82))return false;for(let i=0;i<6;i++){let ang=i*Math.PI/3+t*1.25+a.phase,r=30+5*Math.sin(t*2+a.phase);if(Math.hypot(dx-Math.cos(ang)*r,dy-Math.sin(ang)*r)<8+pr)return true}return false}
  case'dataTide':{
   if(!bsTrapActiveWindow(p,.58,.82)||Math.abs(dy)>70+pr)return false;let front=-78+156*bsClamp((p-.58)/.24,0,1)+Math.sin(dy*.09+t*4+a.phase)*9;return Math.abs(dx-front)<7+linePad}
  default: bsRequire(false,`Unknown trap kind: ${cfg.kind}`,'traps');return false
 }
}
// 0.9.280 TRAP CONTACT FORENSICS
// Runtime evidence for the currently active stage plus static coverage for all 20 trap kinds.
const bsTrapDiag280={lastSample:0,tests:0,hits:0,strikes:0,nearest:null,byKind:Object.create(null)};
const bsTrapHitsPlayerBefore280=bsTrapHitsPlayer;
bsTrapHitsPlayer=(a,cfg,ph,dt)=>{
 const dx=player.x-a.wx,dy=player.y-a.wy,d=Math.hypot(dx,dy),hit=bsTrapHitsPlayerBefore280(a,cfg,ph,dt);
 bsTrapDiag280.tests++;
 if(hit)bsTrapDiag280.hits++;
 const stat=bsTrapDiag280.byKind[cfg.kind]||(bsTrapDiag280.byKind[cfg.kind]={tests:0,hits:0,strikes:0});
 stat.tests++;if(hit)stat.hits++;
 if(!bsTrapDiag280.nearest||d<bsTrapDiag280.nearest.distance){
  bsTrapDiag280.nearest={kind:cfg.kind,name:cfg.name,distance:Math.round(d*10)/10,phase:Math.round(ph.p*1000)/1000,
   cycle:ph.cycle,activeBroad:bsTrapActiveWindow(ph.p,.55,.83),hit,anchor:{x:Math.round(a.wx),y:Math.round(a.wy)},
   player:{x:Math.round(player.x),y:Math.round(player.y),r:+player.r||7}}
 }
 return hit
};
const bsTrapStrikeBefore280=bsTrapStrike;
bsTrapStrike=(a,cfg,stamp,mult=1,status=cfg.status)=>{
 const before=player?.hp,ok=bsTrapStrikeBefore280(a,cfg,stamp,mult,status);
 if(ok){
  bsTrapDiag280.strikes++;
  const stat=bsTrapDiag280.byKind[cfg.kind]||(bsTrapDiag280.byKind[cfg.kind]={tests:0,hits:0,strikes:0});
  stat.strikes++
 }
 return ok
};
function bsTrapSample280(){
 const now=performance.now();if(now-bsTrapDiag280.lastSample<1000)return;
 bsTrapDiag280.lastSample=now;
 const collisionKinds=BS_STAGE_TRAPS.map(v=>v.kind);
 bsRuntime.diagnostics?.sample?.('trap:all-kinds-contact-280',{
  scene,stage:stage+1,current:bsTrapCfg(),player:player?{x:Math.round(player.x),y:Math.round(player.y),r:+player.r||7,hp:player.hp}:null,
  all20Kinds:collisionKinds,tests:bsTrapDiag280.tests,hits:bsTrapDiag280.hits,strikes:bsTrapDiag280.strikes,
  nearest:bsTrapDiag280.nearest,byKind:{...bsTrapDiag280.byKind}
 });
 bsTrapDiag280.tests=0;bsTrapDiag280.hits=0;bsTrapDiag280.strikes=0;bsTrapDiag280.nearest=null;
 for(const v of Object.values(bsTrapDiag280.byKind)){v.tests=0;v.hits=0;v.strikes=0}
}
function bsTickStageTraps(dt){
 if(scene!=='play'||!player)return;const cfg=bsTrapCfg(),cell=cfg.cell,cx=Math.floor(player.x/cell),cy=Math.floor(player.y/cell);
 for(let gx=cx-1;gx<=cx+1;gx++)for(let gy=cy-1;gy<=cy+1;gy++){let a=bsTrapAnchor(gx,gy,stage);if(!a)continue;let ph=bsTrapPhase(a,cfg);if(bsTrapHitsPlayer(a,cfg,ph,dt))bsTrapStrike(a,cfg,ph.cycle)}
 bsTrapSample280();
 bsSyncWorldCamera192()
}

function bsTrapColors(si=stage){let cfg=bsPcgCfg(si);return{a:cfg.accents[si%cfg.accents.length],b:cfg.accents[(si+1)%cfg.accents.length],dark:'#080d18'}}
function bsDrawTrapBase(a,cfg,col,p){
 const sx=Math.round(a.wx-camX),sy=Math.round(a.wy-camY),pulse=.55+.45*Math.sin((time||0)*3+a.phase);x.save();x.translate(sx,sy);x.imageSmoothingEnabled=false;
 x.globalAlpha=.35;x.strokeStyle=col.a;x.strokeRect(-7,-7,14,14);x.globalAlpha=.8;x.fillStyle=col.b;x.fillRect(-2,-2,4,4);x.globalAlpha=.35+.35*pulse;x.strokeStyle=col.b;x.beginPath();bsReviewCircle212(0,0,10+3*pulse);x.stroke();x.restore();bsPcgGlow(sx,sy,col.a,22,.055)
}
function bsDrawStageTrap(a,cfg){
 let ph=bsTrapPhase(a,cfg),p=ph.p,col=bsTrapColors(),sx=Math.round(a.wx-camX),sy=Math.round(a.wy-camY),t=time||0,active=bsTrapActiveWindow(p,.55,.83),alpha=active?.72:.22;
 bsDrawTrapBase(a,cfg,col,p);x.save();x.translate(sx,sy);x.imageSmoothingEnabled=false;x.globalCompositeOperation='lighter';x.strokeStyle=col.a;x.fillStyle=col.b;x.lineWidth=1.5;x.globalAlpha=alpha;
 switch(cfg.kind){
  case'auditSweep':{let ang=-1.15+bsClamp((p-.58)/.14,0,1)*2.30+a.variant*Math.PI*.5;x.rotate(ang);x.fillRect(-92,-1,184,3);for(let q=-72;q<=72;q+=24)x.fillRect(q,-4,4,9);break}
  case'backpressure':{let r=8+30*bsClamp((p-.50)/.24,0,1);for(let i=0;i<8;i++){let a0=i*Math.PI/4;x.beginPath();x.moveTo(Math.cos(a0)*8,Math.sin(a0)*8);x.lineTo(Math.cos(a0)*r,Math.sin(a0)*r);x.stroke()}x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke();break}
  case'webGrid':{for(let q=-48;q<=48;q+=16){x.beginPath();x.moveTo(-52,q);x.lineTo(52,q);x.stroke();x.beginPath();x.moveTo(q,-52);x.lineTo(q,52);x.stroke()}x.rotate(Math.PI/4);x.strokeRect(-38,-38,76,76);break}
  case'rammer':{let q=bsClamp((p-.62)/.14,0,1),gap=46-q*39;if(a.variant&1)x.rotate(Math.PI*.5);x.fillRect(-gap-20,-16,20,32);x.fillRect(gap,-16,20,32);x.globalAlpha*=.55;x.fillRect(-gap-28,-3,16,6);x.fillRect(gap+12,-3,16,6);break}
  case'glitchBloom':{for(let i=0;i<5;i++){let ang=i*Math.PI*2/5+t*.8+a.phase,r=18+18*bsClamp((p-.58)/.22,0,1),xx=Math.cos(ang)*r,yy=Math.sin(ang)*r;x.save();x.translate(xx,yy);x.rotate(ang);x.strokeRect(-6,-6,12,12);x.fillRect(-2,-2,4,4);x.restore()}break}
  case'oracleCross':{x.rotate(t*.34+a.phase);for(let i=0;i<4;i++){x.rotate(Math.PI/2);x.fillRect(5,-1,67,3);for(let q=14;q<66;q+=13)x.fillRect(q,-4,2,9)}break}
  case'sporeFurnace':{let r=10+50*bsClamp((p-.55)/.28,0,1);x.lineWidth=4;x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke();for(let i=0;i<7;i++){let ang=i*2.4+t*.6+a.phase;x.fillRect(Math.cos(ang)*(r*.65)-1,Math.sin(ang)*(r*.65)-1,3,3)}break}
  case'cryoCone':{let ang=a.phase*.73+a.variant*Math.PI*.5;x.rotate(ang);x.beginPath();x.moveTo(7,0);x.lineTo(82,-26);x.lineTo(82,26);x.closePath();x.stroke();for(let q=20;q<80;q+=15)x.fillRect(q,-1,7,3);break}
  case'pincer':{let base=a.phase*.41+a.variant*Math.PI*.5;x.rotate(base);for(const z of[-.48,.48]){x.save();x.rotate(z);x.fillRect(5,-1,70,3);for(let q=12;q<70;q+=12)x.fillRect(q,-4,3,9);x.restore()}break}
  case'crtRing':{let r=8+62*bsClamp((p-.58)/.20,0,1);x.lineWidth=3;x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke();x.globalAlpha*=.5;for(let i=0;i<12;i++){let aa=i*Math.PI/6;x.fillRect(Math.cos(aa)*r-1,Math.sin(aa)*r-1,3,3)}break}
  case'solarFlare':{let ang=a.phase*.29-1+2*bsClamp((p-.61)/.14,0,1);x.rotate(ang);x.fillRect(3,-2,96,5);x.globalAlpha*=.5;for(let q=10;q<96;q+=12)x.fillRect(q,-6,2,13);break}
  case'voidWell':{let r=18+8*Math.sin(t*2+a.phase);for(let q=0;q<3;q++){x.beginPath();x.arc(0,0,r+q*12,t*(.5+q*.18)+q,-t*(.7+q*.12)+q+Math.PI*1.35);x.stroke()}x.globalAlpha*=.45;for(let i=0;i<6;i++){let aa=i*Math.PI/3-t*.4;x.fillRect(Math.cos(aa)*42-1,Math.sin(aa)*42-1,3,3)}break}
  case'wireSerpent':{x.rotate(a.phase*.33+a.variant*.7);x.beginPath();for(let xx=-70;xx<=70;xx+=5){let yy=Math.sin(xx*.13+t*7+a.phase)*11;if(xx===-70)x.moveTo(xx,yy);else x.lineTo(xx,yy)}x.stroke();for(let xx=-60;xx<=60;xx+=20){let yy=Math.sin(xx*.13+t*7+a.phase)*11;x.fillRect(xx-1,yy-2,3,5)}break}
  case'firewallGate':{if(a.variant&1)x.rotate(Math.PI*.5);let wall=-58+116*bsClamp((p-.60)/.21,0,1);x.fillRect(wall-2,-54,5,108);for(let yy=-48;yy<=48;yy+=12)x.fillRect(wall-6,yy,13,3);break}
  case'holoPrism':{let r=50,ang=t*.28+a.phase;x.rotate(ang);x.beginPath();for(let i=0;i<3;i++){let aa=i*Math.PI*2/3,xx=Math.cos(aa)*r,yy=Math.sin(aa)*r;if(i===0)x.moveTo(xx,yy);else x.lineTo(xx,yy)}x.closePath();x.stroke();x.globalAlpha*=.35;x.fill();break}
  case'compactor':{let q=bsClamp((p-.55)/.24,0,1),w=72-q*42,h=54-q*30;x.strokeRect(-w,-h,w*2,h*2);x.fillRect(-w-6,-h,6,h*2);x.fillRect(w,-h,6,h*2);x.globalAlpha*=.45;x.fillRect(-w,-3,w*2,6);break}
  case'needleBloom':{x.rotate(a.phase);for(let i=0;i<8;i++){x.rotate(Math.PI/4);x.fillRect(12,-1,50,2);x.fillRect(57,-3,7,6)}break}
  case'cathedralCross':{x.fillRect(-5,-80,10,160);x.fillRect(-80,-5,160,10);x.globalAlpha*=.4;for(let q=-70;q<=70;q+=20){x.strokeRect(q-3,-3,6,6);x.strokeRect(-3,q-3,6,6)}break}
  case'quantumPetals':{for(let i=0;i<6;i++){let ang=i*Math.PI/3+t*1.25+a.phase,r=30+5*Math.sin(t*2+a.phase),xx=Math.cos(ang)*r,yy=Math.sin(ang)*r;x.save();x.translate(xx,yy);x.rotate(-ang*1.3);x.strokeRect(-6,-6,12,12);x.fillRect(-2,-2,4,4);x.restore()}break}
  case'dataTide':{let q=bsClamp((p-.58)/.24,0,1),front=-78+156*q;x.beginPath();for(let yy=-70;yy<=70;yy+=5){let xx=front+Math.sin(yy*.09+t*4+a.phase)*9;if(yy===-70)x.moveTo(xx,yy);else x.lineTo(xx,yy)}x.lineWidth=5;x.stroke();x.lineWidth=1;for(let yy=-60;yy<=60;yy+=20){let xx=front+Math.sin(yy*.09+t*4+a.phase)*9;x.fillRect(xx-7,yy-1,14,3)}break}
  default:bsRequire(false,`Unknown trap draw kind: ${cfg.kind}`,'traps')
 }
 x.restore();if(active)bsPcgGlow(sx,sy,col.a,58,.05)
}
function bsDrawStageTraps(){
 if(scene!=='play')return;const cfg=bsTrapCfg(),cell=cfg.cell,pad=95,fromX=Math.floor((camX-pad)/cell)-1,toX=Math.floor((camX+W+pad)/cell)+1,fromY=Math.floor((camY-pad)/cell)-1,toY=Math.floor((camY+H+pad)/cell)+1,q=bsVisualScale();
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){if(q<.72&&bgHash(gx,gy,23000+stage*43)>.72)continue;let a=bsTrapAnchor(gx,gy,stage);if(a)bsDrawStageTrap(a,cfg)}
}

// ---------------------------------------------------------------------------
// Third PCG layer: animated neon cyber tech. All props are visual-only and are
// deterministic from world cell coordinates, so there is no growing entity list.
const BS_NEON_STAGE_POOLS=Object.freeze([
 ['railCrawler','dataSpindle','scanArch','microDrone'],['packetLift','plasmaTube','servoArm','railCrawler'],['orbitNode','microDrone','scanArch','dataSpindle'],['servoArm','railCrawler','plasmaTube','packetLift'],['orbitNode','holoArch','microDrone','dataSpindle'],['holoArch','scanArch','railCrawler','orbitNode'],['plasmaTube','servoArm','dataSpindle','packetLift'],['plasmaTube','scanArch','packetLift','orbitNode'],['packetLift','railCrawler','microDrone','scanArch'],['dataSpindle','holoArch','servoArm','railCrawler'],['orbitNode','plasmaTube','scanArch','dataSpindle'],['packetLift','dataSpindle','servoArm','plasmaTube'],['microDrone','orbitNode','scanArch','railCrawler'],['plasmaTube','servoArm','railCrawler','dataSpindle'],['holoArch','orbitNode','scanArch','microDrone'],['dataSpindle','packetLift','holoArch','orbitNode'],['plasmaTube','microDrone','servoArm','orbitNode'],['holoArch','scanArch','dataSpindle','packetLift'],['orbitNode','servoArm','microDrone','plasmaTube'],['dataSpindle','railCrawler','scanArch','orbitNode']
]);
function bsNeonPoint(gx,gy,si=stage){
 const cfg=bsPcgCfg(si),cell=128+(si%4)*9,seed=25000+si*293,roll=bgHash(gx,gy,seed),density=Math.min(.62,.30+cfg.glow*.17);if(roll>=Math.min(1,density*bsPcgTuning208.neon))return null;
 const wx=gx*cell+cell*.5+(bgHash(gx,gy,seed+7)-.5)*cell*.54,wy=gy*cell+cell*.5+(bgHash(gx,gy,seed+13)-.5)*cell*.54,pool=BS_NEON_STAGE_POOLS[si],type=pool[Math.floor(bgHash(gx,gy,seed+19)*pool.length)%pool.length];
 return{gx,gy,wx,wy,type,scale:.62+bgHash(gx,gy,seed+23)*.65,phase:bgHash(gx,gy,seed+31)*Math.PI*2,variant:Math.floor(bgHash(gx,gy,seed+37)*3),cell,key:`neon:${si}:${gx}:${gy}`}
}
function bsForVisibleNeon(fn,margin=60){
 const si=((stage%20)+20)%20,cell=128+(si%4)*9,fromX=Math.floor((camX-margin)/cell)-1,toX=Math.floor((camX+W+margin)/cell)+1,fromY=Math.floor((camY-margin)/cell)-1,toY=Math.floor((camY+H+margin)/cell)+1,q=bsVisualScale();
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){if(q<.999&&bgHash(gx,gy,28000+si*71)>(.28+.72*q))continue;let p=bsNeonPoint(gx,gy,si);if(p)fn(p,bsPcgCfg(si))}
}
function bsDrawNeonProp(p,cfg){
 const sx=Math.round(p.wx-camX),sy=Math.round(p.wy-camY),t=time||0,s=p.scale,a=cfg.accents[p.variant%cfg.accents.length],b=cfg.accents[(p.variant+1)%cfg.accents.length],dark='#070c16',body='#16223b';
 x.save();x.translate(sx,sy);x.imageSmoothingEnabled=false;x.globalCompositeOperation='source-over';
 if(p.type==='railCrawler'){
  let slide=Math.sin(t*.85+p.phase)*14*s;x.fillStyle=dark;x.fillRect(-24*s,-3*s,48*s,6*s);x.fillStyle=a;x.globalAlpha=.45;x.fillRect(-21*s,-1,42*s,2);x.globalAlpha=1;x.fillStyle=body;x.fillRect(slide-7*s,-8*s,14*s,8*s);x.fillStyle=b;x.fillRect(slide-4*s,-9*s,8*s,2*s)
 }else if(p.type==='dataSpindle'){
  x.strokeStyle=body;x.lineWidth=2;x.beginPath();x.moveTo(0,0);x.lineTo(0,-28*s);x.stroke();x.rotate(t*1.1+p.phase);for(let i=0;i<3;i++){x.rotate(Math.PI*2/3);x.strokeStyle=a;x.beginPath();x.moveTo(0,-18*s);x.lineTo(11*s,-24*s);x.stroke();x.fillStyle=b;x.fillRect(9*s,-26*s,4*s,4*s)}
 }else if(p.type==='scanArch'){
  x.strokeStyle=body;x.lineWidth=3;x.beginPath();x.moveTo(-16*s,0);x.lineTo(-16*s,-23*s);x.lineTo(16*s,-23*s);x.lineTo(16*s,0);x.stroke();let scan=-13*s+((t*18+p.phase*7)%(26*s));x.strokeStyle=a;x.lineWidth=2;x.beginPath();x.moveTo(scan,-21*s);x.lineTo(scan,0);x.stroke()
 }else if(p.type==='microDrone'){
  let ox=Math.sin(t*.9+p.phase)*10*s,oy=-13*s+Math.sin(t*2.2+p.phase)*3*s;x.fillStyle=dark;x.fillRect(ox-7*s,oy-3*s,14*s,6*s);x.fillStyle=body;x.fillRect(ox-4*s,oy-2*s,8*s,4*s);x.fillStyle=a;x.fillRect(ox-1,oy-4*s,3,3);x.fillStyle=b;x.globalAlpha=.8;x.fillRect(ox-10*s,oy,3*s,1);x.fillRect(ox+7*s,oy,3*s,1)
 }else if(p.type==='packetLift'){
  x.strokeStyle=body;x.strokeRect(-9*s,-30*s,18*s,30*s);let yy=-26*s+((t*10+p.phase*5)%(23*s));x.fillStyle=a;x.globalAlpha=.75;x.fillRect(-6*s,yy,12*s,3*s);x.fillStyle=b;x.fillRect(-2*s,yy-2,4*s,1)
 }else if(p.type==='plasmaTube'){
  x.fillStyle=dark;x.fillRect(-7*s,-31*s,14*s,31*s);x.strokeStyle=body;x.strokeRect(-6*s,-29*s,12*s,27*s);let wave=Math.sin(t*3+p.phase)*2*s;x.fillStyle=a;x.globalAlpha=.55;x.fillRect(-2*s+wave,-27*s,4*s,23*s);x.fillStyle='#f4ffff';x.globalAlpha=.75;x.fillRect(-1*s+wave,-22*s,2*s,5*s)
 }else if(p.type==='servoArm'){
  let a0=Math.sin(t*.7+p.phase)*.65;x.strokeStyle=body;x.lineWidth=4;x.beginPath();x.moveTo(-10*s,0);x.lineTo(-4*s,-14*s);x.lineTo(Math.cos(a0)*16*s,-14*s+Math.sin(a0)*12*s);x.stroke();x.fillStyle=a;x.fillRect(Math.cos(a0)*16*s-3*s,-17*s+Math.sin(a0)*12*s,6*s,6*s)
 }else if(p.type==='orbitNode'){
  x.fillStyle=dark;x.fillRect(-5*s,-5*s,10*s,10*s);x.fillStyle=a;x.fillRect(-2*s,-2*s,4*s,4*s);for(let i=0;i<3;i++){let aa=t*(.8+i*.17)+p.phase+i*Math.PI*2/3,r=12*s+i*3*s;x.fillStyle=i&1?b:a;x.fillRect(Math.cos(aa)*r-1,Math.sin(aa)*r-1,3,3)}
 }else if(p.type==='holoArch'){
  x.fillStyle=dark;x.fillRect(-18*s,-2*s,36*s,4*s);x.globalAlpha=.2;x.fillStyle=a;x.fillRect(-16*s,-25*s,32*s,23*s);x.globalAlpha=.7;x.strokeStyle=a;x.strokeRect(-16*s,-25*s,32*s,23*s);let yy=-23*s+((t*8+p.phase*4)%(19*s));x.fillStyle=b;x.fillRect(-14*s,yy,28*s,1)
 }else bsRequire(false,`Unknown neon PCG type: ${p.type}`,'pcg-neon');
 x.restore();if(['dataSpindle','scanArch','plasmaTube','orbitNode','holoArch'].includes(p.type))bsPcgGlow(sx,sy-10*s,a,24*s,.055*cfg.glow)
}
function bsDrawNeonTechLayer(){bsForVisibleNeon((p,cfg)=>bsDrawNeonProp(p,cfg))}
function bsNeonLight(p,cfg){
 if(!['dataSpindle','scanArch','plasmaTube','orbitNode','holoArch'].includes(p.type))return null;let a=cfg.accents[p.variant%cfg.accents.length],oy=p.type==='plasmaTube'?-18*p.scale:p.type==='holoArch'?-13*p.scale:-10*p.scale;
 return{wx:p.wx,wy:p.wy+oy,radius:(p.type==='orbitNode'?82:70)*p.scale,intensity:p.type==='plasmaTube'?.72:.58,color:a,phase:p.phase,key:p.key,score:55*p.scale}
}
function bsVisibleNeonLights(max=3){let out=[];bsForVisibleNeon((p,cfg)=>{let L=bsNeonLight(p,cfg);if(!L)return;let sx=L.wx-camX,sy=L.wy-camY;if(sx<-170||sx>W+170||sy<-170||sy>H+170)return;L.score+=L.intensity*L.radius-Math.hypot(sx-W*.5,sy-H*.5)*.10;out.push(L)},170);out.sort((a,b)=>b.score-a.score);return out.slice(0,Math.max(0,max|0))}

// Merge neon emitters into the existing fixed-budget six-light WebGL bridge. The shader's
// light count does not increase; neon competes with existing PCG lamps for the same slots.
const _bsVisiblePcgLights0960=bsVisiblePcgLights;
bsVisiblePcgLights=(maxLights=6)=>{
 let max=Math.max(0,maxLights|0),base=_bsVisiblePcgLights0960(max),neon=bsVisibleNeonLights(Math.min(3,max)),all=base.concat(neon);all.sort((a,b)=>(b.score||0)-(a.score||0));return all.slice(0,max)
};

const _bsStart0960=start;start=(...a)=>{bsTrapHitCycles.clear();return _bsStart0960(...a)};
const _bsResume0960=resume;resume=(...a)=>{bsTrapHitCycles.clear();return _bsResume0960(...a)};
const _bsUpdate0960=update;update=(dt)=>{let r=_bsUpdate0960(dt);if(scene==='play'&&player)bsTickStageTraps(dt);return r};

window.ByteSwarmEnvironmentPass={
 trapProfiles:BS_STAGE_TRAPS.map((v,i)=>({stage:i+1,level:BS_STAGE_PCG[i]?.name||`STAGE ${i+1}`,boss:i===0?'CEO OVERLORD':i===1?'POOP SAGE':bossDefs[i-2]?.[0]||'UNKNOWN',trap:v.name,kind:v.kind,damage:v.damage,status:v.status})),
 trapDamageMultiplier:()=>devPct('trapDamage')
};

// ============================================================================
// MERGED FROM: src/modules/40-glitch-goblin-font.js
// ============================================================================
// v0.9.61 GLITCH GOBLIN UI FONT
// Global UI font swap with a deliberate legacy-font escape hatch for hot gameplay numerics.

const BS_GLITCH_FONT_FAMILY='Byte Swarm Glitch Goblin';
const BS_GLITCH_FONT_PATH='assets/glitch-goblin/GlitchGoblin.ttf';
const BS_LEGACY_UI_FONT='ui-monospace,"Cascadia Mono","SFMono-Regular",Menlo,Consolas,"Liberation Mono",monospace';
let bsGlitchFontReady=false,bsLegacyTextDepth=0;

function bsLegacyTextPush(){bsLegacyTextDepth++}
function bsLegacyTextPop(){bsLegacyTextDepth=Math.max(0,bsLegacyTextDepth-1)}
function bsGlitchFontSelected(){return saved?.glitchFontEnabled!==false}
function bsGlitchFontActive(){return bsGlitchFontSelected()&&bsGlitchFontReady}
function bsApplyUiFontTheme(){
 const active=bsGlitchFontActive();
 document.documentElement.classList.toggle('bs-glitch-font',active);
 document.documentElement.style.setProperty('--bs-ui-font',active?`"${BS_GLITCH_FONT_FAMILY}",monospace`:'monospace');
 return active
}
function bsNormalizeGlitchFontSetting(){
 if(!saved||typeof saved!=='object')return false;
 if(typeof saved.glitchFontEnabled==='boolean')return false;
 saved.glitchFontEnabled=true;return true
}

const bsGlitchFontPromise=(async()=>{
 if(typeof FontFace!=='function'||!document.fonts)throw new Error('Browser FontFace API is unavailable');
 const url=new URL(BS_GLITCH_FONT_PATH,location.href);url.searchParams.set('_bs',GAME_VERSION);
 const face=new FontFace(BS_GLITCH_FONT_FAMILY,`url("${url.href}")`,{style:'normal',weight:'400'});
 const loaded=await face.load();
 document.fonts.add(loaded);
 bsGlitchFontReady=true;
 bsApplyUiFontTheme();
 return loaded
})().catch(err=>{
 bsGlitchFontReady=false;
 bsRuntime.fatal('font:glitch-goblin',err);
 bsApplyUiFontTheme();
 return null
});
// Join the boot asset gate so the first title/menu frame never races a fallback font.
// If it fails, the flight recorder logs it and the game stays on legacy monospace.
bsRequiredAssetPromises.push(bsGlitchFontPromise);
bsRequiredAssetMeta.push({path:BS_GLITCH_FONT_PATH,promise:bsGlitchFontPromise});

const _load0961Font=load;
load=()=>{
 _load0961Font();
 const changed=bsNormalizeGlitchFontSetting();
 bsApplyUiFontTheme();
 if(changed)save()
};
if(bsNormalizeGlitchFontSetting())save();
bsApplyUiFontTheme();

// Same high-resolution text path, same geometry and keyline; only the family changes.
bsDrawHiResText=function(t,px,py,size=8,col=C.white,align='left'){
 if(!bsUiTextFrameActive||uiTextCanvas.style.display==='none')return false;
 const s=String(t),fs=Math.max(6,Number(size)||8),weight=fs>=11?700:600,pt=bsTextScreenPoint(px,py);
 const family=(bsLegacyTextDepth>0||!bsGlitchFontActive())
  ?BS_LEGACY_UI_FONT
  :`"${BS_GLITCH_FONT_FAMILY}",${BS_LEGACY_UI_FONT}`;
 return bsDrawCachedText(s,pt,fs,col,align,family,weight)
};

// Dev-only escape hatch. ON is the new default; OFF restores the old global UI font instantly.
const _devRows0961Font=devRows;
devRows=()=>{
 const rows=_devRows0961Font();
 const row={
  label:'GLITCH GOBLIN FONT',
  type:'toggle',
  value:()=>bsGlitchFontReady?(bsGlitchFontSelected()?'ON':'OFF'):'LOAD ERR',
  confirm(){
   saved.glitchFontEnabled=!bsGlitchFontSelected();
   save();bsApplyUiFontTheme();uiBlip()
  }
 };
 const at=rows.findIndex(r=>r.label==='DOWNLOAD DIAG LOG');
 rows.splice(at>=0?at:rows.length,0,row);
 return rows
};
