'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-01-run-progression.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/11-run-summary-settings.js
// ============================================================================
// Byte Swarm modular extraction: original lines 905-1177.
// run summaries, tutorials, settings/evolution screens and wrappers.

// ===== BYTE SWARM v0.7.92 feature layer =====
// Release version is owned by src/runtime.js so there is only one version knob.
const GAME_VERSION=window.ByteSwarmRuntime?.gameVersion;
if(!GAME_VERSION)throw new Error('BYTE SWARM runtime game version is missing');
let runStartCoins=0,runBossesKilled=0,runDamageByWeapon={},runEvos=[],lastRunSummary=null;
let pauseMenuSel=0,settingsSel=0,evoScrollRow=0,tutorialHint=null;

function migrateSave(){
  const d={
    schemaVersion:2,gameVersion:GAME_VERSION,stageCleared:{},runHistory:[],
    tutorialSeen:{intro:false,move:false,level:false,stash:false},settings:{},effects:true,motionTrails:10,adaptiveAI:false,enemySpeedMode:1,devSettingsVisible:false,achievements:{},achievementStats:{}
  };
  saved=Object.assign(d,saved||{});
  saved.stageCleared=saved.stageCleared&&typeof saved.stageCleared==='object'?saved.stageCleared:{};
  saved.runHistory=Array.isArray(saved.runHistory)?saved.runHistory.slice(0,20):[];
  saved.tutorialSeen=Object.assign({intro:false,move:false,level:false,stash:false},saved.tutorialSeen||{});
  saved.settings=Object.assign({},saved.settings||{});
  saved.enemySpeedMode=Math.max(0,Math.min(2,Math.floor(Number.isFinite(+saved.enemySpeedMode)?+saved.enemySpeedMode:1)));
  saved.schemaVersion=2;saved.gameVersion=GAME_VERSION;
}
migrateSave();save();

function tutorialOnce(key,msg){
  if(saved.tutorialSeen?.[key])return;
  saved.tutorialSeen[key]=true;save();tutorialHint={msg,t:4};
}

const enemySpeedModes=[
  {name:'EASY / SLOW',mult:.85},
  {name:'NORMAL / MEDIUM',mult:1},
  {name:'HARD / FAST',mult:1.15}
];
function enemySpeedMultiplier(){
  let mode=Math.max(0,Math.min(2,Math.floor(saved?.enemySpeedMode??1)));
  // Gentle extra pressure over the whole run: 1.00x at start -> 1.10x at 15:00.
  let timeRamp=1+Math.min(900,Math.max(0,time||0))/900*.10;
  return enemySpeedModes[mode].mult*timeRamp;
}
function cycleEnemySpeedMode(dir=1){
  saved.enemySpeedMode=(Math.max(0,Math.min(2,Math.floor(saved.enemySpeedMode??1)))+dir+3)%3;
  save();uiBlip();
}

const _start0701=start;
start=()=>{runStartCoins=saved.coins;runBossesKilled=0;runDamageByWeapon={};runEvos=[];lastRunSummary=null;_start0701();tutorialOnce('move','MOVE WITH WASD / EITHER STICK · P / START PAUSES')};

const _resume0701=resume;
resume=()=>{_resume0701();if(scene==='play'){runStartCoins=Number.isFinite(+runStartCoins)?+runStartCoins:saved.coins}};

const _levelUp0701=levelUp;
levelUp=()=>{tutorialOnce('level','CHOOSE ONE UPGRADE · USE REROLL IF AVAILABLE');_levelUp0701()};

const _chestChoices0701=chestChoices;
chestChoices=()=>{tutorialOnce('stash','ELITE STASH · PICK A REWARD OR REROLL');_chestChoices0701()};

function buildRunSummary(result){
  const top=Object.entries(runDamageByWeapon).sort((a,b)=>b[1]-a[1])[0]||null;
  const summary={
    result,stage:stage+1,time:Math.floor(time||0),kills:kills||0,
    coins:Math.max(0,(saved.coins||0)-(runStartCoins||0)),bosses:runBossesKilled||0,
    weapons:Object.values(weapons).filter(w=>w.level>0).map(w=>({key:w.key,level:w.level,evolved:!!w.evolved})),
    items:Object.values(items).filter(i=>i.level>0).map(i=>({key:i.key,level:i.level})),
    evos:[...runEvos],topDamage:top?{key:top[0],damage:Math.round(top[1])}:null,
    at:new Date().toISOString()
  };
  lastRunSummary=summary;
  saved.runHistory=[summary,...(saved.runHistory||[])].slice(0,20);
  if(result==='victory')saved.stageCleared[String(stage+1)]=1;
  save();
  return summary;
}

function drawRunSummary(result){
  drawGame();rect(0,0,W,H,'rgba(5,5,14,.84)');
  const rs=lastRunSummary||saved.runHistory?.[0]||{
    result,stage:stage+1,time:Math.floor(time||0),kills:kills||0,coins:0,bosses:0,weapons:[],items:[],evos:[],topDamage:null
  };
  panel(20,232);
  text(result==='victory'?'STAGE CLEARED!':'SYSTEM FAILURE',W/2,37,18,result==='victory'?C.yellow:C.red,'center');
  text(`STAGE ${rs.stage}   TIME ${String(Math.floor(rs.time/60)).padStart(2,'0')}:${String(rs.time%60).padStart(2,'0')}   KILLS ${rs.kills}`,W/2,54,8,C.white,'center');
  text(`COINS ${rs.coins}   BOSSES ${rs.bosses}${rs.topDamage?`   TOP ${weapons[rs.topDamage.key]?.name||rs.topDamage.key} ${rs.topDamage.damage}`:''}`,W/2,67,7,C.green,'center');

  text('WEAPONS',52,84,7,C.yellow);
  rs.weapons.slice(0,6).forEach((w,i)=>{let yy=98+i*18;w.evolved?drawEvolutionIcon(w.key,56,yy,15):drawWeaponIcon(w.key,56,yy,15);text(w.evolved?'●':dots(w.level,8),72,yy,6,w.evolved?C.yellow:(weapons[w.key]?.col||C.white))});

  text('ITEMS',184,84,7,C.green);
  rs.items.slice(0,6).forEach((it,i)=>{let yy=98+i*18;drawItemIcon(it.key,188,yy,15);text(dots(it.level,5),204,yy,6,items[it.key]?.col||C.white)});

  text('EVOLUTIONS',316,84,7,C.cyan);
  (rs.evos||[]).slice(0,6).forEach((k,i)=>{let yy=98+i*18;drawEvolutionIcon(k,320,yy,15);text('●',336,yy,6,C.yellow)});

  if(result==='victory'){
    rect(120,212,240,20,C.ink);x.strokeStyle=C.yellow;x.strokeRect(120,212,240,20);
    text('TITLE',W/2,222,8,C.yellow,'center');
  }else{
    rect(120,207,240,18,C.ink);x.strokeStyle=C.yellow;x.strokeRect(120,207,240,18);
    text('TRY AGAIN',W/2,216,8,C.yellow,'center');
    rect(120,230,240,18,C.ink);x.strokeStyle=C.muted;x.strokeRect(120,230,240,18);
    text('TITLE',W/2,239,8,C.white,'center');
  }
}
drawDead=()=>drawRunSummary('defeat');
drawVictory=()=>drawRunSummary('victory');

function drawEvolutionReference(){
  drawGame();rect(0,0,W,H,'rgba(5,5,14,.86)');
  rect(18,10,444,250,C.ink);x.strokeStyle=C.blue;x.lineWidth=2;x.strokeRect(18,10,444,250);
  text('EVOLUTIONS',W/2,29,16,C.cyan,'center');

  const groups=Object.keys(items).map(ik=>({
    item:ik,
    weapons:Object.keys(evo).filter(wk=>evo[wk][0]===ik)
  })).filter(g=>g.weapons.length);

  const visibleRows=4,rowH=48,startY=48,totalRows=groups.length,maxScroll=Math.max(0,totalRows-visibleRows);
  evoScrollRow=Math.max(0,Math.min(maxScroll,evoScrollRow));

  for(let vr=0;vr<visibleRows;vr++){
    let gi=evoScrollRow+vr;if(gi>=groups.length)continue;
    let g=groups[gi],y=startY+vr*rowH,w1=g.weapons[0],w2=g.weapons[1];

    rect(34,y,412,40,C.ink);x.strokeStyle=C.muted;x.strokeRect(34,y,412,40);
    drawItemIcon(g.item,57,y+20,18);

    const known1=!!saved.evoDiscovered?.[`${w1}:${g.item}`];
    if(known1){
      drawWeaponIcon(w1,118,y+20,16);text('+',142,y+20,8,C.white,'center');
      drawItemIcon(g.item,164,y+20,16);text('=',186,y+20,8,C.white,'center');
      drawEvolutionIcon(w1,210,y+20,16);
    }else{
      text('?',118,y+20,12,C.muted,'center');text('+',142,y+20,8,C.muted,'center');
      text('?',164,y+20,12,C.muted,'center');text('=',186,y+20,8,C.muted,'center');
      text('?',210,y+20,12,C.muted,'center');
    }

    text('OR',246,y+20,7,C.cyan,'center');

    if(w2){
      const known2=!!saved.evoDiscovered?.[`${w2}:${g.item}`];
      if(known2){
        drawWeaponIcon(w2,286,y+20,16);text('+',310,y+20,8,C.white,'center');
        drawItemIcon(g.item,332,y+20,16);text('=',354,y+20,8,C.white,'center');
        drawEvolutionIcon(w2,378,y+20,16);
      }else{
        text('?',286,y+20,12,C.muted,'center');text('+',310,y+20,8,C.muted,'center');
        text('?',332,y+20,12,C.muted,'center');text('=',354,y+20,8,C.muted,'center');
        text('?',378,y+20,12,C.muted,'center');
      }
    }else{
      text('—',332,y+20,10,C.muted,'center');
    }
  }

  if(evoScrollRow>0)text('▲',W/2,43,8,C.white,'center');
  if(evoScrollRow<maxScroll)text('▼',W/2,237,8,C.white,'center');
  text(`${evoScrollRow+1}-${Math.min(evoScrollRow+visibleRows,totalRows)} / ${totalRows}`,W/2,247,6,C.muted,'center');
  text(activeInput==='touch'?'TAP ▲/▼ TO SCROLL · TAP HERE TO BACK':activeInput==='controller'?'UP/DOWN: SCROLL · B / R3: BACK':'WHEEL / UP/DOWN: SCROLL · P / E: BACK',W/2,257,6,C.muted,'center');
}

function drawSettings0701(){
  drawGame();rect(0,0,W,H,'rgba(5,5,14,.86)');panel(38,202);
  text('SETTINGS',W/2,50,16,C.cyan,'center');
  const mode=Math.max(0,Math.min(2,Math.floor(saved.enemySpeedMode??1)));
  const rows=[
   ['SOUND',saved.sound===false?'OFF':'ON'],
   ['SOUND VOLUME',`${(saved.soundVolume??10)*10}%`],
   ['MUSIC',saved.music===false?'OFF':'ON'],
   ['MUSIC VOLUME',`${(saved.musicVolume??10)*10}%`],
   ['EFFECTS',saved.effects===false?'OFF':'ON'],
   ['MOTION TRAILS',`${(saved.motionTrails??10)*10}%`],
   ['DIFFICULTY',enemySpeedModes[mode].name],
   ['FULLSCREEN','TOGGLE']
  ];
  rows.forEach((r,i)=>{let yy=62+i*20,active=settingsSel===i;rect(90,yy-8,300,17,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(90,yy-8,300,17);text(`${active?'> ':''}${r[0]}`,102,yy,8,active?C.yellow:C.white);text(r[1],376,yy,8,C.cyan,'right')});
  text(activeInput==='touch'?'TAP ROWS · LEFT/RIGHT ADJUSTS · TAP BOTTOM TO BACK':'LEFT / RIGHT: ADJUST · ENTER: TOGGLE/CYCLE · P/B: BACK',W/2,232,7,C.muted,'center');
 }
 drawPause=()=>{
  let controller=activeInput==='controller';
  drawGame();rect(0,0,W,H,'rgba(5,5,14,.78)');panel(22,226);
  text('PAUSED',W/2,38,16,C.cyan,'center');
  text('WEAPONS',54,56,8,C.yellow);
  let ws=Object.values(weapons).filter(w=>w.level);
  ws.slice(0,6).forEach((w,i)=>{let yy=71+i*18;w.evolved?drawEvolutionIcon(w.key,53,yy,14):drawWeaponIcon(w.key,53,yy,14);text(w.evolved?evo[w.key][1]:w.name,65,yy,6,C.white);text(w.evolved?'●':dots(w.level,8),176,yy,6,w.evolved?C.yellow:w.col)});
  text('ITEMS',292,56,8,C.green);
  let its=Object.values(items).filter(i=>i.level);
  its.slice(0,6).forEach((it,i)=>{let yy=71+i*18;drawItemIcon(it.key,290,yy,14);text(it.name,302,yy,6,C.white);text(dots(it.level,5),402,yy,6,it.col)});
  const buttons=['RESUME','EVOLUTIONS','SETTINGS','EXIT TO MENU'];
  buttons.forEach((b,i)=>{let yy=185+i*18,active=pauseMenuSel===i;rect(120,yy-7,240,15,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(120,yy-7,240,15);text(`${active?'> ':''}${b}`,W/2,yy,8,active?C.yellow:C.white,'center')});
  text(controller?'D-PAD/STICK · A: OPEN · R3: EVOLUTIONS':'UP/DOWN · ENTER: OPEN · E: EVOLUTIONS',W/2,260,6,C.muted,'center');
};

const _draw0701=draw;
draw=()=>{
  if(scene==='settings')drawSettings0701();
  else if(scene==='evolutions')drawEvolutionReference();
  else _draw0701();
};

const _update0701=update;
update=(dt)=>{
  _update0701(dt);
  bossEnemyThrowTick(dt);
  if(tutorialHint){tutorialHint.t-=dt;if(tutorialHint.t<=0)tutorialHint=null}
};

const _drawGame0701=drawGame;
drawGame=()=>{
  _drawGame0701();
  if(tutorialHint){rect(W/2-165,H-28,330,18,C.ink);text(tutorialHint.msg,W/2,H-19,7,C.cyan,'center')}
};

const _drawTitle0701=drawTitle;
drawTitle=()=>{
  _drawTitle0701();
  text(`v${GAME_VERSION}`,8,262,6,C.muted);
  if(saved.stageCleared?.[String(stage+1)])text('✓ CLEARED',W-8,262,6,C.green,'right');
};

// ============================================================================
// MERGED FROM: src/modules/12-powerups-postfx.js
// ============================================================================
// Byte Swarm modular extraction: original lines 1178-1465.
// interactables, powerups, trails and post-processing effects.

// === POWERUP OBJECTS + POST FX PASS ===
let interactables=[],specialDrops=[],playerGhosts=[],bsExplosionFx=[],fxState={shock:0,heat:0,flash:0,warp:0},deathFxT=0;
const BS_PLAYER_TRAIL_LIFE=.72,BS_PLAYER_TRAIL_STEP=.04,BS_PLAYER_TRAIL_MAX=18;
let bsPlayerTrailSpawnClock=0;
function bsMotionTrailAmount(){return Math.max(0,Math.min(1,(Number(saved?.motionTrails)||0)/10))}
function bsMotionTrailStrength(){return bsMotionTrailAmount()*2}
function bsMotionTrailLife(){const amount=bsMotionTrailAmount();return amount<=0?0:BS_PLAYER_TRAIL_LIFE*(.15+.85*amount)}
function bsMotionTrailMax(){const amount=bsMotionTrailAmount();return amount<=0?0:Math.max(1,Math.ceil(BS_PLAYER_TRAIL_MAX*amount))}
function bsClearPlayerTrails(){for(const g of playerGhosts)bsPoolRelease('ghost',g);playerGhosts.length=0;bsPlayerTrailSpawnClock=0}
function bsReleaseOldestTrail(){
 if(!playerGhosts.length)return;
 let index=playerGhosts.findIndex(g=>!g.bsDashAnchor);if(index<0)index=0;
 bsPoolRelease('ghost',playerGhosts.splice(index,1)[0])
}
function bsResetTrailGhost(g){
 delete g.bsDashAnchor;delete g.bsDashFromX;delete g.bsDashFromY;delete g.bsDashCollapseX;delete g.bsDashCollapseY;
 return g
}

const bsPowerups=[['deathRay',24],['magnet',18],['firewall',16],['overclock',16],['byteBomb',14],['ghost',12]];

function bsExplosionSampleKey(cfg){
 if((cfg?.radius||0)<=30)return 'explosionSmall';
 return Math.random()<.5?'explosion2':'explosion3'
}
function bsDetonateProjectile(b,x0=b?.x,y0=b?.y){
 if(!b||b.exploded)return false;let cfg=bsExplosiveConfig(b.asset);if(!cfg)return false;b.exploded=true;
 x0=Number.isFinite(x0)?x0:b.x;y0=Number.isFinite(y0)?y0:b.y;
 let radius=cfg.radius*(player?.radius||1),damageAmount=Math.max(1,(b.damage||weapons[b.asset]?.damage||10)*cfg.damage),candidates=bsWeaponCandidates245(x0,y0,radius+32);
 bsDamageOrigin={x:x0,y:y0};
 try{for(const e of candidates)if(e?.hp>0&&Math.hypot(e.x-x0,e.y-y0)<=radius+(e.r||0))damage(e,damageAmount,b.col||C.orange,false,b.asset)}finally{bsDamageOrigin=null}
 bsBlastTerrain(x0,y0,radius*1.08,cfg.terrain);
 let fx=bsPoolTake('blast');fx.x=x0;fx.y=y0;fx.radius=radius;fx.shake=cfg.shake||1;fx.life=fx.maxLife=BS_EXPLOSION_ATLAS_TIME;fx.col=b.col||weapons[b.asset]?.col||C.orange;fx.seed=(b._bsSpawnId||1)*.61803398875;bsExplosionFx.push(fx);
 if(bsExplosionFx.length>10)bsPoolRelease('blast',bsExplosionFx.shift());
 bsRequire(typeof bsPlaySfx==='function','Explosion SFX system is missing','audio');bsPlaySfx(bsExplosionSampleKey(cfg),Math.min(1,.72+radius/180),85);return true
}
const BS_EXPLOSION_FRAME_TIME=1/3,BS_EXPLOSION_ATLAS_TIME=BS_EXPLOSION_FRAME_TIME*2,BS_EXPLOSION_EFFECT_TIME=.42;
function bsDrawExplosionAtlasBurst(fx,sx,sy){
 let elapsed=fx.maxLife-fx.life;if(elapsed<0||elapsed>=BS_EXPLOSION_FRAME_TIME*2)return false;
 let frameIndex=elapsed<BS_EXPLOSION_FRAME_TIME?0:1,img=explosionFrameArt[frameIndex];
 bsRequire(explosionFrameArtReady[frameIndex]&&img&&img.complete&&img.naturalWidth>0&&img.naturalHeight>0,`Explosion frame ${frameIndex+1} is unavailable`,'render');
 let size=Math.max(10,Math.min(27,fx.radius*.525));
 x.save();x.imageSmoothingEnabled=false;x.globalAlpha=Math.max(.62,1-elapsed/(BS_EXPLOSION_FRAME_TIME*2));
 x.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,Math.round(sx-size/2),Math.round(sy-size/2),Math.round(size),Math.round(size));
 x.restore();return true
}
function bsDrawExplosionFx(){
 for(const fx of bsExplosionFx){
  let elapsed=fx.maxLife-fx.life,p=Math.min(1,elapsed/BS_EXPLOSION_EFFECT_TIME),sx=fx.x-camX,sy=fx.y-camY,burst=Math.max(0,1-p*2.7),ringP=Math.max(0,Math.min(1,(p-.07)/.93)),ringR=fx.radius*(.12+ringP*.92),fade=1-ringP;
  if(sx<-fx.radius-20||sx>W+fx.radius+20||sy<-fx.radius-20||sy>H+fx.radius+20)continue;
  let atlasBurst=bsDrawExplosionAtlasBurst(fx,sx,sy);if(burst>0)bsRequire(atlasBurst,'Explosion atlas burst failed during active burst window','render');
  x.save();x.globalCompositeOperation='lighter';
  x.globalAlpha=.72*Math.max(0,1-p);x.fillStyle=fx.col;
  for(let i=0;i<8;i++){let a=i*Math.PI/4+fx.seed*5.7,r=(5+p*fx.radius*.72)*(0.7+((i*37)%11)/25),px=sx+Math.cos(a)*r,py=sy+Math.sin(a)*r,sz=i%3===0?2:1;x.fillRect(Math.round(px-sz),Math.round(py-sz),sz*2+1,sz*2+1)}
  if(ringP>0){x.globalAlpha=.72*fade;x.strokeStyle='#fff6c8';x.lineWidth=2.2;x.beginPath();x.arc(sx,sy,ringR,0,Math.PI*2);x.stroke()}
  x.restore()
 }
}

const BS_INTERACTABLE_ATLAS218=Object.freeze({
 width:644,
 height:136,
 drawHeight:34,
 footOffset:3,
 sources:Object.freeze([
  Object.freeze({sx:28,sy:2,sw:94,sh:134}),
  Object.freeze({sx:188,sy:0,sw:97,sh:135}),
  Object.freeze({sx:355,sy:1,sw:102,sh:135}),
  Object.freeze({sx:522,sy:0,sw:92,sh:136})
 ])
});
const BS_INTERACTABLE_GRID_X218=190,BS_INTERACTABLE_GRID_Y218=340,BS_INTERACTABLE_PAD218=96,BS_INTERACTABLE_RETAIN_PAD218=220;
const bsInteractableDestroyed218=new Set(),bsInteractableActive218=new Set(),bsInteractableHp218=new Map();
const bsInteractableSpawnDiagnostics={
 attempted:0,
 clamped:0,
 spawned:0,
 retired:0,
 capSkipped:0,
 destroyed:0,
 maxVisible:0,
 syncCalls:0,
 renderCalls:0,
 issuedDrawCalls:0
};
let bsInteractableFieldStage218=-1,bsInteractableViewKey218='';

let bsInteractableTraceSerial264=0;
let bsInteractableLastRenderTrace264=0;

function bsInteractableTrace264(event,detail={}){

 bsRuntime.diagnostics?.sample?.(
  event,
  {
   call:++bsInteractableTraceSerial264,
   scene,
   stage,
   active:interactables.length,
   destroyed:bsInteractableDestroyed218.size,
   fieldStage:bsInteractableFieldStage218,
   assetReady:!!interactableArtReady,
   atlas:{
    complete:!!interactableArt?.complete,
    width:interactableArt?.naturalWidth||0,
    height:interactableArt?.naturalHeight||0
   },
   camera:{
    x:Math.round(camX),
    y:Math.round(camY),
    w:W,
    h:H
   },
   ...detail
  }
 )
}


function bsInteractableStageIndex218(si=stage){return((si%20)+20)%20}
function bsInteractableProfile218(si=stage){si=bsInteractableStageIndex218(si);return typeof BS_STAGE_PCG!=='undefined'?BS_STAGE_PCG[si]:null}
function bsInteractableHash218(gx,gy,salt=0,si=stage){
 let h=Math.imul(gx|0,0x165667b1)^Math.imul(gy|0,0x27d4eb2d)^Math.imul(bsInteractableStageIndex218(si)+1,0x85ebca6b)^(salt|0);
 h=Math.imul(h^(h>>>15),0x2c1b3c6d);h=Math.imul(h^(h>>>12),0x297a2d39);h^=h>>>15;
 return(h>>>0)/4294967296
}
function bsInteractableWeights218(si=stage){
 const cfg=bsInteractableProfile218(si),w=[1,1,1,1],props=cfg?.props||[];
 for(const prop of props){
  if(['server','cooler','terminal','panel'].includes(prop)){w[1]+=.42;w[3]+=.52}
  if(['crates','fan','vent'].includes(prop)){w[0]+=.42;w[1]+=.48;w[2]+=.22}
  if(['reactor','tower','monolith'].includes(prop)){w[0]+=.36;w[2]+=.55}
  if(['relay','dish','holo','conduit'].includes(prop)){w[2]+=.42;w[3]+=.46}
 }
 // Stage 4 / OM NOMMINING OF THE LAMB: warm food-line machinery first,
 // with the red/blue pieces still in the assortment so the stage never becomes one-color spam.
 if(bsInteractableStageIndex218(si)===3){w[0]+=1.05;w[1]+=.85;w[2]+=.35;w[3]+=.15}
 return w
}
function bsInteractableArt218(gx,gy,si=stage){
 const w=bsInteractableWeights218(si),total=w.reduce((n,v)=>n+v,0);let roll=bsInteractableHash218(gx,gy,0x4f1bbcdc,si)*total;
 for(let i=0;i<w.length;i++){roll-=w[i];if(roll<=0)return i}
 return 3
}
function bsInteractableDensity218(si=stage){
 return 1
}
function bsInteractableSource218(id){
 id=Math.max(0,Math.min(3,id|0));
 return BS_INTERACTABLE_ATLAS218.sources[id]
}
function bsInteractablePresentation218(o){

 const src=
  bsInteractableSource218(
   o?.artId
  );

 const h=
  BS_INTERACTABLE_ATLAS218.drawHeight||34;

 const w=
  h*
  (
   src.sw/
   src.sh
  );

 const bottom=
  (o?.y||0)+
  (BS_INTERACTABLE_ATLAS218.footOffset||3);

 const left=
  (o?.x||0)-
  w/2;

 const top=
  bottom-h;

 return{
  src,
  w,
  h,
  left,
  top,
  right:left+w,
  bottom
 }
}
function bsInteractableOnscreen193(o,pad=0){
 const v=bsInteractablePresentation218(o);

 return(
  v.right+pad>=camX&&
  v.left-pad<=camX+W&&
  v.bottom+pad>=camY&&
  v.top-pad<=camY+H
 )
}
function bsInteractableCandidate218(gx,gy,si=stage){

 si=bsInteractableStageIndex218(si);

 bsInteractableSpawnDiagnostics.attempted++;

 const x=
  gx*BS_INTERACTABLE_GRID_X218+
  BS_INTERACTABLE_GRID_X218*.5+
  (
   bsInteractableHash218(
    gx,
    gy,
    0x632be5ab,
    si
   )-.5
  )*10;

 const y=
  gy*BS_INTERACTABLE_GRID_Y218+
  BS_INTERACTABLE_GRID_Y218*.5+
  (
   bsInteractableHash218(
    gx,
    gy,
    0x85157af5,
    si
   )-.5
  )*16;

 if(Math.hypot(x,y)<125)
  return null;

 if(typeof BS_WORLD192!=='undefined'){
  const margin=48;

  if(
   x<BS_WORLD192.min+margin||
   x>BS_WORLD192.max-margin||
   y<BS_WORLD192.min+margin||
   y>BS_WORLD192.max-margin
  )return null
 }

 const key=
  `breakable:${si}:${gx}:${gy}`;

 if(bsInteractableDestroyed218.has(key))
  return null;

 return{
  x,
  y,
  hp:bsInteractableHp218.get(key)??2,
  artId:bsInteractableArt218(gx,gy,si),
  key
 }
}
function bsPruneInteractables193(){

 let w=0;

 const left=
  camX-
  BS_INTERACTABLE_RETAIN_PAD218;

 const right=
  camX+
  W+
  BS_INTERACTABLE_RETAIN_PAD218;

 const top=
  camY-
  BS_INTERACTABLE_RETAIN_PAD218;

 const bottom=
  camY+
  H+
  BS_INTERACTABLE_RETAIN_PAD218;

 for(const o of interactables){

  const resident=
   o.hp>0&&
   o.x>=left&&
   o.x<=right&&
   o.y>=top&&
   o.y<=bottom;

  if(resident){
   interactables[w++]=o;
   continue
  }

  if(o.key){

   bsInteractableActive218.delete(o.key);

   if(o.hp>0&&o.hp<2)
    bsInteractableHp218.set(
     o.key,
     o.hp
    )
  }

  bsInteractableSpawnDiagnostics.retired++
 }

 interactables.length=w
}
function bsSyncInteractables218(force=false){

 if(!bsPcgElementsEnabled193())
  return;

 bsInteractableSpawnDiagnostics.syncCalls++;

 const si=
  bsInteractableStageIndex218(stage);

 if(bsInteractableFieldStage218!==si){

  interactables.length=0;

  bsInteractableActive218.clear();
  bsInteractableDestroyed218.clear();
  bsInteractableHp218.clear();

  bsInteractableFieldStage218=si;
  bsInteractableViewKey218=''
 }

 const gx0=
  Math.floor(
   (
    camX-
    BS_INTERACTABLE_PAD218
   )/
   BS_INTERACTABLE_GRID_X218
  );

 const gx1=
  Math.floor(
   (
    camX+
    W+
    BS_INTERACTABLE_PAD218
   )/
   BS_INTERACTABLE_GRID_X218
  );

 const gy0=
  Math.floor(
   (
    camY-
    BS_INTERACTABLE_PAD218
   )/
   BS_INTERACTABLE_GRID_Y218
  );

 const gy1=
  Math.floor(
   (
    camY+
    H+
    BS_INTERACTABLE_PAD218
   )/
   BS_INTERACTABLE_GRID_Y218
  );

 const key=
  `${si}:${gx0}:${gx1}:${gy0}:${gy1}`;

 if(
  !force&&
  key===bsInteractableViewKey218
 )return;

 const before=
  interactables.length;

 bsInteractableViewKey218=key;

 bsPruneInteractables193();

 let considered=0;
 let created=0;
 let alreadyActive=0;
 let destroyed=0;

 for(let gy=gy0;gy<=gy1;gy++)
 for(let gx=gx0;gx<=gx1;gx++){

  considered++;

  const objectKey=
   `breakable:${si}:${gx}:${gy}`;

  if(
   bsInteractableDestroyed218.has(
    objectKey
   )
  ){
   destroyed++;
   continue
  }

  if(
   bsInteractableActive218.has(
    objectKey
   )
  ){
   alreadyActive++;
   continue
  }

  const candidate=
   bsInteractableCandidate218(
    gx,
    gy,
    si
   );

  if(!candidate)
   continue;

  interactables.push(candidate);

  bsInteractableActive218.add(
   candidate.key
  );

  bsInteractableSpawnDiagnostics.spawned++;

  created++
 }

 let visible=0;

 for(const o of interactables)
  if(bsInteractableOnscreen193(o))
   visible++;

 bsInteractableSpawnDiagnostics.maxVisible=
  Math.max(
   bsInteractableSpawnDiagnostics.maxVisible,
   visible
  );

 bsInteractableTrace264(
  'candelabra:builder-call',
  {
   force,
   viewKey:key,
   cells:{
    gx0,
    gx1,
    gy0,
    gy1
   },
   considered,
   created,
   alreadyActive,
   destroyed,
   activeBefore:before,
   activeAfter:interactables.length,
   visible
  }
 )
}
function bsBeginInteractableField218(si=stage){
 interactables.length=0;bsInteractableActive218.clear();bsInteractableDestroyed218.clear();bsInteractableHp218.clear();
 bsInteractableFieldStage218=bsInteractableStageIndex218(si);bsInteractableViewKey218='';
 for(const k of Object.keys(bsInteractableSpawnDiagnostics))bsInteractableSpawnDiagnostics[k]=0;
 if(scene==='play')bsSyncInteractables218(true)
}
function bsResetWorldObjects193(){
 interactables.length=0;specialDrops.length=0;bsInteractableActive218.clear();bsInteractableDestroyed218.clear();bsInteractableHp218.clear();bsInteractableFieldStage218=-1;bsInteractableViewKey218='';
 for(const fx of bsExplosionFx)bsPoolRelease('blast',fx);bsExplosionFx.length=0;
 fxState.shock=fxState.heat=fxState.flash=fxState.warp=0;deathFxT=0;
}
function bsSpawnInteractable(){bsSyncInteractables218(true)}
function bsInteractableSpawnSnapshot(){

 let visible=0;

 for(const o of interactables)
  if(bsInteractableOnscreen193(o))
   visible++;

 return{
  ...bsInteractableSpawnDiagnostics,
  active:interactables.length,
  visible,
  density:100,
  mode:'deterministic-grid-100',
  grid:[
   BS_INTERACTABLE_GRID_X218,
   BS_INTERACTABLE_GRID_Y218
  ],
  destroyed:bsInteractableDestroyed218.size,
  atlas:[
   BS_INTERACTABLE_ATLAS218.width,
   BS_INTERACTABLE_ATLAS218.height
  ]
 }
}
const _bsStartInteractables218=start;
start=(...args)=>{const r=_bsStartInteractables218(...args);bsBeginInteractableField218(stage);return r};
const _bsResumeInteractables218=resume;
resume=(...args)=>{const r=_bsResumeInteractables218(...args);if(scene==='play')bsBeginInteractableField218(stage);return r};

function bsPickPowerup(){
 let total=bsPowerups.reduce((n,p)=>n+p[1],0),v=Math.random()*total;
 for(const [k,w] of bsPowerups){v-=w;if(v<=0)return k}
 return 'deathRay';
}

function bsTriggerPowerup(kind){
 if(kind==='deathRay'){
  if(!(player.deathRay>0))player.deathRayAngle=-Math.PI/2;
  player.deathRay=Math.max(player.deathRay||0,4);
  bossCall('DEATH RAY!',.8,C.pink)
 }
 else if(kind==='magnet'){player.magnetBoost=Math.max(player.magnetBoost||0,10);bossCall('MAGNET MAYHEM!',.8,C.cyan)}
 else if(kind==='firewall'){flameWipe();bossCall('FIREWALL BURST!',.8,C.orange)}
 else if(kind==='overclock'){player.overclock=Math.max(player.overclock||0,8);bossCall('OVERCLOCK!',.8,C.yellow)}
 else if(kind==='ghost'){player.ghostMode=Math.max(player.ghostMode||0,6);bossCall('GHOST MODE!',.8,C.cyan)}
 else if(kind==='byteBomb'){
  for(const e of bsWeaponTargets245())if(dist(e,player)<190){
   damage(e,55,C.orange,false,'bomb');
   if(!bsCrowdControlImmune(e)){
    let dx=e.x-player.x,dy=e.y-player.y,q=Math.hypot(dx,dy)||1;
    e.knockVX=(e.knockVX||0)+dx/q*115;e.knockVY=(e.knockVY||0)+dy/q*115;
   }
  }
  bsBlastTerrain(player.x,player.y,190,1);
  fxState.shock=1;fxState.flash=.45;bossCall('BYTE BOMB!',.8,C.orange);
 }
}

function bsTickBreakableHits(dt){

 for(const o of interactables){

  if(!(o?.hp>0))
   continue;

  for(const b of bullets){

   if(
    !(b?.life>0)||
    b.bsVisualOnly
   )continue;

   const hitRadius=
    10+
    Math.max(
     1,
     +b.r||3
    );

   const dx=o.x-b.x;
   const dy=o.y-b.y;

   if(
    dx*dx+
    dy*dy>
    hitRadius*
    hitRadius
   )continue;

   const hits=
    b.bsPropHits212||
    (
     b.bsPropHits212=[]
    );

   if(hits.includes(o))
    continue;

   hits.push(o);

   o.hp=
    Math.max(
     0,
     (o.hp||0)-1
    );

   if(
    b.evo&&
    ['saw','orb'].includes(b.asset)
   ){
    bsReviewBurst212(
     o.x,
     o.y,
     '#fff5ac',
     8
    )
   }

   if(o.hp<=0){

    if(o.key){

     bsInteractableDestroyed218.add(
      o.key
     );

     bsInteractableActive218.delete(
      o.key
     );

     bsInteractableHp218.delete(
      o.key
     )
    }

    bsInteractableSpawnDiagnostics.destroyed++;

    const powerupChance=
     .05+
     (saved.luck||0)*
     .0015;

    const coinChance=.01;

    const roll=
     Math.random();

    if(
     roll<
     powerupChance
    ){

     specialDrops.push({
      x:o.x,
      y:o.y,
      kind:bsPickPowerup(),
      life:18
     });

    }else if(
     roll<
     powerupChance+
     coinChance
    ){

     loot.push({
      x:o.x,
      y:o.y,
      type:'coin',
      life:12,
      coinValue:
       25+
       stage*5
     })
    }

    fxState.shock=
     Math.max(
      fxState.shock,
      .28
     );

    break
   }
  }
 }

 interactables=
  interactables.filter(
   o=>o.hp>0
  )
}

function bsTick(dt){
 if(scene==='play'){
  if(bsScorches.length)bsTickScorches193(dt);
  if(bsPcgElementsEnabled193()){
   bsSyncInteractables218();
   bsTickBreakableHits(dt);
  }

  for(const d of specialDrops){
   d.life-=dt;
   bsPullPickup212(d,dt);
   if(Math.hypot(d.x-player.x,d.y-player.y)<14){d.life=0;bsTriggerPowerup(d.kind);if(d.shrineReward234)bossCall('LUCIPURR GIFT: '+d.shrineReward234,3,C.yellow)}
  }
  specialDrops=specialDrops.filter(d=>d.life>0);

  player.overclock=Math.max(0,(player.overclock||0)-dt);
  player.ghostMode=Math.max(0,(player.ghostMode||0)-dt);
  if(player.deathRay>0){
   player.deathRayAngle=(player.deathRayAngle??-Math.PI/2)+dt*Math.PI*1.25;
  }
  player.deathRay=Math.max(0,(player.deathRay||0)-dt);

  const trailAmount=bsMotionTrailAmount(),trailLife=bsMotionTrailLife(),trailMax=bsMotionTrailMax();
  if(trailAmount<=0){if(playerGhosts.length)bsClearPlayerTrails()}
  else{while(playerGhosts.length>trailMax)bsReleaseOldestTrail();for(const g of playerGhosts){if(g.bsDashAnchor)continue;g.maxT=Math.min(g.maxT||trailLife,trailLife);g.t=Math.min(g.t,trailLife)}if(player.move){bsPlayerTrailSpawnClock-=dt;if(bsPlayerTrailSpawnClock<=0){bsPlayerTrailSpawnClock=BS_PLAYER_TRAIL_STEP;let g=bsResetTrailGhost(bsPoolTake('ghost'));g.x=player.x;g.y=player.y;g.t=g.maxT=trailLife;g.face=player.face||1;playerGhosts.push(g);if(playerGhosts.length>trailMax)bsReleaseOldestTrail()}}else bsPlayerTrailSpawnClock=0}
  for(const g of playerGhosts)g.t-=dt;
  bsPoolCompact('ghost',playerGhosts,g=>g.t>0);
 }
 for(const fx of bsExplosionFx)fx.life-=dt;bsPoolCompact('blast',bsExplosionFx,fx=>fx.life>0);

 fxState.shock=Math.max(0,fxState.shock-dt*1.8);
 fxState.heat=Math.max(0,fxState.heat-dt*2.5);
 fxState.flash=Math.max(0,fxState.flash-dt*3);
 fxState.warp=Math.max(0,fxState.warp-dt*2);
}

const bsDropArtIndex={deathRay:0,magnet:1,firewall:2,overclock:3,byteBomb:4,ghost:5};
const bsInteractableLightInfo=new Map();
function bsDetectInteractableLights(){
 bsRequire(bsImageReady(interactableArt),'Interactable atlas is unavailable','render');
 bsRequire(
  interactableArt.naturalWidth===644&&
  interactableArt.naturalHeight===136,
  `Interactable atlas geometry changed: ${interactableArt.naturalWidth}x${interactableArt.naturalHeight}; expected 644x136`,
  'interactable-atlas'
 );

 interactableArtReady=true;

 try{
  const oc=document.createElement('canvas');
  const ox=oc.getContext('2d',{willReadFrequently:true});

  bsInteractableLightInfo.clear();

  for(let id=0;id<4;id++){
   const src=bsInteractableSource218(id);

   oc.width=src.sw;
   oc.height=src.sh;

   ox.clearRect(0,0,src.sw,src.sh);

   ox.drawImage(
    interactableArt,
    src.sx,src.sy,src.sw,src.sh,
    0,0,src.sw,src.sh
   );

   const data=ox.getImageData(0,0,src.sw,src.sh).data;

   let opaque=0;
   let emit=0;
   let rr=0;
   let gg=0;
   let bb=0;
   let px=0;
   let py=0;

   for(let pos=0;pos<data.length;pos+=4){
    const a=data[pos+3];

    if(a<45)continue;

    opaque++;

    const r=data[pos];
    const g=data[pos+1];
    const b=data[pos+2];

    const hi=Math.max(r,g,b);
    const lo=Math.min(r,g,b);
    const sat=hi-lo;

    if(hi>205&&(sat>55||hi>242)){
     const k=pos/4;

     emit++;
     rr+=r;
     gg+=g;
     bb+=b;
     px+=k%src.sw;
     py+=Math.floor(k/src.sw)
    }
   }

   const ratio=opaque?emit/opaque:0;

   if(emit>=5&&ratio>=.035){
    bsInteractableLightInfo.set(
     id,
     {
      color:`rgb(${Math.round(rr/emit)},${Math.round(gg/emit)},${Math.round(bb/emit)})`,
      nx:(px/emit)/src.sw,
      ny:(py/emit)/src.sh,
      strength:Math.min(1.4,.55+ratio*5)
     }
    )
   }
  }

 }catch(error){
  bsRuntime.fatal('render:interactable-light-scan',error)
 }
}
interactableArt.addEventListener('load',bsDetectInteractableLights);
if(interactableArt.complete&&interactableArt.naturalWidth)bsDetectInteractableLights();
function bsDrawInteractableGlow(o,mult=1){
 const info=bsInteractableLightInfo.get(o.artId);

 if(!info)return;

 const view=bsInteractablePresentation218(o);

 const gx=view.left-camX+info.nx*view.w;
 const gy=view.top-camY+info.ny*view.h;

 const r=7+3.5*info.strength;

 x.save();
 x.globalCompositeOperation='lighter';

 const grad=x.createRadialGradient(gx,gy,1,gx,gy,r);

 grad.addColorStop(0,info.color);
 grad.addColorStop(.18,info.color);
 grad.addColorStop(1,'rgba(0,0,0,0)');

 x.globalAlpha=.11*info.strength*mult;
 x.fillStyle=grad;

 x.fillRect(gx-r,gy-r,r*2,r*2);

 x.restore()
}
function bsDrawFogLightScatter(mult=.65){
 if(!bsPcgElementsEnabled193())return;
 bsRequire(interactableArtReady,'Interactable atlas is unavailable','render');
 for(const o of interactables)bsDrawInteractableGlow(o,mult);
}
function bsDrawObjects(){

 bsRequire(
  interactableArtReady,
  'Interactable atlas is unavailable',
  'render'
 );

 bsRequire(
  interactableArt.naturalWidth===644&&
  interactableArt.naturalHeight===136,
  `Interactable atlas geometry changed: ${interactableArt.naturalWidth}x${interactableArt.naturalHeight}`,
  'render'
 );

 if(!bsInteractableLightInfo.size)
  bsDetectInteractableLights();

 let alive=0;
 let issued=0;
 const detail=[];

 for(const o of interactables){

  if(!(o&&o.hp>0))
   continue;

  alive++;

  o.artId=
   Math.max(
    0,
    Math.min(
     3,
     Number.isInteger(o.artId)
      ?o.artId
      :0
    )
   );

  const view=
   bsInteractablePresentation218(o);

  const src=view.src;

  bsDrawInteractableGlow(
   o,
   1
  );

  x.save();

  x.imageSmoothingEnabled=false;

  // NO bsInteractableOnscreen gate.
  // Living residency and draw ownership are separate concerns.
  x.drawImage(
   interactableArt,
   src.sx,
   src.sy,
   src.sw,
   src.sh,
   Math.round(view.left-camX),
   Math.round(view.top-camY),
   Math.round(view.w),
   Math.round(view.h)
  );

  x.restore();

  issued++;

  if(detail.length<24){
   detail.push({
    key:o.key||o.bsCandelabraKey264||null,
    hp:o.hp,
    artId:o.artId,
    worldX:Math.round(o.x),
    worldY:Math.round(o.y),
    screenX:Math.round(view.left-camX),
    screenY:Math.round(view.top-camY),
    width:Math.round(view.w),
    height:Math.round(view.h)
   })
  }
 }

 const now=performance.now();

 if(
  now-
  (bsDrawObjects._diag265||0)
  >=1000
 ){
  bsDrawObjects._diag265=now;

  bsRuntime.diagnostics?.sample?.(
   'candelabra:draw-call',
   {
    alive,
    issued,
    atlasReady:!!interactableArtReady,
    atlasWidth:interactableArt.naturalWidth,
    atlasHeight:interactableArt.naturalHeight,
    camera:{
     x:Math.round(camX),
     y:Math.round(camY),
     w:W,
     h:H
    },
    objects:detail
   }
  )
 }

 for(const d of specialDrops){

  if(
   !bsWorldPointVisible(
    d.x,
    d.y,
    32
   )
  )continue;

  const sx=d.x-camX;
  const sy=d.y-camY;
  const id=bsDropArtIndex[d.kind];

  bsRequire(
   id!==undefined,
   `Unknown special drop art kind: ${d.kind}`,
   'render'
  );

  bsRequire(
   breakableDropArtReady,
   'Breakable-drop atlas is unavailable',
   'render'
  );

  x.save();

  const cw=
   breakableDropArt.width/3;

  const ch=
   breakableDropArt.height/2;

  x.globalAlpha=.95;

  bsDrawPickup217(
   breakableDropArt,
   (id%3)*cw,
   Math.floor(id/3)*ch,
   cw,
   ch,
   sx-11,
   sy-11,
   22,
   22
  );

  x.restore();

  if(d.shrineReward234){

   text(
    'LUCIPURR GIFT',
    sx,
    sy-28,
    5,
    C.pink,
    'center'
   );

   text(
    d.shrineReward234,
    sx,
    sy-19,
    6,
    C.yellow,
    'center'
   )
  }
 }
}

function bsDrawTrails(){
 bsRequire(art.charactersReady,'Character atlas is unavailable','render');
 let strength=bsMotionTrailStrength();if(strength<=0)return;
 for(const g of playerGhosts){
  let life=Math.max(0,g.t/Math.max(.01,g.maxT||BS_PLAYER_TRAIL_LIFE));
  x.save();
  x.translate(Math.round(g.x-camX),Math.round(g.y-camY-10));
  x.scale(g.face||1,1);
  // Same player art, deliberately dark/desaturated. Newest ghosts nearest
  // the player are strongest; older ghosts fade down the trail.
  x.globalAlpha=(.012+.255*Math.pow(life,1.55))*strength;
  x.filter='brightness(28%) saturate(55%)';
  x.drawImage(art.characters,0,0,512,512,-19,-25,38,50);
  x.restore();
 }
}

function bsDrawDeathRay(){
 if(!(player.deathRay>0))return;
 let a=player.deathRayAngle??-Math.PI/2,
     len=360,
     sx=player.x-camX,sy=player.y-camY,
     ex=sx+Math.cos(a)*len,ey=sy+Math.sin(a)*len;
 x.save();x.globalCompositeOperation='lighter';
 for(const [w,alpha] of [[20,.06],[12,.14],[6,.34],[3,.9]]){
  x.globalAlpha=alpha;x.strokeStyle=w<=3?C.white:C.pink;x.lineWidth=w;
  x.beginPath();x.moveTo(sx,sy);x.lineTo(ex,ey);x.stroke();
 }
 x.restore();
 for(const e of bsWeaponTargets245()){
  let px=e.x-player.x,py=e.y-player.y,along=px*Math.cos(a)+py*Math.sin(a);
  if(along>0&&along<len){
   let off=Math.abs(-px*Math.sin(a)+py*Math.cos(a));
   if(off<e.r+8)damage(e,3.1,C.pink,false,'laser');
  }
 }
 fxState.heat=Math.max(fxState.heat,.12);
}

function bsDrawFx(){
 if(!bsEffectsEnabled())return;
 let strength=1;
 // Heat and summon refraction are single-pass GPU effects now. Presence of an elite
 // must never re-arm a distortion every frame.

 // Shock distortion is rendered by the GPU presenter; no extra white HUD ring.

 if(fxState.flash>0){
  x.save();x.globalAlpha=.1*fxState.flash*strength;x.fillStyle='#fff';x.fillRect(0,0,W,H);x.restore();
 }

 if(player.hp/player.max<.25){
  let beat=.5+.5*Math.sin(time*5.4);
  x.save();x.globalAlpha=(.035+.045*beat)*strength;
  let g=x.createRadialGradient(W/2,H/2,75,W/2,H/2,235);
  g.addColorStop(0,'rgba(80,0,0,0)');g.addColorStop(1,'rgba(150,0,0,1)');
  x.fillStyle=g;x.fillRect(0,0,W,H);x.restore();
 }
}

const _bsStatus=applyWeaponStatus;
applyWeaponStatus=(e,key)=>{
 _bsStatus(e,key);
 let st=weaponStatus[key];
 if(st==='burn')fxState.heat=Math.max(fxState.heat,.1);
 if(st==='shock')fxState.flash=Math.max(fxState.flash,.1);
};

const _bsUpdate=update;
update=(dt)=>{
 bsTick(dt);
 if(scene==='deathfx'){
  deathFxT-=dt;fxState.warp=1;fxState.flash=Math.max(fxState.flash,.08);
  if(deathFxT<=0)scene='dead';
  return;
 }
 _bsUpdate(dt);
};

const _bsShoot=shoot;
shoot=(w)=>{if(player.overclock>0&&Math.random()<.8)_bsShoot(w);_bsShoot(w)};

const _bsHurt=hurt;
hurt=(n)=>{
 if(player.ghostMode>0)return;
 let before=scene;_bsHurt(n);
 if(before==='play'&&scene==='dead'){scene='deathfx';deathFxT=.45;fxState.warp=1}
};

function bsRedrawPlayerOnTop(){
 bsRequire(art.charactersReady,'Character atlas is unavailable','render');
 x.save();
 x.translate(-camX,-camY);
 drawArtHero();
 x.restore();
}


window.ByteSwarmInteractables218=Object.freeze({snapshot:bsInteractableSpawnSnapshot,sources:BS_INTERACTABLE_ATLAS218.sources,grid:[BS_INTERACTABLE_GRID_X218,BS_INTERACTABLE_GRID_Y218]});
const _bsDrawGame=drawGame;
drawGame=()=>{
 _bsDrawGame();
 bsDrawTrails();
 bsDrawExplosionFx();
 bsDrawDeathRay();
 bsRedrawPlayerOnTop();
 bsDrawFx();
};

const _bsDraw=draw;
draw=()=>{if(scene==='deathfx')drawGame();else _bsDraw()};

// ============================================================================
// MERGED FROM: src/modules/13-reactive-terrain.js
// ============================================================================
// Byte Swarm modular extraction: original lines 1466-1617.
// reactive grass, scorch terrain and related rendering/simulation.

// === REACTIVE GRASS + SCORCH TERRAIN PASS ===
// Decorative only: deterministic visible-cell generation, no extra actors/collision.
const BS_GRASS_CELL=54,bsDestroyedGrass=new Set();
let bsScorches=[];
const BS_SCORCH_LIFE193=3,BS_SCORCH_CELL193=96;
let bsScorchAtlas193=null;
function bsGetScorchAtlas193(){
 if(bsScorchAtlas193)return bsScorchAtlas193;
 const atlas=document.createElement('canvas');atlas.width=atlas.height=384;
 const ctx=atlas.getContext('2d');
 for(let i=0;i<16;i++){
  const seed=i*10/16,r=42;ctx.save();ctx.translate((i%4)*96+48,Math.floor(i/4)*96+48);
  ctx.fillStyle='#120d11';ctx.beginPath();ctx.ellipse(0,0,r,r*.62,Math.sin(seed)*.45,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.72;ctx.fillStyle='#2b1715';
  for(let j=0;j<6;j++){const a=seed+j*1.71,rr=r*(.18+(j%3)*.11);ctx.beginPath();ctx.arc(Math.cos(a)*r*.45,Math.sin(a)*r*.28,rr,0,Math.PI*2);ctx.fill()}
  ctx.globalAlpha=.42;ctx.fillStyle='#5c2a16';
  for(let j=0;j<5;j++){const a=seed*.7+j*1.29;ctx.fillRect(Math.round(Math.cos(a)*r*.58)-1,Math.round(Math.sin(a)*r*.34)-1,3,2)}
  ctx.restore();
 }
 bsScorchAtlas193=atlas;return atlas;
}
function bsTickScorches193(dt){
 let w=0;for(const m of bsScorches){m.life-=dt;if(m.life>0)bsScorches[w++]=m}bsScorches.length=w;
}

function bsGrassPoint(gx,gy){
 let seed=(((stage+1)*97)+13);
 let roll=bgHash(gx,gy,seed);
 if(roll<.34)return null;
 let jx=(bgHash(gx,gy,seed+11)-.5)*30,
     jy=(bgHash(gx,gy,seed+17)-.5)*30,
     wx=gx*BS_GRASS_CELL+BS_GRASS_CELL*.5+jx,
     wy=gy*BS_GRASS_CELL+BS_GRASS_CELL*.5+jy,
     size=3+Math.floor(bgHash(gx,gy,seed+23)*4),
     phase=bgHash(gx,gy,seed+29)*Math.PI*2,
     variant=Math.floor(bgHash(gx,gy,seed+31)*4);
 return{gx,gy,wx,wy,size,phase,variant,key:`${stage}:${gx}:${gy}`}
}

function bsForGrassInRadius(cx,cy,radius,fn){
 if(!bsGrassEnabled193())return;
 let fromX=Math.floor((cx-radius)/BS_GRASS_CELL)-1,toX=Math.floor((cx+radius)/BS_GRASS_CELL)+1,
     fromY=Math.floor((cy-radius)/BS_GRASS_CELL)-1,toY=Math.floor((cy+radius)/BS_GRASS_CELL)+1;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){
  let g=bsGrassPoint(gx,gy);
  if(g&&Math.hypot(g.wx-cx,g.wy-cy)<=radius)fn(g)
 }
}

function bsBlastTerrain(cx,cy,radius,power=1){
 // Current PCG vegetation is handled by module24, not the obsolete grass grid.
 // Decals live for three gameplay seconds, even when offscreen/PCG is hidden.
 bsGetScorchAtlas193();
 bsScorches.push({
  x:cx,y:cy,
  r:Math.max(10,Math.min(42,radius*.42)),
  seed:Math.random()*10,
  life:BS_SCORCH_LIFE193,
  alpha:.15+.08*Math.min(1,power)
 });
 if(bsScorches.length>96)bsScorches.splice(0,bsScorches.length-96);
}

function bsDrawScorch(m){
 if(!(m.life>0))return;
 let px=m.x-camX,py=m.y-camY;
 if(px<-m.r||px>W+m.r||py<-m.r||py>H+m.r)return;

 const frame=Math.min(15,Math.max(0,Math.floor(m.seed*1.6))),size=BS_SCORCH_CELL193*m.r/42;
 x.save();x.globalAlpha=m.alpha*Math.min(1,m.life/BS_SCORCH_LIFE193);
 x.drawImage(bsGetScorchAtlas193(),frame%4*96,Math.floor(frame/4)*96,96,96,Math.round(px)-size/2,Math.round(py)-size/2,size,size);x.restore();
}

function bsGrassColor(variant){
 const palettes=[
  ['#315b42','#47865a','#6ca46d'],
  ['#284f4a','#35746a','#69a88e'],
  ['#4b5732','#6d7540','#92914c'],
  ['#30445c','#3f6570','#658585']
 ];
 return palettes[((stage%4)+4)%4][variant%3]
}

function bsDrawGrass(g){
 if(!bsGrassEnabled193())return;
 if(bsDestroyedGrass.has(g.key))return;
 let px=g.wx-camX,py=g.wy-camY;
 if(px<-12||px>W+12||py<-12||py>H+12)return;

 // Wind + local player interaction. The player bends grass away rather than merely tinting it.
 let sway=Math.sin(time*2.25+g.phase)*1.15,
     dx=g.wx-player.x,dy=g.wy-player.y,d=Math.hypot(dx,dy),
     push=0;
 if(d<58){
  push=(1-d/58)*4.2;
  sway+=(dx/(d||1))*push;
 }

 x.save();
 x.translate(Math.round(px),Math.round(py));
 x.globalAlpha=.54;

 let base=bsGrassColor(g.variant);
 x.fillStyle=base;

 // Tiny pixel blades: 4-7 blades depending on deterministic tuft size.
 let blades=4+g.size;
 for(let i=0;i<blades;i++){
  let spread=(i-(blades-1)/2)*1.35,
      h=3+((i+g.variant)%4),
      bend=sway*(.35+i/blades*.45),
      bx=Math.round(spread),
      topX=Math.round(spread+bend);
  x.fillRect(bx,0,1,2);
  // stepped pixel "line" so it reads as a bending blade at 480x270
  let steps=Math.max(2,h);
  for(let q=1;q<=steps;q++){
   let t=q/steps,xx=Math.round(bx+(topX-bx)*t),yy=-q;
   x.fillRect(xx,yy,1,1)
  }
 }

 // Slightly darker root keeps the tuft attached to the floor.
 x.globalAlpha=.28;
 x.fillStyle='#17271f';
 x.fillRect(-4,1,8,1);
 x.restore()
}

function bsDrawReactiveGround(){
 if(!bsPcgBackgroundEnabled183())return;
 // Scorches first, grass second. Both are screen-clipped and generated only for visible cells.
 for(const m of bsScorches)bsDrawScorch(m);

 if(!bsGrassEnabled193())return;

 let pad=24,
     fromX=Math.floor((camX-pad)/BS_GRASS_CELL)-1,
     toX=Math.floor((camX+W+pad)/BS_GRASS_CELL)+1,
     fromY=Math.floor((camY-pad)/BS_GRASS_CELL)-1,
     toY=Math.floor((camY+H+pad)/BS_GRASS_CELL)+1;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){
  let g=bsGrassPoint(gx,gy);
  if(g)bsDrawGrass(g)
 }
}

// Reset run-local terrain damage when the game resets/restarts.
const _bsTerrainReset=reset;
reset=()=>{
 _bsTerrainReset();
 bsResetWorldObjects193();
 bsClearPlayerStatuses();
 bsDestroyedGrass.clear();
 bsScorches=[];
};

// ============================================================================
// MERGED FROM: src/modules/14-touch-sound-weather.js
// ============================================================================
// Byte Swarm modular extraction: original lines 1618-1979.
// touch UI, sound extensions, weather and wire systems.

// === Touch UI + Sound + Weather/Wire pass ===

// SFX are intentionally centralized in 04-audio-primitives.js.
// Combat sounds use the small persistent synth-voice pool there; do not create WebAudio nodes here.

// Dynamic weather + themed wire clumps integrated into the main renderer.
const BS_WEEK_DAYS=7, BS_RUN_DAY=900/BS_WEEK_DAYS;
function bsClamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
function bsSmoothstep(a,b,v){v=bsClamp((v-a)/(b-a||1),0,1);return v*v*(3-2*v)}
function bsWeatherPick(day,slot){ let roll=bgHash(day+11,slot+17,(stage+1)*23); if(roll<0.05)return 'hail'; if(roll<0.24)return 'sun'; if(roll<0.45)return 'cloud'; if(roll<0.63)return 'rain'; if(roll<0.79)return 'fog'; if(roll<0.93)return 'snow'; return 'sun'; }
let bsWeatherCachedTime=null,bsWeatherCachedStage=null,bsWeatherCachedState=null;
function bsWeatherStateAt(tNow){
 if(bsWeatherCachedState&&bsWeatherCachedTime===tNow&&bsWeatherCachedStage===stage)return bsWeatherCachedState;
 let wrapped=((tNow%900)+900)%900, dayIndex=Math.floor(wrapped/BS_RUN_DAY), local=wrapped-dayIndex*BS_RUN_DAY, phase=local/BS_RUN_DAY;
 // Day/night is timer-driven and independent from weather. A smoothed sine gives long blended
 // dawn/dusk shoulders instead of snapping the whole scene between hard lighting states.
 let sunRaw=Math.max(0,Math.sin(phase*Math.PI)), daylight=bsSmoothstep(.08,.62,sunRaw), nightAmount=1-bsSmoothstep(.05,.42,sunRaw), twilight=bsClamp((1-Math.abs(sunRaw-.30)/.27)*(1-nightAmount*.35),0,1), sunAngle=-1.28+phase*2.56;
 let splitA=BS_RUN_DAY*(0.20+0.18*bgHash(dayIndex,stage+1,19)), splitB=BS_RUN_DAY*(0.55+0.18*bgHash(dayIndex,stage+1,37)); if(splitB<=splitA+12) splitB=splitA+12;
 let weather=local<splitA?bsWeatherPick(dayIndex,0):local<splitB?bsWeatherPick(dayIndex,1):bsWeatherPick(dayIndex,2);
 let ambient=0.48+daylight*0.52, shadowStrength=(0.30+daylight*0.54)*(1-nightAmount*.35), shadowLength=5+(1-daylight)*13, tint=null, overlayAlpha=0, haze=0, sunWarm=twilight*.055, cloudShade=0;
 switch(weather){ case 'sun': ambient+=0.08; sunWarm+=0.035*daylight; shadowStrength+=0.10*daylight; break; case 'cloud': ambient-=0.06; cloudShade=0.10; shadowStrength*=0.78; break; case 'rain': ambient-=0.12; cloudShade=0.14; haze=0.05; shadowStrength*=0.7; break; case 'hail': ambient-=0.15; cloudShade=0.18; haze=0.035; shadowStrength*=0.66; break; case 'fog': ambient-=0.07; haze=0.17; shadowStrength*=0.48; break; case 'snow': ambient+=0.02; haze=0; shadowStrength*=0.82; break; }
 ambient=bsClamp(ambient,0.25,1.12);
 bsWeatherCachedTime=tNow;bsWeatherCachedStage=stage;
 return bsWeatherCachedState={dayIndex,local,phase,daylight,nightAmount,twilight,weather,ambient,shadowStrength,shadowLength,sunAngle,tint,overlayAlpha,haze,sunWarm,cloudShade};
}
function bsFloorNoise(stageIndex){
 let cell=42,pad=cell,fromX=Math.floor((camX-pad)/cell)-1,toX=Math.floor((camX+W+pad)/cell)+1,fromY=Math.floor((camY-pad)/cell)-1,toY=Math.floor((camY+H+pad)/cell)+1;
 x.save(); x.imageSmoothingEnabled=false;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){
  let sx=gx*cell-camX, sy=gy*cell-camY, roll=bgHash(gx,gy,400+stageIndex*31);
  if(roll>0.68){ let tone=roll>0.86?'rgba(180,255,255,.10)':'rgba(90,170,255,.07)'; x.fillStyle=tone; let px=Math.floor(sx+4+bgHash(gx,gy,91)*24), py=Math.floor(sy+4+bgHash(gx,gy,95)*24), pw=10+Math.floor(bgHash(gx,gy,97)*18); x.fillRect(px,py,pw,1); if(bgHash(gx,gy,99)>0.52)x.fillRect(px+pw-1,py-4,1,9); }
  if(roll>0.82){ x.globalAlpha=0.10; x.fillStyle=(stageIndex%2===0)?'#0f172e':'#0c1f23'; let px=Math.floor(sx+bgHash(gx,gy,121)*22), py=Math.floor(sy+bgHash(gx,gy,127)*22); x.fillRect(px,py,12+Math.floor(bgHash(gx,gy,129)*14),12+Math.floor(bgHash(gx,gy,131)*14)); x.globalAlpha=1; }
 }
 x.restore();
}
function bsWeatherGroundShadow(state){ if(state.weather!=='cloud'||state.cloudShade<=0.01)return; let t=time||0; x.save(); x.globalAlpha=0.05+state.cloudShade*0.45; x.fillStyle='#09111e'; for(let i=0;i<4;i++){ let cx=((i*137+t*(8+i*2))%(W+260))-130, cy=38+(i*52)+Math.sin(t*0.18+i)*18; x.beginPath(); x.ellipse(cx,cy,120+i*18,28+i*7,0.1+i*0.04,0,Math.PI*2); x.fill(); } x.restore(); }
function bsWireClusterPoint(gx,gy){ let seed=((stage+1)*101)+17, roll=bgHash(gx,gy,seed); if(roll<0.43)return null; let jx=(bgHash(gx,gy,seed+11)-0.5)*30, jy=(bgHash(gx,gy,seed+17)-0.5)*30, wx=gx*54+27+jx, wy=gy*54+27+jy, density=3+Math.floor(bgHash(gx,gy,seed+23)*5), size=0.75+bgHash(gx,gy,seed+29)*1.05, phase=bgHash(gx,gy,seed+31)*Math.PI*2, variant=Math.floor(bgHash(gx,gy,seed+37)*4); return {gx,gy,wx,wy,density,size,phase,variant,key:`wire:${stage}:${gx}:${gy}`}; }
function bsWirePalette(variant){ const palettes=[['#1a3444','#55d8ff','#edf9ff'],['#1d3b2f','#66f0ae','#e8fff4'],['#2c2241','#b184ff','#f2e6ff'],['#40261d','#ffa96c','#fff1db']]; return palettes[variant%palettes.length]; }
function bsDrawWireCluster(g){ if(bsDestroyedGrass&&bsDestroyedGrass.has&&bsDestroyedGrass.has(g.key))return; let px=g.wx-camX, py=g.wy-camY; if(px<-28||px>W+28||py<-24||py>H+24)return; let sway=Math.sin((time||0)*2.3+g.phase)*(1.6+g.size*0.35); let dx=g.wx-player.x, dy=g.wy-player.y, d=Math.hypot(dx,dy); if(d<66){ let repel=(1-d/66)*(4.6+g.size*0.7); sway+=(dx/(d||1))*repel*bsPcgTuning208.grassInteraction; } const pal=bsWirePalette(g.variant); x.save(); x.translate(Math.round(px),Math.round(py)); x.globalAlpha=0.82; x.fillStyle=pal[0]; let rootW=Math.round(6+g.density*1.5*g.size); x.fillRect(-Math.round(rootW/2),0,rootW,2); x.fillStyle='#101724'; x.fillRect(-Math.round(rootW/2)+1,1,Math.max(1,rootW-2),1); for(let i=0;i<g.density;i++){ let spread=(i-(g.density-1)/2)*(1.8+g.size*0.25), height=Math.round(5+g.size*4+((i+g.variant)%4)), bend=sway*(0.25+i/Math.max(1,g.density-1)*0.55), stemX=Math.round(spread), tipX=Math.round(spread+bend), tipY=-height; x.fillStyle=pal[1]; x.fillRect(stemX,0,1,2); for(let q=1;q<=height;q++){ let t=q/height, xx=Math.round(stemX+(tipX-stemX)*t), yy=-q; x.fillRect(xx,yy,1,1); } let eyeR=(i%3===0)?2:1.6; x.globalAlpha=0.95; x.fillStyle=pal[0]; x.beginPath(); x.arc(tipX,tipY,eyeR+0.8,0,Math.PI*2); x.fill(); x.fillStyle=pal[2]; x.beginPath(); x.arc(tipX,tipY,eyeR,0,Math.PI*2); x.fill(); x.fillStyle=(g.variant%2===0)?'#ff6ba6':'#ffeb70'; x.fillRect(Math.round(tipX),Math.round(tipY),1,1); x.globalAlpha=0.82; } x.restore(); }
function bsDrawWireField(){ let pad=36,fromX=Math.floor((camX-pad)/54)-1,toX=Math.floor((camX+W+pad)/54)+1,fromY=Math.floor((camY-pad)/54)-1,toY=Math.floor((camY+H+pad)/54)+1; for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){ let g=bsWireClusterPoint(gx,gy); if(g)bsDrawWireCluster(g); } }
drawBackground=function(){
 let stageIndex=((stage%20)+20)%20, atlasIndex=Math.floor(stageIndex/6), tileIndex=stageIndex%6, img=stageTileAtlases[atlasIndex], state=bsWeatherStateAt(time||0);
 rect(0,0,W,H,C.night);
 bsRequire(img&&img.complete&&img.naturalWidth>0,`Stage floor atlas unavailable for stage ${stageIndex+1}`,'render');x.save();x.globalCompositeOperation='source-over';x.globalAlpha=1;x.imageSmoothingEnabled=false;drawTiledStageFloor(img,tileIndex,160);x.restore();
 bsFloorNoise(stageIndex); bsWeatherGroundShadow(state);
 for(const m of bsScorches)bsDrawScorch(m);
 bsDrawWireField();
};
drawShadowFromBounds=function(b,alpha=.5){ let state=bsWeatherStateAt(time||0), w=Math.max(1,b.width), h=Math.max(1,b.height), rx=Math.max(4,Math.min(30,w*0.31)), ry=Math.max(1.5,Math.min(7,Math.max(rx*0.22,h*0.05))), cx=(b.left+b.right)/2, cy=b.ground-6, dirX=Math.cos(state.sunAngle), dirY=Math.sin(state.sunAngle)*0.45, cast=Math.max(2,Math.min(16,state.shadowLength+h*0.04)), shadowAlpha=alpha*bsClamp(state.shadowStrength,0.12,0.85), shadowAngle=state.sunAngle;
 // At night a nearby procedural lamp becomes the dominant fake light and pushes the contact
 // shadow away from itself. No ray casting: one nearest-light lookup, then the same four ellipses.
 if(state.nightAmount>.12&&(typeof bsPcgBackgroundEnabled183!=='function'||bsPcgBackgroundEnabled183())){
  let lamp=bsNearestPcgLampWorld(cx+camX,cy+camY,190);if(lamp){let dx=cx+camX-lamp.wx,dy=cy+camY-lamp.wy,d=Math.hypot(dx,dy)||1,fall=bsClamp(1-d/190,0,1)*state.nightAmount,ldx=dx/d,ldy=dy/d;
   dirX=dirX*(1-fall)+ldx*fall;dirY=dirY*(1-fall)+ldy*.55*fall;let dl=Math.hypot(dirX,dirY)||1;dirX/=dl;dirY/=dl;cast=Math.max(cast,4+fall*13);shadowAlpha=Math.max(shadowAlpha,alpha*(.18+.34*fall));shadowAngle=Math.atan2(dirY,dirX)
  }
 }
 x.save(); x.fillStyle='#04050c'; for(let i=0;i<4;i++){ let t=i/3; x.globalAlpha=shadowAlpha*(0.42-t*0.07); x.beginPath(); x.ellipse(cx+dirX*cast*t, cy+dirY*cast*t, rx*(1+t*0.12), ry*(1+t*0.08), shadowAngle*0.12, 0, Math.PI*2); x.fill(); } x.restore(); };
const _bsDrawGameWeather=drawGame;
function bsDrawRainLayer(t,count,speed,len,alpha,seed){
 count=bsPerfCount(count,8);x.save();x.globalAlpha=alpha;x.fillStyle='#9fdcff';
 for(let i=0;i<count;i++){
  let px=((i*(37+seed*3)+seed*71+t*(speed*.22))%(W+64))-32,
      py=((i*(53+seed*5)+seed*29+t*speed)%(H+32))-16,
      l=len+(i%3);
  for(let q=0;q<l;q++)x.fillRect(Math.floor(px-q*.34),Math.floor(py+q),1,1);
 }
 x.restore();
}
function bsDrawPixelFog(t){
 x.save();x.globalAlpha=.075;x.fillStyle='#d9edf2';x.fillRect(0,0,W,H);x.restore();
 const layers=[
  {y:42,s:5.0,a:.075,c:'#e5f4f5',h:8,w:76},
  {y:112,s:8.0,a:.065,c:'#cfe7ea',h:10,w:92},
  {y:190,s:11.0,a:.052,c:'#e7f5f5',h:12,w:108}
 ];
 for(let li=0;li<layers.length;li++){
  let L=layers[li];x.save();x.globalAlpha=L.a;x.fillStyle=L.c;
  for(let i=0,n=bsPerfCount(6,3);i<n;i++){
   let cx=((i*103+li*47+t*L.s)%(W+L.w*2))-L.w,
       cy=L.y+Math.sin(t*.16+i*1.7+li)*12,
       w=L.w+(i%3)*18,h=L.h+(i%2)*3;
   x.fillRect(Math.floor(cx),Math.floor(cy),w,h);
   x.fillRect(Math.floor(cx+10),Math.floor(cy-h*.55),Math.floor(w*.58),Math.max(3,Math.floor(h*.62)));
   x.fillRect(Math.floor(cx+w*.34),Math.floor(cy+h*.72),Math.floor(w*.48),Math.max(2,Math.floor(h*.45)));
  }
  x.restore();
 }
 bsDrawFogLightScatter(.72);
}
function bsDrawSunGodRays(t,state){
 if(state.weather!=='sun')return;
 x.save();x.globalCompositeOperation='screen';
 const lean=Math.cos(state.sunAngle||0)*84,drift=Math.sin(t*.11)*7;
 for(let i=0,n=bsPerfCount(5,2);i<n;i++){
  let topX=26+i*108+drift+Math.sin(t*.07+i*1.9)*9,
      half=13+(i%3)*5,
      bottomX=topX+lean,
      grad=x.createLinearGradient(topX,0,bottomX,H);
  grad.addColorStop(0,'rgba(255,245,202,.11)');
  grad.addColorStop(.55,'rgba(255,230,164,.055)');
  grad.addColorStop(1,'rgba(255,220,145,0)');
  x.fillStyle=grad;x.beginPath();
  x.moveTo(topX-half,0);x.lineTo(topX+half,0);
  x.lineTo(bottomX+half*2.1,H);x.lineTo(bottomX-half*2.1,H);
  x.closePath();x.fill();
 }
 x.restore();
}
function bsWeatherColor(state){return state.weather==='sun'?C.yellow:state.weather==='cloud'?C.white:state.weather==='rain'?C.blue:state.weather==='hail'?'#d8f6ff':state.weather==='snow'?C.cyan:state.weather==='fog'?'#d8f1f2':'#9db3ff'}
function bsDrawUnifiedStatusHud(state){
 x.save();x.globalAlpha=1;
 rect(8,8,104,8,C.ink);rect(9,9,102*bsClamp(player.hp/player.max,0,1),6,C.red);
 rect(8,33,104,5,C.ink);rect(8,33,104*bsClamp(xp/need,0,1),5,C.green);
 bsLegacyTextPush();try{
  text(`HP ${Math.ceil(player.hp)}/${player.max}`,10,24,7,C.white);
  text(`${state.weather.toUpperCase()} · DAY ${state.dayIndex+1}`,10,45,6,bsWeatherColor(state))
 }finally{bsLegacyTextPop()}
 x.restore();
}
drawGame=function(){
 const bsModalBackdrop=scene!=='play';
 _bsDrawGameWeather();
 let state=bsWeatherStateAt(time||0),t=time||0;
 const pcgOn=typeof bsPcgBackgroundEnabled183!=='function'||bsPcgBackgroundEnabled183();
 if(pcgOn){
  x.save();
  if(state.sunWarm>0){x.globalAlpha=state.sunWarm;x.fillStyle='#ffd48a';x.fillRect(0,0,W,H)}
  if(state.cloudShade>0){x.globalAlpha=state.cloudShade;x.fillStyle='#0d1528';x.fillRect(0,0,W,H)}
  if(state.tint){x.globalAlpha=state.overlayAlpha;x.fillStyle=state.tint;x.fillRect(0,0,W,H)}
  x.restore();
  if(bsWeatherEffectsEnabled212()){
   bsDrawSunGodRays(t,state);
   if(state.weather==='rain'){
    bsDrawRainLayer(t,46,118,4,.16,1);
    bsDrawRainLayer(t,72,205,7,.31,3);
   }else if(state.weather==='hail'){
    bsDrawHailLayer(t);
   }else if(state.weather==='snow'){
    bsDrawSnowLayer(t);
   }else if(state.weather==='fog'){
    bsDrawPixelFog(t);
   }
  }
 }
 if((!pcgOn||!bsWeatherEffectsEnabled212())&&state.weather==='hail'&&typeof bsHailTelegraph!=='undefined'&&bsHailTelegraph){
  // Hail still damages the player: retain its warning without the decorative hail field.
  const px=bsHailTelegraph.x-camX,py=bsHailTelegraph.y-camY,p=bsClamp(bsHailTelegraph.t/.48,0,1);
  x.save();x.globalAlpha=.35+.45*(1-p);x.strokeStyle='#e9fbff';bsDrawHailWarning213(px,py,p);x.restore()
 }
 if(!bsModalBackdrop)bsDrawUnifiedStatusHud(state);
};

// ============================================================================
// MERGED FROM: src/modules/15-dev-menu-drop-art.js
// ============================================================================
// Byte Swarm modular extraction: original lines 1980-2256.
// Developer settings, drop art and tuning helpers.
// 0.9.222 removes retired balance knobs that are now owned by fixed difficulty,
// Adaptive AI, progression, and the PCG tuning layer.

// === DEV MENU + DROP ART PASS ===
let devSettingsSel=0,devSettingsScroll=0,settingsScroll=0;
const DEV_DEFAULTS=Object.freeze({
 interactableRate:30,
 trapDamage:100
});
const BS_RETIRED_DEV_TUNING_KEYS=Object.freeze([
 'mobileEnemyCap','enemyHp','eliteHp','enemyDamage','enemySpeed','bossHp','xpGain','coinGain',
 'foodDrop','magnetDrop','firewallDrop','playerSpeed','pickupRange'
]);
function ensureDevConfig(){
 saved.devSettingsVisible=!!saved.devSettingsVisible;
 saved.dev=saved.dev&&typeof saved.dev==='object'?{...saved.dev}:{};
 // Preserve the breakable-density compatibility key. Historical untouched 100% meant the old
 // random-spawn system; deterministic PCG uses 30% as authored 1.0x density.
 if(!saved.balance207Migrated){if(saved.dev.interactableRate===100)saved.dev.interactableRate=30;saved.balance207Migrated=true}
 for(const key of BS_RETIRED_DEV_TUNING_KEYS)delete saved.dev[key];
 for(const [key,def] of Object.entries(DEV_DEFAULTS)){
  let v=Number.isFinite(+saved.dev[key])?+saved.dev[key]:def;
  if(key==='trapDamage')v=Math.max(0,Math.min(400,Math.round(v)));
  else v=Math.max(5,Math.min(400,Math.round(v)));
  saved.dev[key]=v
 }
}
ensureDevConfig();saved.dev.interactableRate=100;save();
function devPct(key){ensureDevConfig();return (saved.dev?.[key]??DEV_DEFAULTS[key]??100)/100}
function devRow(label,key,min,max,step){return{label,key,min,max,step,type:'range'}}
function settingsRows(){
 return[
  {label:'SOUND',type:'toggle',value:()=>saved.sound===false?'OFF':'ON',confirm(){saved.sound=saved.sound===false;save();syncAudioVolumes()}},
  {label:'SOUND VOLUME',type:'rangeSaved',value:()=>`${(saved.soundVolume??10)*10}%`,adjust(d){changeVolume('sound',d)}},
  {label:'MUSIC',type:'toggle',value:()=>saved.music===false?'OFF':'ON',confirm(){saved.music=saved.music===false;save();syncAudioVolumes()}},
  {label:'MUSIC VOLUME',type:'rangeSaved',value:()=>`${(saved.musicVolume??10)*10}%`,adjust(d){changeVolume('music',d)}},
  ...(!bsMobileEffectsDisabled()?[{label:'EFFECTS',type:'toggle',value:()=>bsEffectsEnabled()?'ON':'OFF',confirm(){bsSetEffectsEnabled(!bsEffectsEnabled());save();uiBlip()}}]:[]),
  {label:'MOTION TRAILS',type:'rangeSaved',value:()=>`${(saved.motionTrails??10)*10}%`,adjust(d){saved.motionTrails=Math.max(0,Math.min(10,(saved.motionTrails??10)+d));save()}},
  {label:'DIFFICULTY',type:'cycle',value:()=>enemySpeedModes[Math.max(0,Math.min(2,Math.floor(saved.enemySpeedMode??1)))].name,adjust(d){cycleEnemySpeedMode(d)},confirm(){cycleEnemySpeedMode(1)}},
  {label:'FULLSCREEN',type:'action',value:()=> 'TOGGLE',confirm(){enterFullscreen()}},
  {label:'DEV MENU UI',type:'toggle',value:()=>saved.devSettingsVisible?'ON':'OFF',confirm(){saved.devSettingsVisible=!saved.devSettingsVisible;save()}},
  {label:'OPEN DEV MENU',type:'action',value:()=>saved.devSettingsVisible?'OPEN':'HIDDEN',confirm(){if(saved.devSettingsVisible){scene='devsettings';devSettingsSel=0;devSettingsScroll=0;uiBlip()}}}
 ]
}
function devRows(){
 return[
  devRow('TRAP DAMAGE','trapDamage',0,400,5),
  {label:'DOWNLOAD DIAG LOG',type:'action',value:()=>{let s=window.ByteSwarmRuntime?.diagnostics?.stats?.();return s?`${s.errors} ERR`:'UNAVAILABLE'},confirm(){window.ByteSwarmRuntime?.diagnostics?.download?.();uiBlip()}},
  {label:'CLEAR DIAG LOG',type:'action',value:()=> 'FIFO RESET',confirm(){window.ByteSwarmRuntime?.diagnostics?.clear?.();uiBlip()}},
  {label:'RESET GAMEPLAY TUNING',type:'action',value:()=> 'DEFAULTS',confirm(){saved.dev={...DEV_DEFAULTS};ensureDevConfig();save()}}
 ]
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function ensureSettingsVisible(){const rows=settingsRows(),vis=7,maxScroll=Math.max(0,rows.length-vis);settingsScroll=clamp(settingsScroll,0,maxScroll);settingsSel=clamp(settingsSel,0,rows.length-1);if(settingsSel<settingsScroll)settingsScroll=settingsSel;if(settingsSel>=settingsScroll+vis)settingsScroll=settingsSel-vis+1}
function ensureDevVisible(){const rows=devRows(),vis=7,maxScroll=Math.max(0,rows.length-vis);devSettingsScroll=clamp(devSettingsScroll,0,maxScroll);devSettingsSel=clamp(devSettingsSel,0,rows.length-1);if(devSettingsSel<devSettingsScroll)devSettingsScroll=devSettingsSel;if(devSettingsSel>=devSettingsScroll+vis)devSettingsScroll=devSettingsSel-vis+1}
function devDisplayValue(row){if(row.type==='range'&&!row.value)return`${saved.dev[row.key]}%`;return typeof row.value==='function'?row.value():row.value}
function bsAdjustableSetting210(row){return row&&['range','rangeSaved','cycle'].includes(row.type)}
function bsSettingPointerAdjust210(row,px){if(px>=278&&px<=314)applyDevRowAdjust(row,-1);else if(px>=384&&px<=420)applyDevRowAdjust(row,1)}
function applyDevRowAdjust(row,dir){
 if(row.type==='range'){
  saved.dev[row.key]=clamp((saved.dev[row.key]??DEV_DEFAULTS[row.key]??100)+dir*row.step,row.min,row.max);ensureDevConfig();save()
 }else if(row.adjust)row.adjust(dir)
}
function confirmSettingsRow(row){if(row.confirm)row.confirm()}
function drawSettingsDev(){
 ensureSettingsVisible();drawGame();rect(0,0,W,H,'rgba(5,5,14,.86)');panel(30,214);text('SETTINGS',W/2,46,16,C.cyan,'center');
 const rows=settingsRows(),vis=8;for(let slot=0;slot<vis;slot++){let i=settingsScroll+slot;if(i>=rows.length)break;let r=rows[i],yy=62+slot*20,active=settingsSel===i;rect(78,yy-8,324,17,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(78,yy-8,324,17);text(`${active?'> ':''}${r.label}`,90,yy,8,active?C.yellow:C.white);text((typeof r.value==='function'?r.value():r.value)??'',388,yy,8,C.cyan,'right')}
 if(settingsScroll>0)text('▲',W/2,224,8,C.white,'center');if(settingsScroll+vis<rows.length)text('▼',W/2,238,8,C.white,'center');text(saved.devSettingsVisible?'DEV MENU ENABLED':'DEV MENU HIDDEN',W/2,248,6,saved.devSettingsVisible?C.green:C.muted,'center');text(activeInput==='touch'?'TAP ROWS · TAP EDGES TO ADJUST · TAP BOTTOM TO BACK':'UP/DOWN: SELECT · LEFT/RIGHT: ADJUST · ENTER: OPEN · P/B: BACK',W/2,258,6,C.muted,'center')
}
function drawDevSettings(){
 ensureDevVisible();drawGame();rect(0,0,W,H,'rgba(5,5,14,.88)');panel(24,220);text('DEV SETTINGS',W/2,40,16,C.cyan,'center');text('LIVE TUNING · SAVED LOCALLY',W/2,52,7,C.green,'center');
 const rows=devRows(),vis=8;for(let slot=0;slot<vis;slot++){let i=devSettingsScroll+slot;if(i>=rows.length)break;let r=rows[i],yy=68+slot*20,active=devSettingsSel===i;rect(70,yy-8,340,17,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(70,yy-8,340,17);text(`${active?'> ':''}${r.label}`,82,yy,8,active?C.yellow:C.white);text(devDisplayValue(r),396,yy,8,C.cyan,'right')}
 if(devSettingsScroll>0)text('▲',W/2,230,8,C.white,'center');if(devSettingsScroll+vis<rows.length)text('▼',W/2,244,8,C.white,'center');text('P / B / TAP BOTTOM: BACK TO SETTINGS',W/2,256,6,C.muted,'center')
}
const _drawDevPass=draw;
draw=()=>{if(scene==='settings')drawSettingsDev();else if(scene==='devsettings')drawDevSettings();else _drawDevPass()};

// Keep the historical spawn-convergence hook because fixed difficulty, Adaptive AI, and NG+
// deliberately stack through it. The retired DEV combat multipliers themselves are gone.
function applyDevEnemyTuningFromIndex(startIndex=0){return startIndex}
const _enemyDevPass=enemy;
enemy=(forceElite=false)=>{let before=enemies.length;_enemyDevPass(forceElite);applyDevEnemyTuningFromIndex(before)};
for(const fnName of ['storeElite','knifeElite','bikeElite','scooterElite','minuteElite','boss']){
 const original=eval(fnName);bsRequire(typeof original==='function',`Required enemy spawn function is missing: ${fnName}`,'dev');
 eval(`${fnName}=function(...args){ let before=enemies.length; original(...args); applyDevEnemyTuningFromIndex(before); }`)
}

// interactableRate remains only as a save-compatibility key. Module 12 interprets 30% as
// authored 1.0x deterministic breakable-PCG density. trapDamage is read live by stage traps.
function drawBreakableDropFrame(kind,x0,y0,size=22){
 bsRequire(breakableDropArtReady,'Breakable-drop atlas is unavailable','render');
 const id=bsDropArtIndex[kind];bsRequire(id!==undefined,`Unknown breakable drop art kind: ${kind}`,'render');const cw=breakableDropArt.width/3,ch=breakableDropArt.height/2;
 x.save(); x.globalAlpha=.98;
 bsDrawPickup217(breakableDropArt,(id%3)*cw,Math.floor(id/3)*ch,cw,ch,x0-size/2,y0-size/2,size,size);bsPickupGlint217(x0,y0,size);
 x.restore();
}
const _drawGameLootArtPass=drawGame;
drawGame=()=>{
 _drawGameLootArtPass();
 for(const l of loot){
  if(!bsWorldPointVisible(l.x,l.y,32))continue;
  if(l.type==='magnet') drawBreakableDropFrame('magnet',l.x-camX,l.y-camY,22);
  else if(l.type==='firewall') drawBreakableDropFrame('firewall',l.x-camX,l.y-camY,22);
 }
};

// ============================================================================
// MERGED FROM: src/modules/16-baseline-ui-tracking.js
// ============================================================================
// Byte Swarm modular extraction: original lines 2257-2517.
// unified large-button UI and enemy tracking baseline.

// === BASELINE + UNIFIED BUTTON UI + ENEMY TRACKING PASS ===
function bsUiButton(px,py,w,h,label,active=false,col=C.cyan){
 rect(px,py,w,h,active?C.grid:C.ink);
 x.strokeStyle=active?C.yellow:col;x.lineWidth=1;x.strokeRect(px,py,w,h);
 text(label,px+w/2,py+h/2,7,active?C.yellow:C.white,'center');
}
function bsRangeValueText(v){ return `◀  ${v}  ▶`; }

// Final settings layout: full rows are buttons; range rows visibly advertise left/right.
drawSettingsDev=()=>{
 ensureSettingsVisible();
 drawGame();rect(0,0,W,H,'rgba(5,5,14,.86)');panel(26,220);
 text('SETTINGS',W/2,43,16,C.cyan,'center');
 const rows=settingsRows(),vis=8,rowH=19,top=57;
 for(let slot=0;slot<vis;slot++){
  let i=settingsScroll+slot;if(i>=rows.length)break;
  let r=rows[i],yy=top+slot*rowH,active=settingsSel===i;
  rect(68,yy,344,17,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(68,yy,344,17);
  text(`${active?'> ':''}${r.label}`,80,yy+8,7,active?C.yellow:C.white);
  let raw=(typeof r.value==='function'?r.value():r.value)??'';
  let val=(r.type==='rangeSaved'||r.type==='cycle')?bsRangeValueText(raw):raw;
  text(val,398,yy+8,7,C.cyan,'right');
 }
 bsUiButton(76,218,96,18,'▲ UP',false,C.muted);
 bsUiButton(192,218,96,18,'← BACK',false,C.muted);
 bsUiButton(308,218,96,18,'DOWN ▼',false,C.muted);
 text(saved.devSettingsVisible?'DEV MENU ENABLED':'DEV MENU HIDDEN',W/2,246,6,saved.devSettingsVisible?C.green:C.muted,'center');
 text(activeInput==='touch'?'TAP ROW · LEFT/RIGHT HALF ADJUSTS':'UP/DOWN SELECT · LEFT/RIGHT ADJUST · ENTER OPEN',W/2,258,6,C.muted,'center');
};

drawDevSettings=()=>{
 ensureDevVisible();
 drawGame();rect(0,0,W,H,'rgba(5,5,14,.88)');panel(20,228);
 text('DEV SETTINGS',W/2,37,16,C.cyan,'center');
 text('LIVE TUNING · SAVED LOCALLY',W/2,49,7,C.green,'center');
 const rows=devRows(),vis=8,rowH=19,top=57;
 for(let slot=0;slot<vis;slot++){
  let i=devSettingsScroll+slot;if(i>=rows.length)break;
  let r=rows[i],yy=top+slot*rowH,active=devSettingsSel===i;
  rect(68,yy,344,17,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(68,yy,344,17);
  text(`${active?'> ':''}${r.label}`,80,yy+8,7,active?C.yellow:C.white);
  let val=devDisplayValue(r);if(r.type==='range')val=bsRangeValueText(val);
  text(val,398,yy+8,7,C.cyan,'right');
 }
 bsUiButton(76,218,96,18,'▲ UP',false,C.muted);
 bsUiButton(192,218,96,18,'← BACK',false,C.muted);
 bsUiButton(308,218,96,18,'DOWN ▼',false,C.muted);
 text(`${devSettingsScroll+1}-${Math.min(devSettingsScroll+vis,rows.length)} / ${rows.length}`,W/2,246,6,C.muted,'center');
 text(activeInput==='touch'?'TAP ROW · LEFT/RIGHT HALF ADJUSTS':'UP/DOWN SELECT · LEFT/RIGHT ADJUST · ENTER ACTION',W/2,258,6,C.muted,'center');
};

// Make the real pause rows the only pause buttons. Every pixel inside each box is clickable.
const _drawPauseUnified=drawPause;
drawPause=()=>{
 _drawPauseUnified();
 // Reassert the four actual button outlines so touch/mouse target == visible target.
 const labels=['RESUME','EVOLUTIONS','SETTINGS','EXIT TO MENU'];
 labels.forEach((label,i)=>{
  let yy=178+i*18,active=pauseMenuSel===i;
  rect(120,yy,240,15,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(120,yy,240,15);
  text(`${active?'> ':''}${label}`,W/2,yy+7,8,active?C.yellow:C.white,'center');
 });
};

// Visual boxes for the title's stage selector and actual selectable rows.
const _drawTitleButtons=drawTitle;
drawTitle=()=>{
 _drawTitleButtons();
 x.save();x.globalAlpha=.9;x.strokeStyle=C.muted;
 x.strokeRect(70,88,340,34);
 const rows=titleTouchRows();for(const b of rows)x.strokeRect(52,b.y,376,21);
 x.restore();
};

// Meta scroll/back actions are now real same-sized buttons instead of floating glyphs/text.
const _drawMetaButtons=drawMeta;
drawMeta=()=>{
 _drawMetaButtons();
 bsUiButton(82,238,96,18,'▲ UP',false,C.muted);
 bsUiButton(192,238,96,18,'← BACK',false,C.muted);
 bsUiButton(302,238,96,18,'DOWN ▼',false,C.muted);
};

// Evolution screen uses the same button language.
const _drawEvolutionButtons=drawEvolutionReference;
drawEvolutionReference=()=>{
 _drawEvolutionButtons();
 bsUiButton(82,238,96,18,'▲ UP',false,C.muted);
 bsUiButton(192,238,96,18,'← BACK',false,C.muted);
 bsUiButton(302,238,96,18,'DOWN ▼',false,C.muted);
};

// Distinct regular-enemy pursuit behaviors by base enemy type.
// bug: curved pursuit; skitter: stronger lateral weave; tank: ranged approach / aim / shoot / reposition / shoot / chase.
let bsPrevPlayerX=player?.x||0,bsPrevPlayerY=player?.y||0;
function bsRegularRangedShot(e){
 let a=Math.atan2(player.y-e.y,player.x-e.x),damage=Math.max(1,(e.damage||13)*.31);
 let s=bsPoolTake('enemyShot');
 s.x=e.x;s.y=e.y;s.vx=Math.cos(a)*92;s.vy=Math.sin(a)*92;s.r=5;s.life=3.5;
 s.type='bossShot';s.style='web';s.spin=a;s.turn=0;s.damage=damage;s.blockable=true;s.regularRanged=true;
 bsAnnotateEnemyShot(s,e);enemyShots.push(s);
 beep(156,.055,'triangle',.045);
}
function bsCancelNormalChase(e,nx,ny,dt){
 let slowed=e.slow>0?.55:1,step=(e.stun>0?0:e.speed*slowed)*enemySpeedMultiplier()*dt;
 e.x-=nx*step;e.y-=ny*step;
}
function bsRangedTankTick(e,dt,dx,dy,d,nx,ny){
 e._rangedCooldown=Math.max(0,(e._rangedCooldown||0)-dt);
 if(!e._rangedState)e._rangedState='chase';
 if(!Number.isFinite(e._rangedRange))e._rangedRange=rand(88,112);

 if(e._rangedState==='chase'){
  if(e._rangedCooldown<=0&&d<=e._rangedRange){
   e._rangedState='aim1';e._rangedT=1;e._rangedSide=Math.random()<.5?-1:1;
  }
  return;
 }

 // All ranged phases take control of movement instead of adding to the normal chase step.
 bsCancelNormalChase(e,nx,ny,dt);
 let slowed=e.slow>0?.55:1,base=(e.stun>0?0:e.speed*slowed)*enemySpeedMultiplier();

 if(e._rangedState==='aim1'||e._rangedState==='aim2'){
  // Hold short of the player, but retreat at a speed the player can actually catch.
  let desired=e._rangedRange;
  if(d<desired-12&&(e.stun||0)<=0){
   let retreat=Math.min(player.speed*.72,base*1.35);
   e.x-=nx*retreat*dt;e.y-=ny*retreat*dt;
  }else if(d>desired+18&&(e.stun||0)<=0){
   let creep=Math.min(player.speed*.42,base*.70);
   e.x+=nx*creep*dt;e.y+=ny*creep*dt;
  }
  e._rangedT=(e._rangedT??1)-dt;
  if(e._rangedT<=0&&(e.stun||0)<=0){
   bsRegularRangedShot(e);
   if(e._rangedState==='aim1'){
    e._rangedState='reposition';e._rangedT=rand(.62,.82);
    e._rangedSide=Math.random()<.5?-1:1;
   }else{
    // After shot two, stop camping the halo and resume normal pursuit for a while.
    e._rangedState='chase';e._rangedCooldown=rand(2.1,3.1);e._rangedRange=rand(88,112);
   }
  }
  return;
 }

 if(e._rangedState==='reposition'){
  e._rangedT=(e._rangedT??.7)-dt;
  if((e.stun||0)<=0){
   // Side-step with a little outward bias. Never as fast as the player, so melee can close.
   const plan178=typeof bsEnemyAiPlan178==='function'?bsEnemyAiPlan178(e):null,reposition=Math.min(player.speed*.78,base*1.60);
   if(plan178&&plan178.rangedSide===(e._rangedSide||1)){e.x+=plan178.rx*reposition*dt;e.y+=plan178.ry*reposition*dt}
   else{let perpX=-ny*(e._rangedSide||1),perpY=nx*(e._rangedSide||1),away=.38,vx=perpX-nx*away,vy=perpY-ny*away,q=Math.hypot(vx,vy)||1;e.x+=vx/q*reposition*dt;e.y+=vy/q*reposition*dt}
  }
  if(e._rangedT<=0){e._rangedState='aim2';e._rangedT=.9}
 }
}
function bsRareRushTick(e,dt){
 if(!e.rareBurstVariant||e.boss||e.elite||e.type==='tank')return;
 e._rareBurst=Math.max(0,(e._rareBurst||0)-dt);
 e._rareBurstCd=(e._rareBurstCd??rand(1.4,3.0))-dt;
 if(e._rareBurstCd<=0&&(e.stun||0)<=0){e._rareBurst=rand(.28,.44);e._rareBurstCd=rand(2.6,4.4)}
 if(e._rareBurst>0&&(e.stun||0)<=0){
  let a=Math.atan2(player.y-e.y,player.x-e.x),slowed=e.slow>0?.55:1,
      extra=e.speed*slowed*enemySpeedMultiplier()*1.9;
  e.x+=Math.cos(a)*extra*dt;e.y+=Math.sin(a)*extra*dt;
 }
}
const _updateEnemyTracking=update;
update=(dt)=>{
 let px0=player?.x||0,py0=player?.y||0;
 _updateEnemyTracking(dt);
 if(scene!=='play'||!player||!Array.isArray(enemies)){
  bsPrevPlayerX=player?.x||px0;bsPrevPlayerY=player?.y||py0;return;
 }
 let pvx=(player.x-bsPrevPlayerX)/Math.max(dt,.001),pvy=(player.y-bsPrevPlayerY)/Math.max(dt,.001);
 bsPrevPlayerX=player.x;bsPrevPlayerY=player.y;
 if(typeof bsEnemyAiPlayerVelocity178!=='undefined'){bsEnemyAiPlayerVelocity178.x=pvx;bsEnemyAiPlayerVelocity178.y=pvy}
 for(const e of enemies){
  if(e.boss||!['bug','skitter','tank'].includes(e.type))continue;
  const plan178=typeof bsEnemyAiPlan178==='function'?bsEnemyAiPlan178(e):null;
  let dx=player.x-e.x,dy=player.y-e.y,d=plan178&&e.type!=='tank'?plan178.d:Math.hypot(dx,dy)||1,nx=plan178?plan178.nx:dx/d,ny=plan178?plan178.ny:dy/d,perpX=-ny,perpY=nx;
  if(e.type==='bug'){
   if(plan178){e.x+=plan178.extraX*e.speed*dt;e.y+=plan178.extraY*e.speed*dt}
   else{let weave=Math.sin(time*2.2+(e.wiggle||0))*e.speed*.16*dt;e.x+=perpX*weave;e.y+=perpY*weave}
  }else if(e.type==='skitter'){
   let side=e._trackSide??=((Math.sin((e.wiggle||0)*7)>0)?1:-1);
   if(plan178&&plan178.side===side){e.x+=plan178.extraX*e.speed*dt;e.y+=plan178.extraY*e.speed*dt}
   else{let leadX=player.x+pvx*.18,leadY=player.y+pvy*.18,ldx=leadX-e.x,ldy=leadY-e.y,ld=Math.hypot(ldx,ldy)||1;
    let lateral=(e.speed*.34*dt)*side*(.65+.35*Math.sin(time*4+(e.wiggle||0)));e.x+=(-ldy/ld)*lateral;e.y+=(ldx/ld)*lateral}
   e._sideSwap=(e._sideSwap??rand(.8,1.8))-dt;
   if(e._sideSwap<=0){e._trackSide*=-1;e._sideSwap=rand(.8,1.8)}
  }else{
   // Every enemy that uses the stop-short behavior is a real ranged enemy now.
   bsRangedTankTick(e,dt,dx,dy,d,nx,ny);
  }
  bsRareRushTick(e,dt);
 }
};

// ============================================================================
// MERGED FROM: src/modules/17-roster-corbie-adaptive-ui.js
// ============================================================================
// Byte Swarm modular extraction: original lines 2518-2872.
// character roster, Corbie pet, adaptive director and title/menu UI.

// === v0.7.61 ROSTER + CORBIE + ADAPTIVE DIRECTOR + LARGE BUTTON PASS ===
const CHARACTER_COST=5,PET_COST=5;
const bsCharacterDefs={
 byte:{name:'BYTE RUNNER',weapon:'wand',eliteId:null},
 baron:{name:'LIQUOR BARON',weapon:'boomer',eliteId:0},
 knife:{name:'KNIFE MENACE',weapon:'needle',eliteId:1},
 bike:{name:'FAT-TIRE',weapon:'orb',eliteId:2},
 scooter:{name:'SCOOTER RUSHER',weapon:'spark',eliteId:3}
};
const bsCharacterOrder=['byte','baron','knife','bike','scooter'];
let characterMenuSel=0,characterNotice='';
let runCharacterKey='byte',runCorbie=false;
function ensureRosterSave(){
 saved.charactersUnlocked=Object.assign({byte:true},saved.charactersUnlocked||{});
 saved.charactersUnlocked.byte=true;
 if(!bsCharacterDefs[saved.selectedCharacter]||!saved.charactersUnlocked[saved.selectedCharacter])saved.selectedCharacter='byte';
 saved.corbieUnlocked=!!saved.corbieUnlocked;
 saved.corbieEquipped=!!saved.corbieEquipped&&saved.corbieUnlocked;
 saved.adaptiveAI=!!saved.adaptiveAI;
}
ensureRosterSave();save();
function currentCharacterDef(){const d=bsCharacterDefs[runCharacterKey];bsRequire(d,`Unknown run character: ${runCharacterKey}`,'roster');return d}
function selectedCharacterDef(){const d=bsCharacterDefs[saved.selectedCharacter];bsRequire(d,`Unknown selected character: ${saved.selectedCharacter}`,'roster');return d}
function drawCharacterPortrait(key,cx,cy,size=24,alpha=1){
 const d=bsCharacterDefs[key];bsRequire(d,`Unknown character portrait key: ${key}`,'roster');
 x.save();x.globalAlpha=alpha;
 if(d.eliteId==null){
  bsRequire(art.charactersReady,'Character atlas is unavailable','render');x.drawImage(art.characters,0,0,512,512,cx-size*.38,cy-size*.5,size*.76,size);
 }else{
  bsRequire(minuteEliteArtReady,'Minute elite atlas is unavailable','render');let src=minuteEliteSourceRect(d.eliteId);
  x.drawImage(minuteEliteArt,src.sx,src.sy,src.sw,src.sh,cx-size*.38,cy-size*.5,size*.76,size);
 }
 x.restore();
}
function drawCorbieIcon(cx,cy,scale=1,t=0){
 let pulse=.88+.12*Math.sin(t*3.2),r=6*scale*pulse;
 x.save();x.shadowColor=C.cyan;x.shadowBlur=8*scale;x.fillStyle='#8feaff';x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill();
 x.shadowBlur=0;x.fillStyle=C.cyan;
 x.beginPath();x.moveTo(cx-r*.72,cy-r*.55);x.lineTo(cx-r*.28,cy-r*1.35);x.lineTo(cx-r*.05,cy-r*.62);x.closePath();x.fill();
 x.beginPath();x.moveTo(cx+r*.72,cy-r*.55);x.lineTo(cx+r*.28,cy-r*1.35);x.lineTo(cx+r*.05,cy-r*.62);x.closePath();x.fill();
 x.fillStyle=C.ink;x.fillRect(Math.round(cx-r*.38),Math.round(cy-r*.15),2,2);x.fillRect(Math.round(cx+r*.22),Math.round(cy-r*.15),2,2);
 x.strokeStyle=C.white;x.lineWidth=1;x.beginPath();x.moveTo(cx-r*.7,cy+r*.12);x.lineTo(cx-r*1.45,cy-r*.05);x.moveTo(cx-r*.7,cy+r*.28);x.lineTo(cx-r*1.45,cy+r*.38);x.moveTo(cx+r*.7,cy+r*.12);x.lineTo(cx+r*1.45,cy-r*.05);x.moveTo(cx+r*.7,cy+r*.28);x.lineTo(cx+r*1.45,cy+r*.38);x.stroke();
 x.strokeStyle=C.cyan;x.lineWidth=2;x.beginPath();x.moveTo(cx+r*.8,cy+r*.55);x.quadraticCurveTo(cx+r*1.9,cy+r*1.4,cx+r*1.45,cy+r*2.2);x.stroke();
 x.restore();
}
function drawCorbiePet(){
 if(!runCorbie||scene!=='play'||!player)return;
 let a=(time||0)*1.05,px=player.x-camX+Math.cos(a)*28,py=player.y-camY-13+Math.sin(a*1.4)*8;
 drawCorbieIcon(px,py,1.05,time||0);
}

// Player art swaps cleanly without changing stats.
function characterFacingScale(d,moveFace){
 // The four unlockable character cells use the same authored facing metadata as the minute elites.
 // player.face stays semantic: -1 = move left, +1 = move right.
 bsRequire(moveFace===-1||moveFace===1,`Invalid character facing: ${moveFace}`,'render');if(d.eliteId==null)return moveFace;const authored=stage1MinuteEliteFacing[d.eliteId];bsRequire(authored===-1||authored===0||authored===1,`Missing authored facing for character elite id ${d.eliteId}`,'render');return moveFace*authored;
}
drawArtHero=()=>{
 let d=currentCharacterDef(),squish=player.move?Math.sin(time*16)*.075:Math.sin(time*4)*.025,face=characterFacingScale(d,player.face||1),
     jx=player.hit>0?Math.sin(performance.now()*.18)*2.2:0,jy=player.hit>0?Math.cos(performance.now()*.21)*1.2:0;
 x.save();x.translate(player.x+jx,player.y-10+jy);x.scale(face*(1+squish),1-squish);
 if(d.eliteId==null){bsRequire(art.charactersReady,'Character atlas is unavailable','render');x.drawImage(art.characters,0,0,512,512,-19,-25,38,50)}
 else{bsRequire(minuteEliteArtReady,'Minute elite atlas is unavailable','render');let src=minuteEliteSourceRect(d.eliteId);x.drawImage(minuteEliteArt,src.sx,src.sy,src.sw,src.sh,-19,-25,38,50)}
 x.restore();
};
bsDrawTrails=()=>{
 let strength=bsMotionTrailStrength();if(strength<=0)return;let d=currentCharacterDef();
 for(let gi=Math.max(0,playerGhosts.length-bsPerfCount(playerGhosts.length,2));gi<playerGhosts.length;gi++){let g=playerGhosts[gi];
  let life=Math.max(0,g.t/Math.max(.01,g.maxT||BS_PLAYER_TRAIL_LIFE)),face=characterFacingScale(d,g.face||1);x.save();x.translate(Math.round(g.x-camX),Math.round(g.y-camY-10));x.scale(face,1);
  x.globalAlpha=(.08+.18*life)*strength;x.filter='brightness(28%) saturate(55%)';
  if(d.eliteId==null){bsRequire(art.charactersReady,'Character atlas is unavailable','render');x.drawImage(art.characters,0,0,512,512,-19,-25,38,50)}
  else{bsRequire(minuteEliteArtReady,'Minute elite atlas is unavailable','render');let src=minuteEliteSourceRect(d.eliteId);x.drawImage(minuteEliteArt,src.sx,src.sy,src.sw,src.sh,-19,-25,38,50)}
  x.restore();
 }
};

function applyCharacterStartingWeapon(){
 const key=currentCharacterDef().weapon;bsRequire(key&&weapons[key],`Character starting weapon is missing: ${key}`,'roster');
 for(const w of Object.values(weapons))w.level=0;
 weapons[key].level=1;
}

// Adaptive difficulty rides on top of whatever the player chose; it never rewrites saved tuning.
let bsAdaptive={pressure:0,evalT:30,lastKills:0,lastLevel:1,damageTaken:0};
function resetAdaptiveDirector(){bsAdaptive={pressure:0,evalT:30,lastKills:0,lastLevel:1,damageTaken:0}}
function adaptivePressure(){return saved.adaptiveAI?bsAdaptive.pressure:0}
function adaptiveHpMult(e){let p=adaptivePressure();return e?.boss?1+p*.85:e?.elite?1+p:1+p*.65}
function adaptiveDamageMult(){return 1+adaptivePressure()*.28}
function adaptiveSpeedMult(){return 1+adaptivePressure()*.38}
function adaptiveGlitchMult(){return bsClamp(1+adaptivePressure()*2,.5,1.6)}
function adaptiveXpMult(){let p=adaptivePressure();return p<0?1+(-p)*.6:1}
function adaptiveFoodChance(){let p=adaptivePressure();return p<0?(-p)*.012:0}
function adaptiveTick(dt){
 if(scene!=='play'||!saved.adaptiveAI){if(!saved.adaptiveAI&&Math.abs(bsAdaptive.pressure)>.001)bsAdaptive.pressure*=Math.pow(.35,dt);return}
 bsAdaptive.evalT-=dt;if(bsAdaptive.evalT>0)return;bsAdaptive.evalT=30;
 let dk=Math.max(0,(kills||0)-bsAdaptive.lastKills),dl=Math.max(0,(level||1)-bsAdaptive.lastLevel),hpRatio=player.max>0?player.hp/player.max:1,damageFrac=player.max>0?bsAdaptive.damageTaken/player.max:0;
 bsAdaptive.lastKills=kills||0;bsAdaptive.lastLevel=level||1;bsAdaptive.damageTaken=0;
 let score=0;
 if(damageFrac<.025&&dk>=75)score+=1;
 if(damageFrac===0&&dk>=115)score+=1;
 if(hpRatio>.82&&dk>=95)score+=.5;
 if(dl>=4&&damageFrac<.06)score+=.35;
 if(damageFrac>.24)score-=1;
 if(hpRatio<.42)score-=1;
 if(dk<30&&enemies.length>45)score-=.65;
 if(time>90&&dl===0)score-=.35;
 if(score>0)bsAdaptive.pressure=clamp(bsAdaptive.pressure+.04*Math.min(2,score),-.25,.30);
 else if(score<0)bsAdaptive.pressure=clamp(bsAdaptive.pressure+.05*Math.max(-2,score),-.25,.30);
 else bsAdaptive.pressure*=.72;
}

const _reset0750=reset;
reset=()=>{_reset0750();resetAdaptiveDirector();applyCharacterStartingWeapon()};
const _start0750=start;
start=()=>{ensureRosterSave();runCharacterKey=saved.selectedCharacter||'byte';runCorbie=!!(saved.corbieUnlocked&&saved.corbieEquipped);_start0750()};
const _resume0750=resume;
resume=()=>{
 let d=null;try{d=JSON.parse(localStorage.byteSwarmRun||'null')}catch(e){}
 runCharacterKey=(d&&bsCharacterDefs[d.character])?d.character:(saved.selectedCharacter||'byte');
 runCorbie=d&&typeof d.corbie==='boolean'?d.corbie:!!(saved.corbieUnlocked&&saved.corbieEquipped);
 _resume0750();
 if(scene==='play'&&d&&Number.isFinite(+d.adaptivePressure))bsAdaptive.pressure=clamp(+d.adaptivePressure,-.25,.30);
};
const _checkpoint0750=checkpoint;
checkpoint=()=>{
 _checkpoint0750();
 if(scene!=='play')return;
 try{let d=JSON.parse(localStorage.byteSwarmRun||'{}');d.character=runCharacterKey;d.corbie=!!runCorbie;d.adaptivePressure=bsAdaptive.pressure;localStorage.byteSwarmRun=JSON.stringify(d)}catch(e){}
};
const _hurt0750=hurt;
hurt=(n)=>{let before=player?.hp??0;_hurt0750(n);if(saved.adaptiveAI&&player)bsAdaptive.damageTaken+=Math.max(0,before-player.hp)};
const _gain0750=gain;
gain=(v)=>_gain0750(v*adaptiveXpMult());
const _enemySpeed0750=enemySpeedMultiplier;
enemySpeedMultiplier=()=>_enemySpeed0750()*adaptiveSpeedMult();
const _applyDevEnemy0750=applyDevEnemyTuningFromIndex;
applyDevEnemyTuningFromIndex=(startIndex=0)=>{
 _applyDevEnemy0750(startIndex);
 if(!saved.adaptiveAI)return;
 for(let i=startIndex;i<enemies.length;i++){
  let e=enemies[i];if(!e||e._adaptiveSpawnApplied)continue;e._adaptiveSpawnApplied=true;
  let hm=adaptiveHpMult(e),dm=adaptiveDamageMult();e.hp*=hm;e.max*=hm;e.damage*=dm;
 }
};
const _damage0750=damage;
damage=(e,n,col,heal=false,sourceAsset='')=>{
 let wasAlive=!!(e&&e.hp>0),wasBoss=!!e?.boss,beforeCores=saved.bosses||0,px=e?.x,py=e?.y;
 _damage0750(e,n,col,heal,sourceAsset);
 if((saved.bosses||0)!==beforeCores)save();
 if(saved.adaptiveAI&&wasAlive&&e&&e.hp<=0&&!wasBoss&&!e.elite&&Math.random()<adaptiveFoodChance())loot.push({x:px,y:py,type:'food',life:15});
};
const _update0750=update;
update=(dt)=>{_update0750(dt);adaptiveTick(dt)};
const _drawGame0750=drawGame;
drawGame=()=>{_drawGame0750();drawCorbiePet()};

// Settings: explicit two-control difficulty section.
settingsRows=()=>[
 {label:'SOUND',type:'toggle',value:()=>saved.sound===false?'OFF':'ON',confirm(){saved.sound=saved.sound===false;save();syncAudioVolumes()}},
 {label:'GENERAL SFX VOLUME',type:'rangeSaved',value:()=>`${(saved.soundVolume??3)*10}%`,adjust(d){changeVolume('sound',d)}},
 {label:'CODED SFX VOLUME',type:'rangeSaved',value:()=>`${(saved.codedSfxVolume??25)*10}%`,adjust(d){changeVolume('coded',d)}},
 {label:'MUSIC',type:'toggle',value:()=>saved.music===false?'OFF':'ON',confirm(){saved.music=saved.music===false;save();syncAudioVolumes()}},
 {label:'MUSIC VOLUME',type:'rangeSaved',value:()=>`${(saved.musicVolume??10)*10}%`,adjust(d){changeVolume('music',d)}},
 ...(!bsMobileEffectsDisabled()?[{label:'EFFECTS',type:'toggle',value:()=>bsEffectsEnabled()?'ON':'OFF',confirm(){bsSetEffectsEnabled(!bsEffectsEnabled());save();uiBlip()}}]:[]),
 {label:'SHADOWS',type:'toggle',value:()=>bsShadowsEnabled()?'ON':'OFF',confirm(){bsSetShadowsEnabled(!bsShadowsEnabled());uiBlip()}},
 {label:'MOTION TRAILS',type:'rangeSaved',value:()=>`${(saved.motionTrails??10)*10}%`,adjust(d){saved.motionTrails=Math.max(0,Math.min(10,(saved.motionTrails??10)+d));save()}},
 {label:'ADAPTIVE AI',type:'toggle',value:()=>saved.adaptiveAI?'ON':'OFF',confirm(){saved.adaptiveAI=!saved.adaptiveAI;if(!saved.adaptiveAI)resetAdaptiveDirector();save();uiBlip()}},
 {label:'DIFFICULTY',type:'cycle',value:()=>enemySpeedModes[Math.max(0,Math.min(2,Math.floor(saved.enemySpeedMode??1)))].name,adjust(d){cycleEnemySpeedMode(d)},confirm(){cycleEnemySpeedMode(1)}},
 {label:'FULLSCREEN',type:'action',value:()=> 'TOGGLE',confirm(){enterFullscreen()}},
 {label:'DEV MENU UI',type:'toggle',value:()=>saved.devSettingsVisible?'ON':'OFF',confirm(){saved.devSettingsVisible=!saved.devSettingsVisible;save()}},
 {label:'OPEN DEV MENU',type:'action',value:()=>saved.devSettingsVisible?'OPEN':'HIDDEN',confirm(){if(saved.devSettingsVisible){scene='devsettings';devSettingsSel=0;devSettingsScroll=0;uiBlip()}}}
];
ensureSettingsVisible=()=>{const rows=settingsRows(),vis=7,maxScroll=Math.max(0,rows.length-vis);settingsScroll=clamp(settingsScroll,0,maxScroll);settingsSel=clamp(settingsSel,0,rows.length-1);if(settingsSel<settingsScroll)settingsScroll=settingsSel;if(settingsSel>=settingsScroll+vis)settingsScroll=settingsSel-vis+1};
ensureDevVisible=()=>{const rows=devRows(),vis=7,maxScroll=Math.max(0,rows.length-vis);devSettingsScroll=clamp(devSettingsScroll,0,maxScroll);devSettingsSel=clamp(devSettingsSel,0,rows.length-1);if(devSettingsSel<devSettingsScroll)devSettingsScroll=devSettingsSel;if(devSettingsSel>=devSettingsScroll+vis)devSettingsScroll=devSettingsSel-vis+1};
function drawBigButton(px,py,w,h,label,active=false,col=C.muted){rect(px,py,w,h,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:col;x.lineWidth=1;x.strokeRect(px,py,w,h);text(`${active?'> ':''}${label}`,px+w/2,py+h/2,8,active?C.yellow:C.white,'center')}

drawSettingsDev=()=>{
 ensureSettingsVisible();drawGame();rect(0,0,W,H,'rgba(5,5,14,.88)');panel(18,234);text('SETTINGS',W/2,35,16,C.cyan,'center');
 const rows=settingsRows(),vis=7,rowH=22,top=49;
 for(let slot=0;slot<vis;slot++){
  let i=settingsScroll+slot;if(i>=rows.length)break;let r=rows[i],yy=top+slot*rowH,active=settingsSel===i;
  rect(60,yy,360,20,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:(r.label==='ADAPTIVE AI'||r.label==='DIFFICULTY'?C.orange:C.muted);x.strokeRect(60,yy,360,20);
  text(`${active?'> ':''}${r.label}`,73,yy+10,8,active?C.yellow:C.white);
  let raw=(typeof r.value==='function'?r.value():r.value)??'',val=(r.type==='rangeSaved'||r.type==='cycle')?bsRangeValueText(raw):raw;text(val,406,yy+10,8,C.cyan,'right');
 }
 drawBigButton(54,211,116,26,'▲ UP');drawBigButton(182,211,116,26,'← BACK');drawBigButton(310,211,116,26,'DOWN ▼');
 text(`DIFFICULTY: ADAPTIVE ${saved.adaptiveAI?'ON':'OFF'} · SPEED ${enemySpeedModes[Math.max(0,Math.min(2,Math.floor(saved.enemySpeedMode??1)))].name}`,W/2,246,6,C.orange,'center');
 text(activeInput==='touch'?'WHOLE BOX IS TAP TARGET':'UP/DOWN SELECT · LEFT/RIGHT ADJUST · ENTER ACTION',W/2,259,6,C.muted,'center');
};
drawDevSettings=()=>{
 ensureDevVisible();drawGame();rect(0,0,W,H,'rgba(5,5,14,.9)');panel(18,234);text('DEV SETTINGS',W/2,34,16,C.cyan,'center');text('LIVE TUNING · SAVED LOCALLY',W/2,46,7,C.green,'center');
 const rows=devRows(),vis=7,rowH=22,top=54;
 for(let slot=0;slot<vis;slot++){
  let i=devSettingsScroll+slot;if(i>=rows.length)break;let r=rows[i],yy=top+slot*rowH,active=devSettingsSel===i;
  rect(60,yy,360,20,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(60,yy,360,20);text(`${active?'> ':''}${r.label}`,73,yy+10,8,active?C.yellow:C.white);let val=devDisplayValue(r);if(r.type==='range')val=bsRangeValueText(val);text(val,406,yy+10,8,C.cyan,'right');
 }
 drawBigButton(54,211,116,26,'▲ UP');drawBigButton(182,211,116,26,'← BACK');drawBigButton(310,211,116,26,'DOWN ▼');text(`${devSettingsScroll+1}-${Math.min(devSettingsScroll+vis,rows.length)} / ${rows.length}`,W/2,247,6,C.muted,'center');text('WHOLE ROW = BUTTON · LEFT/RIGHT HALF ADJUSTS',W/2,259,6,C.muted,'center');
};

// Clean larger pause buttons.
drawPause=()=>{
 drawGame();rect(0,0,W,H,'rgba(5,5,14,.82)');panel(20,236);text('PAUSED',W/2,37,16,C.cyan,'center');
 text('WEAPONS',54,55,8,C.yellow);let ws=Object.values(weapons).filter(w=>w.level);ws.slice(0,6).forEach((w,i)=>{let yy=68+i*14;w.evolved?drawEvolutionIcon(w.key,53,yy,12):drawWeaponIcon(w.key,53,yy,12);text(w.evolved?evo[w.key][1]:w.name,64,yy,6,C.white);text(w.evolved?'●':dots(w.level,8),176,yy,6,w.evolved?C.yellow:w.col)});
 text('ITEMS',292,55,8,C.green);let its=Object.values(items).filter(i=>i.level);its.slice(0,6).forEach((it,i)=>{let yy=68+i*14;drawItemIcon(it.key,290,yy,12);text(it.name,301,yy,6,C.white);text(dots(it.level,5),402,yy,6,it.col)});
 const labels=['RESUME','EVOLUTIONS','SETTINGS','EXIT TO MENU'];for(let i=0;i<4;i++)drawBigButton(100,159+i*25,280,22,labels[i],pauseMenuSel===i,i===3?C.orange:C.muted);
};

// Title now has real full-size buttons, including character/pet roster and save data.
function titleMenuItems(){let a=[['START NEW RUN','start']];if(hasCheckpoint)a.push(['RESUME CHECKPOINT','resume']);a.push([`CHARACTERS / PETS · ${selectedCharacterDef().name}`,'characters'],['META POWERUPS','meta'],['SAVE DATA','save'],['ACHIEVEMENTS','achievements','small']);return a}
function bsDrawSafeTitlePcg(){
 const si=((stage%20)+20)%20,cfg=bsPcgCfg(si),oldCamX=camX,oldCamY=camY,oldTime=time,oldPlayer=player,t=performance.now()/1000;
 let state=null,canvasSaved=false;
 try{
  // The title has no live player yet. Give player-reactive PCG (eyestalks) a harmless
  // temporary focus point so the background can reuse the real level renderer safely.
  time=t;
  camX=si*137+t*7+Math.sin(t*.11+si)*92;
  camY=si*83+Math.cos(t*.083+si*.7)*64;
  player={x:camX+W*.48,y:camY+H*.58,r:oldPlayer?.r||7};
  state=bsWeatherStateAt(t);
  x.save();canvasSaved=true;x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;
  rect(0,0,W,H,C.night);
  bsDrawPcgFloor(si);bsDrawPcgDistricts(si);bsDrawPcgFloorDetails(si);bsWeatherGroundShadow(state);
  bsDrawPcgTraffic(si);bsDrawPcgLifeField();bsDrawPcgProps();bsDrawPcgMegaProps(si);
  // Keep weather subtle on the menu; the moving PCG is the star and the buttons stay readable.
  if(state.sunWarm>0){x.globalAlpha=Math.min(.08,state.sunWarm);x.fillStyle='#ffd48a';x.fillRect(0,0,W,H)}
  if(state.cloudShade>0){x.globalAlpha=Math.min(.09,state.cloudShade*.65);x.fillStyle='#0d1528';x.fillRect(0,0,W,H)}
  if(state.tint){x.globalAlpha=Math.min(.12,state.overlayAlpha*.55);x.fillStyle=state.tint;x.fillRect(0,0,W,H)}
  x.restore();canvasSaved=false;
  if(bsWeatherEffectsEnabled212()){bsDrawSunGodRays(t,state);
  if(state.weather==='rain'){bsDrawRainLayer(t,30,118,4,.08,9);bsDrawRainLayer(t,44,205,7,.14,11)}
  else if(state.weather==='snow'){x.save();x.globalAlpha=.32;x.fillStyle='#f7fbff';for(let i=0,n=bsPerfCount(34,16);i<n;i++){let px=((i*37+t*(8+(i%3)))%(W+24))-12,py=((i*61+t*(18+(i%4)))%(H+24))-12,r=(i%3===0)?2:1;x.fillRect(Math.floor(px),Math.floor(py),r,r)}x.restore()}
  else if(state.weather==='fog'){x.save();x.globalAlpha=.045;x.fillStyle='#d9edf2';x.fillRect(0,0,W,H);x.restore()}
  }
  // Moving scanline + vignette make the start screen feel like a live terminal, not a screenshot.
  x.save();x.globalCompositeOperation='screen';x.globalAlpha=.10;x.fillStyle=cfg.accents[0];x.fillRect(0,Math.floor((t*18)%H),W,1);x.restore();
  let vg=x.createRadialGradient(W/2,H/2,70,W/2,H/2,285);vg.addColorStop(0,'rgba(2,5,14,.08)');vg.addColorStop(1,'rgba(2,5,14,.64)');x.fillStyle=vg;x.fillRect(0,0,W,H);
 }catch(err){
  bsRuntime.fatal('title-pcg',err);
 }finally{
  if(canvasSaved)x.restore();
  camX=oldCamX;camY=oldCamY;time=oldTime;player=oldPlayer;
  x.globalAlpha=1;x.globalCompositeOperation='source-over';x.setTransform(1,0,0,1,0,0);
 }
 return {cfg,state};
}
function bsDrawMenuPcgBackdrop(dim=.22){
 bsDrawSafeTitlePcg();
 if(dim>0)rect(0,0,W,H,`rgba(2,4,12,${dim})`);
}
function drawTitle0750(){
 const controller=activeInput==='controller',stageName=stage===0?'CEO OVERLORD':stage===1?'POOP SAGE':bossDefs[stage-2][0],items=titleMenuItems(),titleBg=bsDrawSafeTitlePcg(),cfg=titleBg.cfg;
 // Semi-transparent terminal glass: animated world remains visible, buttons remain the authority.
 rect(34,10,412,248,'rgba(5,8,20,.34)');x.strokeStyle='rgba(105,215,255,.38)';x.strokeRect(34,10,412,248);
 rect(44,16,392,46,'rgba(8,12,28,.74)');x.strokeStyle='rgba(167,255,255,.30)';x.strokeRect(44,16,392,46);
 rect(50,67,380,42,'rgba(8,12,28,.76)');x.strokeStyle='rgba(105,215,255,.24)';x.strokeRect(50,67,380,42);
 rect(58,112,364,136,'rgba(7,10,24,.62)');x.strokeStyle='rgba(136,149,184,.18)';x.strokeRect(58,112,364,136);
 drawCharacterPortrait(saved.selectedCharacter||'byte',70,39,27,1);
 if(saved.corbieUnlocked)drawCorbieIcon(382,39,saved.corbieEquipped?.92:.72,performance.now()/1000);
 x.save();x.shadowColor=C.cyan;x.shadowBlur=7;text('BYTE',W/2,28,24,C.cyan,'center');x.shadowColor=C.pink;text('SWARM',W/2,54,24,C.pink,'center');x.restore();
 text(cfg?.name||'BYTE GRID',W/2,64,6,C.cyan,'center');
 drawBigButton(56,72,368,28,`‹  STAGE ${stage+1}/${saved.stageUnlock}: ${stageName}  ›`,selected===0,C.blue);text('SELECT STAGE WITH LEFT / RIGHT',W/2,107,6,C.muted,'center');
 let top=116,rowH=25;for(let i=0;i<items.length;i++)if(items[i][2]!=='small')drawBigButton(64,top+i*rowH,352,22,items[i][0],selected===i,items[i][1]==='characters'?C.cyan:items[i][1]==='save'?C.green:C.muted);
 text(`COINS ${saved.coins}   ·   BOSS CORES ${saved.bosses}   ·   ${saved.corbieEquipped&&saved.corbieUnlocked?'CORBIE EQUIPPED':'NO PET'}`,W/2,245,7,C.green,'center');text(`v${GAME_VERSION}`,8,262,6,C.muted);text(controller?'A/LB SELECT · B/LT BACK':'ENTER SELECT · P BACK',W-8,262,6,C.muted,'right');
 if(titleSaveOpen){let l=titleSaveLayout();rect(0,0,W,H,'rgba(3,5,12,.28)');rect(l.panelX,l.panelY,l.panelW,l.panelH,'rgba(5,5,14,.90)');bsRequire(typeof bsFillHiResRect==='function','High-resolution UI rectangle renderer is missing','ui');bsFillHiResRect(0,0,W,H,'rgba(3,5,12,.28)');bsFillHiResRect(l.panelX,l.panelY,l.panelW,l.panelH,'rgba(5,5,14,.90)');x.strokeStyle=C.cyan;x.strokeRect(l.panelX,l.panelY,l.panelW,l.panelH);text('SAVE DATA',W/2,l.titleY,13,C.cyan,'center');for(let i=0;i<titleSaveActions.length;i++)drawBigButton(l.rowX,l.rowY+i*l.rowH,l.rowW,l.buttonH,titleSaveActions[i][0],titleSaveSelected===i,titleSaveActions[i][1]==='resetSave'?C.orange:C.muted);drawBigButton(l.closeX,l.closeY,l.closeW,l.closeH,'← CLOSE',false,C.muted)}
}
function titleSaveLayout(){
 // Render and pointer hit testing share these bounds. Grow upward before making
 // the action rows smaller, keeping the close button inside the 480 x 270 view.
 const count=Math.max(1,titleSaveActions.length),rowH=Math.min(31,Math.floor((H-82)/count)),buttonH=Math.min(26,rowH-5),panelH=62+count*rowH,panelY=Math.max(10,Math.min(42,H-10-panelH)),rowY=panelY+32,closeY=rowY+count*rowH+2;
 return{panelX:74,panelY,panelW:332,panelH,titleY:panelY+16,rowX:102,rowY,rowH,rowW:276,buttonH,closeX:170,closeY,closeW:140,closeH:24}
}
function titleSaveExecuteAction(key){
 if(key==='exportSave')return exportSave();
 if(key==='importSave')return importSave();
 if(key==='resetSave'){
  if(performance.now()<resetSaveArmedUntil){resetAllSave();resetSaveArmedUntil=0;titleSaveOpen=false}
  else{resetSaveArmedUntil=performance.now()+3000;beep(150,.08,'square',.08)}
  return
 }
 const handler=window.ByteSwarmSaveActionHandlers?.[key];
 if(typeof handler==='function')return handler()
}
function titleAction(){
 let items=titleMenuItems(),action=items[selected]?.[1];if(action==='start')start();else if(action==='resume')resume();else if(action==='characters'){scene='characters';characterMenuSel=0;characterNotice='';uiBlip()}else if(action==='meta'){scene='meta';selected=0;metaScroll=0;uiBlip()}else if(action==='save'){titleSaveOpen=true;titleSaveSelected=0;uiBlip()}else if(action==='achievements'){scene='achievements';achievementSel=0;achievementScroll=0;uiBlip()}
}

function unlockOrSelectCharacter(key){
 if(saved.charactersUnlocked[key]){saved.selectedCharacter=key;save();characterNotice=`${bsCharacterDefs[key].name} SELECTED`;uiBlip();return}
 if((saved.bosses||0)>=CHARACTER_COST){saved.bosses-=CHARACTER_COST;saved.charactersUnlocked[key]=true;saved.selectedCharacter=key;save();characterNotice=`UNLOCKED ${bsCharacterDefs[key].name}`;beep(1046,.12,'triangle',.09)}else{characterNotice='NEED 5 BOSS CORES';beep(130,.08,'square',.07)}
}
function toggleCorbie(){
 if(!saved.corbieUnlocked){if((saved.bosses||0)>=PET_COST){saved.bosses-=PET_COST;saved.corbieUnlocked=true;saved.corbieEquipped=true;save();characterNotice='CORBIE UNLOCKED + EQUIPPED';beep(1240,.14,'triangle',.1)}else{characterNotice='NEED 5 BOSS CORES';beep(130,.08,'square',.07)};return}
 saved.corbieEquipped=!saved.corbieEquipped;save();characterNotice=saved.corbieEquipped?'CORBIE EQUIPPED':'CORBIE RESTING';uiBlip();
}
function drawCharacterMenu(){
 rect(0,0,W,H,C.night);for(let i=0;i<W;i+=16)for(let j=0;j<H;j+=16)rect(i,j,1,1,C.grid);panel(14,242);text('CHARACTERS + PETS',W/2,30,15,C.cyan,'center');text(`BOSS CORES: ${saved.bosses} · UNLOCK COST: 5`,W/2,45,7,C.green,'center');
 let top=55,rowH=28;for(let i=0;i<bsCharacterOrder.length;i++){let key=bsCharacterOrder[i],d=bsCharacterDefs[key],unlocked=!!saved.charactersUnlocked[key],active=characterMenuSel===i,chosen=saved.selectedCharacter===key;rect(56,top+i*rowH,368,25,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:(chosen?C.cyan:C.muted);x.strokeRect(56,top+i*rowH,368,25);drawCharacterPortrait(key,75,top+i*rowH+12,21,unlocked?1:.35);text(`${active?'> ':''}${d.name}`,92,top+i*rowH+8,8,active?C.yellow:C.white);text(`START: ${weapons[d.weapon]?.name||d.weapon}`,92,top+i*rowH+18,6,C.muted);text(chosen?'SELECTED':unlocked?'UNLOCKED':'5 CORES',410,top+i*rowH+12,7,chosen?C.cyan:unlocked?C.green:C.orange,'right')}
 let petY=top+bsCharacterOrder.length*rowH,petActive=characterMenuSel===bsCharacterOrder.length;rect(56,petY,368,25,petActive?C.grid:C.ink);x.strokeStyle=petActive?C.yellow:(saved.corbieEquipped?C.cyan:C.muted);x.strokeRect(56,petY,368,25);drawCorbieIcon(75,petY+12,.72,performance.now()/1000);text(`${petActive?'> ':''}CORBIE`,92,petY+8,8,petActive?C.yellow:C.white);text('GLOW-BREATHING CAT ORB PET',92,petY+18,6,C.muted);text(saved.corbieEquipped?'EQUIPPED':saved.corbieUnlocked?'UNLOCKED':'5 CORES',410,petY+12,7,saved.corbieEquipped?C.cyan:saved.corbieUnlocked?C.green:C.orange,'right');
 drawBigButton(132,232,216,28,'← BACK TO TITLE',false,C.muted);if(characterNotice)text(characterNotice,W/2,221,7,characterNotice.includes('NEED')?C.red:C.green,'center');
}
function characterMenuAction(){if(characterMenuSel<bsCharacterOrder.length)unlockOrSelectCharacter(bsCharacterOrder[characterMenuSel]);else toggleCorbie()}

// Bigger footer controls for meta/evolution screens.
// Rebuild these screens cleanly instead of stacking multiple historical button passes.
drawMeta=()=>{
 bsDrawMenuPcgBackdrop(.24);text('META POWERUPS',W/2,34,15,C.cyan,'center');
 text(`COINS: ${saved.coins}  |  ALL POWER TREES CAP AT LV 20`,W/2,50,7,C.green,'center');
 const entries=metaEntries(),visible=6,rowH=29,top=60;ensureMetaVisible();
 for(let slot=0;slot<visible;slot++){
  const i=metaScroll+slot;if(i>=entries.length)break;
  const e=entries[i],yy=top+slot*rowH,active=i===selected;
  rect(65,yy,350,25,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(65,yy,350,25);
  if(e.type==='upgrade'){
   const u=e.data,cost=metaCost(u[1]),lv=saved[u[1]],cap=u[1]==='rerolls'?5:20,can=saved.coins>=cost&&lv<cap;
   text(`${active?'> ':''}${u[0]}  LV ${lv}/${cap}`,76,yy+9,8,active?C.yellow:C.white);
   text(lv>=cap?'MAXED':`COST ${cost}`,76,yy+18,7,can?C.green:C.red);
  }else{
   const [label,key]=e.data;let shown=label;
   if(key==='resetSave'&&performance.now()<resetSaveArmedUntil)shown='PRESS AGAIN TO RESET';
   text(`${active?'> ':''}${shown}`,76,yy+13,8,key==='resetSave'?C.orange:C.cyan);
  }
 }
 drawBigButton(54,232,116,28,'▲ UP');drawBigButton(182,232,116,28,'← BACK');drawBigButton(310,232,116,28,'DOWN ▼');
};

drawEvolutionReference=()=>{
 bsDrawMenuPcgBackdrop(.24);
 text('EVOLUTIONS',W/2,29,16,C.cyan,'center');
 const groups=Object.keys(items).map(ik=>({item:ik,weapons:Object.keys(evo).filter(wk=>evo[wk][0]===ik)})).filter(g=>g.weapons.length);
 const visibleRows=4,rowH=48,startY=48,totalRows=groups.length,maxScroll=Math.max(0,totalRows-visibleRows);
 evoScrollRow=Math.max(0,Math.min(maxScroll,evoScrollRow));
 for(let vr=0;vr<visibleRows;vr++){
  let gi=evoScrollRow+vr;if(gi>=groups.length)continue;
  let g=groups[gi],y=startY+vr*rowH,w1=g.weapons[0],w2=g.weapons[1];
  rect(34,y,412,40,C.ink);x.strokeStyle=C.muted;x.strokeRect(34,y,412,40);drawItemIcon(g.item,57,y+20,18);
  const known1=!!saved.evoDiscovered?.[`${w1}:${g.item}`];
  if(known1){drawWeaponIcon(w1,118,y+20,16);text('+',142,y+20,8,C.white,'center');drawItemIcon(g.item,164,y+20,16);text('=',186,y+20,8,C.white,'center');drawEvolutionIcon(w1,210,y+20,16)}
  else{text('?',118,y+20,12,C.muted,'center');text('+',142,y+20,8,C.muted,'center');text('?',164,y+20,12,C.muted,'center');text('=',186,y+20,8,C.muted,'center');text('?',210,y+20,12,C.muted,'center')}
  text('OR',246,y+20,7,C.cyan,'center');
  if(w2){
   const known2=!!saved.evoDiscovered?.[`${w2}:${g.item}`];
   if(known2){drawWeaponIcon(w2,286,y+20,16);text('+',310,y+20,8,C.white,'center');drawItemIcon(g.item,332,y+20,16);text('=',354,y+20,8,C.white,'center');drawEvolutionIcon(w2,378,y+20,16)}
   else{text('?',286,y+20,12,C.muted,'center');text('+',310,y+20,8,C.muted,'center');text('?',332,y+20,12,C.muted,'center');text('=',354,y+20,8,C.muted,'center');text('?',378,y+20,12,C.muted,'center')}
  }else text('—',332,y+20,10,C.muted,'center');
 }
 drawBigButton(54,232,116,28,'▲ UP');drawBigButton(182,232,116,28,'← BACK');drawBigButton(310,232,116,28,'DOWN ▼');
};

// End-screen labels are owned by drawRunSummary exactly once. Touch targets match those buttons.

// Final scene routing/input for title + roster.
const _draw0750=draw;
draw=()=>{if(scene==='title')drawTitle0750();else if(scene==='characters')drawCharacterMenu();else if(scene==='pause')drawPause();else if(scene==='settings')drawSettingsDev();else if(scene==='devsettings')drawDevSettings();else _draw0750()};

// Mouse/pen and touch routing for the roster scene.

// ============================================================================
// MERGED FROM: src/modules/18-corbie-utility-clicktap.js
// ============================================================================
// Byte Swarm modular extraction: original lines 2873-2937.
// Corbie utility behavior and shared click/tap routing.

// === v0.7.61 CORBIE UTILITY + SHARED CLICK/TAP PASS ===
// Corbie remains a non-DPS pet: small local XP hoover + two-hit breakable bonks.
function corbieWorldPosition(){
 if(!runCorbie||!player)return null;
 let a=(time||0)*1.05;
 return {x:player.x+Math.cos(a)*28,y:player.y-13+Math.sin(a*1.4)*8};
}

function corbieBreakLootCrate(l){
 l.type='coin';l.life=12;l.coinValue=25;l.hp=0;
 beep(520,.08,'square',.09);
 if(Math.random()<.12){l.type='food';l.life=15;delete l.coinValue}
}

function corbieBreakInteractable(o){
 let powerupChance=.05+(saved.luck||0)*.0015,coinChance=.01,roll=Math.random();
 if(roll<powerupChance){
  specialDrops.push({x:o.x,y:o.y,kind:bsPickPowerup(),life:18});
 }else if(roll<powerupChance+coinChance){
  let stageCoins=25+stage*5;
  loot.push({x:o.x,y:o.y,type:'coin',life:12,coinValue:stageCoins});
 }
 fxState.shock=Math.max(fxState.shock,.28);
 o.hp=0;
}

function corbieUtilityTick(dt){
 if(scene!=='play'||!runCorbie||!player)return;
 let p=corbieWorldPosition();if(!p)return;

 // Small pet-centered gem hoover. Spatial query keeps this local even with huge gem fields.
 const radius=36,pull=6.25,r2=radius*radius;let petXp=0;
 for(const g of bsGemCandidatesNear(p.x,p.y,radius+12)){
  if(g.taken)continue;
  let dx=p.x-g.x,dy=p.y-g.y,d2=dx*dx+dy*dy;
  if(d2<r2){g.x+=dx*dt*pull;g.y+=dy*dt*pull}
  if(d2<81){g.taken=true;petXp+=g.v}
 }
 if(petXp>0){bsCompactGems();gain(petXp);bsRebuildGemSpatialHash()}

 // Old loot crates and newer interactables both use exactly two hit points.
 for(const l of loot){
  if(l.type!=='crate'||l.eliteStash)continue;
  if(!l._twoHitBreakable){l.hp=Math.min(Number.isFinite(+l.hp)?+l.hp:2,2);l._twoHitBreakable=true}
  l._corbieHitT=Math.max(0,(l._corbieHitT||0)-dt);
  if(l._corbieHitT<=0&&Math.hypot(l.x-p.x,l.y-p.y)<17){
   l.hp--;l.hit=.12;l._corbieHitT=.32;
   if(l.hp<=0)corbieBreakLootCrate(l)
  }
 }
 if(bsPcgElementsEnabled193())for(const o of interactables){
  if(!o._twoHitBreakable){o.hp=Math.min(Number.isFinite(+o.hp)?+o.hp:2,2);o._twoHitBreakable=true}
  o._corbieHitT=Math.max(0,(o._corbieHitT||0)-dt);
  if(o.hp>0&&o._corbieHitT<=0&&Math.hypot(o.x-p.x,o.y-p.y)<18){
   o.hp--;o._corbieHitT=.32;fxState.shock=Math.max(fxState.shock,.1);
   if(o.hp<=0)corbieBreakInteractable(o)
  }
 }
 if(bsPcgElementsEnabled193())interactables=interactables.filter(o=>o.hp>0);
}

const _update0760=update;
update=(dt)=>{_update0760(dt);corbieUtilityTick(dt)};

// ============================================================================
// MERGED FROM: src/modules/20-ranged-rare-corbie.js
// ============================================================================
// Byte Swarm modular extraction: original lines 2952-3034.
// ranged threats, rare rushes and Corbie distance behavior.

// === v0.7.70 RANGED / RARE RUSH / CORBIE DISTANCE PASS ===
// Corbie now orbits more than twice as far out while keeping the same slow cadence and utility radius.
corbieWorldPosition=()=>{
 if(!runCorbie||!player)return null;
 let a=(time||0)*1.05,rx=64,ry=30;
 return {x:player.x+Math.cos(a)*rx,y:player.y-13+Math.sin(a)*ry};
};
drawCorbiePet=()=>{
 if(!runCorbie||scene!=='play'||!player)return;
 let p=corbieWorldPosition();if(!p)return;
 drawCorbieIcon(p.x-camX,p.y-camY,1.05,time||0);
};

// Roughly one in two thousand ordinary melee enemies becomes a double-size rush variant.
// It keeps normal XP/gem output; killing it simply grants an immediate upgrade-selection screen.
const _enemy0770=enemy;
enemy=(forceElite=false)=>{
 let before=enemies.length;
 _enemy0770(forceElite);
 for(let i=before;i<enemies.length;i++){
  let e=enemies[i];
  if(!e||e.boss||e.elite||e.type==='tank'||e.rareBurstVariant)continue;
  if(Math.random()<1/2000){
   e.rareBurstVariant=true;e.r*=2;e._rareBurstCd=rand(1.2,2.8);
  }
 }
};

const _drawArtBug0770=drawArtBug;
drawArtBug=(e)=>{
 if(!e?.rareBurstVariant)return _drawArtBug0770(e);
 x.save();x.translate(e.x,e.y);x.scale(2,2);x.translate(-e.x,-e.y);_drawArtBug0770(e);x.restore();
};
const _enemyVisualBounds0770=enemyVisualBounds;
enemyVisualBounds=(e)=>{
 let b=_enemyVisualBounds0770(e);if(!e?.rareBurstVariant)return b;
 let cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2;
 return {left:cx+(b.left-cx)*2,right:cx+(b.right-cx)*2,top:cy+(b.top-cy)*2,bottom:cy+(b.bottom-cy)*2,ground:e.y+(b.ground-e.y)*2,width:b.width*2,height:b.height*2};
};

const _damage0770=damage;
damage=(e,n,col,heal=false,sourceAsset='')=>{
 let rareAlive=!!(e?.rareBurstVariant&&e.hp>0&&!e._rareRewarded);
 _damage0770(e,n,col,heal,sourceAsset);
 if(rareAlive&&e.hp<=0&&!e._rareRewarded){
  e._rareRewarded=true;
  if(scene==='play'){bossCall('RUSH VARIANT DECOMPILED · BONUS UPGRADE!',1.1,C.yellow);levelUp()}
 }
};

function bsBlockableProjectileBlocked(s,dt){
 if(!s?.blockable||!player)return false;
 let nx=s.x+(s.vx||0)*dt,ny=s.y+(s.vy||0)*dt;
 // BYTE AURA catches these small regular ranged shots at its visible ring.
 if(weapons.aura?.level>0){
  let ar=(35+weapons.aura.level*9)*(player.radius||1);
  if(Math.hypot(nx-player.x,ny-player.y)<=ar+s.r){
   bsPushParticle(nx,ny,rand(-18,18),rand(-18,18),.18,weapons.aura.col);
   return true;
  }
 }
 // Any orbiting / spinny weapon physically intercepts a blockable ranged shot on contact.
 // This keeps the rule systemic: Orbital Disk, Buzzsaw, Shield Drone, Mirror Orb and evolved orbiters all work.
 for(const b of bullets){
  if(b.life<=0||b.type!=='orb')continue;
  let rr=s.r+(b.r||5)+3,dx=nx-b.x,dy=ny-b.y;
  if(dx*dx+dy*dy<=rr*rr){
   b.hit=Math.max(b.hit||0,.12);
   bsPushParticle(nx,ny,rand(-22,22),rand(-22,22),.2,b.col||weapons[b.asset]?.col||C.cyan);
   return true;
  }
 }
 return false;
}

// Pre-filter blockable regular ranged shots before the existing projectile collision pass runs.
const _update0770=update;
update=(dt)=>{
 if(scene==='play'&&enemyShots?.length){let w=0;for(let i=0;i<enemyShots.length;i++){let s=enemyShots[i];if(bsBlockableProjectileBlocked(s,dt))bsPoolRelease('enemyShot',s);else enemyShots[w++]=s}enemyShots.length=w}
 _update0770(dt);
};
