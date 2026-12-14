'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-06-animation-environment.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/58-omega-art-player-animation.js
// ============================================================================
// v0.9.130 OMEGA ART + PLAYER LOCOMOTION
// Replaces the last squash/wiggle player presentation with authored six-frame atlases,
// installs mechanically accurate base/evolution art, and preserves each sheet's native facing.

const BS_OMEGA130_PLAYER_KEYS=['byte','baron','knife','bike','scooter'];
const BS_OMEGA130_PLAYER_FILES=Object.freeze({
 byte:'assets/player-atlases/byte-movement.png',
 baron:'assets/player-atlases/baron-movement.png',
 knife:'assets/player-atlases/knife-movement.png',
 bike:'assets/player-atlases/bike-movement.png',
 scooter:'assets/player-atlases/scooter-movement.png'
});
// Semantic player.face remains -1 left / +1 right. Fat-Tire and Scooter Rusher were
// authored facing left; the other three sheets were authored facing right.
const BS_OMEGA130_AUTHORED_FACING=Object.freeze({byte:1,baron:1,knife:1,bike:-1,scooter:-1});
const BS_OMEGA130_DISPLAY=Object.freeze({
 byte:{w:23,h:30},baron:{w:23,h:30},knife:{w:23,h:30},bike:{w:42,h:30},scooter:{w:35,h:30}
});
// Inspected neutral poses: both feet planted for runners; both wheels/feet settled for rides.
const BS_OMEGA130_IDLE_FRAME=Object.freeze({byte:1,baron:4,knife:4,bike:1,scooter:1});
// Source-pixel registration, visually measured against torso/belt, crankshaft,
// and scooter deck. Do not derive anchors from animated silhouette edges.
const BS_PLAYER_REGISTRATION208=Object.freeze({
 idle:{
  byte:[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[-8,0],[-8,0],[-8,0]],
  baron:[[0,0],[22,0],[34,0],[44,0],[5,10],[22,10],[34,10],[49,10],[12,20],[24,20],[35,20],[51,20]],
  knife:[[0,0],[12,0],[24,0],[36,0],[3,6],[13,6],[27,6],[34,6],[9,16],[17,16],[32,16],[36,16]]
 },
 walk:{bike:[[0,0],[26,-5],[0,0],[0,0],[24,-8],[-2,0]],scooter:[[0,0],[-22,0],[5,0],[-23,0],[-2,0],[-30,0]]}
});
const BS_PLAYER_ZERO_REGISTRATION208=Object.freeze([0,0]);
function bsPlayerRegistration208(key,pose,frame){return BS_PLAYER_REGISTRATION208[pose]?.[key]?.[frame]||BS_PLAYER_ZERO_REGISTRATION208}
// Match the undersized bike cells to the normal wheelbase. Scale about the
// registered crankshaft (138,198), not the cell center or animated rider edges.
const BS_PLAYER_MOVEMENT_TRANSFORMS208=Object.fromEntries(BS_OMEGA130_PLAYER_KEYS.map(key=>[key,Array.from({length:6},(_,frame)=>{
 const offset=bsPlayerRegistration208(key,'walk',frame),scale=key==='bike'&&(frame===1||frame===4)?1.14:1;
 return Object.freeze({dx:offset[0]+(1-scale)*(138-offset[0]),dy:offset[1]+(1-scale)*(198-offset[1]),scale});
})]));
const bsOmegaPlayerArt=Object.fromEntries(BS_OMEGA130_PLAYER_KEYS.map(key=>[key,new Image()]));
let bsOmegaPlayerArtReady=false;
for(const key of BS_OMEGA130_PLAYER_KEYS){
 bsLoadBootImage(bsOmegaPlayerArt[key],BS_OMEGA130_PLAYER_FILES[key],()=>{bsOmegaPlayerArtReady=BS_OMEGA130_PLAYER_KEYS.every(k=>bsImageReady(bsOmegaPlayerArt[k]))})
}

function bsOmegaPlayerKey(key=runCharacterKey){return BS_OMEGA130_PLAYER_FILES[key]?key:'byte'}
function bsOmegaFacingScale(key,semanticFace){
 key=bsOmegaPlayerKey(key);let face=semanticFace<0?-1:1;return face*BS_OMEGA130_AUTHORED_FACING[key]
}
let bsOmegaMovePhase=BS_OMEGA130_IDLE_FRAME.byte,bsOmegaFrameClock=0,bsOmegaIdleSettled=true,bsOmegaAnimKey='byte';
function bsOmegaMovementFrame(){return Math.max(0,Math.min(5,bsOmegaMovePhase|0))}
function bsOmegaIdlePose(){
 if(player?.move||!bsOmegaIdleSettled)return{y:0,rot:0};
 return{y:Math.sin((time||0)*2.25)*.55,rot:Math.sin((time||0)*1.17)*.012}
}
function bsOmegaDrawPlayerLocal(key,frame,width,height,alpha=1){
 key=bsOmegaPlayerKey(key);frame=Math.max(0,Math.min(5,frame|0));let img=bsOmegaPlayerArt[key];
 bsRequire(bsOmegaPlayerArtReady&&bsImageReady(img),`Player movement atlas unavailable: ${key}`,'render');
 let sx=(frame%3)*256,sy=Math.floor(frame/3)*256,top=25-height;
 const transform=BS_PLAYER_MOVEMENT_TRANSFORMS208[key][frame];
 x.save();x.globalAlpha*=alpha;x.drawImage(img,sx,sy,256,256,-width/2+transform.dx*width/256,top+transform.dy*height/256,width*transform.scale,height*transform.scale);x.restore()
}

const _bsUpdateOmega130=update;
update=(dt)=>{
 let result=_bsUpdateOmega130(dt);
 let key=bsOmegaPlayerKey(),idle=BS_OMEGA130_IDLE_FRAME[key];
 if(key!==bsOmegaAnimKey){bsOmegaAnimKey=key;bsOmegaMovePhase=idle;bsOmegaFrameClock=0;bsOmegaIdleSettled=true}
 if(scene==='play'&&player?.move)bsOmegaIdleSettled=false;
 if(scene==='play'&&(player?.move||!bsOmegaIdleSettled)){
  bsOmegaFrameClock+=Math.max(0,dt)*(player?.move?10:12);
  while(bsOmegaFrameClock>=1){bsOmegaFrameClock-=1;bsOmegaMovePhase=(bsOmegaMovePhase+1)%6;if(!player?.move&&bsOmegaMovePhase===idle){bsOmegaIdleSettled=true;bsOmegaFrameClock=0;break}}
 }else{bsOmegaMovePhase=idle;bsOmegaFrameClock=0}
 return result
};

// Final hero renderer: hit shake survives, squash/stretch does not. Weapon attacks remain
// independent effects, so the atlas only owns locomotion and idle frame zero.
drawArtHero=()=>{
 if(!player)return;let key=bsOmegaPlayerKey(),d=BS_OMEGA130_DISPLAY[key],frame=bsOmegaMovementFrame(),
  jx=player.hit>0?Math.sin(performance.now()*.18)*2.2:0,jy=player.hit>0?Math.cos(performance.now()*.21)*1.2:0,idle=bsOmegaIdlePose();
 x.save();x.translate(player.x+jx,player.y-10+jy+idle.y);x.rotate(idle.rot);x.scale(bsOmegaFacingScale(key,player.face||1),1);bsOmegaDrawPlayerLocal(key,frame,d.w,d.h);x.restore();
};

playerVisualBounds=()=>{
 let key=bsOmegaPlayerKey(),d=BS_OMEGA130_DISPLAY[key],frame=bsOmegaMovementFrame(),sx=(frame%3)*256,sy=Math.floor(frame/3)*256,idle=bsOmegaIdlePose();
 const t=BS_PLAYER_MOVEMENT_TRANSFORMS208[key][frame],face=bsOmegaFacingScale(key,player.face||1);
 return transformedSpriteBounds(bsOmegaPlayerArt[key],sx,sy,256,256,player.x+(t.dx/256+(t.scale-1)/2)*d.w*face,player.y+15-d.h/2+idle.y+(t.dy/256+(t.scale-1)/2)*d.h,d.w*t.scale,d.h*t.scale,face,1,`omega-player.${key}.${frame}`)
};

drawCharacterPortrait=(key,cx,cy,size=24,alpha=1)=>{
 key=bsOmegaPlayerKey(key);let d=BS_OMEGA130_DISPLAY[key],h=size,w=size*d.w/d.h;
 // bsOmegaDrawPlayerLocal is foot-anchored for gameplay; compensate here so menu
 // portraits are centered inside their row instead of hanging below its bottom edge.
 x.save();x.translate(cx,cy-(25-h/2));x.scale(bsOmegaFacingScale(key,1),1);bsOmegaDrawPlayerLocal(key,BS_OMEGA130_IDLE_FRAME[key],w,h,alpha);x.restore()
};

// Trails use the same atlas/facing contract as the live hero. That prevents a left-authored
// vehicle from facing correctly in the body layer while moonwalking in its dash ghosts.
const bsTrailDiagnostics170={rendered:0};
bsDrawTrails=()=>{
 bsTrailDiagnostics170.rendered=0;
 // MOTION TRAILS is its own control on every device, independent of optional post-FX.
 let strength=bsMotionTrailStrength();if(strength<=0)return;let key=bsOmegaPlayerKey(),d=BS_OMEGA130_DISPLAY[key],frame=bsOmegaMovementFrame();
 const first=Math.max(0,playerGhosts.length-bsPerfCount(playerGhosts.length,2));
 for(let gi=0;gi<playerGhosts.length;gi++){
  let g=playerGhosts[gi];if(gi<first&&!g.bsDashAnchor)continue;
  let life=Math.max(0,g.t/Math.max(.01,g.maxT||BS_PLAYER_TRAIL_LIFE)),gx=g.x,gy=g.y,alpha=(.012+.255*Math.pow(life,1.55))*strength;
  x.save();
  if(g.bsDashAnchor){
   const age=Math.max(0,(g.maxT||1.5)-g.t),q=clamp((age-.5)/1,0,1),ease=q*q*(3-2*q);
   if(age>=.5&&g.bsDashCollapseX===undefined){const target=playerGhosts.find(h=>h!==g&&!h.bsDashAnchor)||player;g.bsDashCollapseX=target.x;g.bsDashCollapseY=target.y}
   gx=(g.bsDashFromX??g.x)+((g.bsDashCollapseX??g.x)-(g.bsDashFromX??g.x))*ease;gy=(g.bsDashFromY??g.y)+((g.bsDashCollapseY??g.y)-(g.bsDashFromY??g.y))*ease;
   alpha=(.012+.255*Math.pow(life,1.55))*strength;
  }
  bsTrailDiagnostics170.rendered++;
  x.translate(Math.round(gx-camX),Math.round(gy-camY-10));
  x.scale(bsOmegaFacingScale(key,g.face||1),1);x.globalAlpha=alpha;x.filter='brightness(28%) saturate(55%)';bsOmegaDrawPlayerLocal(key,frame,d.w,d.h);x.restore()
 }
};

const BS_OMEGA130_EVOLUTION_ORDER=[
 'wand','needle','aura','tooth','axe','phoenix',
 'orb','mirror','shield','mace','fireball','cannon',
 'ice','comet','spark','rainbow','flame','rose',
 'holy','void','shuriken','drill','fork','cross',
 'slime','bubble','bomb','star','laser','saw',
 'bone','boomer','mushroom','boombox'
];
const BS_OMEGA130_EVOLUTION_SPRITES={};
for(let i=0;i<BS_OMEGA130_EVOLUTION_ORDER.length;i++)BS_OMEGA130_EVOLUTION_SPRITES[BS_OMEGA130_EVOLUTION_ORDER[i]]=[Math.floor(i/6),i%6];
const BS_OMEGA130_EVOLUTION_FILES=Array.from({length:6},(_,i)=>`assets/weapon-atlases/evolution-atlas-${i+1}.png`);
const bsOmegaEvolutionArt=Array.from({length:6},()=>new Image());
let bsOmegaEvolutionReady=false;

// Replace the two legacy 5x3 evolution sources in the gameplay streaming batch. Base weapon
// files retain their established paths, so both UI icons and projectile silhouettes update.
const _bsGameplayCommonAssetEntriesOmega130=bsGameplayCommonAssetEntries;
bsGameplayCommonAssetEntries=()=>{
 let entries=_bsGameplayCommonAssetEntriesOmega130().filter(e=>!EVOLUTION_ATLAS_FILES.includes(e.path));
 for(let i=0;i<bsOmegaEvolutionArt.length;i++)entries.push(bsEntry(bsOmegaEvolutionArt[i],BS_OMEGA130_EVOLUTION_FILES[i],()=>{
  bsOmegaEvolutionReady=bsOmegaEvolutionArt.every(bsImageReady);evolutionArtReady=bsOmegaEvolutionReady
 }));
 return entries
};

drawEvolutionIcon=(key,px,py,size=18)=>{
 let sprite=BS_OMEGA130_EVOLUTION_SPRITES[key];bsRequire(sprite,`Missing omega evolution sprite mapping: ${key}`,'render');
 let img=bsOmegaEvolutionArt[sprite[0]],id=sprite[1];bsRequire(bsOmegaEvolutionReady&&bsImageReady(img),`Omega evolution atlas unavailable: ${key}`,'render');
 x.drawImage(img,(id%3)*512,Math.floor(id/3)*512,512,512,px-size/2,py-size/2,size,size)
};

window.ByteSwarmOmegaArt130={
 playerKeys:[...BS_OMEGA130_PLAYER_KEYS],authoredFacing:{...BS_OMEGA130_AUTHORED_FACING},
 evolutionKeys:[...BS_OMEGA130_EVOLUTION_ORDER],movementFrame:bsOmegaMovementFrame,
 playerReady:()=>bsOmegaPlayerArtReady,evolutionReady:()=>bsOmegaEvolutionReady
};

// ============================================================================
// MERGED FROM: src/modules/59-stage-prop-atlas-pcg.js
// ============================================================================
// v0.9.130 STAGE PROP ATLAS PCG
// The level PCG owns placement and collision. Each stage supplies its own six-piece visual
// vocabulary; the retired universal wall grid no longer rotates or rescales unrelated art.

const BS_STAGE_PROP_FILES=Array.from({length:20},(_,i)=>`assets/stage-prop-atlases/stage-${String(i+1).padStart(2,'0')}-props.png`);
const bsStagePropArt=Array.from({length:20},()=>new Image());
function bsStagePropPath(si){return BS_STAGE_PROP_FILES[bsStageIndex(si)]}
function bsStagePropReady(si=stage){return bsImageReady(bsStagePropArt[bsStageIndex(si)])}

// A title preview and the playable stage share the same streamed sheet. This keeps startup
// small: one floor sheet and one prop sheet, rather than preloading all twenty environments.
const _bsTitleAssetEntriesProp130=bsTitleAssetEntries;
bsTitleAssetEntries=(si)=>{
 si=bsStageIndex(si);
 return[..._bsTitleAssetEntriesProp130(si),bsEntry(bsStagePropArt[si],bsStagePropPath(si))]
};

// The older streaming wrapper only watched the four shared floor sheets. Two neighboring
// stages can share one of those sheets, so also gate title drawing on the per-stage prop art.
const _drawStageProps130=draw;
draw=()=>{
 if(scene==='title'){
  let si=bsStageIndex(stage);
  if(!bsStageTileReady(si)||!bsStagePropReady(si)){
   if(!bsAssetLoadBusy&&bsTitlePreviewRequested!==si){
    bsTitlePreviewRequested=si;bsAssetLoadBusy=true;
    bsLoadAssetBatch(`STAGE ${si+1} PREVIEW`,bsTitleAssetEntries(si)).then(()=>{bsTitlePreviewRequested=-1;bsAssetLoadBusy=false}).catch(err=>bsRuntime.fatal('asset-stream:title-props',err))
   }
   return
  }
 }
 _drawStageProps130()
};

function bsStagePropCell(p,si=stage){
 return Math.floor(bgHash(p.gx,p.gy,19130+bsStageIndex(si)*307+p.layer*1741)*6)%6
}
function bsStagePropScale(p,si=stage){
 // Deliberately ignore the retired wall renderer's .5-1.5 scale and arbitrary rotation.
 // Upright props receive only restrained deterministic size variation.
 return .90+bgHash(p.gx,p.gy,19331+bsStageIndex(si)*181+p.layer*733)*.18
}
const bsStagePropSourceCache=Array.from({length:20},()=>Array(6));
function bsStagePropSource(si,id){
 si=bsStageIndex(si);id=Math.max(0,Math.min(5,id|0));let cached=bsStagePropSourceCache[si][id];if(cached)return cached;
 const img=bsStagePropArt[si];bsRequire(bsStagePropReady(si),`Stage ${si+1} prop atlas is unavailable`,'stage-props');
 const cell=512,cx=id%3,cy=Math.floor(id/3),m=spriteCellMeasure(img,cx*cell,cy*cell,cell,cell),pad=5,
  sx=Math.max(cx*cell,Math.floor(cx*cell+m.left*cell-pad)),sy=Math.max(cy*cell,Math.floor(cy*cell+m.top*cell-pad)),
  ex=Math.min((cx+1)*cell,Math.ceil(cx*cell+m.right*cell+pad)),ey=Math.min((cy+1)*cell,Math.ceil(cy*cell+m.bottom*cell+pad));
 cached={sx,sy,sw:Math.max(1,ex-sx),sh:Math.max(1,ey-sy)};bsStagePropSourceCache[si][id]=cached;return cached
}
// Weak ownership follows the bounded PCG point cache; camera/player motion isn't cached.
const bsStagePropPresentationCache=new WeakMap();
function bsStagePropPresentation(p,si=stage){
 const prior=bsStagePropPresentationCache.get(p);
 if(prior&&prior.si===si&&prior.gx===p.gx&&prior.gy===p.gy&&prior.layer===p.layer)return prior.view;
 si=bsStageIndex(si);let scale=bsStagePropScale(p,si),id=bsStagePropCell(p,si),src=bsStagePropSource(si,id),h=(p.layer===0?48:35)*scale,w=h*src.sw/src.sh;
 const view={scale,id,src,w,h};bsStagePropPresentationCache.set(p,{si,gx:p.gx,gy:p.gy,layer:p.layer,view});return view
}

// Final prop renderer: image silhouettes replace the generic code-drawn cabinets and crystals.
// The generated PCG point remains the sole source of position, density, layer, lights and keys.
bsDrawPcgProp=(p,cfg,scatterOnly=false)=>{
 const si=bsStageIndex(stage),img=bsStagePropArt[si];bsRequire(bsStagePropReady(si),`Stage ${si+1} prop atlas is unavailable`,'stage-props');
 const sx=Math.round(p.wx-camX),sy=Math.round(p.wy-camY),view=bsStagePropPresentation(p,si),scale=view.scale,light=bsPcgLightFromProp(p,cfg);
 if(scatterOnly){if(light)bsPcgGlow(sx,sy-16*scale,light.color,30*scale,.075*cfg.glow);return}
 const {src,w,h}=view;
 x.save();x.imageSmoothingEnabled=false;x.drawImage(img,src.sx,src.sy,src.sw,src.sh,Math.round(sx-w/2),Math.round(sy-h),Math.round(w),Math.round(h));x.restore();
 if(light){let pulse=.84+.16*Math.sin((time||0)*2.2+p.phase);bsPcgGlow(sx,sy-h*.54,light.color,24*scale,.055*cfg.glow*pulse)}
};

// Solid bases keep machinery grounded while allowing the player behind its upper silhouette.
bsBasePropFootprint=(p)=>{
 let view=bsStagePropPresentation(p,stage);
 return{shape:'rect',cx:p.wx,cy:p.wy-4,rx:view.w*.38+player.r,ry:6+player.r}
};

window.ByteSwarmStageProps130={
 files:[...BS_STAGE_PROP_FILES],path:bsStagePropPath,ready:bsStagePropReady,cell:bsStagePropCell,scale:bsStagePropScale,presentation:bsStagePropPresentation
};

// ============================================================================
// MERGED FROM: src/modules/60-enemy-animation-batch-1.js
// ============================================================================
// v0.9.131 ENEMY ANIMATION BATCH 1
// Stages 1-5 use authored six-frame locomotion for their six regular enemies and boss.
// Stage-one minute elites reuse their matching playable atlases instead of squash animation.

const BS_ENEMY_ANIM131_STAGE_COUNT=5;
const BS_ENEMY_ANIM131_SCALE=.6;
const BS_ENEMY_ANIM131_BOSS_SCALE=2;
const BS_ENEMY_ANIM131_FILES=Array.from({length:BS_ENEMY_ANIM131_STAGE_COUNT},(_,i)=>`assets/enemy-movement-atlases/stage-${String(i+1).padStart(2,'0')}-enemies-movement.png`);
const BS_BOSS_ANIM131_FILES=[
 'assets/boss-movement-atlases/stage-01-ceo-movement.png',
 'assets/boss-movement-atlases/stage-02-poop-sage-movement.png',
 'assets/boss-movement-atlases/stage-03-spider-queen-movement.png',
 'assets/boss-movement-atlases/stage-04-gyro-movement.png',
 'assets/boss-movement-atlases/stage-05-glitch-idol-movement.png'
];
const bsBossAnim131Art=Array.from({length:BS_ENEMY_ANIM131_STAGE_COUNT},()=>new Image());
const bsGyroSpinArt172=new Image();

function bsEnemyAnim131Stage(si=stage){si=bsStageIndex(si);return si<BS_ENEMY_ANIM131_STAGE_COUNT}
function bsEnemyAnim131Frame(e){return Math.max(0,Math.min(5,Math.floor(e.bsAnim131Phase||0)))%6}

// Add the first five movement sheets. Later stages are supplied by the isolated-atlas batch.
const _bsStageGameplayAssetEntries131=bsStageGameplayAssetEntries;
bsStageGameplayAssetEntries=(si)=>{
 si=bsStageIndex(si);let entries=_bsStageGameplayAssetEntries131(si);
 if(!bsEnemyAnim131Stage(si))return entries;
 entries.push(bsEntry(stageEnemyArt[si],BS_ENEMY_ANIM131_FILES[si]));
 entries.push(bsEntry(bsBossAnim131Art[si],BS_BOSS_ANIM131_FILES[si]));
 if(si===3)entries.push(bsEntry(bsGyroSpinArt172,'assets/boss-movement-atlases/stage-04-gyro-spin.png'));
 return entries
};

const _bsUpdateEnemyAnim131=update;
update=(dt)=>{
 let result=_bsUpdateEnemyAnim131(dt);
 if(scene!=='play'||!bsEnemyAnim131Stage(stage))return result;
 const step=Math.max(0,dt),si=bsStageIndex(stage);
 for(const e of enemies){
  if(e.bsAnim131Stage!==si){e.bsAnim131Stage=si;e.bsAnim131Phase=Math.abs(e.wiggle||0)%6}
  e.bsAnim131Phase=(e.bsAnim131Phase+step*(e.boss?6.5:e.type==='skitter'?12:8.5))%6
 }
 return result
};

const bsAnim131SourceCache=new WeakMap();
function bsAnim131Source(img,cols,rows,col,row){
 let cache=bsAnim131SourceCache.get(img);if(!cache){cache=new Map();bsAnim131SourceCache.set(img,cache)}
 let key=`${cols}.${rows}.${col}.${row}`,cached=cache.get(key);if(cached)return cached;
 let cw=img.width/cols,ch=img.height/rows,sx=col*cw,sy=row*ch,m=spriteCellMeasure(img,sx,sy,cw,ch),pad=3,
  x0=Math.max(sx,sx+m.left*cw-pad),y0=Math.max(sy,sy+m.top*ch-pad),x1=Math.min(sx+cw,sx+m.right*cw+pad),y1=Math.min(sy+ch,sy+m.bottom*ch+pad);
 cached={sx:x0,sy:y0,sw:Math.max(1,x1-x0),sh:Math.max(1,y1-y0)};cache.set(key,cached);return cached
}
// Replacements are registered at build time. Use one union window for the entire
// six-frame loop: moving wings/claws must never rescale the body on each frame.
const BS_ENEMY_REDRAW223={1:[2,5],2:[1,4],3:[5],4:[5],7:[1,4],8:[0,2,5],9:[2],15:[2]};
function bsAnim223Source(img,cols,rows,col,row,columnOnly=false,headroom=0){
 let cache=bsAnim131SourceCache.get(img);
 if(!cache){cache=new Map();bsAnim131SourceCache.set(img,cache)}
 const key=`registered223.${cols}.${rows}.${columnOnly?col:'all'}.${headroom}`;
 let frames=cache.get(key);
 if(!frames){
  const cw=img.width/cols,ch=img.height/rows;let left=cw,top=ch,right=0,bottom=0;
  for(let f=0;f<6;f++){
   const c=columnOnly?col:f%cols,r=columnOnly?f:Math.floor(f/cols),s=bsAnim131Source(img,cols,rows,c,r);
   left=Math.min(left,s.sx-c*cw);top=Math.min(top,s.sy-r*ch);right=Math.max(right,s.sx-c*cw+s.sw);bottom=Math.max(bottom,s.sy-r*ch+s.sh)
  }
  top=Math.max(0,top-headroom);frames=[];
  for(let f=0;f<6;f++){const c=columnOnly?col:f%cols,r=columnOnly?f:Math.floor(f/cols);frames.push({sx:c*cw+left,sy:r*ch+top,sw:right-left,sh:bottom-top})}
  cache.set(key,frames)
 }
 return frames[columnOnly?row:row*cols+col]
}
function bsDrawAnim131Grounded(img,src,cx,ground,h,scaleX=1){
 let w=h*src.sw/src.sh;x.save();x.translate(cx,ground);x.scale(scaleX,1);x.drawImage(img,src.sx,src.sy,src.sw,src.sh,-w/2,-h,w,h);x.restore();return{w,h}
}
function bsEnemyAnim131Source(e){
 let si=bsStageIndex(stage),id=Math.max(0,Math.min(5,e.artId|0)),frame=bsEnemyAnim131Frame(e),img=stageEnemyArt[si];
 bsRequire(bsImageReady(img),`Stage ${si+1} movement atlas unavailable`,'enemy-animation');
 return{img,src:BS_ENEMY_REDRAW223[si]?.includes(id)?bsAnim223Source(img,6,6,id,frame,true):bsAnim131Source(img,6,6,id,frame),id,frame}
}
function bsBossAnim131Source(e){
 let si=bsStageIndex(stage),frame=bsEnemyAnim131Frame(e),img=bsBossAnim131Art[si];
 if(si===3&&e.bossId===1){
  if(e.bsGyroState==='spin'){img=bsGyroSpinArt172;frame=Math.floor((e.bsGyroClock||0)*12)%6}
  else if(e.bsGyroState==='bite')frame=1;
  else if(e.bsGyroState==='recover')frame=3
 }
 bsRequire(bsImageReady(img),`Stage ${si+1} boss movement atlas unavailable`,'enemy-animation');
 return{img,src:bsAnim131Source(img,3,2,frame%3,Math.floor(frame/3)),frame}
}
function bsDrawEnemyAnim131(e){
 let a=bsEnemyAnim131Source(e),size=(e.type==='tank'?40:e.type==='skitter'?32:35)*BS_ENEMY_ANIM131_SCALE,authored=stageEnemyFacing[stage]?.[a.id]??1,
  face=authored===0?1:facingScale(e,authored),jx=e.hit>0?Math.sin(performance.now()*.22)*1.5:0;
 bsDrawAnim131Grounded(a.img,a.src,e.x+jx,enemyFeet(e),size,face)
}
function bsDrawBossAnim131(e){
 let si=bsStageIndex(stage),a=bsBossAnim131Source(e),height=[62,69,78,78,78][si]*BS_ENEMY_ANIM131_SCALE*BS_ENEMY_ANIM131_BOSS_SCALE,authored=[0,0,0,1,-1][si],face=si===3&&e.bsGyroState==='spin'?1:authored===0?1:facingScale(e,authored),
  jx=e.hit>0?Math.sin(performance.now()*.18)*2:0;
 bsDrawAnim131Grounded(a.img,a.src,e.x+jx,enemyFeet(e),height,face)
}
function bsDrawMinuteEliteAnim131(e){
 let keys={storeElite:'baron',knifeElite:'knife',bikeElite:'bike',scooterElite:'scooter'},key=keys[e.type],frame=bsEnemyAnim131Frame(e),
  base=e.type==='bikeElite'?[92,61]:e.type==='scooterElite'?[76,51]:e.type==='knifeElite'?[68,68]:[68,45],size=base.map(v=>v*BS_ENEMY_ANIM131_SCALE),rush=e.type==='scooterElite'&&e.rush>0,
  face=bsOmegaFacingScale(key,e.face||1),advance=e.type==='knifeElite'?(e.stab||0)*8:0;
 x.save();x.translate(e.x+(rush?5:0)*(e.face||1)+advance*(e.face||1),enemyFeet(e)-25);x.scale(face,1);bsOmegaDrawPlayerLocal(key,frame,size[0],size[1]);x.restore()
}

const _drawArtBugEnemyAnim131=drawArtBug;
drawArtBug=(e)=>{
 if(!bsEnemyAnim131Stage(stage))return _drawArtBugEnemyAnim131(e);
 if(e.type==='storeElite'||e.type==='knifeElite'||e.type==='bikeElite'||e.type==='scooterElite')return bsDrawMinuteEliteAnim131(e);
 if(e.boss)return bsDrawBossAnim131(e);
 return bsDrawEnemyAnim131(e)
};

const _enemyVisualBoundsAnim131=enemyVisualBounds;
enemyVisualBounds=(e)=>{
 if(!bsEnemyAnim131Stage(stage))return _enemyVisualBoundsAnim131(e);
 if(e.type==='storeElite'||e.type==='knifeElite'||e.type==='bikeElite'||e.type==='scooterElite'){
  let keys={storeElite:'baron',knifeElite:'knife',bikeElite:'bike',scooterElite:'scooter'},key=keys[e.type],frame=bsEnemyAnim131Frame(e),base=e.type==='bikeElite'?[92,61]:e.type==='scooterElite'?[76,51]:e.type==='knifeElite'?[68,68]:[68,45],size=base.map(v=>v*BS_ENEMY_ANIM131_SCALE),
   rush=e.type==='scooterElite'&&e.rush>0,cx=e.x+(rush?5:0)*(e.face||1)+(e.type==='knifeElite'?(e.stab||0)*8:0)*(e.face||1),ground=enemyFeet(e);
  return transformedSpriteBounds(bsOmegaPlayerArt[key],(frame%3)*256,Math.floor(frame/3)*256,256,256,cx,ground-size[1]/2,size[0],size[1],bsOmegaFacingScale(key,e.face||1),1,`minute-elite.${key}.${frame}`)
 }
 let a=e.boss?bsBossAnim131Source(e):bsEnemyAnim131Source(e),height=(e.boss?[62,69,78,78,78][stage]:e.type==='tank'?40:e.type==='skitter'?32:35)*BS_ENEMY_ANIM131_SCALE*(e.boss?BS_ENEMY_ANIM131_BOSS_SCALE:1),
  authored=e.boss?[0,0,0,1,-1][stage]:stageEnemyFacing[stage]?.[a.id]??1,scaleX=stage===3&&e.boss&&e.bsGyroState==='spin'?1:authored===0?1:facingScale(e,authored),width=height*a.src.sw/a.src.sh;
 return transformedSpriteBounds(a.img,a.src.sx,a.src.sy,a.src.sw,a.src.sh,e.x,enemyFeet(e)-height/2,width,height,scaleX,1,`enemy-animation.${stage}.${a.frame}`)
};

window.ByteSwarmEnemyAnimation131={
 stages:BS_ENEMY_ANIM131_STAGE_COUNT,enemyFiles:[...BS_ENEMY_ANIM131_FILES],bossFiles:[...BS_BOSS_ANIM131_FILES],frame:bsEnemyAnim131Frame
};

// ============================================================================
// MERGED FROM: src/modules/61-coded-attack-art.js
// ============================================================================
// v0.9.136 WAND VAPOR + BURNING FEATHER READABILITY
// Weapon/evolution atlases are UI art. Combat projectiles own procedural silhouettes so a
// powerful attack never looks like its inventory icon was detached and thrown across the floor.

const BS_CODED_ATTACK134_KEYS=new Set([
 'wand','axe','orb','fireball','ice','needle','shuriken','bomb','saw','shield','mace',
 'comet','bone','boomer','drill','star','bubble','tooth','cross','cannon','mirror','phoenix'
]);
function bsAttack134Angle(b){let vx=+b.vx||0,vy=+b.vy||0;return vx*vx+vy*vy>.01?Math.atan2(vy,vx):(+b.angle||0)}
function bsAttack134Scale(b,key){
 // Combat glyphs stay compact even after evolution; power comes from behavior,
 // not inventory-sized sprites covering the arena.
 return Math.max(.44,Math.min(.68,(+b.r||3)/9))*(b.evo?1.02:1)
}
function bsAttack134Glow(col,blur=6){if(typeof bsEffectsEnabled==='function'&&!bsEffectsEnabled())return;x.shadowColor=col;x.shadowBlur=blur}
function bsAttack134Gear(teeth,inner,outer,fill,stroke){x.beginPath();for(let i=0;i<teeth*2;i++){let a=i*Math.PI/teeth,r=i&1?inner:outer,px=Math.cos(a)*r,py=Math.sin(a)*r;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.fillStyle=fill;x.fill();x.strokeStyle=stroke;x.lineWidth=.8;x.stroke()}
function bsAttack134Star(points,inner,outer){x.beginPath();for(let i=0;i<points*2;i++){let a=-Math.PI/2+i*Math.PI/points,r=i&1?inner:outer,px=Math.cos(a)*r,py=Math.sin(a)*r;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath()}
function bsAttack134BombShadow(b,s){let y=+b.y||0,arc=+b.arcY||0,r=Math.max(2,5-arc*.08)*s;x.save();x.globalAlpha=.22;x.fillStyle=C.ink;x.beginPath();x.ellipse(b.x,y+2,r,Math.max(1,r*.42),0,0,Math.PI*2);x.fill();x.restore()}
function bsAttack134FallingTrail(b,key,s){
 const now=+time||0,y=b.y,life=key==='star'?.24:.20,last=b._bsFallTrail134?.at(-1);
 if(b._bsFallTrail134Key!==key||!last||now-last.t>.18||Math.hypot(b.x-last.x,y-last.y)>65){b._bsFallTrail134=[];b._bsFallTrail134Key=key}
 let trail=b._bsFallTrail134,lastPoint=trail.at(-1);if(!lastPoint||now-lastPoint.t>.022||Math.hypot(b.x-lastPoint.x,y-lastPoint.y)>2.2)trail.push({x:b.x,y,t:now});
 while(trail.length&&now-trail[0].t>life)trail.shift();
 x.save();x.globalCompositeOperation=key==='star'?'source-over':'lighter';
 for(const p of trail){let age=now-p.t,q=Math.max(0,1-age/life),r=(1.1+age*15)*s;x.globalAlpha=q*(key==='star'?.20:.12);x.fillStyle=key==='star'?'#36343a':'#83d9ee';x.beginPath();x.arc(p.x,p.y,r,0,Math.PI*2);x.fill();if(key==='star'){x.globalCompositeOperation='lighter';x.globalAlpha=q*.42;x.fillStyle=age<.08?'#ffb22e':'#b84a27';x.fillRect(p.x-r*.32,p.y-r*.32,Math.max(.6,r*.44),Math.max(.6,r*.44));x.globalCompositeOperation='source-over'}}
 x.restore()
}
function bsAttack136WandVapor(b,s){
 const now=+time||0,life=.22,last=b._bsWandVapor136?.at(-1);
 if(!last||now-last.t>.16||Math.hypot(b.x-last.x,b.y-last.y)>52)b._bsWandVapor136=[];
 let trail=b._bsWandVapor136,lastPoint=trail.at(-1);if(!lastPoint||now-lastPoint.t>.018||Math.hypot(b.x-lastPoint.x,b.y-lastPoint.y)>1.6)trail.push({x:b.x,y:b.y,t:now});
 while(trail.length&&now-trail[0].t>life)trail.shift();
 x.save();x.globalCompositeOperation='lighter';
 for(let i=0;i<trail.length;i++){let p=trail[i],age=now-p.t,q=Math.max(0,1-age/life),r=(1.2+age*13)*s,wob=Math.sin(i*2.17+(+b._bsSpawnId||0))*age*7;x.globalAlpha=q*.16;x.fillStyle=i&1?'#6ddfff':'#487edb';x.beginPath();x.arc(p.x,p.y+wob,r,0,Math.PI*2);x.fill()}
 x.restore()
}
function bsAttack134MotionFx(b,key,s,a){
 if(typeof bsEffectsEnabled==='function'&&!bsEffectsEnabled())return;
 if(key==='star'||key==='comet')bsAttack134FallingTrail(b,key,s);
 if(key==='wand')bsAttack136WandVapor(b,s);
 let y=b.y-(key==='bomb'?(+b.arcY||0):0),phase=(time||0)*13+(+b._bsSpawnId||0)*.73;x.save();x.translate(b.x,y);x.rotate(a);x.globalCompositeOperation='lighter';x.lineCap='round';
 const line=(col,w,alpha,x0,y0,x1,y1)=>{x.strokeStyle=col;x.lineWidth=w*s;x.globalAlpha=alpha;x.beginPath();x.moveTo(x0*s,y0*s);x.lineTo(x1*s,y1*s);x.stroke()};
 if(key==='fireball'){line('#b91f24',3,.24,-12,0,-3,0);line('#ff7b24',1.5,.48,-9,0,-2,0);x.fillStyle='#ffbf38';x.globalAlpha=.42;x.fillRect(-8*s,Math.sin(phase)*2*s,1.3*s,1.3*s)}
 else if(key==='ice'){line('#4ac7ef',1,.28,-13,-2,-3,-.4);line('#b8f5ff',.7,.48,-10,2,-2,.4)}
 else if(key==='needle'){line('#ef5d9a',.7,.34,-10,0,-3,0)}
 else if(key==='drill'){x.strokeStyle='#d76e27';x.lineWidth=.9*s;x.globalAlpha=.42;x.beginPath();for(let i=0;i<7;i++){let xx=(-11+i*1.4)*s,yy=Math.sin(phase+i*1.4)*2*s;i?x.lineTo(xx,yy):x.moveTo(xx,yy)}x.stroke()}
 else if(key==='tooth'){x.fillStyle='#ae244c';for(let i=0;i<2;i++){x.globalAlpha=.25+i*.15;x.beginPath();x.arc((-7-i*4)*s,(i?2:-2)*s,(1+i*.3)*s,0,Math.PI*2);x.fill()}}
 else if(key==='phoenix'){line('#b92327',1.8,.18,-11,3,-4,1);line('#ff8b32',.8,.38,-9,-1,-3,0);x.fillStyle='#ffcf48';for(let i=0;i<2;i++){x.globalAlpha=.32+i*.12;x.fillRect((-8-i*3)*s,(i?2:-2)*s,1.1*s,1.1*s)}}
 else if(key==='axe'){x.rotate(+b.spin||0);x.strokeStyle='#7d8794';x.lineWidth=1.1*s;x.globalAlpha=.28;x.beginPath();x.arc(0,0,8*s,-1.2,.45);x.stroke()}
 else if(key==='shuriken'){x.rotate(+b.spin||0);x.strokeStyle='#65c965';x.lineWidth=.8*s;x.globalAlpha=.30;x.beginPath();x.arc(0,0,7*s,.5,2.1);x.stroke()}
 else if(key==='bone'){x.rotate(+b.spin||0);x.strokeStyle='#cdbf9f';x.lineWidth=1*s;x.globalAlpha=.24;x.beginPath();x.arc(0,0,7*s,2.1,3.8);x.stroke()}
 else if(key==='boomer'){x.rotate(+b.spin||0);x.strokeStyle='#e3b731';x.lineWidth=1*s;x.globalAlpha=.28;x.beginPath();x.arc(0,0,8*s,-.2,1.6);x.stroke()}
 else if(key==='orb'){x.rotate(+b.spin||0);x.strokeStyle='#36cdb2';x.lineWidth=.8*s;x.globalAlpha=.22;x.beginPath();x.arc(0,0,9*s,.3,2.4);x.stroke()}
 else if(key==='saw'){x.rotate(+b.spin||0);x.strokeStyle='#d65038';x.lineWidth=.9*s;x.globalAlpha=.24;x.beginPath();x.arc(0,0,10*s,2.2,4.4);x.stroke()}
 else if(key==='shield'){line('#397ce8',1,.26,-9,-5,-6,0);line('#397ce8',1,.26,-9,5,-6,0)}
 else if(key==='mace'){x.rotate(+b.spin||0);x.strokeStyle='#a245bd';x.lineWidth=.9*s;x.globalAlpha=.24;x.beginPath();x.arc(0,0,10*s,.5,2.6);x.stroke()}
 else if(key==='cross'){line('#8f70df',.8,.26,-9,-2,-4,0);line('#8f70df',.8,.26,-9,2,-4,0)}
 else if(key==='cannon'){line('#d85d24',3,.23,-12,0,-5,0);line('#ffad35',1.2,.42,-9,0,-4,0)}
 else if(key==='mirror'){line('#d84fc3',.8,.28,-10,-2,-4,-.5);line('#3bcad8',.8,.28,-10,2,-4,.5)}
 x.restore()
}

function bsDrawCodedAttack134(b){
 const key=b.asset,s=bsAttack134Scale(b,key),travel=bsAttack134Angle(b),spin=(+b.spin||0)+(time||0)*(b.type==='orb'?1.8:0),e=!!b.evo;
 if(key==='bomb')bsAttack134BombShadow(b,s);
 bsAttack134MotionFx(b,key,s,travel);
 x.save();x.translate(b.x,b.y-(key==='bomb'?(+b.arcY||0):0));x.lineCap='round';x.lineJoin='round';
 if(key==='wand'){
  // BYTESTORM WAND is intentionally just a tiny, hot blue energy bead. Its
  // evolution is communicated by the cyan ricochet halo, not extra projectiles.
  x.globalCompositeOperation='lighter';bsAttack134Glow('#47cfff',8);x.globalAlpha=.20;x.fillStyle='#2586ff';x.beginPath();x.arc(0,0,7*s,0,Math.PI*2);x.fill();x.globalAlpha=.78;x.fillStyle='#34bfff';x.beginPath();x.arc(0,0,4.8*s,0,Math.PI*2);x.fill();x.globalAlpha=1;x.fillStyle='#eaffff';x.beginPath();x.arc(1.1*s,-1.1*s,2.25*s,0,Math.PI*2);x.fill();if(e){x.strokeStyle='#8fffff';x.lineWidth=.75*s;x.globalAlpha=.78;x.beginPath();x.arc(0,0,6.4*s,-.55,4.1);x.stroke()}
 }else if(key==='axe'){
  // One readable axe: dark handle, orange grip, broad steel cheek and a sharp bit.
  x.rotate(spin);bsAttack134Glow('#a9b7c7',3);x.strokeStyle='#503525';x.lineWidth=2.4*s;x.beginPath();x.moveTo(-8*s,6*s);x.lineTo(7*s,-6*s);x.stroke();x.strokeStyle='#d8792f';x.lineWidth=1.1*s;x.beginPath();x.moveTo(-7*s,5*s);x.lineTo(-3*s,2*s);x.stroke();x.fillStyle='#8995a5';x.strokeStyle='#d7e1eb';x.lineWidth=.8*s;x.beginPath();x.moveTo(3*s,-8*s);x.quadraticCurveTo(9*s,-7*s,10*s,-1*s);x.lineTo(5*s,0);x.lineTo(1*s,-4*s);x.closePath();x.fill();x.stroke();if(e){x.fillStyle='#c84a32';x.beginPath();x.moveTo(2*s,-5*s);x.lineTo(8*s,-5*s);x.lineTo(6*s,-2*s);x.closePath();x.fill()}
 }else if(key==='orb'||key==='saw'){
  x.rotate(spin);let saw=key==='saw',col=saw?'#cfd6df':'#43d8bd';bsAttack134Glow(col,saw?3:4);bsAttack134Gear(saw?(e?14:11):(e?12:9),5*s,(saw?9:7.5)*s,saw?'#5b2222':'#173d45',col);x.fillStyle=saw?'#d64a37':'#75f0d2';x.beginPath();x.arc(0,0,2.3*s,0,Math.PI*2);x.fill();if(!saw&&e){x.fillStyle='#15234b';x.beginPath();x.arc(0,0,1.2*s,0,Math.PI*2);x.fill()}
 }else if(key==='fireball'){
  x.rotate(travel);x.globalCompositeOperation='lighter';bsAttack134Glow('#ff552e',9);x.fillStyle='#ff4c28';x.beginPath();x.moveTo(8*s,0);x.quadraticCurveTo(2*s,-7*s,-5*s,-4*s);x.quadraticCurveTo(-2*s,-1*s,-9*s,0);x.quadraticCurveTo(-2*s,1*s,-5*s,4*s);x.quadraticCurveTo(2*s,7*s,8*s,0);x.fill();x.fillStyle='#ffb33e';x.beginPath();x.moveTo(6*s,0);x.quadraticCurveTo(1*s,-3.8*s,-4*s,0);x.quadraticCurveTo(1*s,3.8*s,6*s,0);x.fill();x.fillStyle='#fff6b0';x.beginPath();x.ellipse(3*s,0,2.8*s,1.8*s,0,0,Math.PI*2);x.fill();if(e){x.strokeStyle='#ffdc58';x.lineWidth=1.2*s;x.beginPath();x.moveTo(-4*s,-4*s);x.lineTo(-10*s,-7*s);x.moveTo(-4*s,4*s);x.lineTo(-10*s,7*s);x.stroke()}
 }else if(key==='ice'){
  x.rotate(travel);x.globalCompositeOperation='lighter';bsAttack134Glow('#49bde8',4);x.fillStyle='#4ca5d3';x.beginPath();x.moveTo(10*s,0);x.lineTo(1*s,-3.4*s);x.lineTo(-8*s,-1.6*s);x.lineTo(-4*s,0);x.lineTo(-8*s,1.6*s);x.lineTo(1*s,3.4*s);x.closePath();x.fill();x.strokeStyle='#b9f5ff';x.lineWidth=.75*s;x.beginPath();x.moveTo(-5*s,0);x.lineTo(7*s,0);x.moveTo(1*s,-3*s);x.lineTo(4*s,0);x.lineTo(1*s,3*s);x.stroke();if(e){x.strokeStyle='#7a88ff';for(const side of [-1,1]){x.beginPath();x.moveTo(-2*s,0);x.lineTo(-5*s,side*5*s);x.moveTo(-5*s,side*5*s);x.lineTo(-3*s,side*4*s);x.stroke()}}
 }else if(key==='needle'){
  x.rotate(travel);bsAttack134Glow('#ef5d9a',2);x.strokeStyle='#d8dde7';x.lineWidth=.9*s;x.beginPath();x.moveTo(-8*s,0);x.lineTo(10*s,0);x.stroke();x.fillStyle='#4a5262';x.fillRect(-5*s,-1.4*s,8*s,2.8*s);x.fillStyle='#ef5d9a';x.beginPath();x.moveTo(10*s,0);x.lineTo(5*s,-1.2*s);x.lineTo(5*s,1.2*s);x.fill();x.strokeStyle=e?'#ff9fcb':'#7b8495';x.beginPath();x.moveTo(-7*s,-3*s);x.lineTo(-7*s,3*s);x.moveTo(-9*s,-2*s);x.lineTo(-9*s,2*s);x.stroke()
 }else if(key==='shuriken'){
  x.rotate(spin+travel);bsAttack134Glow('#8cff77',5);x.fillStyle='#d9ffb1';bsAttack134Star(e?6:4,2.4*s,8*s);x.fill();x.strokeStyle='#52d96a';x.lineWidth=.8*s;x.stroke();x.fillStyle='#10261b';x.beginPath();x.arc(0,0,1.8*s,0,Math.PI*2);x.fill()
 }else if(key==='bomb'){
  x.rotate((+b.spin||0)*.25);bsAttack134Glow('#ff8038',6);x.fillStyle='#25253a';x.beginPath();x.arc(0,1*s,6*s,0,Math.PI*2);x.fill();x.strokeStyle='#ff8648';x.lineWidth=1.1*s;x.stroke();x.fillStyle='#51556f';x.fillRect(-2*s,-6*s,4*s,3*s);x.strokeStyle='#ffd45f';x.beginPath();x.moveTo(0,-6*s);x.quadraticCurveTo(5*s,-9*s,4*s,-12*s);x.stroke();x.fillStyle='#fff2a0';x.fillRect(3.3*s,-13*s,1.6*s,1.6*s);if(e){x.fillStyle='#ff4d63';for(let i=0;i<4;i++){x.rotate(Math.PI/2);x.beginPath();x.moveTo(5*s,-2*s);x.lineTo(9*s,0);x.lineTo(5*s,2*s);x.fill()}}
 }else if(key==='shield'){
  x.rotate(spin);x.globalCompositeOperation='lighter';bsAttack134Glow('#69eaff',8);x.fillStyle='rgba(40,150,210,.42)';x.strokeStyle='#a7ffff';x.lineWidth=1.2*s;x.beginPath();x.moveTo(0,-8*s);x.lineTo(7*s,-4*s);x.lineTo(6*s,4*s);x.lineTo(0,8*s);x.lineTo(-6*s,4*s);x.lineTo(-7*s,-4*s);x.closePath();x.fill();x.stroke();x.strokeStyle=e?'#ffe56b':'#59dfff';x.beginPath();x.moveTo(-3*s,-3*s);x.lineTo(3*s,0);x.lineTo(-3*s,3*s);x.stroke()
 }else if(key==='mace'){
  x.restore();x.save();x.globalAlpha=.72;x.strokeStyle=e?'#ff8de0':'#c4b4d7';x.lineWidth=1;let dx=b.x-player.x,dy=b.y-player.y,len=Math.hypot(dx,dy)||1,nx=dx/len,ny=dy/len;for(let d=5;d<len-7;d+=4){x.beginPath();x.arc(player.x+nx*d,player.y+ny*d,1,0,Math.PI*2);x.stroke()}x.restore();x.save();x.translate(b.x,b.y);x.rotate(spin);bsAttack134Glow('#ff71c8',7);x.fillStyle='#4f365d';x.strokeStyle='#ffe4f8';x.lineWidth=.9*s;bsAttack134Star(e?10:8,5*s,9*s);x.fill();x.stroke();x.fillStyle='#ff83d4';x.beginPath();x.arc(0,0,3*s,0,Math.PI*2);x.fill()
 }else if(key==='comet'){
  // COMET is the cold falling body: ice-blue nucleus, fractured shell and vapor wake.
  x.rotate(travel);x.globalCompositeOperation='lighter';bsAttack134Glow('#69dff4',6);x.fillStyle='#4ba8d2';x.beginPath();x.moveTo(8*s,0);x.lineTo(2*s,-5*s);x.lineTo(-5*s,-3*s);x.lineTo(-7*s,2*s);x.lineTo(1*s,5*s);x.closePath();x.fill();x.strokeStyle='#bff7ff';x.lineWidth=.9*s;x.stroke();x.fillStyle='#e9feff';x.beginPath();x.moveTo(5*s,-1*s);x.lineTo(1*s,-3*s);x.lineTo(-1*s,1*s);x.lineTo(3*s,2*s);x.closePath();x.fill();x.strokeStyle=e?'#aa8cff':'#2d7fae';x.lineWidth=.7*s;x.beginPath();x.moveTo(-3*s,-2*s);x.lineTo(1*s,1*s);x.lineTo(4*s,-2*s);x.stroke();if(e){x.fillStyle='#78a9ff';x.fillRect(-6*s,-4*s,1.2*s,1.2*s)}
 }else if(key==='bone'){
  x.rotate(spin+travel);bsAttack134Glow('#b9a77f',2);x.strokeStyle='#d8c69e';x.lineWidth=3.2*s;x.beginPath();x.moveTo(-6*s,5*s);x.lineTo(6*s,-5*s);x.stroke();x.strokeStyle='#eee1bd';x.lineWidth=1.8*s;for(const [xx,yy] of [[-7,6],[-5,4],[5,-4],[7,-6]]){x.beginPath();x.arc(xx*s,yy*s,2*s,0,Math.PI*2);x.stroke()}if(e){x.strokeStyle='#6d92a3';x.lineWidth=.8*s;x.beginPath();x.moveTo(-4*s,3*s);x.lineTo(4*s,-3*s);x.stroke()}
 }else if(key==='boomer'){
  x.rotate(spin+travel);bsAttack134Glow('#ffe56b',6);x.strokeStyle='#fff2a3';x.lineWidth=3.2*s;x.beginPath();x.moveTo(-7*s,-6*s);x.quadraticCurveTo(-1*s,0,0,7*s);x.quadraticCurveTo(3*s,1,8*s,-4*s);x.stroke();x.strokeStyle='#ff9f43';x.lineWidth=1*s;x.beginPath();x.moveTo(-5*s,-5*s);x.lineTo(0,3*s);x.lineTo(6*s,-3*s);x.stroke();if(e){x.globalAlpha=.38;x.strokeStyle='#62eaff';x.beginPath();x.moveTo(-10*s,-8*s);x.quadraticCurveTo(-2*s,0,1*s,10*s);x.stroke()}
 }else if(key==='drill'){
  x.rotate(travel);x.globalCompositeOperation='lighter';bsAttack134Glow('#ff9a42',7);x.fillStyle='#636c7c';x.strokeStyle='#fff1c7';x.lineWidth=.8*s;x.beginPath();x.moveTo(11*s,0);x.lineTo(-5*s,-6*s);x.lineTo(-9*s,-4*s);x.lineTo(-9*s,4*s);x.lineTo(-5*s,6*s);x.closePath();x.fill();x.stroke();x.strokeStyle=e?'#69eaff':'#ff9a42';x.lineWidth=1.5*s;for(let i=0;i<4+(e?2:0);i++){let xx=(7-i*3)*s,hh=(2+i*.9)*s;x.beginPath();x.moveTo(xx,-hh);x.lineTo((xx-4*s),hh);x.stroke()}x.fillStyle='#fff';x.fillRect(8*s,-.7*s,3*s,1.4*s)
 }else if(key==='star'){
  // FALLING STAR is hot, not a literal gold star: a burning meteor with short smoke.
  x.rotate(travel);x.globalCompositeOperation='lighter';bsAttack134Glow('#ff4b20',7);x.fillStyle='#b51f1f';x.beginPath();x.moveTo(8*s,0);x.quadraticCurveTo(2*s,-5*s,-5*s,-3*s);x.lineTo(-7*s,0);x.lineTo(-4*s,4*s);x.quadraticCurveTo(3*s,5*s,8*s,0);x.fill();x.fillStyle='#ff7023';x.beginPath();x.arc(2*s,0,4.2*s,0,Math.PI*2);x.fill();x.fillStyle='#ffd34a';x.beginPath();x.arc(3*s,-1*s,2.1*s,0,Math.PI*2);x.fill();x.fillStyle='#fff3a0';x.beginPath();x.arc(4*s,-1.2*s,.85*s,0,Math.PI*2);x.fill();if(e){x.strokeStyle='#ffb12e';x.lineWidth=.9*s;x.beginPath();x.arc(1*s,0,6*s,-1.1,.9);x.stroke()}
 }else if(key==='bubble'){
  // Round means round. No hex shell, no techno polygon pretending to be soap.
  let r=(e?8.2:6.8)*s;x.globalCompositeOperation='lighter';bsAttack134Glow('#62ddff',5);x.fillStyle='rgba(65,190,235,.16)';x.strokeStyle='#8ff5ff';x.lineWidth=1.15*s;x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.fill();x.stroke();x.globalAlpha=.78;x.fillStyle='#edffff';x.beginPath();x.arc(-r*.34,-r*.37,Math.max(.8,r*.17),0,Math.PI*2);x.fill();x.globalAlpha=.42;x.strokeStyle=e?'#ff8fdf':'#53bfe9';x.lineWidth=.7*s;x.beginPath();x.arc(r*.08,r*.10,r*.58,.1,2.1);x.stroke()
 }else if(key==='tooth'){
  x.rotate(travel);x.globalCompositeOperation='lighter';bsAttack134Glow('#ff526f',6);x.fillStyle='#fff9ee';x.beginPath();x.moveTo(9*s,0);x.quadraticCurveTo(1*s,-5*s,-5*s,-4*s);x.quadraticCurveTo(-1*s,0,-5*s,4*s);x.quadraticCurveTo(1*s,5*s,9*s,0);x.fill();x.strokeStyle='#ff5b73';x.lineWidth=1*s;x.stroke();x.fillStyle='#ff405c';x.beginPath();x.moveTo(-7*s,0);x.lineTo(-11*s,-2*s);x.lineTo(-10*s,2*s);x.fill();if(e){x.fillStyle='#ff244b';x.beginPath();x.arc(-12*s,4*s,1.6*s,0,Math.PI*2);x.fill()}
 }else if(key==='cross'){
  x.rotate(spin+travel);bsAttack134Glow('#8467d4',3);x.fillStyle='#2d2947';x.fillRect(-2*s,-9*s,4*s,18*s);x.fillRect(-7*s,-3*s,14*s,5*s);x.strokeStyle='#b8a6ff';x.lineWidth=.8*s;x.beginPath();x.moveTo(-2*s,-9*s);x.lineTo(2*s,-9*s);x.lineTo(2*s,9*s);x.lineTo(-2*s,9*s);x.closePath();x.moveTo(-7*s,-3*s);x.lineTo(7*s,-3*s);x.lineTo(7*s,2*s);x.lineTo(-7*s,2*s);x.closePath();x.stroke();x.fillStyle='#5bd0dc';x.fillRect(-.7*s,-7*s,1.4*s,14*s);if(e){x.strokeStyle='#e260bd';x.lineWidth=.7*s;x.beginPath();x.moveTo(-5*s,-5*s);x.lineTo(5*s,5*s);x.moveTo(5*s,-5*s);x.lineTo(-5*s,5*s);x.stroke()}
 }else if(key==='cannon'){
  x.rotate(travel);bsAttack134Glow('#d85d24',4);x.fillStyle='#343c4a';x.strokeStyle='#9da8b7';x.lineWidth=1*s;x.beginPath();x.moveTo(10*s,0);x.lineTo(5*s,-5*s);x.lineTo(-7*s,-5*s);x.lineTo(-10*s,-2*s);x.lineTo(-10*s,2*s);x.lineTo(-7*s,5*s);x.lineTo(5*s,5*s);x.closePath();x.fill();x.stroke();x.fillStyle='#c77937';x.fillRect(2*s,-2*s,6*s,4*s);x.fillStyle='#d84126';x.beginPath();x.moveTo(-9*s,-3*s);x.lineTo(-15*s,0);x.lineTo(-9*s,3*s);x.fill();if(e){x.strokeStyle='#49cad9';x.beginPath();x.moveTo(-8*s,-6*s);x.lineTo(7*s,-6*s);x.moveTo(-8*s,6*s);x.lineTo(7*s,6*s);x.stroke()}
 }else if(key==='mirror'){
  x.rotate(b.bsReflector?spin:travel);x.globalCompositeOperation='lighter';bsAttack134Glow('#45cbd8',4);if(b.bsReflector){x.fillStyle='rgba(49,132,155,.34)';x.strokeStyle='#74e8ed';x.lineWidth=1.1*s;x.beginPath();x.moveTo(0,-9*s);x.lineTo(7*s,0);x.lineTo(0,9*s);x.lineTo(-7*s,0);x.closePath();x.fill();x.stroke();x.strokeStyle=e?'#df55be':'#3db9d0';x.beginPath();x.moveTo(-3*s,-4*s);x.lineTo(3*s,4*s);x.moveTo(1*s,-5*s);x.lineTo(4*s,-2*s);x.stroke()}else{x.fillStyle='#55c9d6';x.beginPath();x.moveTo(9*s,0);x.lineTo(-2*s,-3*s);x.lineTo(-8*s,0);x.lineTo(-2*s,3*s);x.closePath();x.fill();x.strokeStyle='#df55be';x.beginPath();x.moveTo(-11*s,-3*s);x.lineTo(-4*s,-1*s);x.moveTo(-11*s,3*s);x.lineTo(-4*s,1*s);x.stroke()}
 }else if(key==='phoenix'){
  // A literal feather silhouette with a burning vane and ember-shedding quill.
  x.rotate(travel);x.globalCompositeOperation='lighter';bsAttack134Glow('#ff532f',8);x.fillStyle='#d62f2f';x.beginPath();x.moveTo(10*s,-5*s);x.quadraticCurveTo(5*s,-7*s,-1*s,-3.8*s);x.quadraticCurveTo(-7*s,-1*s,-10*s,7*s);x.quadraticCurveTo(-3*s,6*s,2*s,2*s);x.quadraticCurveTo(7*s,-1*s,10*s,-5*s);x.closePath();x.fill();x.fillStyle='#ff7a2f';x.beginPath();x.moveTo(8*s,-4.2*s);x.quadraticCurveTo(2*s,-4*s,-3*s,-1.2*s);x.quadraticCurveTo(-6*s,1*s,-8*s,5*s);x.quadraticCurveTo(-1*s,3*s,8*s,-4.2*s);x.fill();x.strokeStyle='#fff0a1';x.lineWidth=1.05*s;x.beginPath();x.moveTo(-11*s,8*s);x.quadraticCurveTo(-1*s,2*s,9*s,-5*s);x.stroke();x.strokeStyle='#ffbf45';x.lineWidth=.72*s;for(let i=0;i<4+(e?1:0);i++){let q=i/(3+(e?1:0)),px=(-6+11*q)*s,py=(4-7*q)*s;x.beginPath();x.moveTo(px,py);x.lineTo((px-4*s),(py-1.7*s));x.moveTo(px+1*s,py-.7*s);x.lineTo(px-1.7*s,py+3.2*s);x.stroke()}x.fillStyle='#fff6bd';x.beginPath();x.moveTo(10*s,-5*s);x.lineTo(6*s,-5.5*s);x.lineTo(8*s,-2*s);x.closePath();x.fill();if(e){x.strokeStyle='#67eaff';x.lineWidth=.65*s;x.beginPath();x.moveTo(-8*s,6*s);x.lineTo(-11*s,9*s);x.stroke()}
 }
 x.restore()
}

const _bsDrawArtShot134=drawArtShot;
drawArtShot=(b)=>BS_CODED_ATTACK134_KEYS.has(b?.asset)?bsDrawCodedAttack134(b):_bsDrawArtShot134(b);

// Holy Rain's damage zone was already procedural, but its rain used miniature weapon icons.
// Keep the mechanic and replace those icons with actual holy-water streaks/cross-shaped drops.
bsBalance123DrawHoly=(q)=>{
 let sx=q.x-camX,sy=q.y-camY,p=1-q.life/q.maxLife,col=q.evolved?'#ffd35c':'#8ffcff';x.save();x.globalCompositeOperation='lighter';x.strokeStyle=col;bsAttack134Glow(col,10);x.globalAlpha=q.telegraph>0?.75:.28;x.lineWidth=q.telegraph>0?2:1;x.beginPath();x.arc(sx,sy,q.radius,0,Math.PI*2);x.stroke();
 if(q.telegraph<=0)for(let i=0;i<10;i++){let phase=((p*2.1+i*.137+q.seed*.01)%1),px=sx+Math.sin(i*5.13+q.seed)*q.radius*.76,py=sy-q.radius*.95+phase*q.radius*1.9,fade=.25+.65*(1-phase),len=5+(i%3)*2;x.globalAlpha=fade;x.strokeStyle=i&1?'#ffffff':col;x.lineWidth=i%3===0?1.5:1;x.beginPath();x.moveTo(px,py-len);x.lineTo(px,py+len);x.moveTo(px-2.5,py-1);x.lineTo(px+2.5,py-1);x.stroke();x.globalAlpha=.35*fade;x.fillStyle=col;x.fillRect(px-1,py+len,2,2)}x.restore()
};

window.ByteSwarmCodedAttackArt134={keys:[...BS_CODED_ATTACK134_KEYS],spriteProjectiles:false,holyWeaponIcons:false};

// ============================================================================
// MERGED FROM: src/modules/62-passive-evolution-expansion.js
// ============================================================================
// v0.9.143 THREE PASSIVES + COMPLETE TWO-WEAPON EVOLUTION GRID
// Adds dash distance, projectile quantity, and knockback as real five-tier run items.

const BS_PASSIVE143_VERSION='0.9.143';
const BS_DASH_DISTANCE_PER_TIER143=.15;
const BS_PROJECTILE_QUANTITY_PER_TIER143=.10;
const BS_KNOCKBACK_FORCE_PER_TIER143=12;
const BS_ITEM_EXPANSION_ATLAS143='assets/item-atlases/item-atlas-expansion-0.9.143.png';
const BS_ITEM_EXPANSION_SPRITES143=Object.freeze({dashDistance:0,projectileQuantity:1,knockback:2});

Object.assign(items,{
 dashDistance:{name:'DASH DRIVE',col:C.cyan,level:0,max:5,desc:'+15% dash distance',key:'dashDistance'},
 projectileQuantity:{name:'MULTI CHIP',col:C.green,level:0,max:5,desc:'+10% projectile quantity',key:'projectileQuantity'},
 knockback:{name:'KINETIC COIL',col:C.orange,level:0,max:5,desc:'+12 knockback force',key:'knockback'}
});

// Every passive owns exactly two recipes; all 34 weapons now have one evolution path.
Object.assign(evo,{
 phoenix:['dashDistance','SKYFIRE PLUME','plume'],
 laser:['dashDistance','QUADRAIL ARRAY','lance'],
 bone:['projectileQuantity','MARROW RICOCHET','ricochet'],
 boombox:['projectileQuantity','SUBWOOFER SINGULARITY','bass'],
 void:['knockback','EVENT HORIZON','horizon'],
 saw:['knockback','REAPER HALO','halo']
});

const bsItemExpansionArt143=new Image();
let bsItemExpansionReady143=false;
const _bsGameplayCommonAssetEntries143=bsGameplayCommonAssetEntries;
bsGameplayCommonAssetEntries=()=>{
 const entries=_bsGameplayCommonAssetEntries143();
 entries.push(bsEntry(bsItemExpansionArt143,BS_ITEM_EXPANSION_ATLAS143,()=>bsItemExpansionReady143=true));
 return entries
};

const _bsDrawItemIcon143=drawItemIcon;
drawItemIcon=(key,px,py,size=14)=>{
 const id=BS_ITEM_EXPANSION_SPRITES143[key];
 if(id===undefined)return _bsDrawItemIcon143(key,px,py,size);
 bsRequire(bsItemExpansionReady143,`Expansion item atlas is unavailable: ${key}`,'render');
 const cellW=bsItemExpansionArt143.width/3;
 x.drawImage(bsItemExpansionArt143,id*cellW,0,cellW,bsItemExpansionArt143.height,px-size/2,py-size/2,size,size)
};

function bsDashDistanceMultiplier143(){return 1+Math.max(0,items.dashDistance?.level||0)*BS_DASH_DISTANCE_PER_TIER143}
// The late binding is intentional: every keyboard, gamepad, mouse, and touch confirm path
// in module 57 calls this shared function, so they all receive the same distance bonus.
bsTryDash128=()=>{
 if(scene!=='play'||!player||player.dashCooldown>0||bsStatusActive('stun'))return false;
 const dir=bsDashInputVector128(),fromX=player.x,fromY=player.y,cameraFromX=camX,cameraFromY=camY,
  distance=Math.max(8,(+player.r||7)*2)*BS_DASH128_BODY_WIDTHS*bsDashDistanceMultiplier143(),
  steps=Math.max(10,Math.ceil(distance/7)),step=distance/steps,stageSeed=(((stage%20)+20)%20)+1;
 player.dashLastX=dir.x;player.dashLastY=dir.y;
 for(let i=0;i<steps;i++){
  player.x+=dir.x*step;player.y+=dir.y*step;
  resolvePlayerDecorCollision(stageSeed)
 }
 bsDashCamera128={x:cameraFromX-(player.x-W/2),y:cameraFromY-(player.y-H/2),elapsed:0};
 player.dashCooldown=bsDashCooldownDuration128();player.move=1;if(Math.abs(dir.x)>.05)player.face=dir.x<0?-1:1;
 bsDashFx128(fromX,fromY,player.x,player.y,dir);shake=Math.max(shake,1.2);beep(185,.075,'sawtooth',.085);
 if(typeof tutorialOnce==='function')tutorialOnce('dash','DASH RECHARGES AUTOMATICALLY · LEAVE YOURSELF A LANDING ROUTE');
 return true
};
if(window.ByteSwarmDashPass)window.ByteSwarmDashPass.tryDash=bsTryDash128;

// Quantity is accumulated per weapon and emitted as a simultaneous extra volley. At five
// tiers every second cast doubles, yielding exactly +50% long-run projectile quantity while
// retaining all weapon-specific caps and patterns.
const _bsShoot143=shoot;
shoot=(w)=>{
 let result=_bsShoot143(w),level=Math.max(0,items.projectileQuantity?.level||0);
 if(!w||level<=0)return result;
 w._bsQuantityCarry143=(w._bsQuantityCarry143||0)+level*BS_PROJECTILE_QUANTITY_PER_TIER143;
 if(w._bsQuantityCarry143>=1){w._bsQuantityCarry143-=1;result=_bsShoot143(w)}
 return result
};

const _bsReset143=reset;
reset=()=>{const result=_bsReset143();for(const w of Object.values(weapons))w._bsQuantityCarry143=0;return result};

// Kinetic Coil gives all direct weapon hits a push. Existing native-knockback weapons stack
// their own impact on top; damage-over-time ticks and crowd-control-immune enemies do not.
const _bsDamage143=damage;
damage=(e,n,col,heal=false,weaponKey=null)=>{
 const level=Math.max(0,items.knockback?.level||0),eligible=level>0&&weaponKey&&!bsDotDamageTick&&e?.hp>0&&!bsCrowdControlImmune(e),
  ox=eligible?(bsDamageOrigin?.x??player.x):0,oy=eligible?(bsDamageOrigin?.y??player.y):0;
 const result=_bsDamage143(e,n,col,heal,weaponKey);
 if(eligible&&e.hp>0){
  const dx=e.x-ox,dy=e.y-oy,q=Math.hypot(dx,dy)||1,force=level*BS_KNOCKBACK_FORCE_PER_TIER143;
  e.knockVX=(e.knockVX||0)+dx/q*force;e.knockVY=(e.knockVY||0)+dy/q*force
 }
 return result
};

// Keep the readable two-recipe layout and label every passive directly beneath its icon.
drawEvolutionReference=()=>{
 bsDrawMenuPcgBackdrop(.24);text('EVOLUTIONS',W/2,29,16,C.cyan,'center');
 const groups=Object.keys(items).map(ik=>({item:ik,weapons:Object.keys(evo).filter(wk=>evo[wk][0]===ik)})).filter(g=>g.weapons.length),
  visibleRows=4,rowH=46,startY=48,totalRows=groups.length,maxScroll=Math.max(0,totalRows-visibleRows);
 evoScrollRow=Math.max(0,Math.min(maxScroll,evoScrollRow));
 for(let vr=0;vr<visibleRows;vr++){
  const gi=evoScrollRow+vr;if(gi>=groups.length)continue;
  const g=groups[gi],y=startY+vr*rowH;
  bsUiGlassBox(34,y,412,40,{accent:vr%2?BS_MECHGLASS.pink:BS_MECHGLASS.cyan,secondary:vr%2?BS_MECHGLASS.cyan:BS_MECHGLASS.pink,fill:BS_UI_GLASS_FILL_SOFT,trace:false});
  drawItemIcon(g.item,57,y+13,16);text(items[g.item].name,57,y+33,3.2,items[g.item].col,'center');
  for(let j=0;j<2;j++){
   const wk=g.weapons[j],cx=j?286:118;
   if(j===1)text('OR',246,y+14,6,C.cyan,'center');
   if(!wk){text('—',cx+46,y+14,10,C.muted,'center');continue}
   const known=!!saved.evoDiscovered?.[`${wk}:${g.item}`];
   if(known){
    drawWeaponIcon(wk,cx,y+13,13);text('+',cx+24,y+13,6,C.white,'center');drawItemIcon(g.item,cx+46,y+13,13);text('=',cx+68,y+13,6,C.white,'center');drawEvolutionIcon(wk,cx+92,y+13,13);
    text(evo[wk][1],cx+46,y+32,3.8,C.cyan,'center')
   }else{
    text('?',cx,y+13,9,C.muted,'center');text('+',cx+24,y+13,6,C.muted,'center');text('?',cx+46,y+13,9,C.muted,'center');text('=',cx+68,y+13,6,C.muted,'center');text('?',cx+92,y+13,9,C.muted,'center')
   }
  }
 }
 drawBigButton(54,232,116,28,'▲ UP');drawBigButton(182,232,116,28,'← BACK');drawBigButton(310,232,116,28,'DOWN ▼')
};

window.ByteSwarmPassiveExpansion143={
 version:BS_PASSIVE143_VERSION,atlas:BS_ITEM_EXPANSION_ATLAS143,itemKeys:Object.keys(BS_ITEM_EXPANSION_SPRITES143),
 dashDistancePerTier:BS_DASH_DISTANCE_PER_TIER143,projectileQuantityPerTier:BS_PROJECTILE_QUANTITY_PER_TIER143,
 knockbackForcePerTier:BS_KNOCKBACK_FORCE_PER_TIER143,dashDistanceMultiplier:bsDashDistanceMultiplier143,
 evolutionCounts:()=>Object.fromEntries(Object.keys(items).map(key=>[key,Object.values(evo).filter(v=>v[0]===key).length]))
};

// ============================================================================
// MERGED FROM: src/modules/63-mobile-pause-combat-glitch.js
// ============================================================================
// v0.9.145 MOBILE PERFORMANCE + COMBAT GEOMETRY + EVENT FX + UNIFIED MECHGLASS HUD

const BS_COMBAT144_VERSION='0.9.145',BS_VIEW_PAD144=12,BS_ORBIT_CAP144=108;
let bsEliteSummonFx144=0;

function bsViewBounds144(pad=BS_VIEW_PAD144){return{l:camX+pad,r:camX+W-pad,t:camY+pad,b:camY+H-pad}}
function bsPointInView144(px,py,pad=BS_VIEW_PAD144){const q=bsViewBounds144(pad);return px>=q.l&&px<=q.r&&py>=q.t&&py<=q.b}
function bsClampPoint144(px,py,pad=BS_VIEW_PAD144){const q=bsViewBounds144(pad);return{x:bsClamp(px,q.l,q.r),y:bsClamp(py,q.t,q.b)}}

// Targets, spawned attack nodes, rings and travelling shots all stop at the visible playfield.
bsBalance123AliveTargets=()=>bsWeaponTargets245().filter(e=>e?.hp>0&&bsPointInView144(e.x,e.y,e.r||0));
bsWeaponTarget=()=>{let target=null,best=Infinity;for(const e of bsBalance123AliveTargets()){let dx=e.x-player.x,dy=e.y-player.y,d=dx*dx+dy*dy;if(d<best){best=d;target=e}}return target};
const _bsPatternBullet144=bsPatternBullet;
bsPatternBullet=(w,target,ang,opt={})=>{const spawn=bsClampPoint144(opt.x??(player.x+(opt.ox||0)),opt.y??(player.y+(opt.oy||0)),4),next={...opt,x:spawn.x,y:spawn.y},b=_bsPatternBullet144(w,target,ang,next);if(b)b.bsViewportBound144=true;return b};
const _bsPushRing144=bsPushRing;
bsPushRing=(x0,y0,radius,...rest)=>{const p=bsClampPoint144(x0,y0,4);return _bsPushRing144(p.x,p.y,Math.min(radius,Math.min(W,H)/2-BS_VIEW_PAD144),...rest)};
const _damageView144=damage;damage=(e,n,col,heal=false,weaponKey=null)=>weaponKey&&e&&!bsPointInView144(e.x,e.y,e.r||0)?undefined:_damageView144(e,n,col,heal,weaponKey);

// Persistent orbit formations are re-indexed every refresh. Old bullets no longer keep stale
// phases when a rank changes the count, which was the asymmetry visible on Infinite Mirror.
const _bsOrbitEnsure144=bsBalance123OrbitEnsure;
bsBalance123OrbitEnsure=(w,count,opt={})=>{
 const result=_bsOrbitEnsure144(w,count,opt),active=bullets.filter(b=>b?.type==='orb'&&b.asset===w.key&&b.life>0),groups=new Map();
 for(const b of active){b.orbitRadius=Math.min(BS_ORBIT_CAP144,Math.max(8,+b.orbitRadius||31));const key=`${b.orbitRadius.toFixed(2)}:${(+b.orbitSpeed||0).toFixed(3)}`;(groups.get(key)||groups.set(key,[]).get(key)).push(b)}
 for(const group of groups.values()){const base=Number.isFinite(group[0]?.spin)?group[0].spin:0;group.forEach((b,i)=>{b.spin=base+i*Math.PI*2/group.length;b.bsOrbitSlot144=i;b.bsOrbitCount144=group.length})}
 return result
};
bsBalance123Mirror=(w)=>{let n=Math.min(4,1+Math.floor((w.level-1)*3/7)),r=(24+(w.level-1)*.8+(w.evolved?4:0))*Math.min(player.radius,1.8);bsBalance123OrbitEnsure(w,n,{radius:r,speed:.95+(w.evolved?.10:0),r:6.2,life:3,damage:.30,reflector:true})};
bsBalance123Orb=(w)=>{let n=Math.min(8,Math.min(6,1+Math.ceil(w.level*.625))+(w.evolved?2:0)),grow=1+.22*(w.level-1)/7,ri=23*grow,ro=34*grow;bsBalance123OrbitEnsure(w,n,{radius:i=>(i&1?ro:ri)+(w.evolved?4:0),speed:i=>(i&1?-1:1)*(1.875+(w.evolved?.40:0)),r:5.5,life:3,damage:.50,shield:true})};
bsBalance123Saw=(w)=>{let n=Math.min(7,3+Math.floor((w.level-1)*4/7)),r=42*(1+.25*(w.level-1)/7)*(w.evolved?1.06:1),dir=(bsWeaponPatternSerial&1)?-1:1;bsBalance123OrbitEnsure(w,n,{radius:r,speed:dir*(5.4+(w.evolved?1.2:0)),r:6.2,life:3,damage:.28})};
bsBalance123Shield=(w)=>{let n=Math.min(6,3+Math.floor((w.level-1)*3/7)),r=20*(1+.25*(w.level-1)/7)+(w.evolved?3:0);bsBalance123OrbitEnsure(w,n,{radius:r,speed:1.13+(w.evolved?.15:0),r:7,life:3,damage:.18,shield:true})};

// Holy Rain keeps the authored timing but uses exactly half the former radius and damage.
weapons.holy.name='HOLY RAIN';evo.holy[1]='ETERNAL RAIN';
// Holy Rain quantity and viewport placement are owned by the shared emitter.

const BS_WEAPON_SNARK144={wand:'Finds the nearest bug. Eventually.',axe:'Throw axe. Physics files a complaint.',aura:'Personal space, weaponized.',orb:'Orbiting saws. OSHA left.',fireball:"It's a fireball. Try to keep up.",ice:'Pointy ice. Bugs hate hydration.',spark:'Chain lightning. Very subtle.',needle:'Tiny bullets, industrial quantities.',shuriken:'Ninja credentials sold separately.',flame:'Stand here if you enjoy burning.',holy:'Holy water, delivered from above.',bomb:'Pull pin. Regret geometry.',laser:'Become the turret you fear.',fork:'Unlimited power, limited warranty.',saw:'Still probably takes gas.',shield:'Blocks shots. Hits coworkers.',mace:'A bad moon on a chain.',comet:'Space rock with your name on it.',slime:'Nasty. Wash everything.',bone:'Bonks, bounces, repeats.',rose:'Gardening, but hostile.',void:'The abyss filed a restraining order.',boomer:'Leaves. Regrets it. Returns.',drill:'Pierces first. Asks never.',star:"Meteor's dramatic cousin.",bubble:'Cute circles. Hostile plumbing.',tooth:'This one sucks. Literally.',mushroom:'Fungal gloom with floor coverage.',cross:'Bounces once. Faith not included.',cannon:'Knock knock. Wall gone.',boombox:'Drops bass. Also enemies.',mirror:'Reflects shots and bad decisions.',phoenix:'Ka-kah, but on fire.',rainbow:'Taste the murder spectrum.'};
const BS_ITEM_SNARK144={hp:'More HP. Revolutionary medicine.',speed:'Run faster. Think later.',magnet:'Loot develops attachment issues.',armor:'Take less damage. Groundbreaking.',haste:'Cooldowns hate this one chip.',power:'Numbers go up. Bugs go down.',growth:'Learn faster. Still no tutorial.',luck:'RNG accepts a small bribe.',regen:'Very slow immortality.',duration:'Projectiles overstay their welcome.',pierce:'One more bug per bad idea.',crit:'Occasionally hit like you meant it.',velocity:'Faster projectiles. Same paperwork.',radius:'Make every problem wider.',dashDistance:'Dash farther. Brakes not included.',projectileQuantity:'More projectiles. Same responsibility.',knockback:'Personal space, mechanically enforced.'};
for(const [k,d] of Object.entries(BS_WEAPON_SNARK144)){if(weapons[k])weapons[k].desc=d;if(typeof BS_WEAPON_MECHANICS==='object')BS_WEAPON_MECHANICS[k]=d}for(const [k,d] of Object.entries(BS_ITEM_SNARK144))if(items[k])items[k].desc=d;
const BS_EVO_SNARK144={wand:'Four tracers, zero respect for privacy.',axe:'Bigger axe. Smaller labor force.',aura:'Your personal space files for divorce.',orb:'Two orbits. Still no parking.',fireball:'Half the fireballs. Twice the lawsuit.',ice:'Six lanes of frozen bad news.',spark:'Lightning learned networking.',needle:'Eight needles. No appointment.',shuriken:'More ninja stars than qualifications.',flame:'The floor is lava. Finally accurate.',holy:'Holy Rain becomes a biblical plumbing issue.',bomb:'Four grenades enter. Floor leaves.',laser:'Four hard-light lanes audit everything.',fork:'Three forks. No outlet survives.',saw:'A wider halo for your worst ideas.',shield:'More shields. Less personal growth.',mace:'Four maces orbit the HR complaint.',comet:'Apocalypse, now with scheduling.',slime:'The puddle got promoted.',bone:'Extra ricochet. Skeleton approved.',rose:'The garden has chosen violence.',void:'The abyss expands its service area.',boomer:'Returns twice. Still forgot why.',drill:'More pierce. Less paperwork.',star:'Six stars fall. None make wishes.',bubble:'Bigger bubbles, worse bath.',tooth:'Tracking fang. Terrible dentist.',mushroom:'The fungus extends its lease.',cross:'Eight arms. Faith still optional.',cannon:'Two shells. Knock twice.',boombox:'Fourth beat drops the building.',mirror:'Four mirrors reflect your choices.',phoenix:'Eight feathers file arson.',rainbow:'A prism explodes into color-coded murder.'};
const _bsWeaponChoiceDescription144=bsWeaponChoiceDescription;bsWeaponChoiceDescription=(u)=>u?.[0]==='evolve'?(BS_EVO_SNARK144[u[1]]||_bsWeaponChoiceDescription144(u)):u?.[0]==='weapon'?(BS_WEAPON_SNARK144[u[1]]||_bsWeaponChoiceDescription144(u)):_bsWeaponChoiceDescription144(u);

// Mobile defaults are conservative, but players can enable the same effects as desktop.
const _settingsRows144=settingsRows;settingsRows=()=>{let rows=_settingsRows144();return[{label:'CONTROLS',type:'action',value:()=>'VIEW',confirm(){scene='controls';bsControlsScroll144=0;uiBlip()}},...rows,{label:'FPS COUNTER',type:'toggle',value:()=>saved.showFps?'ON':'OFF',confirm(){saved.showFps=!saved.showFps;save();uiBlip()}}]};

let bsControlsScroll144=0;
function bsControlsLines144(){return[
 ['MOVE','WASD / ARROWS / LEFT STICK'],['MOUSE MOVE','HOLD LEFT + DRAG'],['MOUSE TARGET','CLICK A SPOT'],['DASH','RIGHT CLICK / SPACE / PAD A'],['DASH CHORD','RIGHT CLICK WORKS WHILE LEFT IS HELD'],['PAUSE','P / ESC / START / TOUCH Ⅱ'],['MAP','M / SELECT / MAP BUTTON'],['MAP ZOOM','UP / DOWN / MAP BUTTONS'],['CONFIRM','ENTER / SPACE / PAD A'],['BACK','BACKSPACE / P / PAD B'],['MENU MOVE','WASD / ARROWS / D-PAD / STICKS'],['MENU ADJUST','LEFT / RIGHT'],['FULLSCREEN','F / FIRST SCREEN TAP'],['MUSIC MUTE','N'],['SFX VOLUME','SETTINGS - 0% MUTES ALL SFX'],['EVOLUTIONS','O FROM PAUSE'],['REROLL','R / SHOWN MENU BUTTON'],['STAGE SELECT','LEFT / RIGHT ON TITLE'],['TOUCH MOVE','DRAG ANYWHERE ON GAMEPLAY'],['TOUCH DASH','WHILE DRAGGING, SECOND-FINGER TAP ANYWHERE'],['TOUCH DASH BUTTON','OR TAP THE DASH BUTTON'],['TOUCH MENUS','TAP THE FULL-SIZE UI BUTTONS'],['CONTROLS PAGE','SCROLL / WHEEL / UP / DOWN'],['NOTE','GAMEPLAY AUTO-AIMS. YOU SUPPLY PANIC.'] ]}

function drawControls144(){
 bsDrawMenuPcgBackdrop(.20);rect(0,0,W,H,'rgba(2,4,12,.82)');panel(18,248);text('CONTROLS',W/2,35,16,C.cyan,'center');const lines=bsControlsLines144(),vis=9,max=Math.max(0,lines.length-vis);bsControlsScroll144=clamp(bsControlsScroll144,0,max);
 for(let i=0;i<vis;i++){let q=lines[bsControlsScroll144+i];if(!q)break;let yy=55+i*18;rect(48,yy-7,384,15,i&1?'rgba(15,24,45,.70)':'rgba(8,14,30,.70)');text(q[0],62,yy,6,C.yellow);text(q[1],418,yy,5.5,C.white,'right')}
 text(`${bsControlsScroll144+1}-${Math.min(lines.length,bsControlsScroll144+vis)} / ${lines.length}  ·  UP/DOWN OR WHEEL`,W/2,225,5,C.muted,'center');drawBigButton(60,237,105,23,'▲ UP');drawBigButton(187,237,106,23,'← BACK');drawBigButton(315,237,105,23,'DOWN ▼')
}
function bsDrawFpsCounter144(){
 if(scene!=='play'||!saved.showFps)return;const fps=Math.max(0,Math.min(999,Math.round(1000/Math.max(1,bsPerf.emaMs||16.67)))),yy=document.body.classList.contains('bs-touch-layout')?H-45:H-27;
 rect(5,yy-9,46,13,'rgba(3,8,19,.82)');x.strokeStyle=fps>=55?C.green:fps>=40?C.yellow:C.red;x.strokeRect(5,yy-9,46,13);text(`${fps} FPS`,28,yy,6,fps>=55?C.green:fps>=40?C.yellow:C.red,'center')
}
const BS_PAUSE_HUD145=Object.freeze({get x(){return typeof bsHudBox246==='function'&&bsHudBox246('PAUSE')?.x||W-47},get y(){return typeof bsHudBox246==='function'&&bsHudBox246('PAUSE')?.y||H-35},get w(){return typeof bsHudBox246==='function'&&bsHudBox246('PAUSE')?.w||38},get h(){return typeof bsHudBox246==='function'&&bsHudBox246('PAUSE')?.h||26}});
const BS_DASH_HUD169=Object.freeze({get x(){return typeof bsHudBox246==='function'&&bsHudBox246('DASH')?.x||W-111},get y(){return typeof bsHudBox246==='function'&&bsHudBox246('DASH')?.y||H-35},get w(){return typeof bsHudBox246==='function'&&bsHudBox246('DASH')?.w||56},get h(){return typeof bsHudBox246==='function'&&bsHudBox246('DASH')?.h||26}});
function bsMobileDashVisible169(){return true}
function bsDrawPauseHud145(){
 if(scene!=='play')return;
 drawBigButton(BS_PAUSE_HUD145.x,BS_PAUSE_HUD145.y,BS_PAUSE_HUD145.w,BS_PAUSE_HUD145.h,'Ⅱ',false,C.cyan);
 if(bsMobileDashVisible169()){
  const b=BS_DASH_HUD169,cooldown=Math.max(0,+player?.dashCooldown||0),ready=cooldown<=0;
  drawBigButton(b.x,b.y,b.w,b.h,ready?'DASH':`${cooldown.toFixed(1)}s`,false,ready?C.cyan:C.muted)
 }
}

const _drawControls144=draw;draw=()=>{if(scene==='controls')drawControls144();else{_drawControls144();bsDrawFpsCounter144();bsDrawPauseHud145()}};

// One-shot summon ripple. It decays once instead of being re-armed for every frame an elite exists.
const _minuteElite144=minuteElite;minuteElite=(...a)=>{const r=_minuteElite144(...a);bsEliteSummonFx144=1;return r};

// Vampire-style traversal waves: fixed formations cross the camera instead of homing.
let bsSweepTimer144=24+Math.random()*16,bsSweepSerial144=0;
function bsNextSweepDelay144(){return bsClamp(22+Math.random()*30,22,52)}
function bsSpawnSweepWave144(){
 if(scene!=='play'||enemies.length>165)return;
 const horizontal=Math.random()<.72,world=typeof BS_WORLD192!=='undefined'&&!bsWorldArena192()?BS_WORLD192:null;
 let forward=Math.random()<.5;
 // Select the inward-facing offscreen side at finite-world edges; keep formations intact.
 if(world){const origin=horizontal?camX:camY,extent=horizontal?W:H;if(origin-40<world.min+32)forward=false;else if(origin+extent+40>world.max-32)forward=true}
 const count=Math.min(14,7+Math.floor((time||0)/150)),speed=44+Math.min(28,(time||0)/30),gap=(horizontal?H:W)/Math.max(5,count-1),serial=++bsSweepSerial144;
 for(let i=0;i<count;i++){let before=enemies.length;enemy(false);let e=enemies[enemies.length-1];if(enemies.length===before||!e)continue;let stagger=(i%3)*7,jitter=(Math.random()-.5)*5;
  if(horizontal){e.x=forward?camX-26-stagger:camX+W+26+stagger;e.y=camY+i*gap+jitter;e.bsSweepVX144=(forward?1:-1)*speed;e.bsSweepVY144=0;e.bsSweepLife144=(W+100+stagger)/speed}
  else{e.x=camX+i*gap+jitter;e.y=forward?camY-26-stagger:camY+H+26+stagger;e.bsSweepVX144=0;e.bsSweepVY144=(forward?1:-1)*speed;e.bsSweepLife144=(H+100+stagger)/speed}
  if(world){if(horizontal)e.y=clamp(e.y,world.min+32,world.max-32);else e.x=clamp(e.x,world.min+32,world.max-32)}
  e.bsSweep144=serial;e.shot=Math.max(e.shot||0,999)
 }
 bossCall('SWEEP WAVE · PICK A GAP',.85,C.orange)
}
const _resetSweep144=reset;reset=(...a)=>{bsSweepTimer144=24+Math.random()*16;bsSweepSerial144=0;return _resetSweep144(...a)};

// SYSTEM GLITCH suspends all gameplay updates for two seconds. The WebGL presenter uses wall
// clock only while this event is active, so the screen tear animates while game time is rigid.
const _update144=update;update=(dt)=>{
 if(scene==='play'&&bsSystemGlitchFreeze>0){bsSystemGlitchFreeze=Math.max(0,bsSystemGlitchFreeze-dt);bsSystemGlitchFx=bsSystemGlitchFreeze>0?Math.max(.18,bsSystemGlitchFreeze/2):0;return}
 if(scene==='play'){bsSweepTimer144-=dt;if(bsSweepTimer144<=0){bsSpawnSweepWave144();bsSweepTimer144=bsNextSweepDelay144()}for(const e of enemies)if(e?.bsSweep144&&e.hp>0){if(!(e.stun>0)){e.x+=e.bsSweepVX144*dt;e.y+=e.bsSweepVY144*dt}e.bsSweepLife144-=dt;if(e.bsSweepLife144<=0)e.hp=0}}
 const r=_update144(dt);if(scene==='play')bsEliteSummonFx144=Math.max(0,bsEliteSummonFx144-dt/0.78);
 if(scene==='play'){const q=bsViewBounds144(6);for(const b of bullets)if(b?.life>0&&b.type!=='orb'&&b.bsViewportBound144&&(b.x<q.l||b.x>q.r||b.y<q.t||b.y>q.b))b.life=0}
 return r
};

window.ByteSwarmCombat144={version:BS_COMBAT144_VERSION,mobileEffectsDisabled:bsMobileEffectsDisabled,viewBounds:bsViewBounds144,orbitCap:BS_ORBIT_CAP144};

// ============================================================================
// MERGED FROM: src/modules/64-enemy-animation-batch-2.js
// ============================================================================
// v0.9.144 ENEMY ANIMATION BATCH 2
// Stages 6-20 use one isolated 3x2 movement atlas per regular enemy and boss.

const BS_ENEMY_ANIM144_FIRST_STAGE=5;
const BS_ENEMY_ANIM144_STAGE_COUNT=15;
const BS_ENEMY_ANIM144_SCALE=.6;
const BS_ENEMY_ANIM144_BOSS_SCALE=2;
const BS_ENEMY_ANIM144_ENEMY_FILES=Array.from({length:BS_ENEMY_ANIM144_STAGE_COUNT},(_,s)=>Array.from({length:6},(_,i)=>`assets/enemy-movement-atlases/stage-${String(s+6).padStart(2,'0')}-enemy-${String(i+1).padStart(2,'0')}-movement.png`));
const BS_ENEMY_ANIM144_BOSS_FILES=[
 'assets/boss-movement-atlases/stage-06-void-oracle-movement.png',
 'assets/boss-movement-atlases/stage-07-mushroom-tyrant-movement.png',
 'assets/boss-movement-atlases/stage-08-arcade-dragon-movement.png',
 'assets/boss-movement-atlases/stage-09-laser-lobster-movement.png',
 'assets/boss-movement-atlases/stage-10-dumpster-paladin-movement.png',
 'assets/boss-movement-atlases/stage-11-crt-necromancer-movement.png',
 'assets/boss-movement-atlases/stage-12-voidlandlord-movement.png',
 'assets/boss-movement-atlases/stage-13-spore-titan-movement.png',
 'assets/boss-movement-atlases/stage-14-coin-op-wyrm-movement.png',
 'assets/boss-movement-atlases/stage-15-wire-widow-movement.png',
 'assets/boss-movement-atlases/stage-16-trash-fortress-movement.png',
 'assets/boss-movement-atlases/stage-17-hologram-pharaoh-movement.png',
 'assets/boss-movement-atlases/stage-18-abyss-monarch-movement.png',
 'assets/boss-movement-atlases/stage-19-plague-flower-movement.png',
 'assets/boss-movement-atlases/stage-20-arcade-leviathan-movement.png'
];
const BS_ENEMY_ANIM144_BOSS_HEIGHT=[78,78,82,80,84,84,86,86,84,84,88,86,88,88,90];
// Native atlas direction: 0 is genuinely frontal and does not turn with the player.
// Lobster, Paladin and Monarch are right-authored, not fixed frontal sprites.
const BS_ENEMY_ANIM144_BOSS_FACING=[1,-1,-1,1,1,0,0,0,0,0,0,0,1,0,1];
const bsEnemyAnim144Art=BS_ENEMY_ANIM144_ENEMY_FILES.map(row=>row.map(()=>new Image()));
const bsBossAnim144Art=BS_ENEMY_ANIM144_BOSS_FILES.map(()=>new Image());

function bsEnemyAnim144Stage(si=stage){si=bsStageIndex(si);return si>=BS_ENEMY_ANIM144_FIRST_STAGE&&si<BS_ENEMY_ANIM144_FIRST_STAGE+BS_ENEMY_ANIM144_STAGE_COUNT}
function bsEnemyAnim144LocalStage(si=stage){return bsStageIndex(si)-BS_ENEMY_ANIM144_FIRST_STAGE}
function bsEnemyAnim144Frame(e){return Math.max(0,Math.min(5,Math.floor(e.bsAnim144Phase||0)))%6}

const _bsStageGameplayAssetEntries144=bsStageGameplayAssetEntries;
bsStageGameplayAssetEntries=(si)=>{
 si=bsStageIndex(si);let entries=_bsStageGameplayAssetEntries144(si);if(!bsEnemyAnim144Stage(si))return entries;
 const local=bsEnemyAnim144LocalStage(si),legacyBoss=bsBossArtForId(si-2);
 entries=entries.filter(entry=>entry.img!==stageEnemyArt[si]&&entry.img!==legacyBoss);
 for(let i=0;i<6;i++)entries.push(bsEntry(bsEnemyAnim144Art[local][i],BS_ENEMY_ANIM144_ENEMY_FILES[local][i]));
 entries.push(bsEntry(bsBossAnim144Art[local],BS_ENEMY_ANIM144_BOSS_FILES[local]));return entries
};

const _bsStageEnemyReady144=bsStageEnemyReady;
bsStageEnemyReady=(si=stage)=>{si=bsStageIndex(si);return bsEnemyAnim144Stage(si)?bsEnemyAnim144Art[bsEnemyAnim144LocalStage(si)].every(bsImageReady):_bsStageEnemyReady144(si)};
const _bsBossArtReadyForId144=bsBossArtReadyForId;
bsBossArtReadyForId=(bossId)=>{let si=(bossId|0)+2;return bsEnemyAnim144Stage(si)?bsImageReady(bsBossAnim144Art[bsEnemyAnim144LocalStage(si)]):_bsBossArtReadyForId144(bossId)};

const _bsUpdateEnemyAnim144=update;
update=(dt)=>{
 const frozen=typeof bsSystemGlitchFreeze==='number'&&bsSystemGlitchFreeze>0,result=_bsUpdateEnemyAnim144(dt);
 if(frozen||scene!=='play'||!bsEnemyAnim144Stage(stage))return result;
 const step=Math.max(0,dt),si=bsStageIndex(stage);
 for(const e of enemies){if(e.bsAnim144Stage!==si){e.bsAnim144Stage=si;e.bsAnim144Phase=Math.abs(e.wiggle||0)%6}e.bsAnim144Phase=(e.bsAnim144Phase+step*(e.boss?6.5:e.type==='skitter'?12:8.5))%6}
 return result
};

function bsEnemyAnim144Source(e){
 let local=bsEnemyAnim144LocalStage(),id=Math.max(0,Math.min(5,e.artId|0)),frame=bsEnemyAnim144Frame(e),img=bsEnemyAnim144Art[local][id];
 bsRequire(bsImageReady(img),`Stage ${stage+1} enemy ${id+1} movement atlas unavailable`,'enemy-animation');
 return{img,src:BS_ENEMY_REDRAW223[bsStageIndex(stage)]?.includes(id)?bsAnim223Source(img,3,2,frame%3,Math.floor(frame/3)):bsAnim131Source(img,3,2,frame%3,Math.floor(frame/3)),id,frame}
}
function bsBossAnim144Source(e){
 let local=bsEnemyAnim144LocalStage(),frame=bsEnemyAnim144Frame(e),img=bsBossAnim144Art[local];
 bsRequire(bsImageReady(img),`Stage ${stage+1} boss movement atlas unavailable`,'enemy-animation');
 let src=local===2||local===3||local===13?bsAnim223Source(img,3,2,frame%3,Math.floor(frame/3),false,local===3?40:0):bsAnim131Source(img,3,2,frame%3,Math.floor(frame/3));
 return{img,src,frame}
}
function bsDrawEnemyAnim144(e){
 let a=bsEnemyAnim144Source(e),size=(e.type==='tank'?40:e.type==='skitter'?32:35)*BS_ENEMY_ANIM144_SCALE,authored=stageEnemyFacing[stage]?.[a.id]??1,face=authored===0?1:facingScale(e,authored),jx=e.hit>0?Math.sin((time||0)*13.2)*1.5:0;
 bsDrawAnim131Grounded(a.img,a.src,e.x+jx,enemyFeet(e),size,face)
}
function bsDrawBossAnim144(e){
 let local=bsEnemyAnim144LocalStage(),a=bsBossAnim144Source(e),height=BS_ENEMY_ANIM144_BOSS_HEIGHT[local]*BS_ENEMY_ANIM144_SCALE*BS_ENEMY_ANIM144_BOSS_SCALE,authored=BS_ENEMY_ANIM144_BOSS_FACING[local],face=authored===0?1:facingScale(e,authored),jx=e.hit>0?Math.sin((time||0)*10.8)*2:0;
 bsDrawAnim131Grounded(a.img,a.src,e.x+jx,enemyFeet(e),height,face);
 if(local===3)bsDrawLobsterEyes223(e,a,height,face,jx)
}

// Socket positions inspected on all six keyed 256px cells; the body carries no
// baked eyes/beams. Shared geometry keeps the rendered stalk and shot origin equal.
const BS_LOBSTER_SOCKETS223=[[151,103,176,105],[152,101,177,103],[153,104,176,106],[152,106,176,108],[154,104,180,108],[154,106,177,108]];
function bsLobsterEye223(e,eye,a,height,face,jx,out){
 const src=a.src,p=BS_LOBSTER_SOCKETS223[a.frame],scale=height/src.sh;
 const left=src.sx-(a.frame%3)*256,top=src.sy-Math.floor(a.frame/3)*256;
 const rootX=e.x+jx+(p[eye*2]-left-src.sw/2)*scale*face,rootY=enemyFeet(e)-height+(p[eye*2+1]-top)*scale;
 // Each stalk tracks from its own base. Its eye then aims from its own tip.
 const stalkAim=Math.atan2(player.y-rootY,player.x-rootX),length=23*scale;
 const tipX=rootX+Math.cos(stalkAim)*length*.55,tipY=rootY-length+Math.sin(stalkAim)*length*.25;
 out.rootX=rootX;out.rootY=rootY;out.x=tipX;out.y=tipY;out.angle=Math.atan2(player.y-tipY,player.x-tipX);out.scale=scale;
 return out
}
const bsLobsterEyeScratch223={};
function bsDrawLobsterEyes223(e,a,height,face,jx){
 x.save();x.lineCap='round';
 for(let eye=0;eye<2;eye++){
  const p=bsLobsterEye223(e,eye,a,height,face,jx,bsLobsterEyeScratch223),r=6*p.scale;
  x.strokeStyle='#260c15';x.lineWidth=7*p.scale;x.beginPath();x.moveTo(p.rootX,p.rootY);x.lineTo(p.x,p.y);x.stroke();
  x.strokeStyle='#d64237';x.lineWidth=4*p.scale;x.stroke();
  x.fillStyle='#300d20';x.beginPath();x.arc(p.x,p.y,r,0,Math.PI*2);x.fill();
  x.fillStyle='#ffcc76';x.beginPath();x.arc(p.x,p.y,r*.73,0,Math.PI*2);x.fill();
  x.fillStyle='#8e1649';x.beginPath();x.arc(p.x+Math.cos(p.angle)*r*.35,p.y+Math.sin(p.angle)*r*.35,r*.4,0,Math.PI*2);x.fill()
 }
 x.restore()
}

const _drawArtBugEnemyAnim144=drawArtBug;
drawArtBug=(e)=>{
 if(!bsEnemyAnim144Stage(stage))return _drawArtBugEnemyAnim144(e);
 if(e.type==='storeElite'||e.type==='knifeElite'||e.type==='bikeElite'||e.type==='scooterElite')return bsDrawMinuteEliteAnim131(e);
 return e.boss?bsDrawBossAnim144(e):bsDrawEnemyAnim144(e)
};

const _enemyVisualBoundsAnim144=enemyVisualBounds;
enemyVisualBounds=(e)=>{
 if(!bsEnemyAnim144Stage(stage)||e.type==='storeElite'||e.type==='knifeElite'||e.type==='bikeElite'||e.type==='scooterElite')return _enemyVisualBoundsAnim144(e);
 let local=bsEnemyAnim144LocalStage(),a=e.boss?bsBossAnim144Source(e):bsEnemyAnim144Source(e),height=(e.boss?BS_ENEMY_ANIM144_BOSS_HEIGHT[local]:e.type==='tank'?40:e.type==='skitter'?32:35)*BS_ENEMY_ANIM144_SCALE*(e.boss?BS_ENEMY_ANIM144_BOSS_SCALE:1),authored=e.boss?BS_ENEMY_ANIM144_BOSS_FACING[local]:stageEnemyFacing[stage]?.[a.id]??1,scaleX=authored===0?1:facingScale(e,authored),width=height*a.src.sw/a.src.sh;
 const bounds=transformedSpriteBounds(a.img,a.src.sx,a.src.sy,a.src.sw,a.src.sh,e.x,enemyFeet(e)-height/2,width,height,scaleX,1,`enemy-animation.${stage}.${a.frame}`);
 if(e.boss&&local===3){
  for(let eye=0;eye<2;eye++){const p=bsLobsterEye223(e,eye,a,height,scaleX,0,bsLobsterEyeScratch223),r=6*p.scale;bounds.left=Math.min(bounds.left,p.x-r);bounds.right=Math.max(bounds.right,p.x+r);bounds.top=Math.min(bounds.top,p.y-r)}
  bounds.width=bounds.right-bounds.left;bounds.height=bounds.bottom-bounds.top
 }
 return bounds
};

window.ByteSwarmEnemyAnimation144={firstStage:6,lastStage:20,enemyFiles:BS_ENEMY_ANIM144_ENEMY_FILES.map(row=>[...row]),bossFiles:[...BS_ENEMY_ANIM144_BOSS_FILES],frame:bsEnemyAnim144Frame};

// ============================================================================
// MERGED FROM: src/modules/65-player-idle-animations.js
// ============================================================================
// v0.9.144 PLAYABLE CHARACTER IDLES
// One 4x3 twelve-frame atlas per character. Only the selected run asset is streamed.
// Opening the roster loads all five once, sharing those same images with gameplay.

const BS_IDLE144_FILES=Object.freeze({
 byte:'assets/player-atlases/byte-idle.png',baron:'assets/player-atlases/baron-idle.png',
 knife:'assets/player-atlases/knife-idle.png',bike:'assets/player-atlases/bike-idle.png',
 scooter:'assets/player-atlases/scooter-idle.png'
});
const bsIdle144Art=Object.fromEntries(Object.keys(BS_IDLE144_FILES).map(key=>[key,new Image()]));
let bsIdle144Frame=0,bsIdle144Clock=0,bsIdle144Wait=1.15;

function bsIdle144Key(key=runCharacterKey){return BS_IDLE144_FILES[key]?key:'byte'}
function bsIdle144Ready(key=runCharacterKey){return bsImageReady(bsIdle144Art[bsIdle144Key(key)])}
function bsIdle144Reset(){bsIdle144Frame=0;bsIdle144Clock=0;bsIdle144Wait=1.15}
function bsIdle144PrimeSelected(){runCharacterKey=bsIdle144Key(saved?.selectedCharacter||'byte')}
function bsIdle144PrimeCheckpoint(){
 try{const d=JSON.parse(localStorage.byteSwarmRun||'null');runCharacterKey=bsIdle144Key(d?.character||saved?.selectedCharacter||'byte')}catch(_){bsIdle144PrimeSelected()}
}

const _bsGameplayCommonAssetEntriesIdle144=bsGameplayCommonAssetEntries;
bsGameplayCommonAssetEntries=()=>{
 const entries=_bsGameplayCommonAssetEntriesIdle144(),key=bsIdle144Key(),img=bsIdle144Art[key];
 entries.push(bsEntry(img,BS_IDLE144_FILES[key]));return entries
};
const _startIdle144=start;start=()=>{bsIdle144PrimeSelected();bsIdle144Reset();return _startIdle144()};
const _resumeIdle144=resume;resume=()=>{bsIdle144PrimeCheckpoint();bsIdle144Reset();return _resumeIdle144()};
const _resetIdle144=reset;reset=(...a)=>{const r=_resetIdle144(...a);bsIdle144Reset();return r};

const _updateIdle144=update;
update=(dt)=>{
 const r=_updateIdle144(dt);if(scene!=='play'||!player)return r;
 if(player.move){bsIdle144Reset();return r}
 if(bsIdle144Wait>0){bsIdle144Wait=Math.max(0,bsIdle144Wait-Math.max(0,dt));return r}
 bsIdle144Clock+=Math.max(0,dt)*10;
 while(bsIdle144Clock>=1){bsIdle144Clock-=1;bsIdle144Frame=(bsIdle144Frame+1)%12;if(bsIdle144Frame===0)bsIdle144Wait=1.8}
 return r
};

function bsIdle144Source(key,frame=bsIdle144Frame){
 const img=bsIdle144Art[bsIdle144Key(key)],f=Math.max(0,Math.min(11,frame|0));
 return{img,frame:f,sx:(f%4)*256,sy:Math.floor(f/4)*256,sw:256,sh:256}
}
function bsDrawIdle144Local(key,frame,width,height){
 const a=bsIdle144Source(key,frame),top=25-height,offset=bsPlayerRegistration208(key,'idle',a.frame);x.drawImage(a.img,a.sx,a.sy,a.sw,a.sh,-width/2+offset[0]*width/256,top+offset[1]*height/256,width,height)
}

let bsRosterIdleReady=false,bsRosterIdleLoad=null,bsRosterIdleFrame=0;
const _drawCharacterMenuIdle=drawCharacterMenu;
drawCharacterMenu=()=>{
 if(!bsRosterIdleReady){
  if(!bsRosterIdleLoad){
   const entries=Object.keys(BS_IDLE144_FILES).map(key=>bsEntry(bsIdle144Art[key],BS_IDLE144_FILES[key]));
   bsRosterIdleLoad=bsLoadAssetBatch('CHARACTER IDLES',entries).then(()=>{bsRosterIdleReady=true});
   // The asset loader records/shows its failure; do not retry or substitute another animation.
   bsRosterIdleLoad.catch(()=>{});
  }
  return;
 }
 // Menu time keeps running while gameplay is paused, without advancing the run's idle state.
 bsRosterIdleFrame=Math.floor(performance.now()/100)%12;
 return _drawCharacterMenuIdle();
};
const _drawCharacterPortraitIdle=drawCharacterPortrait;
drawCharacterPortrait=(key,cx,cy,size=24,alpha=1)=>{
 if(scene!=='characters'&&scene!=='title')return _drawCharacterPortraitIdle(key,cx,cy,size,alpha);
 if(!bsRosterIdleReady){if(!bsRosterIdleLoad){bsRosterIdleLoad=bsLoadAssetBatch('CHARACTER IDLES',Object.keys(BS_IDLE144_FILES).map(k=>bsEntry(bsIdle144Art[k],BS_IDLE144_FILES[k]))).then(()=>{bsRosterIdleReady=true});bsRosterIdleLoad.catch(()=>{})}return}
 bsRosterIdleFrame=Math.floor(performance.now()/100)%12;
 key=bsIdle144Key(key);const d=BS_OMEGA130_DISPLAY[key],h=size,w=size*d.w/d.h;
 x.save();x.globalAlpha*=alpha;x.translate(cx,cy-(25-h/2));x.scale(bsOmegaFacingScale(key,1),1);
 bsDrawIdle144Local(key,bsRosterIdleFrame,w,h);x.restore();
};
const _drawArtHeroIdle144=drawArtHero;
drawArtHero=()=>{
 if(!player||player.move||!bsIdle144Ready())return _drawArtHeroIdle144();
 const key=bsIdle144Key(),d=BS_OMEGA130_DISPLAY[key],jx=player.hit>0?Math.sin(performance.now()*.18)*2.2:0,jy=player.hit>0?Math.cos(performance.now()*.21)*1.2:0;
 x.save();x.translate(player.x+jx,player.y-10+jy);x.scale(bsOmegaFacingScale(key,player.face||1),1);bsDrawIdle144Local(key,bsIdle144Frame,d.w,d.h);x.restore();
};
const _playerVisualBoundsIdle144=playerVisualBounds;
playerVisualBounds=()=>{
 if(!player||player.move||!bsIdle144Ready())return _playerVisualBoundsIdle144();
 const key=bsIdle144Key(),d=BS_OMEGA130_DISPLAY[key],a=bsIdle144Source(key);
 const offset=bsPlayerRegistration208(key,'idle',a.frame),face=bsOmegaFacingScale(key,player.face||1);
 return transformedSpriteBounds(a.img,a.sx,a.sy,a.sw,a.sh,player.x+offset[0]*d.w/256*face,player.y+15-d.h/2+offset[1]*d.h/256,d.w,d.h,face,1,`player-idle.${key}.${a.frame}`)
};

window.ByteSwarmPlayerIdle144={files:{...BS_IDLE144_FILES},frame:()=>bsIdle144Frame,ready:bsIdle144Ready};

// ============================================================================
// MERGED FROM: src/modules/66-first-run-tutorial.js
// ============================================================================
// Action-driven onboarding: no modal, input lock, or reading countdown.
const BS_TUTORIAL154_REVISION=3,BS_TUTORIAL148_SKIP={x:0,y:0,w:0,h:0};
let bsTutorial154SkipArmed=false,bsTutorialState208=null;
const BS_LESSONS208=[
 ['move','YOU STEER. WE SHOOT.','Drag / WASD / stick to move. Keep clear of the crowd.'],
 ['xp','GREEN GEMS = MORE GUN.','Walk over dropped gems. Collect XP to level up.'],
 ['upgrade','BUILD YOUR BRAND OF CHAOS.','Level up, then choose a weapon or passive. They stack!'],
 ['dash','DASH THROUGH TROUBLE.','Space / right-click / A / touch DASH. Briefly damage-proof.'],
 ['stash','ELITES DROP THE GOOD STUFF.','Beat a glowing elite, then collect its stash.'],
 ['evolve','TURN A WEAPON INTO A PROBLEM.','Max a weapon + its matched item, then open an elite stash.'],
 ['spend','DEATH IS A SHOPPING TRIP.','Title > Powerups: spend coins on permanent strength.']
];
function bsTutorial148Unseen(){return saved?.tutorialSeen?.introRevision!==3}
function bsTutorial148Show(){if(!bsTutorial148Unseen())return;bsTutorialState208={done:{...saved.tutorialSeen?.walkthrough208},pulse:0,origin:player?{x:player.x,y:player.y}:null};tutorialHint=null}
function bsTutorial148Finish(){saved.tutorialSeen={...saved.tutorialSeen,intro:true,introRevision:3};save();bsTutorialState208=null}
function bsTutorialEvent208(key){
 const s=bsTutorialState208;if(!s||s.done[key])return;
 s.done[key]=true;s.pulse=1;saved.tutorialSeen={...saved.tutorialSeen,walkthrough208:{...s.done}};save();
 if(scene==='play'&&player&&saved.effects!==false&&!saved.reducedFlashes){
  bsPushRing(player.x,player.y,28,.5,.5,C.cyan,'tutorial');
  for(let i=0;i<12;i++){const a=i*Math.PI/6;bsPushParticle(player.x,player.y,Math.cos(a)*35,Math.sin(a)*35,.45,i%2?C.cyan:C.pink)}
 }
 if(BS_LESSONS208.every(([k])=>s.done[k]))bsTutorial148Finish();
}
function bsTutorial148AfterLaunch(show,result){const reveal=()=>{if(show&&scene==='play')bsTutorial148Show()};if(result?.then)return result.then(v=>{reveal();return v});reveal();return result}
tutorialOnce=(key)=>{tutorialHint=null;if(key==='move'&&bsTutorial148Unseen()&&!bsTutorialState208)bsTutorial148Show()};
const _bsStartTutorial148=start;
start=(...args)=>bsTutorial148AfterLaunch(bsTutorial148Unseen(),_bsStartTutorial148(...args));
const _bsResumeTutorial148=resume;
resume=(...args)=>bsTutorial148AfterLaunch(bsTutorial148Unseen(),_bsResumeTutorial148(...args));
const _bsGainTutorial208=gain;
gain=(...a)=>{const r=_bsGainTutorial208(...a);if(a[0]>0)bsTutorialEvent208('xp');return r};
const _bsUpgradeTutorial208=applyUpgrade;
applyUpgrade=(...a)=>{const inLevel=scene==='level',r=_bsUpgradeTutorial208(...a);if(inLevel)bsTutorialEvent208('upgrade');if(a[0]?.[0]==='evolve')bsTutorialEvent208('evolve');return r};
const _bsChestTutorial208=chestChoices;
chestChoices=(...a)=>{const r=_bsChestTutorial208(...a);bsTutorialEvent208('stash');return r};
const _bsMetaTutorial208=bsInputMeta199;
bsInputMeta199=(...a)=>{const coins=saved.coins,r=_bsMetaTutorial208(...a);if(saved.coins<coins)bsTutorialEvent208('spend');return r};
const _bsTouchMetaTutorial208=touchMetaHit;
touchMetaHit=(...a)=>{const coins=saved.coins,r=_bsTouchMetaTutorial208(...a);if(saved.coins<coins)bsTutorialEvent208('spend');return r};
const _bsUpdateTutorial148=update;
update=dt=>{const r=_bsUpdateTutorial148(dt),s=bsTutorialState208;if(s){s.pulse=Math.max(0,s.pulse-dt);if(scene==='play'&&s.origin&&Math.hypot(player.x-s.origin.x,player.y-s.origin.y)>35)bsTutorialEvent208('move')}return r};
function bsTutorialLesson208(){
 const s=bsTutorialState208;if(!s)return null;
 if(['dead','victory','meta','title'].includes(scene)&&!s.done.spend)return BS_LESSONS208[6];
 if(scene==='level'&&!s.done.upgrade)return BS_LESSONS208[2];
 if(['chest','evolutions'].includes(scene)&&!s.done.evolve)return BS_LESSONS208[5];
 if(scene!=='play')return null;
 const basic=BS_LESSONS208.slice(0,4).find(([k])=>!s.done[k]);if(basic)return basic;
 if(!s.done.stash&&(enemies.some(e=>e.elite)||loot.some(l=>l.eliteStash)))return BS_LESSONS208[4];
 return null;
}
const _bsDrawTutorial208=draw;
draw=()=>{_bsDrawTutorial208();const lesson=bsTutorialLesson208();if(!lesson)return;const yy=scene==='play'?H-53:5;bsUiGlassBox(66,yy,348,31,{accent:C.cyan,secondary:C.pink,fill:'rgba(5,11,25,.80)',phase:0});text(lesson[1],W/2,yy+10,7,C.yellow,'center');text(lesson[2],W/2,yy+23,5,C.white,'center');if(bsTutorialState208?.pulse>0&&saved.effects!==false&&!saved.reducedFlashes){const p=bsTutorialState208.pulse;for(let i=0;i<6;i++){const a=i*Math.PI/3;rect(W/2+Math.cos(a)*(22+(1-p)*28),yy+15+Math.sin(a)*(12+(1-p)*9),2,2,C.cyan)}}};
function bsTutorial148ClearInput(){for(const key of Object.keys(pressed))pressed[key]=false}
window.ByteSwarmFirstRunTutorial148={timed:false,revision:3,unseen:bsTutorial148Unseen,show:bsTutorial148Show,finish:bsTutorial148Finish};

// ============================================================================
// MERGED FROM: src/modules/67-pcg-volume-dedup.js
// ============================================================================
// v0.9.159 CROSS-TYPE PCG VOLUME DEDUP
// Every procedural object layer consults the same deterministic occupancy test. Higher
// priority objects keep their authored position; lower priority layers quietly omit any
// item whose visible footprint would overlap an already accepted higher-priority item.

const _bsPcgPropPoint159=bsPcgPropPoint;
const _bsPcgMegaPoint159=bsPcgMegaPoint;
const _bsTrapAnchor159=bsTrapAnchor;
const _bsNeonPoint159=bsNeonPoint;
const _bsPcgLifePoint159=bsPcgLifePoint;
const BS_PCG_VOLUME_ORDER159=Object.freeze(['mega','trap','prop0','prop1','neon','scenery','life']);
const bsPcgRawCache159=new Map(),bsPcgAcceptCache159=new Map();
let bsPcgVolumeStage159=null;

function bsPcgVolumeCacheSet159(cache,key,value){
 if(cache.size>=24000)cache.delete(cache.keys().next().value);
 cache.set(key,value);return value
}

function bsPcgVolumeReset159(si){
 if(bsPcgVolumeStage159===si)return;
 bsPcgVolumeStage159=si;bsPcgRawCache159.clear();bsPcgAcceptCache159.clear()
}
function bsPcgVolumeCell159(kind,si){
 const cfg=bsPcgCfg(si);
 if(kind==='mega')return Math.max(330,Math.floor(cfg.region*.72));
 if(kind==='trap')return bsTrapCfg(si).cell;
 if(kind==='prop0')return cfg.propCell;
 if(kind==='prop1')return Math.max(112,Math.floor(cfg.propCell*.72));
 if(kind==='neon')return 128+(si%4)*9;
 if(kind==='scenery')return 300;
 return 54
}
function bsPcgRawPoint159(kind,gx,gy,si){
 const cacheKey=`${si}|${kind}|${gx}|${gy}`;if(bsPcgRawCache159.has(cacheKey))return bsPcgRawCache159.get(cacheKey);
 const cfg=bsPcgCfg(si);let p=null;
 if(kind==='mega')p=_bsPcgMegaPoint159(gx,gy,si);
 else if(kind==='trap')p=_bsTrapAnchor159(gx,gy,si);
 else if(kind==='prop0')p=_bsPcgPropPoint159(gx,gy,cfg,si,0);
 else if(kind==='prop1')p=_bsPcgPropPoint159(gx,gy,cfg,si,1);
 else if(kind==='neon')p=_bsNeonPoint159(gx,gy,si);
 else if(kind==='scenery')p=bsSceneryRaw224(gx,gy,si);
 else if(kind==='life')p=_bsPcgLifePoint159(gx,gy,cfg,si);
 if(p&&(!Number.isFinite(p.gx)||!Number.isFinite(p.gy)))p={...p,gx,gy};
 return bsPcgVolumeCacheSet159(bsPcgRawCache159,cacheKey,p)
}
function bsPcgVolume159(kind,p){
 const s=Math.max(.4,p.scale||p.size||1),gap=8;let w,h;
 if(kind==='mega'){w=76*s;h=60*s}
 else if(kind==='trap'){w=34;h=34}
 else if(kind==='prop0'){w=58*s;h=50*s}
 else if(kind==='prop1'){w=44*s;h=38*s}
 else if(kind==='neon'){w=56*s;h=44*s}
 else if(kind==='scenery'){w=40*s;h=40*s}
 else{w=20*s;h=24*s}
 return{cx:p.wx,cy:p.wy-h*.5,rx:w*.5+gap,ry:h*.5+gap}
}
function bsPcgVolumesOverlap159(a,b){
 return Math.abs(a.cx-b.cx)<a.rx+b.rx&&Math.abs(a.cy-b.cy)<a.ry+b.ry
}
function bsPcgVolumeAccepted159(kind,p,si){
 const key=`${si}|${kind}|${p.gx}|${p.gy}`;if(bsPcgAcceptCache159.has(key))return bsPcgAcceptCache159.get(key);
 const tier=BS_PCG_VOLUME_ORDER159.indexOf(kind),own=bsPcgVolume159(kind,p);let accepted=true;
 for(let i=0;i<tier&&accepted;i++){
  const blockerKind=BS_PCG_VOLUME_ORDER159[i],cell=bsPcgVolumeCell159(blockerKind,si),cx=Math.floor(p.wx/cell),cy=Math.floor(p.wy/cell);
  for(let gx=cx-2;gx<=cx+2&&accepted;gx++)for(let gy=cy-2;gy<=cy+2;gy++){
   const blocker=bsPcgRawPoint159(blockerKind,gx,gy,si);if(!blocker)continue;
   if(bsPcgVolumesOverlap159(own,bsPcgVolume159(blockerKind,blocker))&&bsPcgVolumeAccepted159(blockerKind,blocker,si)){accepted=false;break}
  }
 }
 return bsPcgVolumeCacheSet159(bsPcgAcceptCache159,key,accepted)
}
function bsPcgDedup159(kind,p,si){
 if(!p)return null;bsPcgVolumeReset159(si);return bsPcgVolumeAccepted159(kind,p,si)?p:null
}

// Rendering and collision reuse the same raw points as the occupancy scan, including nulls.
// Reset BEFORE lookup: otherwise a stage transition could read the previous stage's cache.
function bsPcgCachedPoint(kind,gx,gy,si){
 bsPcgVolumeReset159(si);return bsPcgDedup159(kind,bsPcgRawPoint159(kind,gx,gy,si),si)
}
bsPcgMegaPoint=(gx,gy,si=stage)=>bsPcgCachedPoint('mega',gx,gy,si);
bsTrapAnchor=(gx,gy,si=stage)=>bsPcgCachedPoint('trap',gx,gy,si);
bsPcgPropPoint=(gx,gy,cfg=bsPcgCfg(),si=stage,layer=0)=>bsPcgCachedPoint(layer?'prop1':'prop0',gx,gy,si);
bsNeonPoint=(gx,gy,si=stage)=>bsPcgCachedPoint('neon',gx,gy,si);
bsPcgLifePoint=(gx,gy,cfg=bsPcgCfg(),si=stage)=>bsPcgCachedPoint('life',gx,gy,si);

window.ByteSwarmPcgVolumes159={order:[...BS_PCG_VOLUME_ORDER159],volume:bsPcgVolume159,overlap:bsPcgVolumesOverlap159,reset:()=>{bsPcgVolumeStage159=null}};
