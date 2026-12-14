'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-08-world-tuning-review.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/77-baked-world.js
// ============================================================================
// All 20 stages share a finite extent; each retains its authored procedural seed/art.
// Only static terrain is baked on first visit, then reused. Props stay live so
// their motion, emissives and player-reactive materials retain their real time.
// A bounded GPU LRU avoids
// allocating a 16K world texture (or keeping twenty worlds resident).
const BS_WORLD192=Object.freeze({size:16384,min:-8192,max:8192,border:16});
const bsWorldBake192={tiles:new Map(),key:null,bytes:0,bakes:0,hits:0,evictions:0,invalidations:0,bakeMs:0,maxBakeMs:0};
const BS_BAKE_WORLD192=new URLSearchParams(location.search).get('diag-bake')!=='off';
function bsWorldArena192(){return typeof bsBossTestSession!=='undefined'&&!!bsBossTestSession}
function bsWorldClamp192(v,lo,hi){return Math.max(lo,Math.min(hi,v))}
function bsWorldClampPlayer192(){
 if(!player||bsWorldArena192())return;
 const margin=BS_WORLD192.border+Math.max(1,+player.r||7);
 player.x=bsWorldClamp192(player.x,BS_WORLD192.min+margin,BS_WORLD192.max-margin);
 player.y=bsWorldClamp192(player.y,BS_WORLD192.min+margin,BS_WORLD192.max-margin);
}
function bsSyncWorldCamera192(){
 if(!player)return;bsWorldClampPlayer192();
 camX=bsWorldClamp192(player.x-W/2,BS_WORLD192.min,BS_WORLD192.max-W);
 camY=bsWorldClamp192(player.y-H/2,BS_WORLD192.min,BS_WORLD192.max-H);
}
function bsWorldClampCamera192(){
 if(bsWorldArena192())return;
 camX=bsWorldClamp192(camX,BS_WORLD192.min,BS_WORLD192.max-W);camY=bsWorldClamp192(camY,BS_WORLD192.min,BS_WORLD192.max-H);
}
const _bsWorldCollision192=resolvePlayerDecorCollision;
resolvePlayerDecorCollision=(...args)=>{const r=_bsWorldCollision192(...args);bsWorldClampPlayer192();return r};
const _bsWorldUpdate192=update;
update=dt=>{const r=_bsWorldUpdate192(dt);if(scene==='play'&&!bsWorldArena192()){bsWorldClampPlayer192();bsWorldClampCamera192()}return r};
// Disallow decorative/trap anchors in the boundary corridor. Rendering and
// collisions use the same raw point cache, so no invisible wall is introduced.
const _bsWorldRawPoint192=bsPcgRawPoint159;
bsPcgRawPoint159=(kind,gx,gy,si)=>{
 const p=_bsWorldRawPoint192(kind,gx,gy,si),m=BS_WORLD192.min+96,M=BS_WORLD192.max-96;
 return p&&(p.wx<m||p.wx>M||p.wy<m||p.wy>M)?null:p;
};
bsPcgRawCache159.clear();bsPcgAcceptCache159.clear();
// Pick an available off-screen side directly, including at map corners.
const _bsWorldEdge192=edge;
edge=()=>{
 if(bsWorldArena192())return _bsWorldEdge192();
 const cx=bsWorldClamp192(camX,BS_WORLD192.min,BS_WORLD192.max-W),cy=bsWorldClamp192(camY,BS_WORLD192.min,BS_WORLD192.max-H),sides=[],pad=80,m=BS_WORLD192.min+32,M=BS_WORLD192.max-32;
 if(cx-pad>=m)sides.push(0);if(cx+W+pad<=M)sides.push(1);if(cy-pad>=m)sides.push(2);if(cy+H+pad<=M)sides.push(3);
 const side=sides[Math.floor(Math.random()*sides.length)];
 if(side===0||side===1)return{x:side===0?cx-pad:cx+W+pad,y:rand(Math.max(m,cy),Math.min(M,cy+H))};
 return{x:rand(Math.max(m,cx),Math.min(M,cx+W)),y:side===2?cy-pad:cy+H+pad};
};
function bsClampBreakableWorld192(o){
 if(!bsWorldArena192()){
  const m=BS_WORLD192.min+32,M=BS_WORLD192.max-32;
  if(o.x<m||o.x>M||o.y<m||o.y>M)Object.assign(o,edge());
 }
 return o;
}
function bsClearWorldBakes192(){
 for(const tile of bsWorldBake192.tiles.values())bsGpu.disposeBake192(tile.image);
 bsWorldBake192.tiles.clear();bsWorldBake192.bytes=0;bsWorldBake192.key=null;
}
function bsWorldBakeScale192(){return Math.min(bsNativeRenderScale(),bsMobileEffectsDisabled()?2:8)}
function bsWorldBakeBudget192(){return(bsMobileEffectsDisabled()?48:128)*1024*1024}
function bsWorldBakeKey192(){return`${stage}|${bsWorldBakeScale192()}|${bsEffectsEnabled()}|${bsShadowsEnabled()}|${bsGrassEnabled193()}`}
let bsWorldBaking211=false;
function bsWorldTile192(gx,gy){
 const s=bsWorldBake192,key=`${gx}:${gy}`;let tile=s.tiles.get(key);
 if(tile){s.tiles.delete(key);s.tiles.set(key,tile);s.hits++;return tile}
 const scale=bsWorldBakeScale192(),bytes=W*H*scale*scale*4;
 while(s.tiles.size&&s.bytes+bytes>bsWorldBakeBudget192()){
  const first=s.tiles.keys().next().value,old=s.tiles.get(first);bsGpu.disposeBake192(old.image);s.tiles.delete(first);s.bytes-=old.bytes;s.evictions++;
 }
 const oldCamX=camX,oldCamY=camY,oldTime=time,oldPlayer=player,oldVisual=bsVisualScale,oldScene=scene,stamp=performance.now();
 try{
  camX=gx*W;camY=gy*H;time=0;player={x:1e9,y:1e9,r:7};bsVisualScale=()=>1;scene='play';
  bsWorldBaking211=true;const image=bsGpu.bakeScene192(()=>{
   rect(0,0,W,H,C.night);bsDrawPcgFloor(stage);bsDrawPcgDistricts(stage);bsDrawPcgFloorDetails(stage);
  },scale);
  tile={gx,gy,image,bytes};s.tiles.set(key,tile);s.bytes+=bytes;s.bakes++;return tile;
 }finally{
  bsWorldBaking211=false;camX=oldCamX;camY=oldCamY;time=oldTime;player=oldPlayer;bsVisualScale=oldVisual;scene=oldScene;
  const ms=performance.now()-stamp;s.bakeMs+=ms;s.maxBakeMs=Math.max(s.maxBakeMs,ms);
 }
}
function bsDrawWorldBorder192(){
 const m=BS_WORLD192.min,M=BS_WORLD192.max,b=BS_WORLD192.border,col=bsPcgCfg(stage).accents[0];
 x.save();x.globalAlpha=1;x.fillStyle='#080e1c';
 for(const [wx,wy,w,h] of [[m,m,b,M-m],[M-b,m,b,M-m],[m,m,M-m,b],[m,M-b,M-m,b]]){
  if(wx+w<camX||wx>camX+W||wy+h<camY||wy>camY+H)continue;
  x.fillRect(wx-camX,wy-camY,w,h);x.strokeStyle=col;x.lineWidth=2;x.strokeRect(wx-camX+2,wy-camY+2,w-4,h-4);
 }
 x.restore();
}
const _bsUnbakedBackground192=drawBackground;
drawBackground=()=>{
 if(!BS_BAKE_WORLD192||!bsPcgBackgroundEnabled183()||bsWorldArena192()){_bsUnbakedBackground192();return}
 const key=bsWorldBakeKey192();if(bsWorldBake192.key!==key){bsClearWorldBakes192();bsWorldBake192.key=key}
 const gx0=Math.floor(camX/W),gx1=Math.floor((camX+W-.001)/W),gy0=Math.floor(camY/H),gy1=Math.floor((camY+H-.001)/H);
 x.save();x.imageSmoothingEnabled=false;
 for(let gy=gy0;gy<=gy1;gy++)for(let gx=gx0;gx<=gx1;gx++){const tile=bsWorldTile192(gx,gy);x.drawImage(tile.image,gx*W-camX,gy*H-camY,W,H)}
 x.restore();
 const weather=bsWeatherStateAt(time||0);bsDrawWeatherGroundAccumulation(weather);bsWeatherGroundShadow(weather);
 for(const mark of bsScorches)bsDrawScorch(mark);
 // Match the original live painter order. Material wrappers include holograms;
 // no separate overlay pass, which would draw those projections twice.
 bsDrawPcgTraffic(stage);bsDrawPcgLifeField();bsDrawPcgProps();bsDrawNeonTechLayer();bsDrawStageTraps();bsDrawPcgMegaProps(stage);bsDrawWorldBorder192();
};
// Living grass and scorch decals are independent of the static scenery tiles.
const _bsWorldReset192=reset;
reset=()=>{bsClearWorldBakes192();const r=_bsWorldReset192();bsSyncWorldCamera192();return r};
const _bsWorldResume192=resume;
resume=(...args)=>{const result=_bsWorldResume192(...args),done=v=>{if(player&&!bsWorldArena192())bsSyncWorldCamera192();return v};return result&&typeof result.then==='function'?result.then(done):done(result)};
window.ByteSwarmBakedWorld192={bounds:BS_WORLD192,clear:bsClearWorldBakes192,snapshot:()=>({enabled:BS_BAKE_WORLD192,worldSize:BS_WORLD192.size,stage:stage+1,tiles:bsWorldBake192.tiles.size,bytes:bsWorldBake192.bytes,budgetBytes:bsWorldBakeBudget192(),bakes:bsWorldBake192.bakes,hits:bsWorldBake192.hits,evictions:bsWorldBake192.evictions,invalidations:bsWorldBake192.invalidations,bakeMs:bsWorldBake192.bakeMs,maxBakeMs:bsWorldBake192.maxBakeMs,camera:{x:camX,y:camY},note:'Only static floor, districts and floor details cached in bounded GPU chunks. Props, neon, mega props, grass, weather, hazards, traffic and breakables render live.'})};
const _bsWorldInspect192=bsRuntime.inspect;
bsRuntime.inspect=()=>({..._bsWorldInspect192(),bakedWorld:ByteSwarmBakedWorld192.snapshot()});

// ============================================================================
// MERGED FROM: src/modules/78-pcg-tuning.js
// ============================================================================
// Percentages multiply authored stage probabilities, with deterministic occupancy retained.
const BS_PCG_DEFAULTS208=Object.freeze({floorProps:15,scenery:35,mega:25,neon:50,traps:100,detail:200,traffic:100,grassPlacement:100,grassFill:30,grassInteraction:140});
const BS_PCG_LABELS208={floorProps:'FLOOR PROP DENSITY',scenery:'SCATTERED SCENERY',mega:'MEGA PROPS',neon:'NEON PROPS',traps:'STAGE TRAPS',detail:'FLOOR DETAILS',traffic:'PACKET TRAFFIC',grassPlacement:'GRASS CLUSTER PLACEMENTS',grassFill:'GRASS WITHIN CLUSTERS',grassInteraction:'GRASS INTERACTION STRENGTH'};
function bsMigratePcgTuning222(){
 let changed=false;saved.pcgTuning=saved.pcgTuning&&typeof saved.pcgTuning==='object'?{...saved.pcgTuning}:{};
 // Preserve the older general scenery migration first.
 if(!saved.sceneryDefaults211){
  const old={mega:100,detail:100,grassFill:100,grassInteraction:100};
  for(const [key,value] of Object.entries(old))if(saved.pcgTuning[key]===value){saved.pcgTuning[key]=BS_PCG_DEFAULTS208[key];changed=true}
  saved.devSettingsVisible=false;if(saved.joystickOpacity==null||saved.joystickOpacity===35)saved.joystickOpacity=20;
  saved.sceneryDefaults211=true;changed=true
 }
 // 0.9.222 restores the atlas floor props and makes one slider own actual PCG placement
 // probability for both prop layers. Untouched 30/30 saves become authored 100% density;
 // explicit old custom values are folded into one percentage instead of discarded.
 if(!saved.floorPropsDensity222){
  const p0=Number.isFinite(+saved.pcgTuning.prop0)?+saved.pcgTuning.prop0:null,p1=Number.isFinite(+saved.pcgTuning.prop1)?+saved.pcgTuning.prop1:null;
  if(!Number.isFinite(+saved.pcgTuning.floorProps)){
   if(p0===30&&p1===30)saved.pcgTuning.floorProps=100;
   else if(p0!=null||p1!=null){const a=p0??p1,b=p1??p0;saved.pcgTuning.floorProps=Math.round((a+b)/2)}
   else saved.pcgTuning.floorProps=100
  }
  delete saved.pcgTuning.prop0;delete saved.pcgTuning.prop1;saved.floorPropsDensity222=true;changed=true
 }else{
  if('prop0' in saved.pcgTuning||'prop1' in saved.pcgTuning){delete saved.pcgTuning.prop0;delete saved.pcgTuning.prop1;changed=true}
 }
 // Adopt the playtested defaults once for untouched old values; retain custom tuning.
 if(!saved.sceneryDefaults226){
  const previous={floorProps:100,mega:30,neon:100,detail:35,grassPlacement:65};
  for(const [key,value] of Object.entries(previous))if(saved.pcgTuning[key]===value)saved.pcgTuning[key]=BS_PCG_DEFAULTS208[key];
  saved.sceneryDefaults226=true;changed=true;
 }
 return changed
}
function bsRefreshPcgTuning208(invalidate=true){
 const input=saved.pcgTuning||{},next={};
 for(const [key,def] of Object.entries(BS_PCG_DEFAULTS208))next[key]=Number.isFinite(+input[key])?Math.max(0,Math.min(key==='grassInteraction'?400:200,Math.round(+input[key]))):def;
 saved.pcgTuning=next;bsPcgTuning208=Object.fromEntries(Object.entries(next).map(([k,v])=>[k,v/100]));
 if(invalidate){bsClearWorldBakes192();bsPcgRawCache159.clear();bsPcgAcceptCache159.clear();bsPcgLightCacheKey='';bsPcgLightCache=[]}
}
if(bsMigratePcgTuning222())save();
bsRefreshPcgTuning208(false);
function bsSetPcgTuning208(key,value){
 if(!(key in BS_PCG_DEFAULTS208)||!Number.isFinite(value))return;
 saved.pcgTuning[key]=value;bsRefreshPcgTuning208(key!=='grassInteraction');save()
}
const _bsDevRowsPcg208=devRows;
devRows=()=>[..._bsDevRowsPcg208(),...Object.keys(BS_PCG_DEFAULTS208).map(key=>({
 label:BS_PCG_LABELS208[key],type:'rangeSaved',value:()=>`${saved.pcgTuning[key]}%`,
 adjust(dir){bsSetPcgTuning208(key,saved.pcgTuning[key]+dir*5)}
})),{label:'RESET PCG TUNING',type:'action',value:()=> 'DEFAULTS',confirm(){saved.pcgTuning={...BS_PCG_DEFAULTS208};saved.floorPropsDensity222=true;bsRefreshPcgTuning208();save()}}];
// Cloud restore/load may replace the saved object, including an old prop0/prop1 schema.
const _bsLoadPcg208=load;
load=(...args)=>{const result=_bsLoadPcg208(...args);if(bsMigratePcgTuning222())save();bsRefreshPcgTuning208();return result};
const _bsInspectTuning208=bsRuntime.inspect;
function bsMenuValues208(rows,dev=false){return rows.filter(r=>r.type!=='action').map(r=>{
 let value;try{value=dev?devDisplayValue(r):typeof r.value==='function'?r.value():r.value}catch(e){value=`UNAVAILABLE: ${e.message}`}
 return{label:r.label,key:r.key||null,value:value??null}
})}
bsRuntime.inspect=()=>({..._bsInspectTuning208(),menuSettings:{
 settings:bsMenuValues208(settingsRows()),developer:bsMenuValues208(devRows(),true),
 devTuning:{...saved.dev},pcgTuning:{...saved.pcgTuning},environment:{...bsEnvironmentPreferences193},
 bindings:{...saved.keyBindings},accessibility:{reducedFlashes:saved.reducedFlashes,screenShake:saved.screenShake,highContrastTelegraphs:saved.highContrastTelegraphs,smallTextScale:saved.smallTextScale},
 selectedCharacter:saved.selectedCharacter,selectedPet:saved.selectedPet,
 metaPowers:Object.fromEntries(['hp','power','luck','haste','armor','magnet','speed','greed','knowledge','radius','rerolls'].map(k=>[k,saved[k]??0])),
 note:'PCG percentages multiply authored placement probabilities; FLOOR PROP DENSITY controls both deterministic atlas-prop layers. 0 disables a layer; probabilities saturate at 100%. Cluster placement and fill are independent. No cloud keys or credentials exported.'
}});
window.ByteSwarmPcgTuning208={set:bsSetPcgTuning208,snapshot:()=>({...saved.pcgTuning})};

// Bake living art once per stage, NOT the world position or interaction. Each
// visible tuft is one textured quad with cheap root-anchored sway/player bending.
const _bsDrawLifeArt208=bsDrawPcgLife;
let bsGrassAtlas208=null,bsGrassAtlasStage208=-1;
function bsClearGrassAtlas208(){if(bsGrassAtlas208)bsGpu.disposeBake192(bsGrassAtlas208);bsGrassAtlas208=null;bsGrassAtlasStage208=-1}
function bsGetGrassAtlas208(cfg){
 if(bsGrassAtlas208&&bsGrassAtlasStage208===stage)return bsGrassAtlas208;
 bsClearGrassAtlas208();const old={camX,camY,time,player};
 try{
  camX=camY=0;player={x:1e9,y:1e9};
  bsGrassAtlas208=bsGpu.bakeScene192(()=>{
   for(let variant=0;variant<4;variant++)for(let frame=0;frame<8;frame++){
    time=frame/4;_bsDrawLifeArt208({wx:frame*60+30,wy:variant*60+42,size:1,phase:0,variant,density:5,key:'__grass_atlas__'},cfg);
   }
  },2,true);bsGrassAtlasStage208=stage;return bsGrassAtlas208;
 }finally{camX=old.camX;camY=old.camY;time=old.time;player=old.player}
}
bsDrawPcgLife=(g,cfg)=>{
 if(!g||!bsGrassEnabled193()||bsDestroyedGrass.has(g.key))return;
 const px=Math.round(g.wx-camX),py=Math.round(g.wy-camY);if(px<-35||px>W+35||py<-35||py>H+35)return;
 const atlas=bsGetGrassAtlas208(cfg),frame=Math.floor((time+g.phase)*4)%8,v=g.variant%4,size=g.size||1;
 const bend=Math.sin(time*2+g.phase)*1.7+bsGrassBend208(g);
 x.save();x.translate(px,py);x.transform(1,0,-bend/20,1,0,0);
 // Bake images expose logical source dimensions, independent of texture resolution.
 x.drawImage(atlas,frame*60,v*60,60,60,-30*size,-42*size,60*size,60*size);x.restore();
};
const _bsSetEnvironmentGrass208=bsSetEnvironment193;
bsSetEnvironment193=(key,value)=>{_bsSetEnvironmentGrass208(key,value);if(!bsGrassEnabled193())bsClearGrassAtlas208()};

// ============================================================================
// MERGED FROM: src/modules/79-wave-onboarding.js
// ============================================================================
// ============================================================================
// ENEMY WAVE ACTION OWNER
// ============================================================================
// INTENT:
// Own random traversal-wave spawning, motion, dash protection and diagnostics.
// Announcement presentation belongs to the central callout owner.
//
// OWNS: wave spawn/motion, dash protection, wave diagnostics.
// READS: enemy allocator/state, camera/world bounds, input, bossCall().
// EXPOSES: bsSpawnSweepWave144(requested), ByteSwarmWave208.showCallout(...).
// CHANGE NOTES:
// 0.9.283 - deleted wave-local callout state/rendering; routes announcements to
//           the single callout owner with a 2-second lifetime.
// ============================================================================
const BS_WAVES208=['sweep','diagonal','ring','snake','horde'];
let bsWaveLast208='',bsDashGuard208=0;
window.ByteSwarmWave208=Object.freeze({showCallout:(message,col=C.orange)=>bossCall(message,2,col)});
bsSpawnSweepWave144=(requested)=>{
 if(scene!=='play'||bsWorldArena192()||enemies.length>=50)return 0;
 const available=BS_WAVES208.filter(k=>k!==bsWaveLast208),kind=BS_WAVES208.includes(requested)?requested:available[Math.floor(Math.random()*available.length)];
 bsWaveLast208=kind;
 const horizontal=Math.random()<.5,edge=horizontal?W:H,cross=horizontal?H:W;
 let sign=Math.random()<.5?1:-1;
 const origin=horizontal?camX:camY;
 if(origin-40<BS_WORLD192.min+32)sign=-1;
 if(origin+edge+40>BS_WORLD192.max-32)sign=1;
 const serial=++bsSweepSerial144,gapAtStart=Math.random()<.5,count=kind==='horde'?48:36;
 const cx=camX+W/2,cy=camY+H/2,radius=Math.hypot(W,H)/2+36,speed=kind==='horde'?25:kind==='ring'?24:48;
 let spawned=0;
 for(let i=0;i<count;i++){
  if(enemies.length>=50)break;
  const lane=i%18,row=Math.floor(i/18),along=42+lane*(cross-52)/17;
  let px,py,vx=0,vy=0,angle=0;
  if(kind==='ring'){
   // A deliberately missing arc gives the player an exit before the ring closes.
   angle=(i/(count-1)*Math.PI*1.78)+(gapAtStart?0:Math.PI);
   px=cx+Math.cos(angle)*radius;py=cy+Math.sin(angle)*radius;vx=-Math.cos(angle)*speed;vy=-Math.sin(angle)*speed;
  }else{
   const transverse=gapAtStart?along:cross-along;
   const longitudinal=sign===1?-36-row*16:edge+36+row*16;
   px=camX+(horizontal?longitudinal:transverse);py=camY+(horizontal?transverse:longitudinal);
   vx=horizontal?sign*speed:0;vy=horizontal?0:sign*speed;
   if(kind==='diagonal'){vx+=horizontal?0:sign*speed*.45;vy+=horizontal?sign*speed*.45:0}
  }
  if(px<BS_WORLD192.min+20||px>BS_WORLD192.max-20||py<BS_WORLD192.min+20||py>BS_WORLD192.max-20)continue;
  // Use the single-spawn chain, not the NG+ wrapper that can emit three enemies.
  const before=enemies.length;_enemy0820(false);if(enemies.length===before)break;
  const e=enemies[enemies.length-1];bsClearStatusSource(e);e.rareBurstVariant=false;e.minuteElite=false;e.x=px;e.y=py;e.type='bug';e.elite=false;e.boss=false;e.outline=false;e.r=5;
  e.hp=e.max=kind==='horde'?Math.max(1,4+time*.012):Math.max(5,10+time*.025);e.damage=kind==='horde'?3:6;e.speed=0;e.shot=999;
  e.bsSweep144=serial;e.bsSweepVX144=vx;e.bsSweepVY144=vy;e.bsSweepLife144=kind==='ring'?(radius-40)/speed:(edge+150)/speed;
  e.bsWave208={kind,vx,vy,horizontal,age:0,phase:lane*.32};spawned++;
 }
 if(spawned)bossCall(({sweep:'SWEEP · FIND THE OPEN END',diagonal:'CROSSCUT · DASH THROUGH',ring:'ENCIRCLED · FIND THE BREAK',snake:'SERPENT · WATCH THE WEAVE',horde:'HORDE · MOW THEM DOWN'})[kind],2,C.orange);
 return spawned;
};
const _bsDash208=bsTryDash128;
bsTryDash128=()=>{const ok=_bsDash208();if(ok){bsDashGuard208=.18;bsTutorialEvent208('dash')}return ok};
if(window.ByteSwarmDashPass)window.ByteSwarmDashPass.tryDash=bsTryDash128;
const _bsHurt208=hurt;
hurt=(...args)=>{if(bsDashGuard208>0&&scene==='play')return;return _bsHurt208(...args)};
const _bsResetWave208=reset;
reset=(...args)=>{bsDashGuard208=0;bsWaveLast208='';return _bsResetWave208(...args)};
const _bsUpdateWave208=update;
update=dt=>{
 if(scene==='play'&&bsSystemGlitchFreeze<=0){
  for(const e of enemies){const w=e.bsWave208;if(!e.bsSweep144||!w)continue;w.age+=dt;
   if(w.kind==='snake'){const weave=Math.cos(w.age*2.5+w.phase)*27;e.bsSweepVX144=w.vx+(w.horizontal?0:weave);e.bsSweepVY144=w.vy+(w.horizontal?weave:0)}
  }
 }
 const result=_bsUpdateWave208(dt);
 if(scene==='play'&&bsSystemGlitchFreeze<=0)bsDashGuard208=Math.max(0,bsDashGuard208-dt);
 return result;
};
function bsSetJoystick208(value){saved.joystickOpacity=Math.max(0,Math.min(100,Math.round(value)));save()}
function bsJoystickOpacity208(){return Number.isFinite(saved.joystickOpacity)?saved.joystickOpacity:20}
const BS_JOYSTICK_CIRCLE211=Array.from({length:64},(_,i)=>[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]);
function bsJoystickCircle211(cx,cy,r){x.beginPath();for(let i=0;i<64;i++){const p=BS_JOYSTICK_CIRCLE211[i];if(i)x.lineTo(cx+p[0]*r,cy+p[1]*r);else x.moveTo(cx+p[0]*r,cy+p[1]*r)}x.closePath()}
const _bsControlsLines208=bsControlsLines144;
bsControlsLines144=()=>[['JOYSTICK OPACITY',`${bsJoystickOpacity208()}% · TAP BAR / LEFT-RIGHT`],..._bsControlsLines208()];
const _bsControlsInput208=bsInputControls199;
bsInputControls199=()=>{if(pressed.ArrowLeft||pressed.a)bsSetJoystick208(bsJoystickOpacity208()-5);if(pressed.ArrowRight||pressed.d)bsSetJoystick208(bsJoystickOpacity208()+5);pressed.ArrowLeft=pressed.ArrowRight=pressed.a=pressed.d=false;return _bsControlsInput208()};
function bsDrawJoystick208(){
 if(scene!=='play'||!player||bsJoystickOpacity208()===0)return;
 // Mouse and touch share this held-pointer drag state. Click-to-move targets
 // must not leave a joystick behind after the pointer has been released.
 if(touch.id===null||!bsInput199.pointers.get(touch.id)?.dragged)return;
 const ox=touch.ox,oy=touch.oy,dx=touch.x-ox,dy=touch.y-oy;
 const length=Math.hypot(dx,dy);if(length<1)return;
 const scale=Math.min(.5,14/length),alpha=x.globalAlpha;x.globalAlpha=bsJoystickOpacity208()/100;
 x.strokeStyle=C.cyan;x.lineWidth=.75;bsJoystickCircle211(ox,oy,14);x.stroke();
 x.beginPath();x.moveTo(ox,oy);x.lineTo(ox+dx*scale,oy+dy*scale);x.stroke();
 x.fillStyle=C.cyan;bsJoystickCircle211(ox+dx*scale,oy+dy*scale,3);x.fill();x.globalAlpha=alpha;
}
const _bsDrawJoystick208=draw;
draw=()=>{_bsDrawJoystick208();bsDrawJoystick208();if(scene==='controls'&&bsControlsScroll144===0){rect(62,62,356,3,C.muted);rect(62,62,356*bsJoystickOpacity208()/100,3,C.cyan)}};
const _bsInspectWave208=bsRuntime.inspect;
bsRuntime.inspect=()=>({..._bsInspectWave208(),waveTraining:{lastPattern:bsWaveLast208,dashProtectionSeconds:.18,joystickOpacity:bsJoystickOpacity208(),tutorial:bsTutorialState208}});

// ============================================================================
// MERGED FROM: src/modules/80-local-polish.js
// ============================================================================
// Weather is independently optional on every device; general FX remains separate.
function bsWeatherEffectsEnabled212(){return saved.weatherEffects!==false}
const _bsWeatherRows212=settingsRows;
settingsRows=()=>{const rows=_bsWeatherRows212();rows.splice(rows.findIndex(r=>r.label==='SHADOWS')+1,0,{label:'WEATHER EFFECTS',type:'toggle',value:()=>bsWeatherEffectsEnabled212()?'ON':'OFF',confirm(){saved.weatherEffects=!bsWeatherEffectsEnabled212();save();uiBlip()}});return rows};
// Same obstacle-independent attraction as elite stashes, clamped against overshoot.
function bsPullPickup212(drop,dt){
 if(!player||drop.taken)return;
 const dx=player.x-drop.x,dy=player.y-drop.y,boost=player.magnetBoost>0;
 const range=Math.max(32,player.magnet||0)*(boost?20:1);
 if(dx*dx+dy*dy<range*range){const step=Math.min(1,Math.max(0,dt)*(boost?11:5));drop.x+=dx*step;drop.y+=dy*step}
}

// ============================================================================
// MERGED FROM: src/modules/81-combat-review.js
// ============================================================================
// Reviewed weapon identities. Cosmetic caches have fixed keys; trails use the
// existing particle pool and a hard shared budget. No per-frame canvas creation.
const BS_REVIEW_COLORS212={wand:'#69efff',axe:'#ffe0a0',aura:'#a50932',orb:'#189aff',fireball:'#65cfff',ice:'#86eeff',spark:'#ffce35',shuriken:'#ff284a',flame:'#ff951c',holy:'#ffffff',bomb:'#ff303b',laser:'#70e8ff',fork:'#efff16',saw:'#ad632d',shield:'#4aff80',mace:'#db55ff',comet:'#64daff',slime:'#8fff36',bone:'#ffffff',rose:'#cbff47',void:'#6b19b6',boomer:'#ead4ad',drill:'#dce4ed',star:'#ff8a8d',bubble:'#ffffff',tooth:'#ff1835',mushroom:'#d5f637',cross:'#ff39d4',cannon:'#fff0ac',boombox:'#f663ff',mirror:'#bffaff',phoenix:'#ff9c32',rainbow:'#ff71ff'};
// Exported lab cooldowns are the unmodified per-rank baseline, in seconds.
const BS_REVIEW_CD213={"wand":[1,1,2.6,2.5,2.4,2.3,2.25,2,2.25],"needle":[1.7,1.6,1.5,1.4,1.3,1.2,1.1,1,2.25],"spark":[1.9,1.8,1.7,1.6,1.4,1.3,1.2,1.1,1],"fork":[1.4,1.35,1.3,1.25,1.2,1.15,1.1,1.05,1],"drill":[2,1.9,1.8,1.7,1.6,1.5,1.4,1.3,1],"mushroom":[2,1.9,1.8,1.7,1.6,1.5,1.4,1.3,1.4],"rainbow":[2,1.9,1.8,1.7,1.6,1.5,1.4,1.3,1.1]};
BS_REVIEW_CD213.ice=[1.6,1.5,1.4,1.2,1.1,1,.9,.8,.7];
const BS_REVIEW_DURATION213={wand:.5,ice:.5,needle:.5,shuriken:.5,axe:.7,fireball:.7};
function bsReviewScale213(w,key){
 if(key==='duration')return BS_REVIEW_DURATION213[w.key]||1;
 if(key==='velocity')return w.key==='slime'&&!w.evolved&&w.level===8?.65:1;
 return w.evolved&&w.key==='drill'?.85:1;
}
const BS_REVIEW_FILES213=['needle','mace','comet','meteor','tooth','cannon','phoenix'];
const BS_REVIEW_FILES212=['axe','fireball','ice','ice-evo','shuriken','shield','drill','mirror'];
const BS_REVIEW_FILES214=['bone'];
const bsReviewImages212=Object.fromEntries([...BS_REVIEW_FILES212,...BS_REVIEW_FILES213,...BS_REVIEW_FILES214].map(k=>[k,new Image()]));
const _bsReviewAssets212=bsGameplayCommonAssetEntries;
bsGameplayCommonAssetEntries=()=>[..._bsReviewAssets212(),...BS_REVIEW_FILES212.map(k=>bsEntry(bsReviewImages212[k],`assets/weapon-review-212/${k}.png`)),...BS_REVIEW_FILES213.map(k=>bsEntry(bsReviewImages212[k],`assets/weapon-review-213/${k}.png`)),...BS_REVIEW_FILES214.map(k=>bsEntry(bsReviewImages212[k],`assets/weapon-review-214/${k}.png`))];
const bsReviewSpriteCache212=new Map(),bsReviewGlowCache212=new Map();
const BS_REVIEW_LARGE212=new Set(['wand','axe','orb','saw','bone','mirror']);
const BS_REVIEW_TINT212=new Set(['aura','orb','fireball','spark','flame','fork','saw','mace','comet','rose','void']);
function bsReviewGlow212(col){
 let c=bsReviewGlowCache212.get(col);if(c)return c;
 c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,1,32,32,32);r.addColorStop(0,col);r.addColorStop(.22,col+'c0');r.addColorStop(1,col+'00');g.fillStyle=r;g.fillRect(0,0,64,64);bsReviewGlowCache212.set(col,c);return c;
}
function bsReviewSprite212(key,evolved,frame=0){
 const id=key+':'+Number(evolved)+':'+frame;let c=bsReviewSpriteCache212.get(id);if(c)return c;
 const replacement=key==='ice'&&evolved?'ice-evo':key==='star'?'meteor':key,img=bsReviewImages212[replacement],sp=weaponSprites[key];
 c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 if(img){bsRequire(bsImageReady(img),'Review projectile unavailable: '+replacement,'weapon-review');g.drawImage(img,frame*128,0,128,128,0,0,96,96)}
 else{bsRequire(sp&&weaponArtReady,'Weapon art unavailable: '+key,'weapon-review');g.drawImage(weaponArt[sp[0]],sp[1]%3*512,Math.floor(sp[1]/3)*512,512,512,0,0,96,96)}
 if(evolved&&key==='fireball'){const pixels=g.getImageData(0,0,96,96),d=pixels.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const heat=Math.pow((d[i]+d[i+1]+d[i+2])/765,2);d[i]=25+230*heat;d[i+1]=105+150*heat;d[i+2]=210+45*heat}g.putImageData(pixels,0,0)}
 else if(evolved&&BS_REVIEW_TINT212.has(key)){g.globalCompositeOperation='source-atop';g.globalAlpha=.62;g.fillStyle=BS_REVIEW_COLORS212[key];g.fillRect(0,0,96,96)}
 if(key==='shuriken'&&evolved){const mask=document.createElement('canvas');mask.width=mask.height=96;const m=mask.getContext('2d');m.drawImage(c,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#ff2145';m.fillRect(0,0,96,96);g.globalAlpha=1;g.globalCompositeOperation='destination-over';for(const [dx,dy]of [[-2,0],[2,0],[0,-2],[0,2]])g.drawImage(mask,dx,dy)}
 bsReviewSpriteCache212.set(id,c);return c;
}
function bsReviewDrawGlow212(px,py,r,col,alpha=.6){if(!bsEffectsEnabled())return;x.save();x.globalCompositeOperation='lighter';x.globalAlpha*=alpha;x.drawImage(bsReviewGlow212(col),px-r,py-r,r*2,r*2);x.restore()}
function bsReviewParticle212(px,py,vx,vy,life,col){if(!bsEffectsEnabled()||particles.length>=900)return null;const p=bsPushParticleBase212(px,py,vx,vy,life,col);p.maxLife212=life;return p}
const bsPushParticleBase212=bsPushParticle;
bsPushParticle=(px,py,vx,vy,life,col)=>{
 if(particles.length>=900)return null;
 const p=bsPushParticleBase212(px,py,vx,vy,life,col);p.maxLife212=life;
 if(particles.length<900){const q=bsPushParticleBase212(px+.7,py-.7,vx*.9+3,vy*.9-3,life,col);q.maxLife212=life}return p;
};
function bsReviewBurst212(px,py,col,count=12,life=.4){for(let i=0;i<count;i++){const a=i*Math.PI*2/count;bsReviewParticle212(px,py,Math.cos(a)*24,Math.sin(a)*24,life,col)}}
function bsReviewCount212(w){return Math.max(1,Math.min(bsProjectileCap(),Math.round(w.shots||1)))}
function bsReviewTargets212(n){
 const list=bsBalance123DistinctTargets(Math.max(6,n));for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list;
}
const bsReviewQueue212=[],bsReviewQueuePool212=[];
function bsReviewEnqueue212(w,delay,index){if(bsReviewQueue212.length>=64)return;const q=bsReviewQueuePool212.pop()||{};q.key=w.key;q.delay=delay;q.index=index;bsReviewQueue212.push(q)}
function bsReviewBead212(w,index){
 const t=bsWeaponTarget();if(!t)return;const a=Math.atan2(t.y-player.y,t.x-player.x),needle=w.key==='needle';
 const spacing=Math.max(.035,Math.min(.18,w.cd/bsReviewCount212(w)*.85)),speed=needle?.43:Math.max(.58,(w.evolved?24:14)/(spacing*w.speed));
 const b=bsPatternBullet(w,t,a,{speed,life:needle?2.88:2.75,r:needle?1.7:2.35,pierce:needle?player.pierce+(w.evolved?2:0):Math.max(player.pierce,w.evolved?1:0),damage:needle?.26:1,wandGuide:!needle,guidePhase:.08,retargetPhase:.45,freeTarget:true});
 if(b){if(!needle&&w.evolved)b.bsReviewBounce212=1;if(needle&&w.evolved){const side=index%2?1:-1;b.x+=-Math.sin(a)*side*2.5;b.y+=Math.cos(a)*side*2.5}}
}
const _bsReviewQueueTick212=bsQueueTick;
bsQueueTick=dt=>{for(let i=0;i<bsReviewQueue212.length;){const q=bsReviewQueue212[i];q.delay-=dt;if(q.delay>0){i++;continue}if(weapons[q.key]?.level>0)bsReviewBead212(weapons[q.key],q.index);bsReviewQueue212.splice(i,1);bsReviewQueuePool212.push(q)}return _bsReviewQueueTick212(dt)};
function bsReviewSerial212(w){const n=bsReviewCount212(w),spacing=w.key==='needle'?.10:Math.max(.035,Math.min(.18,w.cd/n*.85));bsReviewBead212(w,0);for(let i=1;i<n;i++)bsReviewEnqueue212(w,i*spacing,i);weaponBlip(w)}
bsBalance123Needle=bsReviewSerial212;
function bsReviewSpread212(w){
 const targets=bsReviewTargets212(bsReviewCount212(w));if(!targets.length&&!['comet','star'].includes(w.key))return;
 const n=bsReviewCount212(w);for(let i=0;i<n;i++){
  const t=targets.length?targets[i%targets.length]:null,a=t?Math.atan2(t.y-player.y,t.x-player.x):0,slot=(i-(n-1)/2)*4;
  let opt={ox:-Math.sin(a)*slot,oy:Math.cos(a)*slot,freeTarget:true};
  if(w.key==='axe')Object.assign(opt,{type:'axe',speed:.86,life:1.9,damage:1.18,r:5.5});
  if(w.key==='fireball')Object.assign(opt,{speed:.88,life:1.55,accel:.28,damage:1.08,r:4.2});
  if(w.key==='boomer')Object.assign(opt,{type:'axe',speed:1.08,life:w.evolved?3.2:2.2,returnAt:.68+i*.035,r:5.2,damage:1.06});
  if(w.key==='cannon')Object.assign(opt,{speed:.88,life:1.85,r:7.2,damage:1.35});
  if(w.key==='phoenix')Object.assign(opt,{speed:.94,life:1.55,turn:(i%2?1:-1)*.62,home:.16,damage:.72});
  let angle=a;
  if(w.key==='star'){const tx=camX+16+Math.random()*(W-32),ty=camY+16+Math.random()*(H-32),sy=Math.max(camY+2,ty-100),sx=Math.max(camX+2,tx-24),dx=tx-sx,dy=ty-sy;Object.assign(opt,{x:sx,y:sy,speed:1.18,life:Math.hypot(dx,dy)/(w.speed*player.velocity*1.18),r:5.1,damage:.92});angle=Math.atan2(dy,dx)}
  if(w.key==='comet'){const tx=camX+20+Math.random()*(W-40),ty=camY+20+Math.random()*(H-40);Object.assign(opt,{x:tx-30,y:ty-110,speed:1.06,life:Math.hypot(30,110)/(w.speed*player.velocity*1.06),r:5.3,damage:1.16});angle=Math.atan2(110,30)}
  const b=bsPatternBullet(w,t,angle,opt);if(b&&w.key==='fireball'&&w.evolved)b.bsBlastRadiusMult=2;
  if(b&&w.key==='boomer'&&w.evolved){b.bsRecursiveReturn=true;b.bsRecursiveReturnLeft=1}
 }
 weaponBlip(w);
}
bsBalance123Fireball=bsReviewSpread212;bsBalance123Boomer=bsReviewSpread212;
const _bsReviewShoot212=shoot;
shoot=w=>{
 if(!w||!['wand','axe','comet','star','cannon','phoenix'].includes(w.key))return _bsReviewShoot212(w);
 const fire=()=>w.key==='wand'?bsReviewSerial212(w):bsReviewSpread212(w);fire();
 w._bsQuantityCarry143=(w._bsQuantityCarry143||0)+Math.max(0,items.projectileQuantity?.level||0)*BS_PROJECTILE_QUANTITY_PER_TIER143;
 if(w._bsQuantityCarry143>=1){w._bsQuantityCarry143-=1;fire()}
};
bsBalance123Shuriken=w=>{const n=bsReviewCount212(w),phase=bsWeaponPatternSerial*.41;for(let i=0;i<n;i++)bsPatternBullet(w,null,phase+i*Math.PI*2/n,{speed:.98,life:1.62,turn:.38,freeTarget:true,damage:.9});weaponBlip(w)};
bsBalance123Cross=w=>{const n=bsReviewCount212(w),phase=bsWeaponPatternSerial*.29;for(let i=0;i<n;i++)bsPatternBullet(w,null,phase+i*Math.PI*2/n,{speed:1.04,life:1.7,freeTarget:true,pierce:player.pierce+3,turn:.10});weaponBlip(w)};
bsBalance123Bubble=w=>{const t=bsWeaponTarget();if(!t)return;const n=bsReviewCount212(w),a=Math.atan2(t.y-player.y,t.x-player.x);for(let i=0;i<n;i++){const off=(i-(n-1)/2)*(w.evolved?27.4*Math.max(1,player.radius):12),b=bsPatternBullet(w,t,a,{ox:-Math.sin(a)*off,oy:Math.cos(a)*off,speed:.34,life:w.evolved?3.1:2.65,r:w.evolved?5.72:4.4,grow:w.evolved?2.99:2.3,maxR:w.evolved?11.7:9,damage:.58,skipArt:true,freeTarget:true});if(b){b.bsBubble123=true;b.bsBuoyPhase=0}}weaponBlip(w)};
const _bsReviewAura212=bsBalance123Aura;
bsBalance123Aura=w=>{const i=rings.length;_bsReviewAura212(w);for(let j=i;j<rings.length;j++){rings[j].life*=8;rings[j].maxLife*=8;rings[j].evolved=!!w.evolved}};
function bsReviewBeam212(w,ox,oy,a,length,width,damage){const b=bsPatternBullet(w,null,a,{x:ox,y:oy,speed:w.key==='laser'?1.1:0,life:w.key==='laser'?1.6:.18,r:width/2,pierce:99,damage,freeTarget:true,skipArt:true});if(b){b.bsBeamLength212=length;b.bsBeamAngle212=a;b.bsBeamWidth=width}return b}
bsBalance123Laser=w=>{const list=bsReviewTargets212(bsReviewCount212(w));for(let i=0;i<bsReviewCount212(w)&&list.length;i++){const t=list[i%list.length],a=Math.atan2(t.y-player.y,t.x-player.x);bsReviewBeam212(w,player.x+Math.cos(a)*(24+2*w.level)/4-Math.sin(a)*i*4,player.y+Math.sin(a)*(24+2*w.level)/4+Math.cos(a)*i*4,a,(24+2*w.level)/4,2+(.3*w.level),.55)}weaponBlip(w)};
bsBalance123RainbowSegments=(w,ox,oy,a,range,width,amount)=>{bsReviewBeam212(w,ox+Math.cos(a)*range,oy+Math.sin(a)*range,a,range,width,amount)};
evo.laser[1]='PEW PEW BEAM';evo.phoenix[1]='PHOENIX RAGE';
function bsReviewHits212(b,e){if(!b.bsBeamLength212)return dist(e,b)<e.r+b.r;const a=b.bsBeamAngle212,len=b.bsBeamLength212;return bsLineDistance(e.x,e.y,b.x,b.y,b.x-Math.cos(a)*len,b.y-Math.sin(a)*len)<e.r+b.r}
function bsReviewImpact212(b,e){
 if(b.asset==='ice'){for(let i=0;i<16;i++){const a=i*Math.PI/8,p=bsReviewParticle212(e.x,e.y,Math.cos(a)*30,Math.sin(a)*30,.4,'#9decff');if(p){p.bsIceShard212=true;p.evolved212=!!b.evo;p.angle212=a}}}
 else if(b.asset==='bubble'||b.asset==='drill'||b.evo&&['saw','orb'].includes(b.asset))bsReviewBurst212(e.x,e.y,b.asset==='bubble'?'#ffffff':(['saw','orb'].includes(b.asset)?'#fff5ac':BS_REVIEW_COLORS212[b.asset]),8);
 if(b.asset==='cross'&&!b.bsCrossBounced213){b.bsCrossBounced213=true;const speed=bsProjectileMotion179(b).speed,a=Math.random()*Math.PI*2;b.vx=Math.cos(a)*speed;b.vy=Math.sin(a)*speed;b.angle=a}
 if(b.bsReviewBounce212>0){b.bsReviewBounce212=0;let next=null,best=Infinity;for(const t of bsWeaponCandidates245(e.x,e.y,240)){if(!(t.hp>0)||t===e||b.hits?.includes(t))continue;const d=(t.x-b.x)**2+(t.y-b.y)**2;if(d<best){best=d;next=t}}if(next){const speed=bsProjectileMotion179(b).speed,a=Math.atan2(next.y-b.y,next.x-b.x);b.vx=Math.cos(a)*speed;b.vy=Math.sin(a)*speed;b.angle=b.bsDesiredAngle=a;b.bsHomeTarget=next;b.targetBoss=null;b.bsGuideTick=.12;b.bsRetargetTick=.5}}
}
// Sprite facing is independent of orbital motion: shields stay upright, mirrors
// face outward, saw teeth visibly rotate at a readable speed.
drawArtShot=b=>{
 const frame=['fireball','ice'].includes(b.asset)?Math.floor((b.bsAge||0)*9)%4:0,img=bsReviewSprite212(b.asset,!!b.evo,frame);
 let size=b.type==='orb'?18:b.type==='axe'?16:13;if(b.evo)size*=1.35*(BS_REVIEW_LARGE212.has(b.asset)?1.3:1);
 const angle=b.asset==='shield'?0:b.asset==='mirror'?Math.atan2(b.y-player.y,b.x-player.x)+Math.PI:b.asset==='saw'?time*12:b.asset==='orb'?time*24:b.asset==='boomer'?(b.bsAge||0)*12:b.asset==='shuriken'?(b.bsAge||time)*6:b.asset==='axe'||b.asset==='bone'?b.spin:(bsReviewImages212[b.asset]||b.asset==='star')?bsProjectileMotion179(b).angle:b.type==='orb'?b.spin:(b.angle||0)+(weaponFacing[b.asset]||0)+(['bone','cross','bomb'].includes(b.asset)?b.spin:0);
 x.save();x.translate(b.x,b.y-(b.asset==='bomb'?(b.arcY||0):0));x.rotate(angle);x.drawImage(img,-size/2,-size/2,size,size);x.restore();
};
const _bsReviewDrawShot212=drawShot;
drawShot=b=>{
 const col=b.asset==='rainbow'?['#ff4f70','#ffb34f','#fff05f','#6cff91','#62dfff','#9d6cff'][Math.floor(time*6)%6]:BS_REVIEW_COLORS212[b.asset]||b.col,beat=b.asset==='tooth'?.4+.6*Math.pow(Math.max(0,Math.sin(time*7)),3):1;
 if(b.evo&&b.asset!=='bubble')bsReviewDrawGlow212(b.x,b.y-(b.asset==='bomb'?(b.arcY||0):0),Math.max(13,b.r*3.5)*(['mace','slime','rose'].includes(b.asset)?.5:1),col,(b.asset==='rose'?.18:b.asset==='cannon'?.36:.72)*beat);
 else if(b.asset==='laser')bsReviewDrawGlow212(b.x,b.y,7,'#68ddff',.3);
 if(b.bsBeamLength212){const len=b.bsBeamLength212,w=b.bsBeamWidth,a=b.bsBeamAngle212;x.save();x.translate(b.x,b.y);x.rotate(a);
  if(b.evo&&bsEffectsEnabled()){x.globalAlpha=.35;for(const off of [-2,2]){x.fillStyle=off<0?'#ea61ff':'#55eaff';x.fillRect(-len,off*Math.sin(time*9)-w/2,len,w)}}
  x.globalAlpha=1;const colors=b.asset==='rainbow'?['#ff4f70','#ffb34f','#fff05f','#6cff91','#62dfff','#9d6cff']:['#68ddff','#efffff','#68ddff'];for(let i=0;i<colors.length;i++){x.fillStyle=colors[(i+(b.evo&&b.asset==='rainbow'?Math.floor(time*6):0))%colors.length];x.fillRect(-len,-w/2+i*w/colors.length,len,w/colors.length+.1)}x.restore();return;
 }
 if(b.bsReflectedShot212){const s=b.bsReflectedShot212;s.x=b.x;s.y=b.y;s.vx=b.vx;s.vy=b.vy;s.spin=b.spin;bsDrawReflected212(s);return}
 // The old short line tail is disabled at emission, not hidden behind particles.
 if(b.asset==='wand'){bsReviewDrawGlow212(b.x,b.y,7,'#47baff',.4);x.save();x.fillStyle='#65dfff';bsReviewCircle212(b.x,b.y,b.evo?3.2:2.3);x.fill();x.fillStyle='#e7ffff';bsReviewCircle212(b.x-.6,b.y-.6,.8);x.fill();x.restore();return}
 if(b.asset==='mace'){x.save();x.strokeStyle='#b6b9c5';x.lineWidth=1;const dx=b.x-player.x,dy=b.y-player.y,len=Math.hypot(dx,dy),n=Math.max(1,Math.ceil(len/4));for(let i=0;i<n;i++){const t=i/n;x.beginPath();x.ellipse(player.x+dx*t,player.y+dy*t,2,1,Math.atan2(dy,dx),0,Math.PI*2);x.stroke()}x.restore();return drawArtShot(b)}
 if(b.asset==='bone'||BS_REVIEW_FILES213.includes(b.asset)||b.asset==='star')return drawArtShot(b);
 if(b.bsBubble123){if(b.evo)bsReviewDrawGlow212(b.x,b.y,b.r*1.4,'#c7efff',.16);x.save();x.globalCompositeOperation='source-over';x.globalAlpha=.25;x.fillStyle='#89dcff';bsReviewCircle212(b.x,b.y,b.r);x.fill();x.globalAlpha=.65;x.strokeStyle=b.evo?'#ffffff':'#91e8ff';x.lineWidth=.7;x.stroke();x.restore();return}
 if(b.bsSlimeWave&&b.vx<0){x.save();x.translate(b.x*2,0);x.scale(-1,1);_bsReviewDrawShot212(b);x.restore();return}
 return _bsReviewDrawShot212(b);
};
function bsDrawReflected212(s){bsDrawEnemyShot212(s);if(s.type==='storeShot')bsDrawStoreShot212(s)}
const _bsReviewReflect212=bsBalance123ReflectShot;
bsBalance123ReflectShot=(node,s)=>{const count=bullets.length,copy={type:s.type,r:s.r,style:s.style,kind:s.kind,fanned:s.fanned,bsAssholeStatusShot:s.bsAssholeStatusShot,bsAssholeStatusKey:s.bsAssholeStatusKey,bsBossArtId:s.bsBossArtId,bsGyroVariant:s.bsGyroVariant,bsAssholeCol:s.bsAssholeCol};_bsReviewReflect212(node,s);if(bullets.length>count){bullets.at(-1).bsReflectedShot212=copy;bsReviewBurst212(node.x,node.y,'#c8faff',12)}};
const _bsReviewPattern212=bsPatternBullet;
bsPatternBullet=(w,t,a,opt={})=>{const b=_bsReviewPattern212(w,t,a,opt);if(b){if(['star','comet'].includes(w.key)){b.x=Math.max(camX+2,Math.min(camX+W-2,b.x));b.y=Math.max(camY+2,Math.min(camY+H-2,b.y))}if(!window.ByteSwarmCombatLab212){b.life*=bsReviewScale213(w,'duration');const v=bsReviewScale213(w,'velocity'),r=bsReviewScale213(w,'radius');b.vx*=v;b.vy*=v;b.r*=r}b.bsTrail=0;if(w.key==='mace')b.pierce=99;if(w.key==='slime'){b.vx*=.65;b.vy*=.65}}return b};
const _bsReviewUpdate212=update;
let bsReviewTrailClock212=0;
update=dt=>{const result=_bsReviewUpdate212(dt);if(scene!=='play')return result;bsPoolCompact('bullet',bullets,b=>{const inside=b.type==='orb'||b.bsTether||b.x>=camX&&b.x<=camX+W&&b.y>=camY&&b.y<=camY+H;if(!inside){b.life=0;b.exploded=true}return b.life>0});bsReviewTrailClock212-=dt;if(bsReviewTrailClock212<=0){bsReviewTrailClock212=.06;if(bsEffectsEnabled())for(const b of bullets){if(b.life<=0||!bsWorldPointVisible(b.x,b.y,24)||b.bsBeamLength212||b.type==='orb'&&b.asset!=='saw')continue;if(particles.length>=900)break;const col=b.evo?BS_REVIEW_COLORS212[b.asset]:b.col;bsReviewParticle212(b.x,b.y-(b.asset==='bomb'?(b.arcY||0):0),-(b.vx||0)*.035,-(b.vy||0)*.035,.32,col||'#ffffff');bsReviewParticle212(b.x+.5,b.y-.5-(b.asset==='bomb'?(b.arcY||0):0),2,2,.24,b.evo&&b.asset==='slime'?'#ffef38':col||'#ffffff');if(b.evo&&b.asset==='cannon')bsReviewParticle212(b.x,b.y,0,18,1,'#fff0ad')}}return result};
const _bsReviewReset212=reset;
reset=()=>{bsReviewQueuePool212.push(...bsReviewQueue212.splice(0));bsReviewTrailClock212=0;return _bsReviewReset212()};
window.ByteSwarmCombatReview212={queue:bsReviewQueue212,spriteCache:bsReviewSpriteCache212,glowCache:bsReviewGlowCache212,particleCap:900};

function bsReviewCircle212(px,py,r){x.beginPath();for(let i=0;i<64;i++){const v=BS_JOYSTICK_CIRCLE211[i];if(i)x.lineTo(px+v[0]*r,py+v[1]*r);else x.moveTo(px+v[0]*r,py+v[1]*r)}x.closePath()}
bsBalance123BubbleCircle=bsReviewCircle212;
function bsReviewTrapAngle212(a,kind){if(kind==='cryoCone')return a.phase*.73+a.variant*Math.PI*.5+Math.sin(time*.8+a.phase)*1.1;return a.phase+.45*Math.sin(time*.31+a.phase)+.28*Math.sin(time*.73+a.phase*2)}
function bsReviewPincer212(a){return .48+Math.sin(time*.65+a.phase)*.4}
function bsReviewJaw212(p){return p<.60?1.25:p<.69?1.25*(1-(p-.60)/.09):p<.80?0:1.25*Math.min(1,(p-.80)/.20)}
const _bsReviewTrapHit212=bsTrapHitsPlayer;
bsTrapHitsPlayer=(a,cfg,ph,dt)=>{
 const dx=player.x-a.wx,dy=player.y-a.wy,d=Math.hypot(dx,dy),p=ph.p,pr=Math.max(4,+player.r||7),linePad=pr*.85;
 if(cfg.kind==='cryoCone'){if(!bsTrapActiveWindow(p,.63,.79)||d>86+pr||d<Math.max(0,8-pr))return false;const z=Math.atan2(dy,dx)-bsReviewTrapAngle212(a,cfg.kind);return Math.abs(Math.atan2(Math.sin(z),Math.cos(z)))<.31+Math.asin(Math.min(.9,pr/Math.max(10,d)))}
 if(cfg.kind==='pincer'){if(!bsTrapActiveWindow(p,.60,.76)||d>76+pr)return false;const base=a.phase*.41+a.variant*Math.PI*.5,arm=bsReviewPincer212(a);return [-arm,arm].some(z=>bsLineDistance(player.x,player.y,a.wx,a.wy,a.wx+Math.cos(base+z)*72,a.wy+Math.sin(base+z)*72)<4+linePad)}
 if(cfg.kind==='needleBloom'){if(!bsTrapActiveWindow(p,.60,.75)||d<Math.max(0,12-pr)||d>62+pr)return false;const z=Math.atan2(dy,dx)-bsReviewTrapAngle212(a,cfg.kind),step=Math.PI/4;return Math.abs(Math.atan2(Math.sin(z-Math.round(z/step)*step),Math.cos(z-Math.round(z/step)*step)))<.045+Math.asin(Math.min(.9,pr/Math.max(12,d)))}
 if(cfg.kind==='cathedralCross'){if(!bsTrapActiveWindow(p,.60,.80))return false;const angle=bsReviewJaw212(p);return [-angle,angle].some(z=>bsLineDistance(player.x,player.y,a.wx-52*Math.cos(z),a.wy-52*Math.sin(z),a.wx+52*Math.cos(z),a.wy+52*Math.sin(z))<6+linePad)}
 return _bsReviewTrapHit212(a,cfg,ph,dt);
};
const _bsReviewTrapDraw212=bsDrawStageTrap;
bsDrawStageTrap=(a,cfg)=>{
 if(!['cryoCone','pincer','needleBloom','cathedralCross'].includes(cfg.kind))return _bsReviewTrapDraw212(a,cfg);
 const p=bsTrapPhase(a,cfg).p,col=bsTrapColors();bsDrawTrapBase(a,cfg,col,p);x.save();x.translate(a.wx-camX,a.wy-camY);x.globalAlpha=bsTrapActiveWindow(p,.55,.83)?.85:.28;x.strokeStyle=col.a;x.fillStyle=col.b;x.lineWidth=1.5;
 if(cfg.kind==='cryoCone'){x.rotate(bsReviewTrapAngle212(a,cfg.kind));x.beginPath();x.moveTo(7,0);x.lineTo(82,-26);x.lineTo(82,26);x.closePath();x.stroke();for(let q=20;q<80;q+=15)x.fillRect(q,-1,7,3)}
 if(cfg.kind==='pincer'){x.rotate(a.phase*.41+a.variant*Math.PI*.5);const arm=bsReviewPincer212(a);for(const z of [-arm,arm]){x.save();x.rotate(z);x.fillRect(5,-1,70,3);for(let q=12;q<70;q+=12)x.fillRect(q,-4,3,9);x.restore()}}
 if(cfg.kind==='needleBloom'){x.rotate(bsReviewTrapAngle212(a,cfg.kind));for(let i=0;i<8;i++){x.rotate(Math.PI/4);x.fillRect(12,-1,50,2);x.fillRect(57,-3,7,6)}}
 if(cfg.kind==='cathedralCross'){x.strokeRect(-58,-52,116,104);const angle=bsReviewJaw212(p);for(const z of [-angle,angle]){x.save();x.rotate(z);x.fillRect(-52,-2,104,4);for(let q=-48;q<=48;q+=12)x.fillRect(q,-5,3,10);x.restore()}x.fillRect(-5,-5,10,10)}x.restore();
};
// Trap stun now shares the timed player-status system.

bsBalance123DrawHoly=q=>{
 if(q.telegraph>0)return;const sx=q.x-camX,sy=q.y-camY,p=1-q.life/q.maxLife;
 if(q.evolved)bsReviewDrawGlow212(sx,sy,q.radius*1.4,'#ffffff',.14*Math.sin(Math.PI*p));
 x.save();x.fillStyle=q.evolved?'#ffffff':'#8fefff';for(let i=0;i<16;i++){const phase=(p*2.1+i*.173+q.seed*.01)%1,px=sx+Math.sin(i*5.13+q.seed)*q.radius*.72,py=sy-q.radius*.95+phase*q.radius*1.9;x.globalAlpha=.8*(1-phase);x.beginPath();x.moveTo(px,py-3);x.quadraticCurveTo(px+3,py+2,px,py+2);x.quadraticCurveTo(px-3,py+2,px,py-3);x.fill()}x.restore();
};
const _bsReviewBass212=bsBalance123Bass;
bsBalance123Bass=w=>{const start=bsBassPulses.length;_bsReviewBass212(w);for(let i=start;i<bsBassPulses.length;i++)bsBassPulses[i].shape212=3+i-start};
bsBalance123DrawBass=q=>{if(q.delay>0)return;const p=1-q.life/q.maxLife,r=q.maxR*(.08+.92*p),sx=q.x-camX,sy=q.y-camY,fade=Math.sin(Math.PI*Math.min(1,p));if(q.evolved)bsReviewDrawGlow212(sx,sy,r,'#f663ff',fade*.35);x.save();x.strokeStyle='#e887ff';x.lineWidth=1.5;x.globalAlpha=fade*.8;x.beginPath();for(let i=0;i<=96;i++){const a=i*Math.PI/48,rr=r*(1+.065*Math.sin(a*(q.shape212||3)+q.seed));i?x.lineTo(sx+Math.cos(a)*rr,sy+Math.sin(a)*rr):x.moveTo(sx+Math.cos(a)*rr,sy+Math.sin(a)*rr)}x.closePath();x.stroke();x.restore()};
const _bsReviewDamage212=damage;
damage=(e,n,col,heal,key)=>{const result=_bsReviewDamage212(e,n,col,heal,key);if(key==='boombox'&&weapons.boombox.evolved&&e?.hp>0&&!bsCrowdControlImmune(e)){const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy)||1;e.knockVX=(e.knockVX||0)+dx/d*45;e.knockVY=(e.knockVY||0)+dy/d*45}return result};
const _bsReviewSpark212=bsBalance123Spark,_bsReviewFork212=bsBalance123Fork;
bsBalance123Spark=w=>{const start=bsBalanceArcs.length;_bsReviewSpark212(w);for(let i=start;i<bsBalanceArcs.length;i++){bsBalanceArcs[i].col=w.evolved?'#ffce35':'#67eaff';bsBalanceArcs[i].phase212=!!w.evolved}};
bsBalance123Fork=w=>{const start=bsBalanceArcs.length;_bsReviewFork212(w);if(w.evolved)for(let i=start;i<bsBalanceArcs.length;i++)bsBalanceArcs[i].col='#efff16'};
const _bsReviewArcDraw212=bsBalance123DrawArc;
bsBalance123DrawArc=a=>{if(a.phase212&&bsEffectsEnabled()){x.save();x.translate(Math.sin(time*18)*2,-1.5);_bsReviewArcDraw212(a);x.restore()}return _bsReviewArcDraw212(a)};
const _bsReviewUpgrade212=applyUpgrade;
applyUpgrade=u=>{const result=_bsReviewUpgrade212(u);if(u[0]==='evolve'&&u[1]==='fireball')weapons.fireball.shots=6;if(u[0]==='evolve'&&u[1]==='bubble')weapons.bubble.shots=5;return result};

// ============================================================================
// MERGED FROM: src/modules/82-review-tips.js
// ============================================================================
// Mechanics reference uses the same paused, keyboard/pad/touch menu routing.
function bsDrawHailWarning213(px,py,p){
 x.fillStyle='#c9f2ff';for(let i=0;i<12;i++){const a=i*Math.PI/6,rr=4+12*p;x.beginPath();x.moveTo(px+Math.cos(a)*rr,py+Math.sin(a)*rr-2);x.lineTo(px+Math.cos(a)*rr+1,py+Math.sin(a)*rr);x.lineTo(px+Math.cos(a)*rr,py+Math.sin(a)*rr+2);x.lineTo(px+Math.cos(a)*rr-1,py+Math.sin(a)*rr);x.closePath();x.fill()}
}
let bsTipsPage213=0;
const BS_TIPS213=[
 ['SURVIVE, COLLECT, REPEAT',[
  'Weapons attack automatically. Keep moving and make room.',
  'Collect gems for experience; each level gives an upgrade.',
  'Coins buy permanent Meta Powerups between runs. Spend them!',
  'Byte Runner fires faster at player levels 1 and 2 only.',
  'At level 3 that opening boost ends. Your build takes over.',
  'Food restores 15% of maximum HP. Save it when healthy.',
  'Break props for drops. Magnets pull distant gems to you.'
 ]],
 ['BUILD FOR THE FIGHT',[
  'Crowd clearing and boss killing are different jobs.',
  'A huge area attack can clear weak enemies but struggle',
  'against one tough boss. Mix focused hits with area damage.',
  'Cooldown, damage, quantity, area and pierce change your build.',
  'Enemy resistances can blunt your favorite damage family.',
  'Mix damage types instead of relying on one element.',
  'A bad matchup should change your plan, not end your run.'
 ]],
 ['EVOLUTIONS AND PERMANENT POWER',[
  'Level weapons up to their maximum rank to prepare an evo.',
  'Each evolution needs its matching passive item.',
  'Open EVOLUTIONS from Pause to see the exact combinations.',
  'Elite stash rewards can help complete your build.',
  'Run weapons and items reset; purchased Meta Powerups stay.',
  'Boss cores unlock characters and pets between runs.',
  'Clearing stages opens new stages; clear all 20 for NG+.'
 ]],
 ['DASH THROUGH TROUBLE',[
  'Dash grants damage immunity during its active dash frames.',
  'Time it to cross danger; immunity ends when the dash ends.',
  'Dash recharges automatically. Leave yourself a landing route.',
  'Touch: drag to move, then tap with another finger to dash.',
  'Mouse: drag or click to move; right-click to dash.',
  'Keyboard: Space. Controller: A. Bindings can be changed.',
  'The movement joystick appears only while you drag.'
 ]],
 ['TRAPS AND STATUS EFFECTS',[
  'Big glowing trap? Watch its cycle and avoid the active part.',
  'Trap hits start at 5 base damage, before your defenses.',
  'Certain electric traps stun: movement and attacks stop.',
  'Poison and burn deal damage over time; chill slows you.',
  'Confusion turns movement inputs a quarter-turn.',
  'Corruption lightly glitches the view and disrupts attacks.',
  'Rare elite/boss SYSTEM GLITCH hits can also stun you.'
 ]],
 ['BOSSES, PETS AND OPTIONS',[
  'Bosses have themed attacks. Watch windups and safe gaps.',
  'Bosses and elites resist ordinary crowd control.',
  'Lucipurr attacks. Smokey fetches food. Chonk blocks shots.',
  'Weather, shadows and effects have separate settings.',
  'Accessibility includes reduced flashes and text scaling.',
  'Pause to read your build or change options without combat.',
  'Cloud saves pair devices by QR/key. Keep your key private.'
 ]]
];
const bsTipsSettings213=settingsRows;
settingsRows=()=>{const rows=bsTipsSettings213();rows.splice(1,0,{label:'GAMEPLAY TIPS',type:'action',value:()=>'READ',confirm(){bsTipsPage213=0;scene='tips';uiBlip()}});return rows};
function bsDrawTips213(){
 bsDrawReleaseBackdrop168('GAMEPLAY TIPS');
 const [title,lines]=BS_TIPS213[bsTipsPage213];
 bsUiRow(52,50,376,173,false,BS_MECHGLASS.pink,BS_MECHGLASS.cyan);
 text(title,W/2,65,9,C.yellow,'center');
 lines.forEach((line,i)=>text(line,W/2,88+i*17,7,C.white,'center'));
 text(`${bsTipsPage213+1} / ${BS_TIPS213.length}  ·  ARROWS / WHEEL / SWIPE`,W/2,228,5,C.muted,'center');
 drawBigButton(60,237,105,23,'◀ PREV');drawBigButton(187,237,106,23,'← BACK');drawBigButton(315,237,105,23,'NEXT ▶');
}
const bsTipsDraw213=draw;
draw=()=>scene==='tips'?bsDrawTips213():bsTipsDraw213();

// ============================================================================
// MERGED FROM: src/modules/83-drop-readability.js
// ============================================================================
// Cached sprite-alpha outlines: one texture/quad per pickup, no realtime blur.
const bsPickupOutline217=new Map(),bsPickupImageIds217=new WeakMap();let bsPickupImageNext217=0;
function bsDrawPickup217(image,sx,sy,sw,sh,dx,dy,dw,dh,rim='#e8ffce'){
 let id=bsPickupImageIds217.get(image);if(!id){id=++bsPickupImageNext217;bsPickupImageIds217.set(image,id)}
 const key=[id,sx,sy,sw,sh,dw,dh,rim].join(':');let c=bsPickupOutline217.get(key);const pad=2,scale=4;
 if(!c){
  const w=Math.ceil((dw+pad*2)*scale),h=Math.ceil((dh+pad*2)*scale),mask=document.createElement('canvas');mask.width=w;mask.height=h;
  const m=mask.getContext('2d');m.drawImage(image,sx,sy,sw,sh,pad*scale,pad*scale,dw*scale,dh*scale);m.globalCompositeOperation='source-in';m.fillStyle='#060b18';m.fillRect(0,0,w,h);
  c=document.createElement('canvas');c.width=w;c.height=h;const p=c.getContext('2d');
  for(const [a,b]of [[-1,0],[1,0],[0,-1],[0,1],[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]])p.drawImage(mask,a*5,b*5);
  m.fillStyle=rim;m.fillRect(0,0,w,h);for(const [a,b]of [[-1,0],[1,0],[0,-1],[0,1]])p.drawImage(mask,a*2,b*2);
  p.drawImage(image,sx,sy,sw,sh,pad*scale,pad*scale,dw*scale,dh*scale);
  if(bsPickupOutline217.size>=64){const first=bsPickupOutline217.keys().next().value;bsGpu.disposeBake192(bsPickupOutline217.get(first));bsPickupOutline217.delete(first)}bsPickupOutline217.set(key,c);
 }
 x.drawImage(c,dx-pad,dy-pad,dw+pad*2,dh+pad*2);
}
function bsPickupGlint217(cx,cy,size){if(bsEffectsEnabled()&&scene==='play')bsDrawMaterialSparkle(cx+size*.15,cy-size*.2,(cx+cy)*.003,'#e9ffbf',.42)}

// ============================================================================
// MERGED FROM: src/modules/84-killing-blow.js
// ============================================================================
// Snapshot identities at emission/hit time, never retain pooled enemy/projectile objects.
let bsDamageContext217=null,bsLastHit217=null,bsStatusOrigin217=null;
function bsSourceIdentity217(e){return e?{type:e.type||'unknown',boss:!!e.boss,bossId:e.bossId,artId:e.artId,stage}:null}
function bsSourceName217(e){if(!e)return 'UNIDENTIFIED SOURCE';if(e.type==='trap')return BS_STAGE_TRAPS[e.stage??stage]?.name||'STAGE TRAP';if(e.type==='weather')return 'WEATHER';return bsReleaseCause168(e)}
function bsDamageRecord217(src){
 const shot=src&&(/shot/i.test(src.type||'')||['ram','poop'].includes(src.type)),origin=src?.bsOrigin217||(shot?null:bsSourceIdentity217(src));
 const attack=shot?(src.type==='ram'?'RAM STICK':src.type==='poop'?'TURD':src.type==='knifeShot'?'THROWN KNIFE':src.type==='storeShot'?String(src.kind).toUpperCase():src.bsBossArtId===1?(src.bsGyroVariant===1?'GYRO SAUCE':'GYRO MEAT'):String(src.style||'ENERGY').toUpperCase()+' PROJECTILE'):src?.type==='trap'?'TRAP HIT':src?.damageLabel217||(src?'CONTACT':'UNIDENTIFIED DAMAGE');
 const projectile=shot?Object.fromEntries(['type','kind','style','bsBossArtId','bsGyroVariant','vx','vy','r','fanned','bsAssholeStatusShot','bsAssholeCol','bsAssholeStatusKey'].filter(k=>['string','number','boolean'].includes(typeof src[k])).map(k=>[k,src[k]])):null;
 return{source:origin,sourceName:bsSourceName217(origin),attack,projectile,at:time};
}
const bsAnnotateShot217=bsAnnotateEnemyShot;
bsAnnotateEnemyShot=(s,e)=>{const out=bsAnnotateShot217(s,e);if(out)out.bsOrigin217=bsSourceIdentity217(e);return out};
const bsHurt217=hurt;
hurt=(n,src=null)=>{const previous=bsDamageContext217;bsDamageContext217=src;try{return bsHurt217(n,src)}finally{bsDamageContext217=previous}};
function bsHurtWithContext217(fn,n,src){const prev=bsDamageContext217;bsDamageContext217=src;try{return fn(n)}finally{bsDamageContext217=prev}}
const bsApplySource217=bsApplySourceStatus;bsApplySourceStatus=src=>{const prev=bsStatusOrigin217;bsStatusOrigin217=src?.bsOrigin217||bsSourceIdentity217(src);try{return bsApplySource217(src)}finally{bsStatusOrigin217=prev}};
const bsApplyStatus217=bsStatusApply;bsStatusApply=(key,...args)=>{const r=bsApplyStatus217(key,...args);if(r&&bsPlayerStatuses[key])bsPlayerStatuses[key].origin217=bsStatusOrigin217;return r};
const bsTrapStrike217=bsTrapStrike;bsTrapStrike=(...args)=>{const prev=bsStatusOrigin217;bsStatusOrigin217={type:'trap',stage};try{return bsTrapStrike217(...args)}finally{bsStatusOrigin217=prev}};
// Called only where HP is actually subtracted, not on ignored/invulnerable collisions.
function bsRecordAppliedHit217(){bsLastHit217=bsDamageRecord217(bsDamageContext217)}
const bsResetHit217=reset;reset=(...a)=>{bsLastHit217=null;return bsResetHit217(...a)};
function bsDrawKillingBlow217(rs){
 const hit=rs?.killingBlow;if(!hit)return;
 bsUiRow(52,177,376,26,false,BS_MECHGLASS.pink,BS_MECHGLASS.cyan);
 if(hit.source&&hit.source.stage===stage&&!['trap','weather','unknown','status'].includes(hit.source.type)){
  const e={...hit.source,x:0,y:0,r:10,hp:1,face:1,wiggle:0,hit:0,animT:0};
  x.save();x.translate(67,196);x.scale(e.boss ? .25 : .40,e.boss ? .25 : .40);drawArtBug(e);x.restore();
 }
 if(hit.projectile){x.save();x.translate(92,190);x.scale(.9,.9);const s={...hit.projectile,x:0,y:0,spin:0,vx:1,vy:0};if(s.type==='storeShot')bsDrawStoreShot212(s);else bsDrawEnemyShot212(s);x.restore()}
 text('KILLING BLOW: '+hit.sourceName,113,185,5.5,C.pink);
 text(hit.attack,113,195,5.5,C.white);
}
