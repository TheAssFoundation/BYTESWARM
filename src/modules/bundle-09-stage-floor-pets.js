'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-09-stage-floor-pets.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/85-stage-floors.js
// ============================================================================
// 0.9.272: repair the 0.9.269 recursion bug and record the dither contract.
let bsDitherDiag272={calls:0,helperCalls:0,fallbackCalls:0,lastAt:0};
function bsWithDitherCircle269(cx,cy,r,draw){
 bsDitherDiag272.calls++;
 const helper=bsGpu?.withDitherCircle224;
 const hasHelper=typeof helper==='function';
 if(hasHelper)bsDitherDiag272.helperCalls++;else bsDitherDiag272.fallbackCalls++;
 const now=performance.now();
 if(now-bsDitherDiag272.lastAt>=1000){
  bsDitherDiag272.lastAt=now;
  bsRuntime.diagnostics?.sample?.('dither:circle-contract-272',{
   hasHelper,helperType:typeof helper,
   calls:bsDitherDiag272.calls,
   helperCalls:bsDitherDiag272.helperCalls,
   fallbackCalls:bsDitherDiag272.fallbackCalls,
   circle:{x:Math.round(cx),y:Math.round(cy),radius:r},
   stack:String(new Error('dither-circle-272').stack||'').split('\n').slice(0,10)
  });
 }
 return hasHelper?helper.call(bsGpu,cx,cy,r,draw):draw();
}

// CC0 Crawl scenery: whole transparent source tiles, consistent bottom-center anchors.
const BS_SCENERY224=['crumbled_column','granite_stump_new','statue_cat','statue_orb','statue_sword','tree_1_yellow','tree_2_red','mangrove_1'];
// Per-stage pools: city ornaments, drain/marsh vegetation, industrial rubble,
// garden/nursery trees, graveyard/cathedral monuments and energy-site orbs.
const BS_SCENERY_STAGE_POOLS225=[
 [0,1,2,5,6], [0,1,7], [0,1,3,7], [0,1,4], [2,5,6,7],
 [2,3,4], [0,1,4], [0,1,3], [0,7,7], [0,1,2,4],
 [0,1,3], [0,1,4], [0,3,7], [0,1,4], [2,3,4,5],
 [0,1,3], [2,5,6,7], [0,2,3,4], [0,1,3], [0,2,3,4]
];
const bsSceneryImages224=BS_SCENERY224.map(()=>new Image());
const bsSceneryEntries224=bsTitleAssetEntries;
bsTitleAssetEntries=si=>[...bsSceneryEntries224(si),...BS_SCENERY224.map((name,i)=>bsEntry(bsSceneryImages224[i],`assets/scenery-224/${name}.png`))];
function bsSceneryRaw224(gx,gy,si){
 if(bgHash(gx,gy,22401+si*37)>=Math.min(1,.32*(bsPcgTuning208.scenery||0)))return null;
 const wx=gx*300+70+bgHash(gx,gy,22403+si)*160,wy=gy*300+70+bgHash(gx,gy,22409+si)*160;
 if(Math.hypot(wx,wy)<160)return null;
 const pool=BS_SCENERY_STAGE_POOLS225[((si%20)+20)%20].filter(i=>i<5);
 const art=pool[Math.floor(bgHash(gx,gy,22417+si)*pool.length)];
 return{gx,gy,wx,wy,art,scale:art>=5?2:1,key:`scenery:${si}:${gx}:${gy}`};
}
function bsForScenery224(fn,pad=88){
 if(!bsPcgBackgroundEnabled183())return;
 for(let gx=Math.floor((camX-pad)/300);gx<=Math.floor((camX+W+pad)/300);gx++)
 for(let gy=Math.floor((camY-pad)/300);gy<=Math.floor((camY+H+pad)/300);gy++){
  const p=bsPcgCachedPoint('scenery',gx,gy,stage);if(p&&bsImageReady(bsSceneryImages224[p.art]))fn(p);
 }
}
function bsDrawScenery224(){
 x.save();x.imageSmoothingEnabled=false;
 bsForScenery224(p=>bsQueueScenery224(p,()=>{const size=40*p.scale;x.drawImage(bsSceneryImages224[p.art],Math.round(p.wx-camX-size/2),Math.round(p.wy-camY-size),size,size)}));
 x.restore();
}
const bsSceneryCollision224=bsResolvePcgSolidCollision;
bsResolvePcgSolidCollision=(...args)=>{
 const result=bsSceneryCollision224(...args);
 if(player)bsForScenery224(p=>bsPushPlayerFootprint({shape:'rect',cx:p.wx,cy:p.wy-4*p.scale,rx:14*p.scale+player.r,ry:6*p.scale+player.r},p.key));
 return result;
};
// Twenty approved floors, one per stage. Only the active 2048px tile is resident.
const bsFloorImages217=BS_MAP_CATALOG.map(()=>new Image());
let bsFloorCanvas217=null,bsFloorStage217=-1;
const bsFloorTitleEntries217=bsTitleAssetEntries;
bsTitleAssetEntries=si=>[...bsFloorTitleEntries217(si),...BS_MAP_CATALOG.map((m,i)=>bsEntry(bsFloorImages217[i],`assets/map-floors/${m.id}.png`))];
function bsFloor217(si){
 if(bsFloorCanvas217&&bsFloorStage217===si)return bsFloorCanvas217;
 if(!bsImageReady(bsFloorImages217[si]))return null;
 if(bsFloorCanvas217)bsGpu.disposeBake192(bsFloorCanvas217);
 const c=document.createElement('canvas');c.width=c.height=2048;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
 for(let gy=0;gy<64;gy++)for(let gx=0;gx<64;gx++){
  const tile=(bsMapAccentCell(si,gx,gy)?4:0)+Math.floor(bgHash(gx,gy,921+si*43)*4);
  ctx.drawImage(bsFloorImages217[si],tile*32,0,32,32,gx*32,gy*32,32,32);
 }
 ctx.fillStyle=BS_MAP_CATALOG[si].tint;ctx.fillRect(0,0,2048,2048);
 bsFloorStage217=si;return bsFloorCanvas217=c;
}
bsDrawPcgFloor=(si=stage)=>{
 const c=bsFloor217(si);if(!c)return;
 x.save();x.imageSmoothingEnabled=false;
 for(let gy=Math.floor((camY+1024)/2048);gy<=Math.floor((camY+H+1024)/2048);gy++)
 for(let gx=Math.floor((camX+1024)/2048);gx<=Math.floor((camX+W+1024)/2048);gx++)x.drawImage(c,gx*2048-1024-camX,gy*2048-1024-camY,2048,2048);
 x.restore();
};
// Approved tiles replace district paint; live scenery retains its tuning and collision owners.
bsDrawPcgDistricts=()=>{};
bsGrassEnabled193=()=>bsPcgBackgroundEnabled183()&&bsEnvironmentPreferences193.grass;
const _bsPcgRawPoint159=bsPcgRawPoint159;
bsPcgRawPoint159=(kind,gx,gy,si)=>{
 const p=_bsPcgRawPoint159(kind,gx,gy,si),m=BS_WORLD192.min+96,M=BS_WORLD192.max-96;
 return p&&(p.wx<m||p.wx>M||p.wy<m||p.wy>M)?null:p;
};
const bsFloorTrapAnchor224=bsTrapAnchor;
bsTrapAnchor=(gx,gy,si=stage)=>{
 if(!bsPcgElementsEnabled193())return null;
 const p=bsFloorTrapAnchor224(gx,gy,si);return p&&Math.abs(p.wx)<8096&&Math.abs(p.wy)<8096?p:null;
};
bsPcgRawCache159.clear();bsPcgAcceptCache159.clear();bsClearWorldBakes192();
drawBackground=()=>{
 bsForegroundProps224.length=0;
 bsDrawPcgFloor(stage);
 if(bsPcgBackgroundEnabled183()){
 bsDrawPcgFloorDetails(stage);
 const weather=bsWeatherStateAt(time||0);bsDrawWeatherGroundAccumulation(weather);bsWeatherGroundShadow(weather);
 for(const mark of bsScorches)bsDrawScorch(mark);
 bsDrawPcgTraffic(stage);bsDrawPcgLifeField();bsDrawPcgProps();bsDrawNeonTechLayer();bsDrawPcgMegaProps(stage);bsDrawScenery224();
 }
 bsDrawStageTraps();if(!bsWorldArena192())bsDrawWorldBorder192();
};
// Normalize older object ids at the drawing boundary, once per object.
const bsFloorObjects217=bsDrawObjects;
bsDrawObjects=(...args)=>{
 for(const o of interactables){
  if(!(Number.isInteger(o.artId)&&o.artId>=0&&o.artId<16))o.artId=11;
 }
 return bsFloorObjects217(...args);
};

// Depth-sort foreground scenery after actors but before UI. The shader discards only
// scenery pixels in a feathered Bayer circle; no per-frame canvas copies/uploads.
const bsForegroundProps224=[];
function bsQueueScenery224(p,draw){
 if(player&&scene!=='title'&&p.wy+(+player.r||7)>player.y)bsForegroundProps224.push({y:p.wy,p,draw});else draw();
}
function bsForegroundOccludesPlayer278(p){
 if(!player||!p)return false;
 const scale=Math.max(1,+p.scale||1);
 const size=Math.max(32,+p.size||40*scale);
 const halfW=Math.max(20,size*.72);
 const height=Math.max(38,size*1.82);
 const dx=Math.abs(player.x-p.wx),dy=p.wy-player.y;
 const playerPad=Math.max(8,(+player.r||7)+5);
 return dy>=-playerPad*.25&&dy<=height+playerPad&&dx<=halfW+playerPad;
}
const bsDepthProp224=bsDrawPcgProp,bsDepthMega224=bsDrawPcgMega;
bsDrawPcgProp=(p,cfg,scatter=false)=>{if(scatter)return bsDepthProp224(p,cfg,true);bsQueueScenery224(p,()=>bsDepthProp224(p,cfg,false))};
bsDrawPcgMega=(p,cfg,scatter=false)=>{if(scatter)return bsDepthMega224(p,cfg,true);bsQueueScenery224(p,()=>bsDepthMega224(p,cfg,false))};
function bsDrawForegroundProps224(ox=0,oy=0){
 if(!player||!bsForegroundProps224.length)return;
 x.save();x.translate(ox,oy);x.imageSmoothingEnabled=false;
 try{
  const cx=player.x-camX+ox,baseR=Math.max(17,(+player.r||7)+10),r=baseR*1.5,baseY=player.y-camY-6+oy+baseR,cy=baseY-r;
  bsForegroundProps224.sort((a,b)=>a.y-b.y);
  for(const q of bsForegroundProps224){
   if(bsForegroundOccludesPlayer278(q.p))bsWithDitherCircle269(cx,cy,r,q.draw);
   else q.draw();
  }
 }finally{x.restore();bsForegroundProps224.length=0}
}

// ============================================================================
// MERGED FROM: src/modules/86-kitty-judgment.js
// ============================================================================
// 0.9.220 — TOO SOFT TOO FURRIEST
// One percent of normal runs schedule exactly one kitty judgment at a random gameplay time.
// PET continues the run. REFUSE is an intentional immediate, unavoidable defeat.

const BS_KITTY_RUN_KEY220='byteSwarmKittyJudgmentRunV1';
const BS_KITTY_CHANCE220=1/100;
const BS_KITTY_MIN_TIME220=45;
const BS_KITTY_MAX_TIME220=840;
const BS_KITTY_BUTTONS220=Object.freeze([
 {x:52,y:180,w:170,h:30,label:'PET THE KITTY'},
 {x:258,y:180,w:170,h:30,label:'REFUSE'}
]);
let bsKittyJudgment220={rolled:false,eligible:false,triggerAt:Infinity,triggered:false,resolved:false,active:false,selection:0,stage:-1,preview:false,previewResult:''};

function bsKittyNormalRun220(){
 if(typeof bsBossTestSession!=='undefined'&&bsBossTestSession)return false;
 const q=new URLSearchParams(location.search);
 for(const key of ['boss-test','combat-test','animation-test','enemy-animation-test','map-test','weather-test','trap-test','weapon-test'])if(q.has(key))return false;
 return true
}
function bsKittyPersist220(){
 try{localStorage.setItem(BS_KITTY_RUN_KEY220,JSON.stringify({rolled:bsKittyJudgment220.rolled,eligible:bsKittyJudgment220.eligible,triggerAt:bsKittyJudgment220.triggerAt,triggered:bsKittyJudgment220.triggered,resolved:bsKittyJudgment220.resolved,stage:bsKittyJudgment220.stage}))}catch(_){}
}
function bsKittyPreload220(){try{if(typeof bsEnsureCatAtlas==='function')bsEnsureCatAtlas('lucipurr')}catch(_){} }
function bsKittyArmFresh220(){
 const eligible=bsKittyNormalRun220()&&Math.floor(Math.random()*100)===0;
 bsKittyJudgment220={rolled:true,eligible,triggerAt:eligible?BS_KITTY_MIN_TIME220+Math.random()*(BS_KITTY_MAX_TIME220-BS_KITTY_MIN_TIME220):Infinity,triggered:false,resolved:false,active:false,selection:0,stage:((stage%20)+20)%20,preview:false,previewResult:''};
 if(eligible)bsKittyPreload220();bsKittyPersist220()
}
function bsKittyRestore220(){
 let savedState=null;try{savedState=JSON.parse(localStorage.getItem(BS_KITTY_RUN_KEY220)||'null')}catch(_){}
 const si=((stage%20)+20)%20;
 if(savedState&&savedState.rolled&&savedState.stage===si){
  bsKittyJudgment220={rolled:true,eligible:!!savedState.eligible,triggerAt:Number.isFinite(+savedState.triggerAt)?+savedState.triggerAt:Infinity,triggered:!!savedState.triggered,resolved:!!savedState.resolved,active:false,selection:0,stage:si,preview:false,previewResult:''};
  if(bsKittyJudgment220.eligible&&!bsKittyJudgment220.resolved)bsKittyPreload220();return
 }
 // Existing checkpoint from before this module: roll once for the remaining run, never repeatedly on reload.
 const eligible=bsKittyNormalRun220()&&time<BS_KITTY_MAX_TIME220-20&&Math.floor(Math.random()*100)===0;
 const lo=Math.max(time+20,BS_KITTY_MIN_TIME220),hi=Math.max(lo,BS_KITTY_MAX_TIME220);
 bsKittyJudgment220={rolled:true,eligible,triggerAt:eligible?lo+Math.random()*(hi-lo):Infinity,triggered:false,resolved:false,active:false,selection:0,stage:si,preview:false,previewResult:''};
 if(eligible)bsKittyPreload220();bsKittyPersist220()
}
function bsKittyTrigger220(){
 const k=bsKittyJudgment220;if(!k.eligible||k.triggered||k.resolved||!bsKittyNormalRun220())return false;
 k.triggered=true;k.active=true;k.selection=0;bsKittyPreload220();bsKittyPersist220();
 try{beep(880,.08,'triangle',.07);setTimeout(()=>beep(1320,.07,'triangle',.06),90)}catch(_){}
 return true
}
function bsKittyPreview220(){
 const q=new URLSearchParams(location.search),loopback=['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname);
 if(!loopback||!q.has('enemy-animation-test'))return false;
 bsKittyJudgment220={rolled:true,eligible:true,triggerAt:Number(time)||0,triggered:true,resolved:false,active:true,selection:0,stage:((stage%20)+20)%20,preview:true,previewResult:''};
 bsKittyPreload220();try{beep(880,.08,'triangle',.07);setTimeout(()=>beep(1320,.07,'triangle',.06),90)}catch(_){}return true
}
function bsKittyPet220(){
 const k=bsKittyJudgment220;if(!k.active)return;k.active=false;k.resolved=true;k.selection=0;k.previewResult=k.preview?'PET -> LIVE RUN CONTINUES':'';if(!k.preview)bsKittyPersist220();
 fxState.flash=Math.max(fxState.flash,.18);bossCall('PURRTOCOL ACCEPTED.',1.35,C.pink);try{beep(1240,.12,'triangle',.09)}catch(_){}
}
function bsKittyRefuse220(){
 const k=bsKittyJudgment220;if(!k.active)return;k.active=false;k.resolved=true;k.selection=1;k.previewResult=k.preview?'REFUSE -> LIVE RUN INSTANT DEATH':'';if(!k.preview)bsKittyPersist220();
 bossCall('YOU REFUSED THE KITTY.',1.1,C.red);try{beep(58,.34,'sawtooth',.14)}catch(_){}
 if(k.preview)return;
 // Preserve the normal defeat bookkeeping/summary while making refusal truly unavoidable.
 player.ghostMode=0;player.inv=0;player.armor=0;hurt(Math.max(999999,(player.max||100)*1000))
}
function bsKittyChoose220(index){index=index?1:0;bsKittyJudgment220.selection=index;index?bsKittyRefuse220():bsKittyPet220()}
function bsKittyInput220(){
 const k=bsKittyJudgment220,prev=pressed.ArrowLeft||pressed.a||pressed.ArrowUp||pressed.w,next=pressed.ArrowRight||pressed.d||pressed.ArrowDown||pressed.s,ok=pressed.Enter||pressed[' '];
 if(prev||next){k.selection=k.selection?0:1;try{uiBlip()}catch(_){}}
 if(ok)bsKittyChoose220(k.selection);
 for(const key in pressed)pressed[key]=false
}
function bsKittyPointer220(p){
 for(let i=0;i<BS_KITTY_BUTTONS220.length;i++){const b=BS_KITTY_BUTTONS220[i];if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){bsKittyJudgment220.selection=i;bsKittyChoose220(i);return true}}
 return true
}
function bsDrawKittyJudgment220(){
 const k=bsKittyJudgment220;if(!k.active)return;
 x.save();x.globalAlpha=.72;x.fillStyle='#02040b';x.fillRect(0,0,W,H);x.globalAlpha=1;
 if(typeof bsUiSection==='function')bsUiSection(28,24,W-56,H-48,C.pink,C.cyan);else{x.fillStyle='rgba(5,9,20,.97)';x.fillRect(28,24,W-56,H-48);x.strokeStyle=C.pink;x.strokeRect(28.5,24.5,W-57,H-49)}
 text('TOO SOFT TOO FURRIEST',W/2,48,13,C.pink,'center');
 text('PET THE CUTE CAT OR DIE.',W/2,69,8,C.white,'center');
 let catReady=false;
 try{const img=typeof bsEnsureCatAtlas==='function'?bsEnsureCatAtlas('lucipurr'):null;catReady=!!(img&&typeof bsImageReady==='function'&&bsImageReady(img));if(catReady){x.save();x.translate(W/2,118);bsDrawCatPetLocal('lucipurr',2.65,'walk',performance.now()/1000,1);x.restore()}}catch(_){}
 if(!catReady)text('=^.^=',W/2,122,18,C.cyan,'center');
 text('THE KITTY AWAITS YOUR MORAL DECISION.',W/2,153,6,C.muted,'center');
 for(let i=0;i<BS_KITTY_BUTTONS220.length;i++){const b=BS_KITTY_BUTTONS220[i];drawBigButton(b.x,b.y,b.w,b.h,b.label,k.selection===i,i?C.red:C.cyan)}
 text(activeInput==='touch'?'TAP WISELY':'LEFT / RIGHT · CONFIRM',W/2,229,6,C.muted,'center');
 x.restore()
}

const _bsKittyStart220=start;
start=(...args)=>{const r=_bsKittyStart220(...args);bsKittyArmFresh220();return r};
const _bsKittyResume220=resume;
resume=(...args)=>{const r=_bsKittyResume220(...args);if(scene==='play')bsKittyRestore220();return r};
const _bsKittyInputBase220=input;
input=()=>bsKittyJudgment220.active?bsKittyInput220():_bsKittyInputBase220();
const _bsKittyUpdate220=update;
update=dt=>{
 if(bsKittyJudgment220.active)return;
 const r=_bsKittyUpdate220(dt);
 if(scene==='play'&&bsKittyJudgment220.eligible&&!bsKittyJudgment220.triggered&&!bsKittyJudgment220.resolved&&time>=bsKittyJudgment220.triggerAt)bsKittyTrigger220();
 return r
};
const _bsKittyDraw220=draw;
draw=()=>{const r=_bsKittyDraw220();if(bsKittyJudgment220.active)bsDrawKittyJudgment220();return r};
const _bsKittyRoutePointer220=bsRoutePointer199;
bsRoutePointer199=e=>{if(bsKittyJudgment220.active){if(e.type==='pointerdown')bsKittyPointer220({x:e.x,y:e.y});return}return _bsKittyRoutePointer220(e)};

window.ByteSwarmKittyJudgment220=Object.freeze({
 chance:BS_KITTY_CHANCE220,minTime:BS_KITTY_MIN_TIME220,maxTime:BS_KITTY_MAX_TIME220,
 inspect:()=>({...bsKittyJudgment220}),preview:bsKittyPreview220
});
