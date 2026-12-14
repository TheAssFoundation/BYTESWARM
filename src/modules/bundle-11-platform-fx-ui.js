'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-11-platform-fx-ui.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/90-unified-sfx.js
// ============================================================================
// One authored SFX backend and one master volume. Music remains on its existing bus.
Object.assign(BS_SFX_PATHS,BS_SFX_CATALOG231);
function bsMigrateSfx231(){if(!saved.sfxUnified231){saved.soundVolume=5;saved.sound=true;saved.sfxUnified231=true}saved.codedSfxVolume=0}
bsMigrateSfx231();const bsSfxLoad231=load;load=(...args)=>{const r=bsSfxLoad231(...args);bsMigrateSfx231();return r};
const bsSfxSync231=syncAudioVolumes;syncAudioVolumes=()=>{bsSfxSync231();if(audio?.synthSfx)audio.synthSfx.gain.value=0;bsStopSynthVoicePool181()};
const bsSfxChange231=changeVolume;changeVolume=(kind,d)=>{if(kind==='music')return bsSfxChange231(kind,d);saved.soundVolume=clamp((saved.soundVolume??5)+d,0,10);saved.sound=true;saved.codedSfxVolume=0;save();syncAudioVolumes();uiBlip()};
function bsSfxRows231(rows){return rows.filter(r=>!['SOUND','SOUND VOLUME','GENERAL SFX VOLUME','CODED SFX VOLUME'].includes(r.label))}
const bsSfxSettings231=settingsRows;settingsRows=()=>[{label:'SFX VOLUME',type:'rangeSaved',value:()=>`${(saved.soundVolume??5)*10}%`,adjust:d=>changeVolume('sound',d)},...bsSfxRows231(bsSfxSettings231())];
const bsSfxDev231=devRows;devRows=()=>bsSfxRows231(bsSfxDev231());
const BS_WEAPON_SFX231={wand:'magic231',axe:'melee231',aura:'pulse231',orb:'orb231',fireball:'flame231',ice:'ice231',spark:'laser231',needle:'needle231',shuriken:'needle231',flame:'flame231',holy:'magic231',bomb:'explosionSmall',fork:'melee231',saw:'melee231',shield:'pulse231',mace:'melee231',comet:'cannon231',slime:'orb231',bone:'melee231',rose:'needle231',void:'orb231',boomer:'melee231',drill:'cannon231',star:'magic231',bubble:'orb231',tooth:'melee231',mushroom:'pulse231',cross:'magic231',cannon:'cannon231',boombox:'pulse231',mirror:'magic231',phoenix:'flame231',rainbow:'laser231',laser:'laser231'};
// Lucipurr's three one-off recordings get 3x gain, still upstream of the SFX master.
bsSfxKeyGain=key=>bsCatSounds230.includes(key)?3:key==='gem231'?.2:key==='uiMove231'?.35:key==='impact231'?.28:key==='reaction231'?.4:Object.values(BS_WEAPON_SFX231).includes(key)?.55:1;
const bsSample231=bsSoundSampleBackend;
bsSoundSampleBackend=(key,mult=1)=>{if(bsSfxVoices187.size>=12&&!/^(ui|playerHit|death|cat)/.test(key))return false;return bsSample231(key,mult)};
const bsSound231=bsSound;
bsSound=(kind='synth',value=300,duration=.05,type='square',volume=.05,category='gameplay',priority=2,gateMs=null)=>{
 if(kind==='sample')return bsSound231(kind,value,duration,type,volume,category,priority,gateMs);
 const key=category==='ui'?'uiMove231':category==='impact'?'impact231':category==='weapon'?'magic231':scene==='play'?(value<200?'reaction231':value>900?'gem231':'generic231'):'uiMove231';
 return bsSound231('sample',key,0,'',.6,category,priority,gateMs);
};
let bsCombatGate231=0;
bsLiveCombatCue=(key,f,d,type,vol,gateMs=100)=>{if(scene!=='play')return false;const stamp=performance.now();if(stamp<bsCombatGate231)return false;bsCombatGate231=stamp+45;const sample=key.startsWith('weapon:')?BS_WEAPON_SFX231[key.slice(7)]||'magic231':key==='impact'?'impact231':'reaction231';return bsSound('sample',sample,0,'',.7,'weapon',2,Math.max(110,gateMs))};
uiBlip=()=>bsSound('sample','uiMove231',0,'',.7,'ui',12,40);
weaponGemBeep=()=>bsSound('sample','gem231',0,'',.65,'gameplay',2,110);
const bsSynthDirect231=bsEmitSynthDirect;
bsEmitSynthDirect=(f,d,type,vol,bus)=>bus?bsSynthDirect231(f,d,type,vol,bus):bsSound('sample','generic231',0,'',.5,'gameplay',2,100);
bsEmitPooledSfx=()=>bsSound('sample','generic231',0,'',.5,'gameplay',2,100);
const bsDashSfx231=bsTryDash128;bsTryDash128=(...args)=>{const before=player?.dashCooldown,r=bsDashSfx231(...args);if(player?.dashCooldown>before)bsPlaySfx('dash231',.6,150);return r};
window.ByteSwarmSfx231={paths:BS_SFX_PATHS,weapons:BS_WEAPON_SFX231,volume:()=>saved.soundVolume/10};

// ============================================================================
// MERGED FROM: src/modules/91-map-fog.js
// ============================================================================
// Exploration is bounded by the finite world; surface and each cave keep separate records.
let bsMapOpen231=false,bsMapZoom231=1,bsExplore231={},bsDiscovered231={},bsRevealTimes231=new Map(),bsMapClock231=0,bsFogLast231=-1,bsNearest231=null,bsNearestAt231=-1;
const bsFogCanvas231=document.createElement('canvas');bsFogCanvas231.width=W;bsFogCanvas231.height=H;const bsFogCtx231=bsFogCanvas231.getContext('2d');

// ==========================================================================
// 0.9.268 REAL EXPLORATION-FOG COMPOSITOR LAYER
// ==========================================================================

const bsFogOverlay268=
 document.createElement('canvas');

bsFogOverlay268.id=
 'bs-fog-layer';

bsFogOverlay268.width=W;
bsFogOverlay268.height=H;

bsFogOverlay268.setAttribute(
 'aria-hidden',
 'true'
);

Object.assign(
 bsFogOverlay268.style,
 {
  position:'fixed',
  left:'0px',
  top:'0px',
  width:'0px',
  height:'0px',
  zIndex:'7',
  pointerEvents:'none',
  imageRendering:'pixelated',
  display:'none',
  background:'transparent',
  transformOrigin:'center center'
 }
);

document.body.appendChild(
 bsFogOverlay268
);

const bsFogOverlayCtx268=
 bsFogOverlay268.getContext(
  '2d',
  {
   alpha:true
  }
 );

bsRequire(
 bsFogOverlayCtx268,
 'Exploration fog overlay context unavailable',
 'fog'
);

bsFogOverlayCtx268.imageSmoothingEnabled=false;


function bsSyncFogOverlay268(){

 if(
  scene!=='play'||
  !c?.isConnected
 ){

  bsFogOverlay268.style.display=
   'none';

  return false
 }


 const r=
  c.getBoundingClientRect();


 if(
  !(r.width>0)||
  !(r.height>0)
 ){

  bsFogOverlay268.style.display=
   'none';

  return false
 }


 bsFogOverlay268.style.display=
  'block';

 bsFogOverlay268.style.left=
  `${r.left}px`;

 bsFogOverlay268.style.top=
  `${r.top}px`;

 bsFogOverlay268.style.width=
  `${r.width}px`;

 bsFogOverlay268.style.height=
  `${r.height}px`;


 return true
}


function bsFogClearGameplayUi268(ctx){

 // HP / XP / left HUD.
 ctx.clearRect(
  0,
  0,
  124,
  45
 );


 // Timer / bugs / coins / status text.
 ctx.clearRect(
  292,
  0,
  188,
  62
 );


 // Boss banners + callouts.
 ctx.clearRect(
  74,
  37,
  332,
  60
 );


 // Bottom center ULT meter.
 ctx.clearRect(
  98,
  242,
  202,
  28
 );


 // Bottom-right ULT / DASH / PAUSE controls.
 ctx.clearRect(
  295,
  222,
  185,
  48
 )
}


function bsDrawFogIndicators268(ctx){

 // ----------------------------------------------------------
 // CHEST
 // ----------------------------------------------------------

 for(const l of loot){

  if(
   l.type!=='crate'||
   !(
    l.x<camX||
    l.x>camX+W||
    l.y<camY||
    l.y>camY+H
   )
  )continue;


  const dx=
   l.x-player.x;

  const dy=
   l.y-player.y;

  const q=
   Math.max(
    Math.abs(dx)/(W/2-12),
    Math.abs(dy)/(H/2-28),
    1
   );

  const px=
   W/2+dx/q;

  const py=
   H/2+dy/q;


  ctx.save();

  ctx.translate(
   px,
   py
  );

  ctx.rotate(
   Math.atan2(
    dy,
    dx
   )
  );

  ctx.strokeStyle=
   C.yellow;

  ctx.lineWidth=3;

  ctx.lineJoin=
   'miter';

  ctx.beginPath();

  ctx.moveTo(
   -5,
   -5
  );

  ctx.lineTo(
   3,
   0
  );

  ctx.lineTo(
   -5,
   5
  );

  ctx.stroke();

  ctx.restore()
 }


 // ----------------------------------------------------------
 // ELITE / BOSS
 // ----------------------------------------------------------

 for(const e of enemies){

  if(
   !(e.elite||e.boss)||
   !(
    e.x<camX||
    e.x>camX+W||
    e.y<camY||
    e.y>camY+H
   )
  )continue;


  if(!dangerIndicatorArtReady)
   continue;


  const dx=
   e.x-player.x;

  const dy=
   e.y-player.y;

  const q=
   Math.max(
    Math.abs(dx)/(W/2-16),
    Math.abs(dy)/(H/2-34),
    1
   );

  const px=
   W/2+dx/q;

  const py=
   H/2+dy/q;


  ctx.drawImage(
   dangerIndicatorArt,
   px-10,
   py-10,
   20,
   20
  )
 }
}

function bsWorldApi231(){return window.ByteSwarmWorld228||null}
function bsCaveState231(){try{return bsWorldApi231()?.cave?.()||null}catch{return null}}
function bsCaveWalkable231(wx,wy){try{return bsWorldApi231()?.walkable?.(wx,wy)??true}catch{return true}}
function bsEntranceSafe231(gx,gy){try{return bsWorldApi231()?.entrance?.(gx,gy)||null}catch{return null}}
function bsCaveRoomsSafe231(){try{return bsWorldApi231()?.rooms?.()||[]}catch{return []}}
function bsRegion231(){const cave=bsCaveState231();return `${stage}:${cave?.key||'surface'}`}
function bsCell231(wx,wy){const gx=clamp(Math.floor(wx/256)+32,0,63),gy=clamp(Math.floor(wy/256)+32,0,63);return gy*64+gx}
function bsVisited231(){const key=bsRegion231();return bsExplore231[key]||(bsExplore231[key]=new Set())}
function bsRecordExplore231(){const seen=bsVisited231(),region=bsRegion231(),current=bsCell231(player.x,player.y);if(!seen.has(current)){seen.add(current);bsRevealTimes231.set(region+':'+current,bsMapClock231)}for(let gx=Math.floor(player.x/256)-1;gx<=Math.floor(player.x/256)+1;gx++)for(let gy=Math.floor(player.y/256)-1;gy<=Math.floor(player.y/256)+1;gy++){const wx=gx*256+128,wy=gy*256+128;if(Math.hypot(wx-player.x,wy-player.y)>260||!bsCaveWalkable231(wx,wy))continue;const id=bsCell231(wx,wy);if(!seen.has(id)){seen.add(id);bsRevealTimes231.set(region+':'+id,bsMapClock231)}}
 if(!bsCaveState231()){const discoveries=bsDiscovered231[stage]||(bsDiscovered231[stage]=new Set());for(let gx=Math.floor(player.x/1100)-1;gx<=Math.floor(player.x/1100)+1;gx++)for(let gy=Math.floor(player.y/1100)-1;gy<=Math.floor(player.y/1100)+1;gy++){const p=bsEntranceSafe231(gx,gy);if(p&&Math.hypot(p.x-player.x,p.y-player.y)<300)discoveries.add(gx+','+gy)}}
}
function bsCaveDepleted234(p){return !!(p&&(bsShrinePurchases232[p.key]||bsPoopTechRank()>=4)&&bsShrineClaims230[p.key])}
function bsFindCave231(){const cave=bsCaveState231();if(cave)return bsCaveDepleted234(cave)?null:cave;if(!bsPcgBackgroundEnabled183())return null;let nearest=null,distance=Infinity;for(let gx=-7;gx<=7;gx++)for(let gy=-7;gy<=7;gy++){const p=bsEntranceSafe231(gx,gy);if(!p||bsCaveDepleted234(p))continue;const d=Math.hypot(player.x-p.x,player.y-p.y);if(d<distance){distance=d;nearest=p}}return nearest}
function bsFogCut231(px,py,r,amount){const g=bsFogCtx231,grad=g.createRadialGradient(px,py,r*.45,px,py,r);grad.addColorStop(0,`rgba(255,255,255,${amount})`);grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(px-r,py-r,r*2,r*2)}
// Fine exploration cells keep the reveal circular instead of exposing whole map tiles.
let bsFogSeen236={};
const bsFogRadius236=()=>Math.min(W,H)*.45;
function bsRecordFog236(){const region=bsRegion231(),seen=bsFogSeen236[region]||(bsFogSeen236[region]={}),r=bsFogRadius236();for(let gx=Math.floor((player.x-r)/8);gx<=Math.floor((player.x+r)/8);gx++)for(let gy=Math.floor((player.y-r)/8);gy<=Math.floor((player.y+r)/8);gy++){if(Math.hypot(gx*8+4-player.x,gy*8+4-player.y)>r)continue;const key=gx+','+gy;if(seen[key]===undefined)seen[key]=bsMapClock231}}
// Rasterize on the world grid, then translate the cached mask with the camera every frame.
// Padding covers camera motion between alpha refreshes without exposing the viewport edge.
let bsFogOrigin247={x:0,y:0,region:null},bsFogRevision247=0;
function bsBuildFog231(){
 const g=bsFogCtx231,ox=Math.floor(camX/8)*8-24,oy=Math.floor(camY/8)*8-24,
 width=Math.ceil(W/8)*8+56,height=Math.ceil(H/8)*8+56;
 if(bsFogCanvas231.width!==width||bsFogCanvas231.height!==height){bsFogCanvas231.width=width;bsFogCanvas231.height=height}
 bsFogOrigin247={x:ox,y:oy,region:bsRegion231()};
 g.globalCompositeOperation='source-over';g.clearRect(0,0,width,height);g.fillStyle='rgb(12,18,30)';g.fillRect(0,0,width,height);
 g.globalCompositeOperation='destination-out';const seen=bsFogSeen236[bsFogOrigin247.region]||{};
 for(let gx=ox/8;gx<(ox+width)/8;gx++)for(let gy=oy/8;gy<(oy+height)/8;gy++){
  const stamp=seen[gx+','+gy];if(stamp===undefined)continue;
  const fade=stamp<0?1:clamp((bsMapClock231-stamp)/.5,0,1);g.fillStyle=`rgba(255,255,255,${fade})`;
  g.fillRect(gx*8-ox,gy*8-oy,8,8);
 }
 g.globalCompositeOperation='source-over';bsFogCanvas231.src='fog:'+ ++bsFogRevision247;bsFogLast231=bsMapClock231;
}
function bsDrawExplorationFog231(){

 if(
  scene!=='play'||
  !player
 ){

  bsFogOverlay268.style.display=
   'none';

  return
 }


 if(
  !bsSyncFogOverlay268()
 )return;


 const g=
  bsFogOverlayCtx268;


 g.setTransform(
  1,0,0,1,0,0
 );

 g.globalCompositeOperation=
  'source-over';

 g.globalAlpha=1;

 g.clearRect(
  0,
  0,
  W,
  H
 );


 // The compositor owns a last-resort visibility record too.
 // This prevents an unrelated update wrapper from producing a fully opaque
 // playfield while the HUD continues rendering above it.
 bsRecordFog236();

 const region=
  bsRegion231();

 const seen=
  bsFogSeen236[region]||
  {};

 const cell=8;

 const gx0=
  Math.floor(
   camX/cell
  )-1;

 const gx1=
  Math.floor(
   (camX+W)/cell
  )+1;

 const gy0=
  Math.floor(
   camY/cell
  )-1;

 const gy1=
  Math.floor(
   (camY+H)/cell
  )+1;


 let darkRuns=0;
 let transitionCells=0;


 for(
  let gy=gy0;
  gy<=gy1;
  gy++
 ){

  let runStart=null;


  const flush=endGx=>{

   if(runStart===null)
    return;


   g.globalAlpha=1;

   g.fillStyle=
    'rgb(12,18,30)';


   g.fillRect(
    Math.floor(
     runStart*cell-
     camX
    ),
    Math.floor(
     gy*cell-
     camY
    ),
    (
     endGx-
     runStart
    )*cell,
    cell
   );


   darkRuns++;

   runStart=null
  };


  for(
   let gx=gx0;
   gx<=gx1;
   gx++
  ){

   const stamp=
    seen[
     gx+','+gy
    ];


   // Never explored.
   if(stamp===undefined){

    if(runStart===null)
     runStart=gx;

    continue
   }


   flush(gx);


   // Historical checkpoint:
   // permanently revealed.
   if(stamp<0)
    continue;


   const reveal=
    clamp(
     (
      bsMapClock231-
      stamp
     )/.5,
     0,
     1
    );


   const alpha=
    1-reveal;


   if(alpha<=.001)
    continue;


   g.globalAlpha=
    alpha;

   g.fillStyle=
    'rgb(12,18,30)';


   g.fillRect(
    Math.floor(
     gx*cell-
     camX
    ),
    Math.floor(
     gy*cell-
     camY
    ),
    cell,
    cell
   );


   transitionCells++
  }


  flush(
   gx1+1
  )
 }


 g.globalAlpha=1;


 // ----------------------------------------------------------
 // 0.9.270 LIVE PLAYER FOG APERTURE
 // ----------------------------------------------------------
 // The exploration grid above still owns persistence and its 0.5 s reveal
 // lerp. This aperture guarantees the player is never hidden by an opaque
 // compositor while those cells are being stamped/faded.
 const fogPlayerX270=player.x-camX;
 const fogPlayerY270=player.y-camY;
 const fogRadius270=bsFogRadius236();

 g.save();
 g.globalCompositeOperation='destination-out';
 const fogGrad270=g.createRadialGradient(
  fogPlayerX270,fogPlayerY270,0,
  fogPlayerX270,fogPlayerY270,fogRadius270
 );
 fogGrad270.addColorStop(0,'rgba(255,255,255,1)');
 fogGrad270.addColorStop(.68,'rgba(255,255,255,1)');
 fogGrad270.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=fogGrad270;
 g.fillRect(
  Math.floor(fogPlayerX270-fogRadius270),
  Math.floor(fogPlayerY270-fogRadius270),
  Math.ceil(fogRadius270*2),
  Math.ceil(fogRadius270*2)
 );
 g.restore();


 // Let fixed gameplay HUD from the actual game canvas
 // show through the true fog compositor layer.
 bsFogClearGameplayUi268(
  g
 );


 // Dynamic edge indicators are UI, so redraw them
 // directly on the compositor/UI side.
 bsDrawFogIndicators268(
  g
 );


 bsFogLast231=
  bsMapClock231;


 const now=
  performance.now();


 if(
  now-
  (
   bsDrawExplorationFog231._diag268||
   0
  )>=1000
 ){

  bsDrawExplorationFog231._diag268=
   now;


  bsRuntime.diagnostics?.sample?.(
   'fog:compositor-draw-call',
   {
    layer:
     'bs-fog-layer',
    zIndex:7,
    renderer:
     'dedicated-2d-overlay',
    region,
    cell,
    darkRuns,
    transitionCells,
    seenCells:
     Object.keys(
      seen
     ).length,
    aperture:{
     x:Math.round(fogPlayerX270),
     y:Math.round(fogPlayerY270),
     radius:Math.round(fogRadius270)
    },
    rect:{
     left:
      bsFogOverlay268.style.left,
     top:
      bsFogOverlay268.style.top,
     width:
      bsFogOverlay268.style.width,
     height:
      bsFogOverlay268.style.height
    }
   }
  )
 }
}

function bsCaveMarker231(){

 if(
  !bsNearest231||
  bsCaveDepleted234(
   bsNearest231
  )||
  scene!=='play'
 )return;


 if(
  !bsSyncFogOverlay268()
 )return;


 const ctx=
  bsFogOverlayCtx268;

 const p=
  bsNearest231;

 const px=
  p.x-camX;

 const py=
  p.y-camY;


 if(
  px>=16&&
  px<=W-16&&
  py>=40&&
  py<=H-20
 )return;


 const dx=
  px-W/2;

 const dy=
  py-H/2;


 const k=
  Math.min(
   (W/2-25)/
   Math.max(
    .001,
    Math.abs(dx)
   ),

   (H/2-52)/
   Math.max(
    .001,
    Math.abs(dy)
   )
  );


 const sx=
  clamp(
   W/2+dx*k,
   24,
   W-24
  );

 const sy=
  clamp(
   H/2+dy*k,
   52,
   H-35
  );


 const exit=
  !!bsCaveState231();

 const img=
  exit
   ?bsCaveExit228
   :bsCaveEntrance228;


 if(!bsImageReady(img))
  return;


 ctx.save();

 ctx.imageSmoothingEnabled=false;


 if(
  typeof bsDrawStairsSprite228===
  'function'
 ){

  if(exit){

   bsDrawStairsSprite228(
    ctx,
    img,
    true,
    sx-10,
    sy-10,
    20,
    20
   );

  }else{

   bsDrawStairsSprite228(
    ctx,
    img,
    false,
    sx-15,
    sy-8,
    30,
    15
   )
  }

 }else{

  ctx.drawImage(
   img,
   sx-10,
   sy-10,
   20,
   20
  )
 }


 ctx.restore()
}
/* 0.9.265: fog is called explicitly by render core. */
bsDrawDashHud128=()=>{};
const bsMapButton231=document.createElement('button');bsMapButton231.id='bs-map-button';bsMapButton231.textContent='MAP · M';bsMapButton231.setAttribute('aria-label','Open map');Object.assign(bsMapButton231.style,{position:'fixed',left:'12px',bottom:'12px',zIndex:9000,padding:'10px 18px',background:'#11192eee',color:'#9cfaff',border:'2px solid #7dcfdb',font:'bold 14px monospace',display:'none',cursor:'pointer'});document.body.appendChild(bsMapButton231);
const bsMapRoot231=document.createElement('div');bsMapRoot231.id='bs-world-map';bsMapRoot231.hidden=true;bsMapRoot231.innerHTML='<section role="dialog" aria-modal="true" aria-label="Exploration map"><h2>EXPLORATION MAP</h2><canvas width="640" height="560"></canvas><p class="legend">YOU · UNDERGROUND STAIRS · DARK = UNEXPLORED</p><div><button data-map="out">− ZOOM</button><button data-map="in">+ ZOOM</button><button data-map="close">CLOSE · M / SELECT</button></div></section>';document.body.appendChild(bsMapRoot231);const bsMapCss231=document.createElement('style');bsMapCss231.textContent='#bs-world-map[hidden]{display:none!important}#bs-world-map{position:fixed;inset:0;display:grid;place-items:center;z-index:99991;background:#050817dc;padding:10px;color:#cefcff;font:14px monospace}#bs-world-map section{width:min(720px,95vw);max-height:95vh;overflow:auto;background:#111a2b;border:2px solid #63c6d3;padding:12px;text-align:center;box-sizing:border-box}#bs-world-map h2{font-size:18px;margin:4px 0 10px}#bs-world-map canvas{width:100%;max-height:67vh;object-fit:contain;background:#111725}#bs-world-map button{background:#203248;color:#fff;border:1px solid #70aebb;padding:12px;margin:4px;cursor:pointer;font:inherit}#bs-world-map p{font-size:12px}';document.head.appendChild(bsMapCss231);
function bsMapToggle231(){if(scene!=='play'||bsShrineMenu230||bsTransition228||bsAssetLoadBusy)return false;bsMapOpen231=!bsMapOpen231;bsMapRoot231.hidden=!bsMapOpen231;for(const key in pressed)pressed[key]=false;if(bsMapOpen231){bsRecordExplore231();bsDrawMap231()}bsPlaySfx(bsMapOpen231?'pause':'uiBack',.7,0);return true}
bsMapButton231.onclick=bsMapToggle231;
bsMapRoot231.addEventListener('click',e=>{const act=e.target.dataset.map;if(act==='close')bsMapToggle231();else if(act){bsMapZoom231=clamp(bsMapZoom231*(act==='in'?2:.5),1,8);bsDrawMap231()}});
function bsDrawMap231(){const canvas=bsMapRoot231.querySelector('canvas'),g=canvas.getContext('2d'),cw=canvas.width,ch=canvas.height,seen=bsVisited231(),cave=bsCaveState231(),span=cave?1200/Math.max(1,bsMapZoom231/2):16384/bsMapZoom231,scale=Math.min(cw,ch)/span,center=cave?{x:cave.x+355,y:cave.y}:bsMapZoom231===1?{x:0,y:0}:player,ox=cw/2-center.x*scale,oy=ch/2-center.y*scale;
 g.fillStyle='#080d19';g.fillRect(0,0,cw,ch);g.imageSmoothingEnabled=false;
 const rect=(wx,wy,w,h,col)=>{g.fillStyle=col;g.fillRect(ox+wx*scale,oy+wy*scale,w*scale,h*scale)};
 if(cave){g.strokeStyle='#718287';g.lineWidth=116*scale;g.lineCap='round';const rooms=bsCaveRoomsSafe231();g.beginPath();rooms.forEach((r,i)=>i?g.lineTo(ox+r.x*scale,oy+r.y*scale):g.moveTo(ox+r.x*scale,oy+r.y*scale));g.stroke();g.fillStyle='#718287';for(const r of rooms){g.beginPath();g.arc(ox+r.x*scale,oy+r.y*scale,r.r*scale,0,Math.PI*2);g.fill()}}
 else for(let gx=-32;gx<32;gx++)for(let gy=-32;gy<32;gy++){const px=ox+gx*256*scale,py=oy+gy*256*scale;if(px>cw||py>ch||px+256*scale<0||py+256*scale<0)continue;const cfg=bsWorldConfig228(),id=cfg.floors[bsBiomeAt228(gx*256,gy*256)][0];g.drawImage(bsTerrain228,id%16*36+2,Math.floor(id/16)*36+2,32,32,px,py,Math.ceil(256*scale),Math.ceil(256*scale))}
 for(let gx=-32;gx<32;gx++)for(let gy=-32;gy<32;gy++)if(!seen.has((gy+32)*64+gx+32))rect(gx*256,gy*256,256,256,'rgb(12,18,30)');
 g.strokeStyle='#95acb8';g.lineWidth=1;g.strokeRect(ox-8000*scale,oy-8000*scale,16000*scale,16000*scale);
 const icon=(p,img)=>{if(bsImageReady(img)){g.fillStyle='#8feeff';g.fillRect(ox+p.x*scale-9,oy+p.y*scale-9,18,18);g.drawImage(img,ox+p.x*scale-8,oy+p.y*scale-8,16,16)}};
 if(cave){icon(cave,bsCaveExit228);const cat=bsLucipurr230();if(seen.has(bsCell231(cat.x,cat.y))&&bsImageReady(bsCaveArt230))g.drawImage(bsCaveArt230,2,2,32,32,ox+cat.x*scale-8,oy+cat.y*scale-10,16,16)}else for(const coords of bsDiscovered231[stage]||[]){const [gx,gy]=coords.split(',').map(Number),p=bsEntranceSafe231(gx,gy);if(p)icon(p,bsCaveEntrance228)}
 g.fillStyle='#fff36a';g.beginPath();g.arc(ox+player.x*scale,oy+player.y*scale,5,0,Math.PI*2);g.fill();g.strokeStyle='#071125';g.stroke();bsMapRoot231.querySelector('h2').textContent=(cave?BS_CAVE_NAMES230[bsCaveTheme230()]:bsWorldConfig228().name)+' · MAP';
}
const bsMapInput231=input;input=()=>{if(scene==='play'&&!bsShrineMenu230&&(pressed.m||(bsMapOpen231&&pressed.p))){bsMapToggle231();return}if(bsMapOpen231){if(pressed.ArrowUp||pressed.w||pressed.ArrowDown||pressed.s){bsMapZoom231=clamp(bsMapZoom231*((pressed.ArrowUp||pressed.w)?2:.5),1,8);bsDrawMap231()}for(const k in pressed)pressed[k]=false;return}return bsMapInput231()};
const bsMapUpdate231=update;update=dt=>{if(bsMapOpen231){if(scene!=='play'){bsMapOpen231=false;bsMapRoot231.hidden=true}else return}const r=bsMapUpdate231(dt);if(scene==='play'&&player){bsMapClock231+=dt;bsRecordExplore231();bsRecordFog236();if(bsMapClock231-bsNearestAt231>.25){bsNearest231=bsFindCave231();bsNearestAt231=bsMapClock231}}return r};
const bsMapDraw231=draw;draw=(...args)=>{const r=bsMapDraw231(...args);bsMapButton231.textContent=activeInput==='controller'?'MAP · SELECT':'MAP · M';bsMapButton231.style.display=scene==='play'&&!bsShrineMenu230&&!bsMapOpen231?'block':'none';return r};
const bsMapReset231=reset;reset=(...args)=>{bsFogSeen236={};bsExplore231={};bsDiscovered231={};bsRevealTimes231.clear();bsMapOpen231=false;bsMapRoot231.hidden=true;bsMapClock231=0;bsFogLast231=-1;bsNearestAt231=-1;bsNearest231=null;return bsMapReset231(...args)};
const bsMapCheckpoint231=checkpoint;checkpoint=(...args)=>{const r=bsMapCheckpoint231(...args);if(scene==='play'&&localStorage.byteSwarmRun){const d=JSON.parse(localStorage.byteSwarmRun);d.fogSeen236=Object.fromEntries(Object.entries(bsFogSeen236).map(([region,cells])=>[region,Object.keys(cells)]));d.exploration231=Object.fromEntries(Object.entries(bsExplore231).map(([k,v])=>[k,[...v]]));d.cavesFound231=Object.fromEntries(Object.entries(bsDiscovered231).map(([k,v])=>[k,[...v]]));localStorage.byteSwarmRun=JSON.stringify(d)}return r};
const bsMapResume231=resume;resume=(...args)=>{let d={};try{d=JSON.parse(localStorage.byteSwarmRun||'{}')}catch{}const done=r=>{bsFogSeen236=Object.fromEntries(Object.entries(d.fogSeen236||{}).map(([region,cells])=>[region,Object.fromEntries((Array.isArray(cells)?cells:[]).filter(k=>typeof k==='string'&&/^-?\d+,-?\d+$/.test(k)).map(k=>[k,-1]))]));bsExplore231=Object.fromEntries(Object.entries(d.exploration231||{}).map(([k,v])=>[k,new Set(Array.isArray(v)?v.filter(n=>Number.isInteger(n)&&n>=0&&n<4096):[])]));bsDiscovered231=Object.fromEntries(Object.entries(d.cavesFound231||{}).map(([k,v])=>[k,new Set(Array.isArray(v)?v.filter(n=>typeof n==='string'&&/^-?\d+,-?\d+$/.test(n)):[])]));if(!d.fogSeen236){for(const [region,ids] of Object.entries(bsExplore231)){const cells=bsFogSeen236[region]||(bsFogSeen236[region]={});for(const id of ids){const gx=(id%64-32)*32,gy=(Math.floor(id/64)-32)*32;for(let a=0;a<32;a++)for(let b=0;b<32;b++)cells[(gx+a)+','+(gy+b)]=-1}}}bsFogLast231=-1;checkpoint();return r};const r=bsMapResume231(...args);return r?.then?r.then(done):done(r)};
window.ByteSwarmMap231={toggle:bsMapToggle231,nearest:bsFindCave231,region:bsRegion231};


// ==========================================================================
// 0.9.271 GPU-IN-FRAME EXPLORATION FOG
// ==========================================================================
// The 0.9.268 DOM canvas proved too fragile on SteamOS/Wayland: when its
// transparent cutout failed to composite, it became an opaque black sheet
// over an otherwise healthy game. Keep the canvas only as an offscreen mask.
// The native WebGL2 scene now composites that mask inside the game frame,
// after all world rendering and before the HUD redraw owned by module 95.

try{
 bsFogOverlay268.style.display='none';
 bsFogOverlay268.remove();
}catch{}

let bsFogUploadRevision271=0;

function bsFogMaskProbe272(g,px,py,radius){
 const alphaAt=(sx,sy)=>{
  const x0=Math.max(0,Math.min(W-1,Math.round(sx)));
  const y0=Math.max(0,Math.min(H-1,Math.round(sy)));
  try{return g.getImageData(x0,y0,1,1).data[3]}catch{return null}
 };
 let opaque=0,clear=0,partial=0,samples=0;
 for(let gy=0;gy<7;gy++)for(let gx=0;gx<12;gx++){
  const a=alphaAt((gx+.5)*W/12,(gy+.5)*H/7);
  if(a===null)continue;
  samples++;
  if(a>=250)opaque++;else if(a<=5)clear++;else partial++;
 }
 return{
  playerCenter:alphaAt(px,py),
  apertureInner:alphaAt(px+radius*.5,py),
  apertureEdge:alphaAt(px+radius*.95,py),
  outsideRight:alphaAt(px+radius*1.25,py),
  corner:alphaAt(2,2),
  grid:{samples,opaque,clear,partial}
 };
}

bsDrawExplorationFog231=function(){
 const fogVisibleScene=scene==='play'||scene==='pause'||scene==='level'||scene==='chest';
 if(!fogVisibleScene||!player)return;

 // Only gameplay advances exploration. Pause/level/stash render the frozen fog state.
 if(scene==='play')bsRecordFog236();

 const g=bsFogOverlayCtx268;
 if(bsFogOverlay268.width!==W)bsFogOverlay268.width=W;
 if(bsFogOverlay268.height!==H)bsFogOverlay268.height=H;

 g.setTransform(1,0,0,1,0,0);
 g.globalCompositeOperation='source-over';
 g.globalAlpha=1;
 g.clearRect(0,0,W,H);

 const region=bsRegion231();
 const seen=bsFogSeen236[region]||{};
 const cell=8;
 const gx0=Math.floor(camX/cell)-1;
 const gx1=Math.floor((camX+W)/cell)+1;
 const gy0=Math.floor(camY/cell)-1;
 const gy1=Math.floor((camY+H)/cell)+1;
 let darkRuns=0,transitionCells=0;

 for(let gy=gy0;gy<=gy1;gy++){
  let runStart=null;
  const flush=endGx=>{
   if(runStart===null)return;
   g.globalAlpha=1;
   g.fillStyle='rgb(12,18,30)';
   g.fillRect(
    Math.floor(runStart*cell-camX),
    Math.floor(gy*cell-camY),
    (endGx-runStart)*cell,
    cell
   );
   darkRuns++;
   runStart=null;
  };

  for(let gx=gx0;gx<=gx1;gx++){
   const stamp=seen[gx+','+gy];
   if(stamp===undefined){
    if(runStart===null)runStart=gx;
    continue;
   }

   flush(gx);
   if(stamp<0)continue;

   const reveal=clamp((bsMapClock231-stamp)/.5,0,1);
   const alpha=1-reveal;
   if(alpha<=.001)continue;

   g.globalAlpha=alpha;
   g.fillStyle='rgb(12,18,30)';
   g.fillRect(
    Math.floor(gx*cell-camX),
    Math.floor(gy*cell-camY),
    cell,
    cell
   );
   transitionCells++;
  }
  flush(gx1+1);
 }

 g.globalAlpha=1;

 // 0.9.274: no viewport-anchored spotlight. The reveal circle is represented
 // entirely by world-space fog cells recorded by bsRecordFog236(). Those cells
 // keep their world coordinates and fade from fog -> clear over 0.5 seconds,
 // so moving the camera/player cannot drag the reveal mask around the viewport.
 const px=player.x-camX;
 const py=player.y-camY;
 const radius=bsFogRadius236();

 // NativeGpu2D only reuploads dynamic canvas sources when its signature
 // changes. A harmless custom src property gives every new fog frame a
 // fresh signature without DOM compositing or readback.
 bsFogOverlay268.src='fog271:'+ ++bsFogUploadRevision271;

 x.save();
 x.setTransform(1,0,0,1,0,0);
 x.globalCompositeOperation='source-over';
 x.globalAlpha=1;
 x.imageSmoothingEnabled=false;
 x.drawImage(bsFogOverlay268,0,0,W,H);
 x.restore();

 // Chest / elite / boss edge markers are gameplay UI and belong above fog.
 bsDrawFogIndicators268(x);

 bsFogLast231=bsMapClock231;
 const now=performance.now();
 if(now-(bsDrawExplorationFog231._worldDiag274||0)>=1000){
  bsDrawExplorationFog231._worldDiag274=now;
  const pgx=Math.floor(player.x/cell),pgy=Math.floor(player.y/cell);
  const pkey=pgx+','+pgy;
  bsRuntime.diagnostics?.sample?.('fog:world-anchor-274',{
   region,playerWorld:{x:Math.round(player.x),y:Math.round(player.y)},
   cameraWorld:{x:Math.round(camX),y:Math.round(camY)},
   playerCell:{gx:pgx,gy:pgy,key:pkey,stamp:seen[pkey]??null},
   revealSeconds:.5,cellSize:cell,viewportSpotlight:false,
   contract:'fog state keyed in world coordinates; camera only converts world cells to screen pixels'
  });
 }
 const now272=now;
 if(now272-(bsDrawExplorationFog231._diag272||0)>=1000){
  bsDrawExplorationFog231._diag272=now272;
  const gpuInfo=bsGpu?.info?.();
  bsRuntime.diagnostics?.sample?.('fog:stack-contract-272',{
   expectedLayerOrder:[
    '1 world draw into native WebGL2 scene FBO',
    '2 exploration fog mask draw into same scene FBO',
    '3 cave marker + gameplay HUD redraw above fog',
    '4 presenter blits scene texture to default framebuffer'
   ],
   renderer:'native-webgl2-in-frame-world-anchored-fog',
   runtimeRenderer:bsRuntime.renderer?{...bsRuntime.renderer}:null,
   scene,stage:stage+1,
   fogCanvas:{
    width:bsFogOverlay268.width,
    height:bsFogOverlay268.height,
    connected:bsFogOverlay268.isConnected,
    display:bsFogOverlay268.style.display||'',
    sourceRevision:bsFogOverlay268.src||''
   },
   renderTarget:{
    contextCanvasMatchesWebgl:!!(x?.canvas&&typeof bsWebglCanvas!=='undefined'&&x.canvas===bsWebglCanvas),
    frameId:gpuInfo?.frameId??null,
    renderScale:gpuInfo?.renderScale??null,
    renderW:gpuInfo?.renderW??null,
    renderH:gpuInfo?.renderH??null,
    logicalW:gpuInfo?.logicalW??null,
    logicalH:gpuInfo?.logicalH??null
   },
   region,cell,darkRuns,transitionCells,
   seenCells:Object.keys(seen).length,
   aperture:{x:Math.round(px),y:Math.round(py),radius:Math.round(radius)},
   maskProbe:bsFogMaskProbe272(g,px,py,radius),
   camera:{x:Math.round(camX),y:Math.round(camY)},
   stack:String(new Error('fog-stack-272').stack||'').split('\n').slice(0,14)
  });
 }
};

// ============================================================================
// MERGED FROM: src/modules/92-responsive-ui.js
// ============================================================================
// One menu renderer. Retired Classic preferences no longer select a second UI.
if('menuStyle242' in saved){delete saved.menuStyle242;save()}
const bsSettingsBase242=settingsRows,bsDevBase242=devRows;
function bsMenuGroup242(label,dev=false){
 if(/SOUND|SFX|MUSIC|AUDIO/.test(label))return 'Audio';
 if(/DIAG|LOG|REPORT|RESET/.test(label))return 'Diagnostics & maintenance';
 if(/STAGE|TEST|UNLOCK|DIFFICULT|TRAP DAMAGE/.test(label))return 'Gameplay & testing';
 if(/DENSITY|GRASS|PROP|SCENERY|FLOOR|BREAKABLE/.test(label))return 'Scenery & density';
 if(/PCG|BIOME|WORLD|CAVE/.test(label))return 'World generation';
 if(/CONTROL|BIND|GAMEPAD|TOUCH/.test(label))return 'Controls';
 if(/DEV MENU/.test(label))return 'Developer tools';
 return 'Display & accessibility';
}
function bsMenuSort242(rows,dev){const order=dev?['Gameplay & testing','World generation','Scenery & density','Display & accessibility','Controls','Audio','Developer tools','Diagnostics & maintenance']:['Gameplay & testing','Controls','Display & accessibility','Audio','World generation','Scenery & density','Developer tools','Diagnostics & maintenance'];return rows.map((r,i)=>({...r,group242:bsMenuGroup242(r.label,dev),order242:i})).sort((a,b)=>order.indexOf(a.group242)-order.indexOf(b.group242)||a.order242-b.order242)}
settingsRows=()=>bsMenuSort242(bsSettingsBase242(),false);
devRows=()=>bsMenuSort242(bsDevBase242(),true);
const bsMenuRoot242=document.createElement('section');bsMenuRoot242.id='bs-menu-242';bsMenuRoot242.hidden=true;bsMenuRoot242.setAttribute('aria-label','Game menu');document.body.appendChild(bsMenuRoot242);
let bsMenuIconPending242=false;
const bsMenuMemory244=new Map();let bsMenuIdentity244='';
function bsRememberMenu244(){if(!bsMenuIdentity244)return;bsMenuMemory244.set(bsMenuIdentity244,{scroll:bsMenuRoot242.querySelector('.bs-menu-body')?.scrollTop||0,focus:bsMenuActions242[bsMenuFocus242]?.dataset.control,index:bsMenuFocus242})}
let bsMenuKey242='',bsMenuActions242=[],bsMenuFocus242=0,bsMenuModelNow242=null;
const bsMenuLegacyInput242=input;
function bsMenuInvoke242(fn){fn();bsMenuKey242='';bsMenuSync242();}
function bsMenuConfirm242(fn){return()=>{fn();pressed.Enter=true;bsMenuLegacyInput242()}}
function bsMenuModel242(){
 const action=(label,run,detail='',icon=null)=>({label,run,detail,icon});
 const back=()=>{pressed.p=true;bsMenuLegacyInput242()};
 if(scene==='settings'||scene==='devsettings')return{title:scene==='settings'?'Settings':'Developer console',rows:(scene==='settings'?settingsRows():devRows()).map(r=>({label:r.label,detail:String(devDisplayValue(r)??''),group:r.group242,type:r.type,minus:()=>applyDevRowAdjust(r,-1),plus:()=>applyDevRowAdjust(r,1),run:()=>confirmSettingsRow(r)})),back};
 if(scene==='title'){
 if(titleSaveOpen)return{title:'Save data',rows:titleSaveActions.map(([label,key])=>action(label,()=>titleSaveExecuteAction(key))),back:()=>{titleSaveOpen=false}};
 return{title:'BYTE SWARM',subtitle:`Explore strange worlds. Survive the swarm. · Coins ${saved.coins} · Cores ${saved.bosses}`,rows:[{label:'STAGE',detail:`${stage+1} / ${saved.stageUnlock}`,type:'cycle',minus:()=>{stage=(stage+saved.stageUnlock-1)%saved.stageUnlock},plus:()=>{stage=(stage+1)%saved.stageUnlock}},...(saved.ngPlusUnlocked?[{label:'NEW GAME +',detail:saved.ngPlusEnabled?'ON':'OFF',type:'toggle',run:()=>bsToggleNgPlus()}]:[]),...titleMenuItems().map(([label],i)=>action(label,()=>{selected=i;titleAction()})),action('SETTINGS',()=>{scene='settings';settingsSel=0;bsMenuFromTitle242=true})]};
 }
 if(scene==='pause'){
  const weaponRows=Object.values(weapons).filter(w=>w?.level>0).slice(0,6).map(w=>({
   label:w.evolved?(evo[w.key]?.[1]||w.name):w.name,
   detail:`${w.evolved?'EVO':`TIER ${w.level}/${w.max||8}`} · ${BS_WEAPON_MECHANICS?.[w.key]||w.desc||'Combat program.'}`,
   group:'WEAPONS',icon:[w.evolved?'evolve':'weapon',w.key],run:()=>{},disabled:true,pauseInventory287:true
  }));
  const itemRows=Object.values(items).filter(it=>it?.level>0).slice(0,6).map(it=>({
   label:it.name||it.key,
   detail:`TIER ${it.level}/${it.max||5} · ${it.desc||'Passive upgrade.'}`,
   group:'ITEMS',icon:['item',it.key],run:()=>{},disabled:true,pauseInventory287:true
  }));
  const actionRows=['RESUME','EVOLUTIONS','SETTINGS','EXIT TO MENU'].map((label,i)=>({
   ...action(label,bsMenuConfirm242(()=>{pauseMenuSel=i})),group:'PAUSE',pauseAction287:true
  }));
  return{title:'Paused · Loadout',subtitle:`${weaponRows.length} weapons · ${itemRows.length} items`,rows:[...weaponRows,...itemRows,...actionRows],back}
 }
 if(scene==='characters')return{title:'Characters & cat companions',subtitle:`Boss cores ${saved.bosses}`,rows:[...bsCharacterOrder.map((key,i)=>{const d=bsCharacterDefs[key];return action(d.name,()=>{characterMenuSel=i;characterMenuAction()},`${saved.selectedCharacter===key?'EQUIPPED':saved.charactersUnlocked[key]?'AVAILABLE':'5 CORES'} · ${weapons[d.weapon]?.name||d.weapon}`,['character',key])}),...BS_CAT_PET_ORDER.map((key,i)=>{const d=BS_CAT_PETS[key];return action(d.name,()=>{characterMenuSel=bsCharacterOrder.length+i;characterMenuAction()},`${bsPetStatusLabel(key)} · ${d.description}`,['pet',key])})],back};
 if(scene==='meta')return{title:'Permanent upgrades',subtitle:`Coins ${saved.coins}`,rows:metaEntries().map((e,i)=>action(e.data[0],bsMenuConfirm242(()=>{selected=i}),e.type==='upgrade'?`Level ${saved[e.data[1]]} · Cost ${metaCost(e.data[1])}`:e.data[1]==='resetSave'&&performance.now()<resetSaveArmedUntil?'PRESS AGAIN TO RESET':'')),back};
 if(scene==='level'||scene==='chest')return{title:scene==='level'?'Choose your upgrade':'Elite stash',rows:[...choices.map((u,i)=>({...action(u[2],bsMenuConfirm242(()=>{selected=i}),bsWeaponChoiceDescription(u),[u[0],u[1]]),count:bsChoiceCountText(u),partner:discoveredPartnerText(u[0],u[1]),choice244:true})),{...action(`REROLL · ${rerollsLeft}`,()=>rerollChoices()),disabled:rerollsLeft<=0}]};
 if(scene==='achievements')return{title:'Achievements',subtitle:`${bsAchievementCount()} / ${BS_ACHIEVEMENTS.length}`,rows:BS_ACHIEVEMENTS.map(a=>({label:a.name||a.title||a.id,detail:`${bsAchievementUnlocked(a.id)?'UNLOCKED':'LOCKED'} · ${a.desc||a.description||''}`})),back};
 if(scene==='evolutions')return{title:'Evolutions',rows:Object.entries(evo).map(([key,e])=>({label:saved.evoDiscovered?.[`${key}:${e[0]}`]?e[1]:'Undiscovered evolution',detail:saved.evoDiscovered?.[`${key}:${e[0]}`]?`${weapons[key]?.name} + ${items[e[0]]?.name}`:'Explore more weapon and item combinations.'})),back};
 if(scene==='keybinds')return{title:'Keyboard bindings',subtitle:bsKeybindCapture168?'Press a key · Escape cancels':'Choose an action to assign a key',rows:[...BS_BINDING_KEYS_168.map(k=>action(BS_BINDING_LABELS_168[k],()=>{bsKeybindCapture168=k},bsCodeLabel168(saved.keyBindings[k]))),action('RESET DEFAULT KEYS',()=>bsResetBindings168())],back:()=>bsReleaseBackToSettings168()};
 if(scene==='accessibility')return{title:'Accessibility',rows:[['REDUCED FLASHES',saved.reducedFlashes?'ON':'OFF','toggle'],['SCREEN SHAKE',`${saved.screenShake*10}%`,'rangeSaved'],['SHAPE TELEGRAPHS',saved.highContrastTelegraphs?'ON':'OFF','toggle'],['SMALL TEXT',`${saved.smallTextScale*10}%`,'rangeSaved']].map(([label,detail,type],i)=>({label,detail,type,run:()=>{bsAccessibilitySel168=i;bsAdjustAccessibility168(1)},minus:()=>{bsAccessibilitySel168=i;bsAdjustAccessibility168(-1)},plus:()=>{bsAccessibilitySel168=i;bsAdjustAccessibility168(1)}})),back:()=>bsReleaseBackToSettings168()};
 if(scene==='dead'||scene==='victory')return{title:scene==='dead'?'System failure':'Stage cleared',subtitle:`Stage ${stage+1} · ${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')} · ${kills} kills`,rows:[...(bsLastHit217?[{label:'Killing blow',detail:`${bsLastHit217.sourceName} · ${bsLastHit217.attack}`}]:[]),{label:'Your build',detail:Object.values(weapons).filter(w=>w.level).map(w=>w.evolved?evo[w.key]?.[1]:`${w.name} ${w.level}`).join(' · ')},...(scene==='dead'?[action('TRY AGAIN',bsMenuConfirm242(()=>{bsEndRunSelection128=0}))]:[]),action('TITLE',()=>bsReturnToTitle128())]};
 if(scene==='tips')return{title:'Field guide',rows:BS_TIPS213.map(([label,lines])=>({label,detail:lines.join(' ')})),back:()=>{scene='settings'}};
 if(scene==='controls')return{title:'Controls',rows:bsControlsLines144().map(label=>({label})),back};
 if(scene==='runhistory')return{title:'Run history',rows:(saved.runHistory||[]).map(r=>({label:`Stage ${r.stage??1}`,detail:`${r.result||r.outcome||'Run'} · ${Math.floor(r.time||0)} seconds · ${r.kills||0} kills`})),back};
 return null;
}

const bsPauseCss287=document.createElement('style');
bsPauseCss287.id='bs-pause-grid-287';
bsPauseCss287.textContent=`
#bs-menu-242 .bs-menu-body[data-scene="pause"]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-content:start}
#bs-menu-242 .bs-menu-body[data-scene="pause"]>h2{grid-column:1/-1;margin:5px 0 0}
#bs-menu-242 .bs-menu-body[data-scene="pause"] .bs-menu-row:has(button:disabled){min-width:0;min-height:58px;height:58px;margin:0}
#bs-menu-242 .bs-menu-body[data-scene="pause"] .bs-menu-row:has(button:disabled)>button{width:100%;height:58px;min-height:58px;padding:4px 7px;box-sizing:border-box;display:grid;grid-template-columns:62px minmax(0,1fr);grid-template-rows:20px minmax(0,1fr);column-gap:8px;text-align:left;opacity:1!important;cursor:default}
#bs-menu-242 .bs-menu-body[data-scene="pause"] .bs-menu-row:has(button:disabled) .bs-menu-icon{width:42px;height:42px;grid-column:1;grid-row:1/span 2;align-self:center}
#bs-menu-242 .bs-menu-body[data-scene="pause"] .bs-menu-row:has(button:disabled) small{grid-column:2;margin:3px 0 0;white-space:normal;line-height:1.25;opacity:.78}
#bs-menu-242 .bs-menu-body[data-scene="pause"] .bs-menu-row:not(:has(button:disabled)){grid-column:1/-1;margin:0}
#bs-menu-242 .bs-menu-body[data-scene="pause"] .bs-menu-row:not(:has(button:disabled))>button{width:100%;min-height:40px}
@media(max-width:760px){#bs-menu-242 .bs-menu-body[data-scene="pause"]{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:500px){#bs-menu-242 .bs-menu-body[data-scene="pause"]{grid-template-columns:1fr}}
`;
document.head.appendChild(bsPauseCss287);

let bsMenuFromTitle242=false;
function bsMenuSync242(){
 const intro=bsStudioIntroState();const model=bsAssetLoadBusy||(intro&&intro.phase!=='reveal')?null:bsMenuModel242();bsMenuRoot242.style.opacity=intro?.phase==='reveal'?String(intro.t):'1';bsMenuModelNow242=model;if(!model)bsRememberMenu244();bsMenuRoot242.hidden=!model;document.documentElement.classList.add('bs-updated-ui');
 if(!model){bsMenuIdentity244='';bsMenuKey242='';return}
 const key=scene+JSON.stringify(model,(k,v)=>typeof v==='function'?'action':v);if(key===bsMenuKey242&&!bsMenuIconPending242)return;bsMenuIconPending242=false;
 bsRememberMenu244();bsMenuIdentity244=scene+(scene==='title'&&titleSaveOpen?':save':'');const memory=bsMenuMemory244.get(bsMenuIdentity244)||{scroll:0,index:0};bsMenuKey242=key;bsMenuActions242=[];bsMenuRoot242.replaceChildren();
 const shell=document.createElement('div');shell.className='bs-menu-shell';bsMenuRoot242.appendChild(shell);
 const header=document.createElement('header'),h=document.createElement('h1');h.textContent=model.title;header.appendChild(h);if(scene==='title'&&!titleSaveOpen){const logo=document.createElement('img');logo.src='assets/byte-swarm-mark-242.svg';logo.className='bs-brand-mark';logo.alt='Byte Swarm';header.prepend(logo)}if(model.subtitle){const p=document.createElement('p');p.textContent=model.subtitle;header.appendChild(p)}shell.appendChild(header);
 const body=document.createElement('div');body.className='bs-menu-body';body.dataset.scene=scene;shell.appendChild(body);
 function button(parent,label,run,aria,disabled=false){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;if(aria)b.setAttribute('aria-label',aria);b.dataset.control=aria||label;b.onclick=()=>{bsMenuFocus242=bsMenuActions242.indexOf(b);bsMenuInvoke242(run)};b.onfocus=()=>{bsMenuFocus242=bsMenuActions242.indexOf(b)};parent.appendChild(b);if(!disabled)bsMenuActions242.push(b);return b}
 let group='';for(const r of model.rows){if(r.group&&r.group!==group){group=r.group;const h=document.createElement('h2');h.textContent=group;body.appendChild(h)}const row=document.createElement('div');row.className='bs-menu-row';body.appendChild(row);
 if(['range','rangeSaved','cycle'].includes(r.type)){const label=document.createElement('span');label.textContent=r.label;row.appendChild(label);const controls=document.createElement('div');controls.className='bs-value';row.appendChild(controls);button(controls,'−',r.minus,`Decrease ${r.label}`);const value=document.createElement('output');value.textContent=r.detail;controls.appendChild(value);button(controls,'+',r.plus,`Increase ${r.label}`)}
 else if(r.type==='toggle'){const label=document.createElement('span');label.textContent=r.label;row.appendChild(label);const b=button(row,r.detail,r.run,r.label);b.className='bs-toggle';b.setAttribute('role','switch');b.setAttribute('aria-checked',String(r.detail==='ON'))}
 else if(r.run){const b=button(row,r.label,r.run,null,r.disabled);b.className='bs-action';if(r.choice244)b.classList.add('bs-upgrade-card');if(r.icon)bsMenuIcon242(b,r.icon);if(r.count){const count=document.createElement('small');count.className='bs-choice-count';count.textContent=r.count;b.appendChild(count)}if(r.detail){const small=document.createElement('small');small.textContent=r.detail;b.appendChild(small)}if(r.partner){const partner=document.createElement('small');partner.className='bs-choice-partner';partner.textContent='EVO WITH · '+r.partner;b.appendChild(partner)}}else{const strong=document.createElement('strong');strong.textContent=r.label;row.appendChild(strong);if(r.detail){const p=document.createElement('p');p.textContent=r.detail;row.appendChild(p)}}}
 if(model.back){const footer=document.createElement('footer');shell.appendChild(footer);button(footer,'← BACK',()=>{if(scene==='settings'&&bsMenuFromTitle242){scene='title';bsMenuFromTitle242=false}else model.back()})}
 const remembered=bsMenuActions242.findIndex(b=>b.dataset.control===memory.focus);bsMenuFocus242=remembered>=0?remembered:memory.index;
 if(activeInput==='controller'||activeInput==='keyboard')bsMenuFocusElement242(false);
 bsFitChoices245();body.scrollTop=memory.scroll;
}
function bsMenuFocusElement242(reveal=true){bsMenuFocus242=clamp(bsMenuFocus242,0,Math.max(0,bsMenuActions242.length-1));const b=bsMenuActions242[bsMenuFocus242];b?.focus({preventScroll:true});if(reveal)b?.scrollIntoView({block:'nearest'})}
// Menu scenes never enter the retired canvas-menu draw chain, even while loading
// or fading in. Keep gameplay/event drawing separate from menu presentation.
const bsGameplayDraw243=draw;
function bsMenuBackground243(){
 const inRun=player&&!['title','characters','meta','achievements'].includes(scene)&&!bsMenuFromTitle242;
 if(inRun)drawGame();else bsDrawSafeTitlePcg();
}
function bsMenuAssets243(){
 if(!bsStageTileReady(stage)){
  const si=bsStageIndex(stage);
  if(!bsAssetLoadBusy&&bsTitlePreviewRequested!==si){bsTitlePreviewRequested=si;bsAssetLoadBusy=true;bsLoadAssetBatch(`STAGE ${si+1} PREVIEW`,bsTitleAssetEntries(si)).then(()=>{bsTitlePreviewRequested=-1;bsAssetLoadBusy=false}).catch(err=>bsRuntime.fatal('asset-stream:title-preview',err))}
  return false;
 }
 if(scene==='characters'&&!bsRosterIdleLoad){bsRosterIdleLoad=bsLoadAssetBatch('CHARACTER IDLES',Object.keys(BS_IDLE144_FILES).map(k=>bsEntry(bsIdle144Art[k],BS_IDLE144_FILES[k]))).then(()=>{bsRosterIdleReady=true;bsMenuIconPending242=true});bsRosterIdleLoad.catch(()=>{})}
 return true;
}
draw=(...args)=>{
 if(bsMenuModel242()){
  if(bsMenuAssets243()&&!bsAssetLoadBusy)bsMenuBackground243();
  else rect(0,0,W,H,'#10171b');
  bsDrawStudioIntro();
 }else bsGameplayDraw243(...args);
 bsMenuSync242();
};
input=()=>{if(bsStudioIntroDone&&!bsAssetLoadBusy&&bsMenuModel242()&&!bsCloudOverlay&&!bsKeybindCapture168){bsMenuSync242();if(bsMenuActions242.length<=1&&(pressed.ArrowDown||pressed.s||pressed.ArrowUp||pressed.w)){bsMenuRoot242.querySelector('.bs-menu-body')?.scrollBy(0,(pressed.ArrowDown||pressed.s)?100:-100);for(const k in pressed)pressed[k]=false;return}if(pressed.p||pressed.Escape){bsMenuRoot242.querySelector('footer button')?.click()}else if(pressed.ArrowDown||pressed.s)bsMenuMove245(0,1);else if(pressed.ArrowUp||pressed.w)bsMenuMove245(0,-1);else if(pressed.ArrowRight||pressed.d)bsMenuMove245(1,0);else if(pressed.ArrowLeft||pressed.a)bsMenuMove245(-1,0);else if(pressed.Enter||pressed[' '])bsMenuActions242[bsMenuFocus242]?.click();for(const k in pressed)pressed[k]=false;return}return bsMenuLegacyInput242()};
// Native DOM keyboard activation avoids duplicate game input and supports Tab focus.
window.addEventListener('keydown',e=>{if(bsMenuRoot242.hidden||!bsStudioIntroDone||bsCloudOverlay||bsKeybindCapture168||e.ctrlKey||e.metaKey)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' ','Escape','p','w','a','s','d'].includes(e.key)){activeInput='keyboard';e.preventDefault();e.stopImmediatePropagation();for(const k in pressed)pressed[k]=false;if(e.key==='Enter'||e.key===' '){(bsMenuRoot242.contains(document.activeElement)?document.activeElement:bsMenuActions242[bsMenuFocus242])?.click()}else{pressed[e.key]=true;input()}}},true);
for(const event of ['pointerdown','pointerup','click','wheel'])bsMenuRoot242.addEventListener(event,e=>e.stopPropagation());
// Shared palette only changes UI materials, never enemy/projectile identity colors.

bsUiGlassBox=(px,py,pw,ph,options={})=>{x.save();const cut=Math.min(5,ph/4);x.beginPath();x.moveTo(px+cut,py);x.lineTo(px+pw,py);x.lineTo(px+pw,py+ph-cut);x.lineTo(px+pw-cut,py+ph);x.lineTo(px,py+ph);x.lineTo(px,py+cut);x.closePath();x.fillStyle=options.active?'#293b3d':'rgba(20,29,33,.96)';x.fill();x.strokeStyle=options.active?'#efb85b':'#54706f';x.lineWidth=options.active?2:1;x.stroke();x.restore()};
const bsMenuUpdate242=update;update=(...args)=>{Object.assign(BS_MECHGLASS,{metal0:'#141d21',metal1:'#202d32',metal2:'#34464b',metal3:'#57706f',glass:'rgba(20,29,33,.96)',glassSoft:'rgba(32,45,50,.94)',pink:'#efb85b',cyan:'#79c7bb',gold:'#efb85b'});return bsMenuUpdate242(...args)};

function bsMenuIcon242(parent,[type,key]){
 let img,sx=0,sy=0,sw=512,sh=512;
 if(type==='character'){img=bsIdle144Art[bsIdle144Key(key)];sw=sh=256}
 else if(type==='pet'){img=bsEnsureCatAtlas(key);sw=img.naturalWidth/4;sh=img.naturalHeight/3}
 else if(type==='item'){const extra=BS_ITEM_EXPANSION_SPRITES143[key];if(extra!==undefined){img=bsItemExpansionArt143;sw=img.width/3;sh=img.height;sx=extra*sw}else{img=itemArt;const id=itemSprites[key];sw=img.width/5;sh=img.height/3;sx=id%5*sw;sy=Math.floor(id/5)*sh}}
 else if(type==='weapon'||type==='evolve'){const pos=weaponSprites[key];if(!pos)return;img=weaponArt[pos[0]];sx=pos[1]%3*512;sy=Math.floor(pos[1]/3)*512}
 if(!img?.complete||!img.naturalWidth||!sw){if(img&&!img.complete)img.addEventListener('load',()=>{bsMenuIconPending242=true},{once:true});return}
 const c=document.createElement('canvas');c.width=c.height=80;c.className='bs-menu-icon';c.setAttribute('aria-hidden','true');c.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,80,80);parent.prepend(c)
}
// DOM handles these keys synchronously; do not also queue them for the next frame.
const bsKeyboardMenu242=bsKeyboardEvent199;
bsKeyboardEvent199=(e,down)=>{if(down&&!bsMenuRoot242.hidden&&bsStudioIntroDone&&!bsCloudOverlay&&!bsKeybindCapture168&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' ','Escape','p','w','a','s','d'].includes(e.key)){activeInput='keyboard';wakeAudio();return}return bsKeyboardMenu242(e,down)};

// Navigate toward the actual control rectangle, without wrapping to the opposite edge.
function bsMenuMove245(dx,dy){
 const from=bsMenuActions242[bsMenuFocus242]?.getBoundingClientRect();if(!from)return;
 let best=-1,score=Infinity;const cx=(from.left+from.right)/2,cy=(from.top+from.bottom)/2;
 bsMenuActions242.forEach((button,i)=>{if(i===bsMenuFocus242)return;const r=button.getBoundingClientRect(),x=(r.left+r.right)/2-cx,y=(r.top+r.bottom)/2-cy,forward=x*dx+y*dy;if(forward<=1)return;
 const across=Math.abs(dx?y:x),overlap=dx?Math.min(from.bottom,r.bottom)-Math.max(from.top,r.top):Math.min(from.right,r.right)-Math.max(from.left,r.left);
 const rank=(overlap>0?0:100000)+forward+across*2;if(rank<score){score=rank;best=i}});
 if(best>=0){bsMenuFocus242=best;bsMenuFocusElement242()}
}
function bsFitChoices245(){
 const body=bsMenuRoot242.querySelector('.bs-menu-body');if(!body||!['level','chest'].includes(body.dataset.scene))return;
 const compact=matchMedia('(max-width:650px), (max-height:500px)').matches;
 const rows=[...body.children];for(const row of rows)row.style.zoom='';if(!compact)return;
 // Fit complete descriptions rather than clipping or hiding them on small screens.
 let scale=1;for(let i=0;i<4&&body.scrollHeight>body.clientHeight+1;i++){scale*=Math.max(.5,(body.clientHeight-4)/body.scrollHeight);for(const row of rows)row.style.zoom=String(scale)}
}
window.addEventListener('resize',()=>requestAnimationFrame(bsFitChoices245));

// Destructibles participate only in weapon queries, never enemy AI, kills or XP.
function bsWeaponProps245(){
 if(!bsPcgElementsEnabled193())return [];
 return interactables.filter(o=>{if(!(o.hp>0))return false;o.bsDestructible245=true;o.r=8;return true});
}
function bsWeaponTargets245(){return enemies.concat(bsWeaponProps245())}
function bsWeaponCandidates245(cx,cy,radius=56){return bsEnemyCandidatesNear(cx,cy,radius).concat(bsWeaponProps245().filter(o=>Math.hypot(o.x-cx,o.y-cy)<=radius+o.r))}
const bsDamageEnemy245=damage;
damage=(e,n,...args)=>{
 if(!e?.bsDestructible245)return bsDamageEnemy245(e,n,...args);
 if(!(e.hp>0)||!(n>0))return;
 e.hp--;e.hit=.12;
 if(e.key)bsInteractableHp218.set(e.key,e.hp);
 if(e.hp<=0)corbieBreakInteractable(e);
};
const bsBreakProp245=corbieBreakInteractable;
corbieBreakInteractable=o=>{
 if(o.bsBroken245)return;o.bsBroken245=true;
 if(o.key){bsInteractableDestroyed218.add(o.key);bsInteractableActive218.delete(o.key);bsInteractableHp218.delete(o.key);bsInteractableSpawnDiagnostics.destroyed++}
 return bsBreakProp245(o);
};

// ============================================================================
// MERGED FROM: src/modules/93-mobile-viewport.js
// ============================================================================
// Phone viewports change with rotation, browser chrome and safe-area insets.
// Resize the world projection itself, rather than stretching/cropping a 16:9 image.
let bsMobileViewport246=false,bsViewportDirty246=true,bsPhoneRect246=null;
const bsSafeProbe246=document.createElement('div');
bsSafeProbe246.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
document.body.appendChild(bsSafeProbe246);
const bsFpsMobile246=document.createElement('span');bsFpsMobile246.id='bs-mobile-fps';bsFpsMobile246.hidden=true;document.body.appendChild(bsFpsMobile246);
const bsMobileCss246=document.createElement('style');bsMobileCss246.textContent=`
body.bs-phone-246 #game{position:fixed;max-width:none;max-height:none;aspect-ratio:auto}
body.bs-phone-246 #bs-map-button{min-height:44px;padding:8px 12px!important;border:1px solid #54706f!important;border-radius:10px 3px;background:#202d32ee!important;color:#f0ede2!important;font-size:12px!important}
#bs-mobile-fps{position:fixed;z-index:9001;padding:4px 7px;background:#141d21de;color:#79c7bb;font:12px monospace;pointer-events:none}
#bs-mobile-fps[hidden]{display:none}
body.bs-phone-246 #bs-world-map{box-sizing:border-box;padding:8px;background:#10171bcc;color:#f0ede2}
body.bs-phone-246 #bs-world-map section{width:100%;height:100%;max-height:none;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:6px;padding:10px;overflow:hidden;border:1px solid #54706f;border-radius:16px 4px;background:#202d32ed;box-shadow:none}
body.bs-phone-246 #bs-world-map h2{font-size:16px;color:#efb85b;margin:0}
body.bs-phone-246 #bs-world-map canvas{width:100%;height:100%;min-height:0;max-width:none;max-height:none;aspect-ratio:auto;object-fit:contain}
body.bs-phone-246 #bs-world-map .legend{margin:0;font-size:11px}
body.bs-phone-246 #bs-world-map section>div{display:grid;grid-template-columns:44px 44px minmax(80px,1fr);gap:8px}
body.bs-phone-246 #bs-world-map button{min-width:44px;min-height:44px;margin:0;padding:8px;border:1px solid #54706f;border-radius:10px 3px;background:#304449;font-size:14px}
body.bs-phone-246 #bs-world-map button:focus{outline:3px solid #efb85b;outline-offset:1px}
`;document.head.appendChild(bsMobileCss246);
function bsSyncMobileViewport246(){
 if(!bsViewportDirty246)return;bsViewportDirty246=false;
 const v=window.visualViewport,pw=v?.width||innerWidth,ph=v?.height||innerHeight;
 bsMobileViewport246=touchCapable&&Math.min(pw,ph)<=900;
 document.body.classList.toggle('bs-phone-246',bsMobileViewport246);
 if(!bsMobileViewport246){
  if(bsPhoneRect246){bsPhoneRect246=null;for(const k of ['left','top','width','height'])c.style[k]='';W=480;H=270;bsGpu.setLogicalSize(W,H);bsFogCanvas231.width=W;bsFogCanvas231.height=H;bsFogLast231=-1;bsClearWorldBakes192();bsInvalidateTextLayout();Object.assign(bsMapButton231.style,{left:'12px',top:'auto',bottom:'12px'});for(const k of ['inset','left','top','width','height'])bsMapRoot231.style[k]='';for(const b of bsMapRoot231.querySelectorAll('button'))b.textContent={out:'− ZOOM',in:'+ ZOOM',close:'CLOSE · M / SELECT'}[b.dataset.map]}
  return;
 }
 const safe=getComputedStyle(bsSafeProbe246),top=parseFloat(safe.paddingTop)||0,right=parseFloat(safe.paddingRight)||0,bottom=parseFloat(safe.paddingBottom)||0,left=parseFloat(safe.paddingLeft)||0;
 const r={x:(v?.offsetLeft||0)+left,y:(v?.offsetTop||0)+top,w:Math.max(1,pw-left-right),h:Math.max(1,ph-top-bottom)};bsPhoneRect246=r;
 Object.assign(c.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
 const aspect=r.w/r.h,nw=aspect>=16/9?Math.round(270*aspect):480,nh=aspect>=16/9?270:Math.round(480/aspect);
 if(nw!==W||nh!==H){W=nw;H=nh;bsGpu.setLogicalSize(W,H);bsFogCanvas231.width=W;bsFogCanvas231.height=H;bsFogLast231=-1;bsInteractableViewKey218='';bsClearWorldBakes192();if(player){camX=player.x-W/2;camY=player.y-H/2}}
 bsInvalidateTextLayout();
 Object.assign(bsMapButton231.style,{left:(r.x+8)+'px',top:(r.y+r.h-52)+'px',bottom:'auto'});
 Object.assign(bsFpsMobile246.style,{left:(r.x+8)+'px',top:(r.y+r.h-80)+'px'});
 Object.assign(bsMapRoot231.style,{inset:'auto',left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
 const labels={out:'−',in:'+',close:'← BACK'};for(const b of bsMapRoot231.querySelectorAll('button')){b.textContent=labels[b.dataset.map];b.setAttribute('aria-label',b.dataset.map==='close'?'Close map':b.dataset.map==='in'?'Zoom in':'Zoom out')}
}
const bsRenderScaleDesktop246=bsNativeRenderScale;
bsNativeRenderScale=()=>bsMobileViewport246&&bsPhoneRect246?Math.min(4,Math.max(1,Math.ceil(bsPhoneRect246.w/W*Math.min(3,devicePixelRatio||1)))):bsRenderScaleDesktop246();
const bsFpsDesktop246=bsDrawFpsCounter144;
bsDrawFpsCounter144=()=>{if(!bsMobileViewport246)return bsFpsDesktop246()};
const bsNativeFrame246=bsDrawNativeFrame;
bsDrawNativeFrame=()=>{bsSyncMobileViewport246();const r=bsNativeFrame246();bsFpsMobile246.hidden=!bsMobileViewport246||scene!=='play'||!saved.showFps||bsMapOpen231;if(!bsFpsMobile246.hidden)bsFpsMobile246.textContent=Math.round(1000/Math.max(1,bsPerf.emaMs||16.67))+' FPS';if(bsMobileViewport246)bsMapButton231.textContent='MAP';return r};
for(const target of [window,window.visualViewport].filter(Boolean))for(const event of ['resize','scroll'])target.addEventListener(event,()=>{bsViewportDirty246=true},{passive:true});
document.addEventListener('fullscreenchange',()=>{bsViewportDirty246=true});

function bsHudBox246(kind){if(!bsMobileViewport246||!bsPhoneRect246)return null;const f=W/bsPhoneRect246.w;return{x:W-(kind==='DASH'?124:52)*f,y:H-52*f,w:(kind==='DASH'?64:44)*f,h:44*f}}

// ============================================================================
// MERGED FROM: src/modules/94-pause-loadout.js
// ============================================================================
// v0.9.250 CANVAS PAUSE FALLBACK
// Loaded after responsive/mobile presentation so the pause screen always exposes the
// current run loadout. This layer only changes 480x270 UI geometry; it never changes
// canvas resolution, render scale, gameplay state, or pause input hitboxes.

const BS_PAUSE_LOADOUT249=Object.freeze({
 leftX:28,rightX:250,boxY:42,boxW:202,boxH:104,rowY:57,rowStep:15,
 buttonX:100,buttonY:159,buttonW:280,buttonH:22,buttonStep:25
});

function bsPauseShort249(value,max=18){
 const s=String(value??'');
 return s.length<=max?s:s.slice(0,Math.max(1,max-1))+'…'
}
function bsPauseWeaponName249(w){
 if(w?.evolved&&evo?.[w.key]?.[1])return evo[w.key][1];
 return w?.name||w?.key||'UNKNOWN'
}
function bsPauseStatus249(level,max,evolved=false){
 if(evolved)return 'EVO';
 const lv=Math.max(0,Math.floor(+level||0)),cap=Math.max(lv,Math.floor(+max||0));
 return `${lv}/${cap||'?'}`
}
function bsDrawPauseLoadout249(){
 const l=BS_PAUSE_LOADOUT249;
 drawGame();rect(0,0,W,H,'rgba(2,4,12,.76)');panel(20,236);
 text('PAUSED · LOADOUT',W/2,28,14,C.cyan,'center');

 // Static inventory glass: no animated tracers/gears for the loadout itself.
 bsUiGlassBox(l.leftX,l.boxY,l.boxW,l.boxH,{accent:BS_MECHGLASS.cyan,secondary:BS_MECHGLASS.pink,fill:BS_UI_GLASS_FILL_SOFT,trace:false});
 bsUiGlassBox(l.rightX,l.boxY,l.boxW,l.boxH,{accent:BS_MECHGLASS.pink,secondary:BS_MECHGLASS.cyan,fill:BS_UI_GLASS_FILL_SOFT,trace:false});
 text('WEAPONS',l.leftX+9,l.boxY+10,7,C.yellow);
 text('ITEMS',l.rightX+9,l.boxY+10,7,C.green);

 const ws=Object.values(weapons).filter(w=>w?.level>0).slice(0,6);
 const its=Object.values(items).filter(it=>it?.level>0).slice(0,6);
 if(!ws.length)text('NO WEAPONS',l.leftX+l.boxW/2,l.boxY+54,6,C.muted,'center');
 for(let i=0;i<ws.length;i++){
  const w=ws[i],yy=l.rowY+i*l.rowStep,evolved=!!w.evolved;
  if(evolved)drawEvolutionIcon(w.key,l.leftX+13,yy,12);else drawWeaponIcon(w.key,l.leftX+13,yy,12);
  text(bsPauseShort249(bsPauseWeaponName249(w),19),l.leftX+24,yy,5.5,evolved?C.yellow:C.white);
  text(bsPauseStatus249(w.level,w.max,evolved),l.leftX+l.boxW-8,yy,5.5,evolved?C.yellow:(w.col||C.cyan),'right')
 }
 if(!its.length)text('NO ITEMS',l.rightX+l.boxW/2,l.boxY+54,6,C.muted,'center');
 for(let i=0;i<its.length;i++){
  const it=its[i],yy=l.rowY+i*l.rowStep;
  drawItemIcon(it.key,l.rightX+13,yy,12);
  text(bsPauseShort249(it.name||it.key,19),l.rightX+24,yy,5.5,C.white);
  text(bsPauseStatus249(it.level,it.max,false),l.rightX+l.boxW-8,yy,5.5,it.col||C.green,'right')
 }

 // Match module 03 pauseTouchHit exactly: x=100, y=159+i*25, w=280, h=22.
 const labels=['RESUME','EVOLUTIONS','SETTINGS','EXIT TO MENU'];
 for(let i=0;i<labels.length;i++)drawBigButton(l.buttonX,l.buttonY+i*l.buttonStep,l.buttonW,l.buttonH,labels[i],pauseMenuSel===i,i===3?C.orange:C.muted)
}
drawPause=bsDrawPauseLoadout249;

window.ByteSwarmPauseLoadout249=Object.freeze({
 version:'0.9.250',layout:BS_PAUSE_LOADOUT249,
 snapshot:()=>({
  weapons:Object.values(weapons).filter(w=>w?.level>0).map(w=>({key:w.key,name:bsPauseWeaponName249(w),level:w.level,max:w.max,evolved:!!w.evolved})),
  items:Object.values(items).filter(it=>it?.level>0).map(it=>({key:it.key,name:it.name,level:it.level,max:it.max}))
 })
});

// ============================================================================
// MERGED FROM: src/modules/95-cinematic-ultimate-wind.js
// ============================================================================
// v0.9.254 CINEMATIC DIRECTOR + ULTIMATES + DINK TREES + TREE WIND
//
// Late owner by design:
// - major-event cinematic camera/time effects
// - ultimate charge/cast/HUD
// - Dink tree presentation over deterministic world-tree points
// - bounded tree sway and proximity wind ambience
//
// Existing simulation, PCG placement, collision, weather, save, pause and deploy
// ownership remain authoritative.

// ==========================================================================
// CINEMATIC EVENT DIRECTOR
// ==========================================================================

const BS_CINEMATIC_PRESETS252=Object.freeze({
 eliteKill:{priority:55,duration:.58,zoom:1.22,minScale:.32,shake:1.25},
 bossKill:{priority:100,duration:1.16,zoom:1.36,minScale:.15,shake:3.0},
 playerDeath:{priority:95,duration:1.02,zoom:1.34,minScale:.20,shake:2.6},
 lucipurrBlood:{priority:80,duration:.92,zoom:1.30,minScale:.22,shake:2.1},
 poop:{priority:35,duration:.72,zoom:1.62,minScale:.38,shake:1.85},
 ultimate:{priority:75,duration:.82,zoom:1.30,minScale:.25,shake:2.25}
});

let bsCinematic252=null;
let bsCinematicCooldown252=0;
let bsCinematicSerial252=0;

function bsEase252(a,b,v){
 v=bsClamp((v-a)/(b-a||1),0,1);
 return v*v*(3-2*v)
}

function bsTriggerCinematic252(type,wx,wy,extra={}){
 const base=BS_CINEMATIC_PRESETS252[type];
 if(!base)return false;

 const cfg={...base,...extra};
 const priority=cfg.priority||0;

 if(bsCinematic252&&priority<=bsCinematic252.priority)return false;
 if(!bsCinematic252&&bsCinematicCooldown252>0&&priority<75)return false;

 if(!Number.isFinite(wx))wx=player?.x??camX+W/2;
 if(!Number.isFinite(wy))wy=player?.y??camY+H/2;

 bsCinematic252={
  type,
  x:wx,
  y:wy,
  elapsed:0,
  duration:Math.max(.1,cfg.duration),
  zoom:Math.max(1,cfg.zoom),
  minScale:bsClamp(cfg.minScale,.08,1),
  shake:Math.max(0,cfg.shake),
  priority,
  seed:(++bsCinematicSerial252)*1.61803398875+Math.random()*7
 };

 return true
}

function bsCinematicEnvelope252(){
 const c=bsCinematic252;
 if(!c)return 0;

 const p=bsClamp(c.elapsed/c.duration,0,1);
 const attack=bsEase252(0,.18,p);
 const release=1-bsEase252(.38,1,p);

 return bsClamp(attack*release,0,1)
}

function bsCinematicScale252(){
 const c=bsCinematic252;
 if(!c)return 1;
 const q=bsCinematicEnvelope252();
 return bsClamp(1-(1-c.minScale)*q,.08,1)
}

function bsCinematicTick252(realDt){
 realDt=Math.max(0,Math.min(.08,+realDt||0));
 bsCinematicCooldown252=Math.max(0,bsCinematicCooldown252-realDt);

 if(!bsCinematic252)return;

 bsCinematic252.elapsed+=realDt;

 if(bsCinematic252.elapsed>=bsCinematic252.duration){
  bsCinematic252=null;
  bsCinematicCooldown252=.26
 }
}

function bsCinematicView252(){
 const c=bsCinematic252;
 const q=bsCinematicEnvelope252();
 if(!c||q<=.0001)return null;

 const zoom=1+(c.zoom-1)*q;
 const focusX=bsClamp(c.x-camX,-W,W*2);
 const focusY=bsClamp(c.y-camY,-H,H*2);
 const pan=.82*q;

 const anchorX=W/2+(focusX-W/2)*pan;
 const anchorY=H/2+(focusY-H/2)*pan;

 const t=performance.now()*.001;
 const shakeSetting=Math.max(0,Math.min(10,+saved?.screenShake||0))/10;
 const amp=c.shake*q*shakeSetting;

 // Smooth bounded noise: multiple incommensurate waves, no frame-random jitter.
 const nx=amp*(
  Math.sin(t*19.1+c.seed)*.58+
  Math.sin(t*31.7+c.seed*2.31)*.27+
  Math.sin(t*7.3+c.seed*.71)*.15
 );

 const ny=amp*(
  Math.sin(t*17.3+c.seed*1.41)*.55+
  Math.sin(t*29.9+c.seed*.53)*.30+
  Math.sin(t*6.1+c.seed*3.17)*.15
 );

 return{zoom,anchorX,anchorY,nx,ny,q}
}


function bsApplyCinematicZoom252(){

 const view=
  bsCinematicView252();

 if(!c)return;

 if(!view){

  c.style.transform='';
  c.style.transformOrigin='';
  c.style.willChange='';

  return
 }

 const ox=
  bsClamp(
   view.anchorX/
   Math.max(1,W),
   0,
   1
  )*100;

 const oy=
  bsClamp(
   view.anchorY/
   Math.max(1,H),
   0,
   1
  )*100;

 c.style.willChange='transform';

 c.style.transformOrigin=
  `${ox}% ${oy}%`;

 c.style.transform=
  `translate(${view.nx.toFixed(2)}px,${view.ny.toFixed(2)}px) scale(${view.zoom.toFixed(4)})`
}

// ==========================================================================
// TGA LOADER FOR SELECTED ULTIMATE ART
// ==========================================================================

const BS_ULTIMATE_TGA252=Object.freeze({
 plasma:'assets/particles/plasmaburst.tga',
 inferno:'assets/particles/fireburst.tga',
 frost:'assets/particles/iceblock.tga',
 toxic:'assets/particles/poisonblurb.tga',
 storm:'assets/particles/thunderflash.tga'
});

const bsUltimateArt252=Object.create(null);

function bsTgaDecode252(bytes){
 const d=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);

 if(d.length<18)throw new Error('TGA header truncated');

 const idLength=d[0];
 const colorMapType=d[1];
 const imageType=d[2];
 const width=d[12]|(d[13]<<8);
 const height=d[14]|(d[15]<<8);
 const depth=d[16];
 const descriptor=d[17];

 if(colorMapType!==0)throw new Error('Color-mapped TGA is unsupported');
 if(!(width>0&&height>0))throw new Error('Invalid TGA dimensions');
 if(![2,3,10,11].includes(imageType))throw new Error(`Unsupported TGA type ${imageType}`);

 const trueColor=imageType===2||imageType===10;
 const rle=imageType===10||imageType===11;
 const bytesPerPixel=trueColor?(depth===32?4:depth===24?3:0):(depth===16?2:depth===8?1:0);

 if(!bytesPerPixel)throw new Error(`Unsupported TGA pixel depth ${depth}`);

 let pos=18+idLength;
 const total=width*height;
 const rgba=new Uint8ClampedArray(total*4);
 const topOrigin=!!(descriptor&0x20);
 const rightOrigin=!!(descriptor&0x10);

 function readPixel(){
  if(pos+bytesPerPixel>d.length)throw new Error('TGA pixel data truncated');

  let r,g,b,a=255;

  if(trueColor){
   b=d[pos++];
   g=d[pos++];
   r=d[pos++];
   if(bytesPerPixel===4)a=d[pos++]
  }else{
   const v=d[pos++];
   r=g=b=v;
   if(bytesPerPixel===2)a=d[pos++]
  }

  return[r,g,b,a]
 }

 function writePixel(index,p){
  let xx=index%width;
  let yy=Math.floor(index/width);

  if(!topOrigin)yy=height-1-yy;
  if(rightOrigin)xx=width-1-xx;

  const k=(yy*width+xx)*4;
  rgba[k]=p[0];
  rgba[k+1]=p[1];
  rgba[k+2]=p[2];
  rgba[k+3]=p[3]
 }

 let out=0;

 if(!rle){
  while(out<total)writePixel(out++,readPixel())
 }else{
  while(out<total){
   if(pos>=d.length)throw new Error('TGA RLE stream truncated');

   const packet=d[pos++];
   const count=(packet&0x7f)+1;

   if(packet&0x80){
    const p=readPixel();
    for(let i=0;i<count&&out<total;i++)writePixel(out++,p)
   }else{
    for(let i=0;i<count&&out<total;i++)writePixel(out++,readPixel())
   }
  }
 }

 const canvas=document.createElement('canvas');
 canvas.width=width;
 canvas.height=height;
 const g=canvas.getContext('2d');
 g.putImageData(new ImageData(rgba,width,height),0,0);

 return canvas
}

async function bsLoadUltimateTga252(key,path){
 try{
  const response=await fetch(path);
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  bsUltimateArt252[key]=bsTgaDecode252(await response.arrayBuffer());
  return true
 }catch(error){
  console.warn(`BYTE SWARM optional ultimate art unavailable: ${path}`,error);
  return false
 }
}

for(const [key,path] of Object.entries(BS_ULTIMATE_TGA252)){
 void bsLoadUltimateTga252(key,path)
}

// ==========================================================================
// ULTIMATE SYSTEM
// ==========================================================================

const BS_ULTIMATE_DEFS252=Object.freeze({
 plasma:{name:'PLASMA NOVA',col:'#69d7ff',sfx:'explosion4'},
 inferno:{name:'INFERNO BREAK',col:'#ff7c42',sfx:'flame231'},
 frost:{name:'ABSOLUTE ZERO',col:'#a9eeff',sfx:'ice231'},
 toxic:{name:'TOXIC BLOOM',col:'#a5d94f',sfx:'orb231'},
 storm:{name:'THUNDER JUDGMENT',col:'#fff278',sfx:'laser231'}
});

const BS_ULTIMATE_GROUPS252=Object.freeze([
 {kind:'inferno',keys:['fireball','flame','phoenix','aura']},
 {kind:'frost',keys:['ice','bubble']},
 {kind:'toxic',keys:['void','mushroom','slime']},
 {kind:'storm',keys:['spark','fork','laser','rainbow']}
]);

let bsUltimateCharge252=0;
let bsUltimateFx252=[];
let bsUltimateCasting252=false;
let bsUltimateNotice252=0;

function bsUltimateKind252(){
 let best='plasma',bestScore=0;

 for(const group of BS_ULTIMATE_GROUPS252){
  let score=0;

  for(const key of group.keys){
   const w=weapons[key];
   if(!w)continue;
   score+=Math.max(0,+w.level||0)+(w.evolved?4:0)
  }

  if(score>bestScore){
   bestScore=score;
   best=group.kind
  }
 }

 return best
}

function bsUltimateReady252(){
 return bsUltimateCharge252>=99.999
}

function bsUltimateBlocked252(){
 if(scene!=='play')return true;
 if(typeof bsMapOpen231!=='undefined'&&bsMapOpen231)return true;
 if(typeof bsShrineMenu230!=='undefined'&&bsShrineMenu230)return true;
 if(typeof bsTransition228!=='undefined'&&bsTransition228)return true;
 return false
}

function bsUltimateGain252(amount){
 if(bsUltimateCasting252)return;

 bsUltimateCharge252=bsClamp(
  bsUltimateCharge252+
  Math.max(0,+amount||0)*2,
  0,
  100
 )
}

function bsUltimateTargets252(){
 return enemies
  .filter(e=>e?.hp>0&&bsWorldPointVisible(e.x,e.y,e.boss?120:60))
  .sort((a,b)=>(a.boss?1:0)-(b.boss?1:0))
}

function bsUltimateStatus252(e,kind){
 if(!e||e.hp<=0)return;

 if(kind==='inferno'){
  e.burn=Math.max(e.burn||0,4.2);
  e.burnSource='ultimate'
 }else if(kind==='frost'&&!bsCrowdControlImmune(e)){
  e.slow=Math.max(e.slow||0,3.8)
 }else if(kind==='toxic'){
  e.poison=Math.max(e.poison||0,6);
  e.poisonSource='ultimate'
 }else if(kind==='storm'&&!bsCrowdControlImmune(e)){
  e.stun=Math.max(e.stun||0,.72)
 }else if(kind==='plasma'&&!e.boss){
  const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy)||1;
  e.knockVX=(e.knockVX||0)+dx/d*150;
  e.knockVY=(e.knockVY||0)+dy/d*150
 }
}

function bsUltimateDamage252(e,kind){
 if(e.boss)return e.max*(kind==='storm'?.12:.10)+34;
 if(e.elite)return e.max*(kind==='storm'?.40:.34)+36;

 // A charged ultimate is allowed to clear ordinary visible swarm bodies.
 return Math.max(e.hp,e.max*.80+45)
}

function bsSpawnUltimateFx252(kind){
 bsUltimateFx252.push({
  kind,
  x:player.x,
  y:player.y,
  life:1.05,
  maxLife:1.05,
  seed:Math.random()*Math.PI*2
 });

 if(bsUltimateFx252.length>3)bsUltimateFx252.shift()
}

function bsActivateUltimate252(){
 if(bsUltimateBlocked252())return false;

 if(!bsUltimateReady252()){
  if(bsUltimateNotice252<=0){
   bsPushText(player.x,player.y-22,.55,`ULT ${Math.floor(bsUltimateCharge252)}%`,C.muted);
   bsUltimateNotice252=.5
  }
  return false
 }

 const kind=bsUltimateKind252();
 const def=BS_ULTIMATE_DEFS252[kind];

 bsUltimateCharge252=0;
 bsUltimateCasting252=true;

 bsTriggerCinematic252('ultimate',player.x,player.y);
 bsSpawnUltimateFx252(kind);

 bossCall(def.name,.92,def.col);
 bsPlaySfx(def.sfx,.92,0);
 shake=Math.max(shake,2);

 if(kind==='plasma'||kind==='storm'){
  for(const s of enemyShots)bsPoolRelease('enemyShot',s);
  enemyShots=[]
 }

 try{
  for(const e of bsUltimateTargets252()){
   if(!(e?.hp>0))continue;

   bsUltimateStatus252(e,kind);
   damage(e,bsUltimateDamage252(e,kind),def.col,false,null);

   for(let i=0;i<3;i++){
    bsPushParticle(
     e.x,
     e.y,
     rand(-42,42),
     rand(-42,42),
     rand(.22,.42),
     def.col
    )
   }
  }
 }finally{
  bsUltimateCasting252=false
 }

 return true
}

function bsUltimateTick252(realDt){
 realDt=Math.max(0,Math.min(.08,+realDt||0));

 bsUltimateNotice252=Math.max(0,bsUltimateNotice252-realDt);

 for(const fx of bsUltimateFx252)fx.life-=realDt;
 bsUltimateFx252=bsUltimateFx252.filter(fx=>fx.life>0);

 if(
  scene==='play' &&
  !(typeof bsMapOpen231!=='undefined'&&bsMapOpen231) &&
  !(typeof bsShrineMenu230!=='undefined'&&bsShrineMenu230)
 ){
  // Slow baseline charge guarantees the system appears in long runs even if
  // kill density happens to be unusually low.
  bsUltimateGain252(realDt*.12)
 }
}

function bsDrawUltimateFx252(){
 for(const fx of bsUltimateFx252){
  const p=1-fx.life/fx.maxLife;
  const fade=Math.sin(bsClamp(p,0,1)*Math.PI);
  const def=BS_ULTIMATE_DEFS252[fx.kind];
  const art=bsUltimateArt252[fx.kind];
  const sx=fx.x-camX,sy=fx.y-camY;
  const size=44+170*bsEase252(0,1,p);

  x.save();
  x.globalCompositeOperation='lighter';

  if(art){
   x.globalAlpha=(saved?.reducedFlashes?.42:.72)*fade;
   x.drawImage(art,sx-size/2,sy-size/2,size,size)
  }

  x.globalAlpha=.60*fade;
  x.strokeStyle=def.col;
  x.lineWidth=2;

  for(let i=0;i<3;i++){
   const r=size*(.13+.18*i+.25*p);
   x.beginPath();
   x.arc(sx,sy,r,0,Math.PI*2);
   x.stroke()
  }

  x.restore()
 }
}

function bsDrawUltimateMeter252(){
 if(scene!=='play'||!player)return;

 const x0=112,y0=H-12,w=170,h=6;
 const q=bsClamp(bsUltimateCharge252/100,0,1);
 const kind=bsUltimateKind252();
 const def=BS_ULTIMATE_DEFS252[kind];

 rect(x0-1,y0-1,w+2,h+2,C.ink);
 rect(x0,y0,w*q,h,bsUltimateReady252()?C.yellow:def.col);

 bsLegacyTextPush();
 try{
  text(
   bsUltimateReady252()?'ULT READY · Q / RB':`ULT ${Math.floor(bsUltimateCharge252)}% · ${def.name}`,
   x0+w/2,
   y0-5,
   5,
   bsUltimateReady252()?C.yellow:C.white,
   'center'
  )
 }finally{
  bsLegacyTextPop()
 }
}

// ==========================================================================
// DINK TREE ART
// ==========================================================================

const BS_DINK_NORMAL_FILES252=[...bsAssetPath('dink.normal')];

const BS_DINK_BURN_FILES252=[...bsAssetPath('dink.burning')];

const bsDinkNormal252=BS_DINK_NORMAL_FILES252.map(()=>new Image());
const bsDinkBurn252=BS_DINK_BURN_FILES252.map(()=>new Image());

const bsDinkEntries252=bsTitleAssetEntries;
bsTitleAssetEntries=si=>[
 ...bsDinkEntries252(si),
 ...BS_DINK_NORMAL_FILES252.map((path,i)=>bsEntry(bsDinkNormal252[i],path)),
 ...BS_DINK_BURN_FILES252.map((path,i)=>bsEntry(bsDinkBurn252[i],path))
];

const bsDinkCanvasCache252=new WeakMap();

function bsDinkSprite252(img){
 if(!bsImageReady(img))return null;

 const cached=bsDinkCanvasCache252.get(img);
 if(cached)return cached;

 const canvas=document.createElement('canvas');
 canvas.width=img.naturalWidth;
 canvas.height=img.naturalHeight;

 const g=canvas.getContext('2d',{willReadFrequently:true});
 g.imageSmoothingEnabled=false;
 g.drawImage(img,0,0);

 try{
  const im=g.getImageData(0,0,canvas.width,canvas.height);
  const d=im.data;

  const corners=[
   0,
   (canvas.width-1)*4,
   ((canvas.height-1)*canvas.width)*4,
   ((canvas.height*canvas.width)-1)*4
  ];

  const colors=corners.map(k=>[d[k],d[k+1],d[k+2]]);
  let key=colors[0],best=0;

  for(const candidate of colors){
   let score=0;
   for(const other of colors){
    if(
     Math.abs(candidate[0]-other[0])+
     Math.abs(candidate[1]-other[1])+
     Math.abs(candidate[2]-other[2])<18
    )score++
   }
   if(score>best){best=score;key=candidate}
  }

  for(let k=0;k<d.length;k+=4){
   const diff=
    Math.abs(d[k]-key[0])+
    Math.abs(d[k+1]-key[1])+
    Math.abs(d[k+2]-key[2]);

   if(diff<20)d[k+3]=0
  }

  g.putImageData(im,0,0);
  let trunkBottom=-1,opaqueBottom=-1;
  const trunkX0=Math.max(0,Math.floor(canvas.width*.25));
  const trunkX1=Math.min(canvas.width,Math.ceil(canvas.width*.75));
  const trunkSupport=Math.max(8,Math.round(canvas.height*.04));
  for(let yy=canvas.height-1;yy>=0&&trunkBottom<0;yy--){
   for(let xx=trunkX0;xx<trunkX1;xx++){
    let supported=true;
    for(let k=0;k<trunkSupport;k++){
     const sy=yy-k;
     if(sy<0||d[(sy*canvas.width+xx)*4+3]<=24){supported=false;break}
    }
    if(supported){trunkBottom=yy;break}
   }
  }
  if(trunkBottom<0){
   for(let yy=canvas.height-1;yy>=0&&opaqueBottom<0;yy--){
    for(let xx=0;xx<canvas.width;xx++){
     if(d[(yy*canvas.width+xx)*4+3]>24){opaqueBottom=yy;break}
    }
   }
   trunkBottom=opaqueBottom
  }
  canvas.bsGroundPad252=trunkBottom<0?0:Math.max(0,canvas.height-1-trunkBottom);
  canvas.bsGroundMode252=opaqueBottom>=0?'opaque-fallback':'trunk-support';
  canvas.bsGroundSupport252=trunkSupport;

  // Horizontal anchor comes from the connected lower trunk, not whole-sprite bounds.
  // This keeps asymmetric canopy and baked shadow pixels from shifting collision visually.
  let trunkCenterX=canvas.width/2;
  if(trunkBottom>=0){
   const bandTop=Math.max(0,trunkBottom-Math.max(trunkSupport*3,Math.round(canvas.height*.18)));
   const seen=new Uint8Array(canvas.width*(trunkBottom-bandTop+1));
   const qx=[],qy=[];
   const supportedAtBase=xx=>{
    for(let k=0;k<trunkSupport;k++){
     const sy=trunkBottom-k;
     if(sy<0||d[(sy*canvas.width+xx)*4+3]<=24)return false
    }
    return true
   };
   for(let xx=trunkX0;xx<trunkX1;xx++){
    if(supportedAtBase(xx)){qx.push(xx);qy.push(trunkBottom)}
   }
   let head=0,sumX=0,count=0;
   while(head<qx.length){
    const xx=qx[head],yy=qy[head++];
    if(xx<0||xx>=canvas.width||yy<bandTop||yy>trunkBottom)continue;
    const si=(yy-bandTop)*canvas.width+xx;
    if(seen[si]||d[(yy*canvas.width+xx)*4+3]<=24)continue;
    seen[si]=1;sumX+=xx;count++;
    qx.push(xx-1,xx+1,xx,xx);
    qy.push(yy,yy,yy-1,yy+1)
   }
   if(count)trunkCenterX=sumX/count
  }
  canvas.bsGroundX252=trunkCenterX
 }catch(error){
  bsRuntime.fatal('dink-tree:chroma',error)
 }

 bsDinkCanvasCache252.set(img,canvas);
 return canvas
}

function bsDinkTreesReady252(){
 return bsDinkNormal252.every(bsImageReady)&&bsDinkBurn252.every(bsImageReady)
}

const BS_DINK_TREE_TILE_IDS252=new Set(
 BS_WORLD_CATALOG228.flatMap(cfg=>
  (cfg.props||[])
   .filter(p=>p?.tree)
   .map(p=>p.tile)
 )
);

function bsTreeWindStrength252(){
 if(typeof bsWeatherEffectsEnabled212==='function'&&!bsWeatherEffectsEnabled212())return .18;
 if(bsCaveActive269())return 0;

 const weather=bsWeatherStateAt(time||0)?.weather;

 const base={
  sun:.42,
  cloud:.86,
  rain:1.08,
  hail:1.24,
  fog:.52,
  snow:.72
 }[weather]??.58;

 const gust=.82+.18*Math.sin((time||0)*.31+stage*1.73);
 return base*gust
}

function bsTreeBurning252(p){
 const weather=bsWeatherStateAt(time||0)?.weather;
 const chance=.045+(weather==='sun'?.025:0);
 return bgHash(p.gx,p.gy,25273+stage*43)<chance
}

function bsDrawDinkTree252(p){

 const normalIndex=
  Math.floor(
   bgHash(
    p.gx,
    p.gy,
    25211+stage*19
   )*
   bsDinkNormal252.length
  )%
  bsDinkNormal252.length;

 const normal=
  bsDinkSprite252(
   bsDinkNormal252[normalIndex]
  );

 if(!normal)return;

 const wind=
  bsTreeWindStrength252();

 const t=time||0;

 const wave=
  Math.sin(
   t*1.55+
   p.gx*.73+
   p.gy*.37
  )*.72+
  Math.sin(
   t*.63+
   p.gx*.19-
   p.gy*.61
  )*.28;

 const rot=
  wave*
  (
   .020+
   .044*wind
  );

 const shear=
  wave*
  (
   .025+
   .034*wind
  );

 const h=
  Math.max(
   58,
   p.size*1.68
  );

 const w=
  h*
  (
   normal.width/
   normal.height
  );

 const sx=
  Math.round(
   p.wx-camX
  );

 const trunkPivotX=
  (
   Number.isFinite(+normal.bsGroundX252)
    ?+normal.bsGroundX252
    :normal.width/2
  )*
  (
   w/Math.max(1,normal.width)
  );

 const groundPad=
   Math.max(0,+normal.bsGroundPad252||0)*
   (h/Math.max(1,normal.height));
 const sy=
   Math.round(
    p.wy-camY+groundPad
   );

 x.save();
 x.globalAlpha=.22;
 x.fillStyle=C.ink;
 x.beginPath();
 x.ellipse(sx,Math.round(p.wy-camY),Math.max(5,p.size*.18),Math.max(2,p.size*.045),0,0,Math.PI*2);
 x.fill();
 x.restore();

 x.save();

 // Bottom-center pivot keeps trunk planted.
 x.translate(
  sx,
  sy
 );

 x.rotate(rot);

 x.transform(
  1,
  0,
  shear,
  1,
  0,
  0
 );

 x.imageSmoothingEnabled=false;

 x.drawImage(
  normal,
  -trunkPivotX,
  -h,
  w,
  h
 );


 // ----------------------------------------------------------
 // Deterministic lightweight blown leaves.
 // No persistent particle objects / pool required.
 // ----------------------------------------------------------

 const weatherFx=
  typeof bsWeatherEffectsEnabled212!=='function'
   ?true
   :bsWeatherEffectsEnabled212();

 if(
  wind>.18&&
  weatherFx
 ){
  const leafCount=
   wind>.85
    ?5
    :3;

  for(
   let i=0;
   i<leafCount;
   i++
  ){
   const seed=
    bgHash(
     p.gx+i*7,
     p.gy-i*11,
     26511+
     stage*17
    );

   const phase=
    (
     t*
     (
      .42+
      wind*.32
     )+
     seed*5+
     i*.71
    )%1;

   const direction=
    Math.sin(
     t*.21+
     p.gx*.13
    )>=0
     ?1
     :-1;

   const lx=
    (
     seed-.5
    )*
    w*.58+
    direction*
    phase*
    (
     12+
     26*wind
    );

   const ly=
    -h*
    (
     .48+
     seed*.35
    )+
    phase*
    (
     8+
     18*wind
    );

   const flutter=
    Math.sin(
     t*8+
     seed*19+
     i
    )*2;

   x.globalAlpha=
    .60*
    (
     1-
     phase*.72
    );

   x.fillStyle=
    i%3===0
     ?'#c7b75b'
     :i%3===1
      ?'#7f9a45'
      :'#b47b3c';

   const size=
    i%2
     ?1
     :2;

   x.fillRect(
    Math.round(lx),
    Math.round(
     ly+
     flutter
    ),
    size,
    1
   )
  }

  x.globalAlpha=1
 }


 // BURNING TREE OVERLAY
 if(bsTreeBurning252(p)){

  const animate=
   typeof bsWeatherEffectsEnabled212!=='function'||
   bsWeatherEffectsEnabled212();

  const frame=
   animate
    ?Math.floor(
      t*7+
      bgHash(
       p.gx,
       p.gy,
       25299
      )*
      bsDinkBurn252.length
     )%
     bsDinkBurn252.length
    :0;

  const fire=
   bsDinkSprite252(
    bsDinkBurn252[frame]
   );

  if(fire){

   const flicker=
    1+
    (
     animate
      ?Math.sin(
        t*13+
        p.gx
       )*.018
      :0
    );

   x.globalAlpha=.94;
   x.globalCompositeOperation='screen';

   x.drawImage(
    fire,
    -trunkPivotX*flicker,
    -h*flicker,
    w*flicker,
    h*flicker
   )
  }
 }

 x.restore();


 bsDrawDinkTree252._calls265=
  (
   bsDrawDinkTree252._calls265||
   0
  )+1;

 const now=performance.now();

 if(
  now-
  (
   bsDrawDinkTree252._diag265||
   0
  )>=1000
 ){
  bsDrawDinkTree252._diag265=now;

  bsRuntime.diagnostics?.sample?.(
   'trees:draw-call',
   {
    calls:
     bsDrawDinkTree252._calls265,
    wind,
    wave,
    rotation:rot,
    shear,
    leaves:
     wind>.85
      ?5
      :wind>.18
       ?3
       :0,
    x:Math.round(p.wx),
    y:Math.round(p.wy)
   }
  )
 }
}

// 0.9.253 HOTFIX:
//
// Do NOT override bsTile228 here. That primitive also renders the actual
// generated terrain/floor chunks. Tree presentation remains a late overlay;
// the legacy tree underneath is harmless and preserves terrain ownership.
//

// Add the replacement using the existing deterministic world points and
// existing foreground-depth queue, preserving collision and PCG ownership.
function bsDrawDinkWorld252(){
 if(bsCaveActive269()||!bsDinkTreesReady252())return;

 bsForWorldProps228(
  p=>{
   if(p?.tree){
    bsQueueScenery224(
     p,
     ()=>bsDrawDinkTree252(p)
    )
   }
  }
 )
}

// ==========================================================================

// 0.9.269 cross-module cave guard. Some deployed module combinations do not
// expose bsCave228 to this script's lexical environment; typeof is safe even
// when the binding is absent.
function bsCaveActive269(){
 try{return !!window.ByteSwarmWorld228?.cave?.()}catch{return false}
}

// TREE PROXIMITY WIND / RUSTLE AMBIENCE
// ==========================================================================

Object.assign(BS_SFX_PATHS,{
 wind252a:'assets/SFX/wind/Wind.ogg',
 wind252b:'assets/SFX/wind/Wind2.ogg',
 wind252c:'assets/SFX/wind/Wind3.ogg'
});

const bsWindGainBase252=bsSfxKeyGain;
bsSfxKeyGain=key=>/^wind252/.test(key)?.55:bsWindGainBase252(key);

let bsTreeWindWait252=2.5+Math.random()*3;
const BS_TREE_WIND_RADIUS252=360;

function bsNearestTreeDistance252(radius=BS_TREE_WIND_RADIUS252){
 if(!player||bsCaveActive269()||!bsPcgBackgroundEnabled183())return Infinity;

 let best=radius+1;

 for(const large of [false,true]){
  const cell=large?340:130;
  const minX=Math.floor((player.x-radius)/cell)-1;
  const maxX=Math.floor((player.x+radius)/cell)+1;
  const minY=Math.floor((player.y-radius)/cell)-1;
  const maxY=Math.floor((player.y+radius)/cell)+1;

  for(let gx=minX;gx<=maxX;gx++){
   for(let gy=minY;gy<=maxY;gy++){
    const p=window.ByteSwarmWorld228?.prop?.(gx,gy,large);
    if(!p?.tree)continue;

    const d=Math.hypot(player.x-p.wx,player.y-p.wy);
    if(d<best)best=d
   }
  }
 }

 return best<=radius?best:Infinity
}

function bsTreeWindTick252(realDt){
 const caveActive269=bsCaveActive269();
 const weatherEnabled269=typeof bsWeatherEffectsEnabled212!=='function'||bsWeatherEffectsEnabled212();
 const pcgEnabled269=typeof bsPcgBackgroundEnabled183!=='function'||bsPcgBackgroundEnabled183();
 const now269=performance.now();
 if(now269-(bsTreeWindTick252._diag269||0)>=1000){
  bsTreeWindTick252._diag269=now269;
  let nearest269=Infinity;
  try{nearest269=bsNearestTreeDistance252()}catch(error){nearest269=-1}
  bsRuntime.diagnostics?.sample?.('trees:wind-state',{
   scene,
   caveBinding:typeof window.ByteSwarmWorld228?.cave==='function',
   caveActive:caveActive269,
   weatherEnabled:weatherEnabled269,
   pcgEnabled:pcgEnabled269,
   nearestTree:Number.isFinite(nearest269)?Math.round(nearest269):-1,
   wait:+bsTreeWindWait252.toFixed(2),
   wind:+bsTreeWindStrength252().toFixed(3)
  });
 }
 if(
  scene!=='play' ||
  caveActive269 ||
  !weatherEnabled269
 ){
  bsTreeWindWait252=Math.max(1,bsTreeWindWait252-realDt*.25);
  return
 }

 const d=bsNearestTreeDistance252();
 if(!Number.isFinite(d)){
  bsTreeWindWait252=Math.min(bsTreeWindWait252,3.5);
  return
 }

 bsTreeWindWait252-=realDt;
 if(bsTreeWindWait252>0)return;

 const proximity=1-bsClamp(d/BS_TREE_WIND_RADIUS252,0,1);
 const wind=bsClamp(bsTreeWindStrength252(),.25,1.3);
 const volume=bsClamp(.18+proximity*.38,0,.58)*wind;
 const keys=['wind252a','wind252b','wind252c'];

 bsPlaySfx(keys[Math.floor(Math.random()*keys.length)],volume,450);

 // Randomized but bounded. Stronger wind produces slightly more frequent rustle.
 bsTreeWindWait252=7+Math.random()*8-(wind-.5)*1.6
}

// ==========================================================================
// EVENT HOOKS
// ==========================================================================

// Final damage owner observation: trigger only on the living -> dead edge.
const bsDamageCinematic252=damage;
damage=(e,n,col,heal=false,weaponKey=null)=>{
 const wasAlive=!!(e&&e.hp>0);
 const wasBoss=!!e?.boss;
 const wasElite=!!(e?.elite&&!e?.boss);
 const ex=e?.x,ey=e?.y;

 const result=bsDamageCinematic252(e,n,col,heal,weaponKey);

 if(
  wasAlive &&
  e &&
  e.hp<=0 &&
  !e._bsCinematicDeath252
 ){
  e._bsCinematicDeath252=true;

  if(!bsUltimateCasting252){
   bsUltimateGain252(wasBoss?0:wasElite?12:1.15)
  }

  if(wasBoss)bsTriggerCinematic252('bossKill',ex,ey);
  else if(wasElite)bsTriggerCinematic252('eliteKill',ex,ey)
 }

 return result
};

// Player killing blow.
const bsHurtCinematic252=hurt;
hurt=(...args)=>{
 const wasAlive=!!(player&&player.hp>0);
 const px=player?.x,py=player?.y;
 const result=bsHurtCinematic252(...args);

 if(
  wasAlive &&
  player &&
  player.hp<=0 &&
  !player._bsCinematicDeath252
 ){
  player._bsCinematicDeath252=true;
  bsTriggerCinematic252('playerDeath',px,py)
 }

 return result
};

// The poop-tech wrapper is the final player-vs-turd collision owner.
const bsPoopCinematic252=bsTriggerPoopByPlayer;
bsTriggerPoopByPlayer=t=>{
 const wasDead=!!t?.dead;
 const tx=t?.x,ty=t?.y;
 const result=bsPoopCinematic252(t);

 if(t&&!wasDead&&t.dead){
  bsTriggerCinematic252('poop',tx,ty)
 }

 return result
};

// Blood sacrifice specifically, not ordinary Lucipurr gold purchases.
const bsShrinePayCinematic252=bsShrinePay230;
bsShrinePay230=method=>{
 const p=typeof bsLucipurr230==='function'?bsLucipurr230():null;
 const result=bsShrinePayCinematic252(method);

 if(result&&method==='blood'){
  bsTriggerCinematic252(
   'lucipurrBlood',
   p?.x??player?.x,
   p?.y??player?.y
  )
 }

 return result
};

// ==========================================================================
// SAVE / RESET / RESUME
// ==========================================================================

const bsResetUltimate252=reset;
reset=(...args)=>{
 const result=bsResetUltimate252(...args);

 bsUltimateCharge252=0;
 bsUltimateFx252=[];
 bsCinematic252=null;
 bsCinematicCooldown252=0;

 if(player)delete player._bsCinematicDeath252;

 return result
};

const bsCheckpointUltimate252=checkpoint;
checkpoint=(...args)=>{
 const result=bsCheckpointUltimate252(...args);

 if(scene==='play'&&localStorage.byteSwarmRun){
  try{
   const d=JSON.parse(localStorage.byteSwarmRun);
   d.ultimate252={charge:bsUltimateCharge252};
   localStorage.byteSwarmRun=JSON.stringify(d)
  }catch(_){}
 }

 return result
};

const bsResumeUltimate252=resume;
resume=(...args)=>{
 let snapshot=null;
 try{snapshot=JSON.parse(localStorage.byteSwarmRun||'null')}catch(_){}

 const done=value=>{
  if(scene==='play'){
   bsUltimateCharge252=bsClamp(+snapshot?.ultimate252?.charge||0,0,100);
   bsUltimateFx252=[];
   bsCinematic252=null;
   if(player)delete player._bsCinematicDeath252
  }
  return value
 };

 const result=bsResumeUltimate252(...args);
 return result?.then?result.then(done):done(result)
};

// ==========================================================================
// INPUT + HUD
// ==========================================================================

// RB / button 5 is unused by the core gameplay map.
if(!BS_PAD_ACTIONS190.some(([button])=>button===5)){
 BS_PAD_ACTIONS190.push([5,'u'])
}

const bsControlsUltimate252=bsControlsLines144;
bsControlsLines144=()=>{
 const rows=bsControlsUltimate252();
 if(!rows.some(r=>r?.[0]==='ULTIMATE')){
  rows.splice(5,0,['ULTIMATE','Q / PAD RB / TOUCH ULT'])
 }
 return rows
};

const bsInputUltimate252=input;
input=()=>{
 if(scene==='play'&&pressed.u){
  bsActivateUltimate252();
  pressed.u=false
 }

 return bsInputUltimate252()
};

function bsUltimateButton252(){
 return{
  x:Math.max(5,W-175),
  y:H-35,
  w:56,
  h:26
 }
}

const bsPauseHudUltimate252=bsDrawPauseHud145;
bsDrawPauseHud145=()=>{
 bsPauseHudUltimate252();
 if(scene!=='play')return;

 const b=bsUltimateButton252();
 drawBigButton(
  b.x,b.y,b.w,b.h,
  bsUltimateReady252()?'ULT':'ULT '+Math.floor(bsUltimateCharge252)+'%',
  false,
  bsUltimateReady252()?C.yellow:C.muted
 )
};

const bsHudPointerUltimate252=bsGameplayHudPointerDown145;
bsGameplayHudPointerDown145=(e,p)=>{
 if(scene==='play'){
  const b=bsUltimateButton252();

  if(hitRect(p,b.x,b.y,b.w,b.h)){
   bsActivateUltimate252();
   return true
  }
 }

 return bsHudPointerUltimate252(e,p)
};

// ==========================================================================
// FINAL UPDATE OWNER
// ==========================================================================

const bsUpdateCinematic252=update;
update=realDt=>{
 realDt=Math.max(0,Math.min(.08,+realDt||0));

 // Cinematic envelope and cosmetic systems advance on real frame time.
 // Gameplay underneath receives the scaled time slice.
 bsCinematicTick252(realDt);
 bsUltimateTick252(realDt);
 bsTreeWindTick252(realDt);

 return bsUpdateCinematic252(realDt*bsCinematicScale252())
};

// ==========================================================================
// FINAL GAME DRAW OWNER
// ==========================================================================

const bsDrawGameCinematic252=drawGame;
let bsUltimateRenderFailed254=false;

drawGame=(...args)=>{

 // Every existing world renderer runs first:
 // weather, actors, foreground, candelabras,
 // particles, trails, explosions, death ray, etc.
 const result=
  bsDrawGameCinematic252(
   ...args
  );


 // Ultimate burst is WORLD SPACE.
 // Therefore it belongs below fog.
 if(!bsUltimateRenderFailed254){

  try{

   bsDrawUltimateFx252();

  }catch(error){

   bsUltimateRenderFailed254=true;

   console.error(
    'BYTE SWARM ULTIMATE PRESENTATION DISABLED',
    error
   );

   bsRuntime.fatal(
    'render:ultimate-presentation',
    error
   )
  }
 }


 // Apply the cinematic CSS presentation first.
 // The real fog canvas then tracks the resulting game rect.
 bsApplyCinematicZoom252();


 // ==========================================================
 // FOG + HUD LAYER CONTRACT (0.9.272 diagnostics)
 // ==========================================================

 const bsLayerDiagNow272=performance.now();
 const bsLayerDiagActive272=bsLayerDiagNow272-(draw._fogLayerDiag272||0)>=1000;
 const bsLayerBeforeFog272=bsLayerDiagActive272?bsGpu?.stats?.():null;
 let bsFogCalled272=false,bsHudCalled272=false,bsCaveMarkerCalled272=false;

 if(typeof bsDrawExplorationFog231==='function'){
  bsFogCalled272=true;
  bsDrawExplorationFog231();
 }
 const bsLayerAfterFog272=bsLayerDiagActive272?bsGpu?.stats?.():null;

 // UI above fog.
 if(typeof bsCaveMarker231==='function'){
  bsCaveMarkerCalled272=true;
  bsCaveMarker231();
 }

 if(typeof bsDrawGameplayHud266==='function'){
  bsHudCalled272=true;
  bsDrawGameplayHud266();
 }

 if(bsLayerDiagActive272){
  draw._fogLayerDiag272=bsLayerDiagNow272;
  bsRuntime.diagnostics?.sample?.('fog:layer-order-272',{
   expected:['world','fog','cave-marker','gameplay-hud','present'],
   observed:{fogCalled:bsFogCalled272,caveMarkerCalled:bsCaveMarkerCalled272,hudCalled:bsHudCalled272},
   gpu:{beforeFog:bsLayerBeforeFog272,afterFog:bsLayerAfterFog272,afterHud:bsGpu?.stats?.()},
   renderer:bsRuntime.renderer?{...bsRuntime.renderer}:null,
   scene,stage:stage+1,
   stack:String(new Error('fog-layer-order-272').stack||'').split('\n').slice(0,14)
  });
 }


 if(
  typeof bsDrawPauseHud145===
  'function'
 ){
  bsDrawPauseHud145()
 }


 if(!bsUltimateRenderFailed254){

  try{

   bsDrawUltimateMeter252();

  }catch(error){

   bsUltimateRenderFailed254=true;

   console.error(
    'BYTE SWARM ULTIMATE HUD DISABLED',
    error
   );

   bsRuntime.fatal(
    'render:ultimate-hud',
    error
   )
  }
 }


 return result
};

// ==========================================================================
// DEBUG / DIAGNOSTIC API
// ==========================================================================

window.ByteSwarmCinematic252=Object.freeze({
 version:'0.9.254',
 trigger:bsTriggerCinematic252,
 active:()=>bsCinematic252?{...bsCinematic252}:null,
 scale:bsCinematicScale252
});

window.ByteSwarmUltimate252=Object.freeze({
 charge:()=>bsUltimateCharge252,
 kind:bsUltimateKind252,
 ready:bsUltimateReady252,
 cast:bsActivateUltimate252,
 art:()=>Object.keys(bsUltimateArt252)
});

window.ByteSwarmTreeWind252=Object.freeze({
 radius:BS_TREE_WIND_RADIUS252,
 nearest:()=>bsNearestTreeDistance252(),
 strength:bsTreeWindStrength252,
 normalFiles:[...BS_DINK_NORMAL_FILES252],
 burningFiles:[...BS_DINK_BURN_FILES252]
});


queueMicrotask(()=>{
 bsRuntime.diagnostics?.sample?.(
  'ultimate:charge-contract',
  {
   chargeFunction:'bsUltimateGain252',
   gainMultiplier:2,
   maxCharge:100,
   readyThreshold:99.999,
   baselinePerSecond:.24,
   ordinaryKill:2.3,
   eliteKill:24
  }
 )
});

// ============================================================================
// MERGED FROM: src/modules/97-ui-world-tutorial-256.js
// ============================================================================
// Byte Swarm 0.9.256
//
// Narrow late owner:
// - pause DOM presentation
// - tutorial lesson display timeout
// - guaranteed deterministic Dink tree scenery
// - guaranteed nearby cave while preserving ordinary cave PCG
//
// No gameplay renderer replacement.
// No whole-frame transform.
// No launcher ownership.

// ==========================================================================
// TUTORIAL LESSONS: FIVE SECOND ABSOLUTE DISPLAY CAP
// ==========================================================================

const BS_TUTORIAL_POPUP_MAX256=5;

const bsTutorialLessonBase256=
 typeof bsTutorialLesson208==='function'
 ? bsTutorialLesson208
 : null;

const bsTutorialExpired256=new Set();

let bsTutorialPopupKey256=null;
let bsTutorialPopupAge256=0;

if(bsTutorialLessonBase256){

 bsTutorialLesson208=()=>{
  const lesson=bsTutorialLessonBase256();

  if(!lesson)return null;

  const key=lesson[0];

  if(bsTutorialExpired256.has(key))
   return null;

  return lesson
 };

 const bsTutorialUpdateBase256=update;

 update=dt=>{
  const r=bsTutorialUpdateBase256(dt);

  const lesson=bsTutorialLessonBase256?.();
  const key=lesson?.[0]||null;

  if(key!==bsTutorialPopupKey256){
   bsTutorialPopupKey256=key;
   bsTutorialPopupAge256=0
  }else if(key){
   bsTutorialPopupAge256+=Math.max(0,+dt||0);

   if(bsTutorialPopupAge256>=BS_TUTORIAL_POPUP_MAX256){
    bsTutorialExpired256.add(key);
    bsTutorialPopupKey256=null;
    bsTutorialPopupAge256=0
   }
  }

  return r
 };

 const bsTutorialStartBase256=start;

 start=(...args)=>{
  bsTutorialExpired256.clear();
  bsTutorialPopupKey256=null;
  bsTutorialPopupAge256=0;

  return bsTutorialStartBase256(...args)
 };
}

// ==========================================================================
// PAUSE: REAL THREE-COLUMN DOM GRID
// ==========================================================================

function bsDecoratePauseGrid256(){

 const root=
  typeof bsMenuRoot242!=='undefined'
  ? bsMenuRoot242
  : null;

 if(!root)return;

 const body=root.querySelector('.bs-menu-body');

 if(!body)return;

 body.classList.remove('bs-pause-grid256');

 for(const row of body.querySelectorAll(
  '.bs-pause-card256,.bs-pause-action256'
 )){
  row.classList.remove(
   'bs-pause-card256',
   'bs-pause-action256'
  )
 }

 if(scene!=='pause')return;

 body.classList.add('bs-pause-grid256');

 let section='';

 for(const child of body.children){

  if(child.tagName==='H2'){
   section=String(child.textContent||'')
    .trim()
    .toUpperCase();

   continue
  }

  if(!child.classList.contains('bs-menu-row'))
   continue;

  if(section==='WEAPONS'||section==='ITEMS')
   child.classList.add('bs-pause-card256');

  else if(section==='PAUSE')
   child.classList.add('bs-pause-action256')
 }
}

if(typeof bsMenuSync242==='function'){

 const bsPauseSyncBase256=bsMenuSync242;

 bsMenuSync242=(...args)=>{
  const r=bsPauseSyncBase256(...args);

  bsDecoratePauseGrid256();

  return r
 }
}

const bsPauseCss256=document.createElement('style');

bsPauseCss256.textContent=`

#bs-menu-242:has(.bs-menu-body.bs-pause-grid256) .bs-menu-shell{
 width:min(1080px,94vw) !important;
 max-width:1080px !important;
}

#bs-menu-242 .bs-menu-body.bs-pause-grid256{
 display:grid !important;
 grid-template-columns:repeat(3,minmax(0,1fr)) !important;
 gap:6px !important;
 align-content:start !important;
}

#bs-menu-242 .bs-menu-body.bs-pause-grid256 > h2{
 grid-column:1/-1 !important;
 margin:4px 0 0 !important;
}

#bs-menu-242 .bs-menu-body.bs-pause-grid256
 > .bs-pause-card256{
 grid-column:auto !important;
 box-sizing:border-box !important;
 min-width:0 !important;
 min-height:58px !important;
 height:58px !important;
 margin:0 !important;
 padding:0 !important;
 border:1px solid rgba(121,199,187,.30) !important;
 background:rgba(20,29,33,.72) !important;
 overflow:hidden !important;
}

#bs-menu-242 .bs-menu-body.bs-pause-grid256
 > .bs-pause-card256 > button{
 width:100% !important;
 height:58px !important;
 min-height:58px !important;
 padding:4px 7px !important;
 box-sizing:border-box !important;
 display:grid !important;
 grid-template-columns:62px minmax(0,1fr) !important;
 grid-template-rows:20px minmax(0,1fr) !important;
 column-gap:8px !important;
 row-gap:1px !important;
 align-items:center !important;
 text-align:left !important;
 line-height:1.05 !important;
 opacity:1 !important;
 overflow:hidden !important;
}

#bs-menu-242 .bs-pause-card256 .bs-menu-icon{
 grid-column:1 !important;
 grid-row:1 / span 2 !important;
 width:52px !important;
 height:52px !important;
 align-self:center !important;
 justify-self:center !important;
}

#bs-menu-242 .bs-pause-card256 > button > small{
 grid-column:2 !important;
 grid-row:2 !important;
 min-width:0 !important;
 margin:0 !important;
 white-space:normal !important;
 line-height:1.12 !important;
 opacity:.76 !important;
}

#bs-menu-242 .bs-pause-action256{
 grid-column:1/-1 !important;
 margin:0 !important;
}

#bs-menu-242 .bs-pause-action256 button{
 width:100% !important;
 min-height:34px !important;
 height:34px !important;
 padding:5px 10px !important;
}

@media(max-width:760px){

 #bs-menu-242 .bs-menu-body.bs-pause-grid256{
  grid-template-columns:
   repeat(2,minmax(0,1fr)) !important;
 }

}

@media(max-width:500px){

 #bs-menu-242 .bs-menu-body.bs-pause-grid256{
  grid-template-columns:1fr !important;
 }

}
`;

document.head.appendChild(bsPauseCss256);

// ==========================================================================
// GUARANTEED DINK TREES
//
// Module 95 depended only on world props whose catalog entry had tree:true.
// Keep those, but also produce a sparse deterministic outdoor tree field.
// No random-per-frame placement.
// ==========================================================================

function bsForGuaranteedDinkTrees256(fn){

 if(
  scene!=='play' ||
  typeof bsPcgBackgroundEnabled183!=='function' ||
  !bsPcgBackgroundEnabled183() ||
  typeof bsDinkTreesReady252!=='function' ||
  !bsDinkTreesReady252() ||
  typeof bsDrawDinkTree252!=='function' ||
  typeof bsCave228==='undefined' ||
  bsCave228
 )return;

 const cell=310;

 const minX=Math.floor((camX-180)/cell);
 const maxX=Math.floor((camX+W+180)/cell);

 const minY=Math.floor((camY-180)/cell);
 const maxY=Math.floor((camY+H+180)/cell);

 for(let gx=minX;gx<=maxX;gx++){

  for(let gy=minY;gy<=maxY;gy++){

   const roll=bgHash(
    gx,
    gy,
    25671+stage*97
   );

   // Roughly one tree in every four candidate cells.
   if(roll>.27)continue;

   const wx=
    (gx+.18+
     bgHash(gx,gy,25672+stage*31)*.64)
    *cell;

   const wy=
    (gy+.18+
     bgHash(gx,gy,25673+stage*43)*.64)
    *cell;

   if(Math.hypot(wx,wy)<170)
    continue;

   if(
    typeof bsNearEntrance228==='function' &&
    bsNearEntrance228(wx,wy,145)
   )continue;

   const p={
    gx,
    gy,
    wx,
    wy,
    size:
     48+
     bgHash(gx,gy,25674+stage*59)*20,
    tree:true,
    key:`dink256:${stage}:${gx}:${gy}`
   };

   fn(p)
  }
 }
}

if(
 typeof drawBackground==='function' &&
 typeof bsDrawDinkTree252==='function'
){

 const bsDinkBackgroundBase256=drawBackground;

 drawBackground=(...args)=>{

  const r=bsDinkBackgroundBase256(...args);

  bsForGuaranteedDinkTrees256(p=>{

   if(typeof bsQueueScenery224==='function')
    bsQueueScenery224(
     p,
     ()=>bsDrawDinkTree252(p)
    );

   else
    bsDrawDinkTree252(p)
  });

  return r
 }
}

// ==========================================================================
// CAVES
//
// Keep normal cave PCG.
// Guarantee cell 0,0 so every fresh run has one nearby,
// rather than making cave discovery depend entirely on hash luck.
// ==========================================================================

if(typeof bsEntrance228==='function'){

 const bsEntranceBase256=bsEntrance228;

 bsEntrance228=(gx,gy,si=stage)=>{

  if(
   gx===0 &&
   gy===0 &&
   typeof bsBiomeTune228!=='undefined' &&
   bsBiomeTune228.caves>0
  ){
   return{
    gx:0,
    gy:0,
    x:190,
    y:120,
    key:`cave:${si}:0:0`
   }
  }

  return bsEntranceBase256(gx,gy,si)
 };

 if(
  window.ByteSwarmWorld228 &&
  typeof window.ByteSwarmWorld228==='object'
 ){
  window.ByteSwarmWorld228.entrance=
   bsEntrance228
 }
}

window.ByteSwarmFixes256=Object.freeze({

 version:'0.9.256',

 tutorial:{
  maxSeconds:BS_TUTORIAL_POPUP_MAX256,
  expired:()=>[...bsTutorialExpired256]
 },

 pause:{
  columns:3,
  refresh:bsDecoratePauseGrid256
 },

 trees:{
  guaranteed:true,
  cell:310
 },

 cave:{
  guaranteedNearOrigin:true,
  x:190,
  y:120
 }

});

