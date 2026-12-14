'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-10-world-caves.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/87-biome-world.js
// ============================================================================
// One world owner: deterministic biomes, stage-local props, optional connected caves.
const bsTerrain228=new Image(),bsCaveEntrance228=new Image(),bsCaveExit228=new Image();
bsStageTileReady=bsStagePropReady=()=>bsImageReady(bsTerrain228);
const bsBiomeEntries228=bsTitleAssetEntries;
bsTitleAssetEntries=si=>[...bsBiomeEntries228(si).filter(e=>!/^assets\/(stage-atlases|stage-prop-atlases|map-floors|scenery-224)\//.test(e.path)),
 bsEntry(bsTerrain228,'assets/world-228/terrain-props.png'),bsEntry(bsCaveEntrance228,bsAssetPath('world.stairsDown'),()=>bsRuntime.diagnostics?.sample?.('stairs:asset-load-call',{kind:'down',path:bsAssetPath('world.stairsDown'),width:bsCaveEntrance228.naturalWidth,height:bsCaveEntrance228.naturalHeight})),bsEntry(bsCaveExit228,bsAssetPath('world.stairsUp'),()=>bsRuntime.diagnostics?.sample?.('stairs:asset-load-call',{kind:'up',path:bsAssetPath('world.stairsUp'),width:bsCaveExit228.naturalWidth,height:bsCaveExit228.naturalHeight}))];
const BS_BIOME_DEFAULTS228=Object.freeze({props:35,landmarks:25,details:100,biomes:100,caves:100,traps:100});
let bsBiomeTune228={},bsCave228=null,bsTransition228=null,bsCaveCooldown228=0,bsBiomeStage228=-1;
const bsBiomeChunks228=new Map(),bsWorldPropCache228=new Map();

// Foreground queue/draw helpers are owned by module 85 and reused here.
// Do not redeclare them in this classic-script global scope.

function bsWorldConfig228(si=stage){return BS_WORLD_CATALOG228[((si%20)+20)%20]}
function bsClearBiomeChunks228(){bsWorldPropCache228.clear();for(const c of bsBiomeChunks228.values())bsGpu.disposeBake192(c);bsBiomeChunks228.clear()}
function bsRefreshBiome228(){
 const input=saved.worldTuning228||{};saved.worldTuning228={};
 for(const [k,v] of Object.entries(BS_BIOME_DEFAULTS228))saved.worldTuning228[k]=Number.isFinite(+input[k])?clamp(Math.round(+input[k]),0,200):v;
 bsBiomeTune228=Object.fromEntries(Object.entries(saved.worldTuning228).map(([k,v])=>[k,v/100]));
 bsPcgTuning208.traps=bsBiomeTune228.traps;bsClearBiomeChunks228();bsPcgRawCache159.clear();bsPcgAcceptCache159.clear();
}
bsRefreshBiome228();
function bsSetBiome228(key,value){if(!(key in BS_BIOME_DEFAULTS228))return;saved.worldTuning228[key]=value;bsRefreshBiome228();save()}
const bsBiomeLoad228=load;load=(...args)=>{const r=bsBiomeLoad228(...args);bsRefreshBiome228();return r};
const bsBiomeDevRows228=devRows;
devRows=()=>[...bsBiomeDevRows228().filter(r=>!Object.values(BS_PCG_LABELS208).includes(r.label)&&r.label!=='RESET PCG TUNING'),
 ...Object.entries({props:'BIOME PROP DENSITY',landmarks:'LARGE LANDMARK DENSITY',details:'GROUND DETAIL DENSITY',biomes:'BIOME VARIATION',caves:'UNDERGROUND STAIRS DENSITY',traps:'STAGE TRAP DENSITY'}).map(([key,label])=>({label,type:'rangeSaved',value:()=>`${saved.worldTuning228[key]}%`,adjust:d=>bsSetBiome228(key,saved.worldTuning228[key]+d*5)})),
 {label:'RESET WORLD TUNING',type:'action',value:()=> 'DEFAULTS',confirm(){saved.worldTuning228={...BS_BIOME_DEFAULTS228};bsRefreshBiome228();save()}}];
const bsBiomeEnvironment228=bsSetEnvironment193;bsSetEnvironment193=(...args)=>{const r=bsBiomeEnvironment228(...args);bsWorldPropCache228.clear();return r};
const bsBiomeSettings228=settingsRows;
settingsRows=()=>bsBiomeSettings228().filter(r=>r.label!=='GRASS').map(r=>r.label==='PCG PROPS / GRASS / TRAPS'?{...r,label:'WORLD SCENERY / TRAPS'}:r);
function bsBiomeNoise228(wx,wy,si=stage){
 const u=wx/320,v=wy/320,gx=Math.floor(u),gy=Math.floor(v),smooth=t=>t*t*(3-2*t),a=smooth(u-gx),b=smooth(v-gy),seed=22800+si*61;
 return (bgHash(gx,gy,seed)*(1-a)+bgHash(gx+1,gy,seed)*a)*(1-b)+(bgHash(gx,gy+1,seed)*(1-a)+bgHash(gx+1,gy+1,seed)*a)*b;
}
function bsBiomeAt228(wx,wy,si=stage){return Math.min(2,Math.floor(bsBiomeNoise228(wx,wy,si)*3*bsBiomeTune228.biomes))}
function bsTile228(ctx,id,px,py,size=32){ctx.drawImage(bsTerrain228,(id%16)*36+2,Math.floor(id/16)*36+2,32,32,px,py,size,size)}
function bsCaveRooms228(c=bsCave228){
 if(!c)return[];const flip=bgHash(c.gx,c.gy,22883+stage)>.5?1:-1;
 return[{x:c.x,y:c.y,r:175},{x:c.x+360,y:c.y-160*flip,r:165},{x:c.x+710,y:c.y+40*flip,r:190}];
}
function bsCaveClosest228(px,py,margin=0){
 const rooms=bsCaveRooms228();let best=null;
 const offer=(cx,cy,r)=>{r=Math.max(1,r-margin);const dx=px-cx,dy=py-cy,d=Math.hypot(dx,dy),outside=Math.max(0,d-r);if(!best||outside<best.d)best={x:d>r?cx+dx/d*r:px,y:d>r?cy+dy/d*r:py,d:outside}};
 for(const p of rooms)offer(p.x,p.y,p.r);
 for(let i=1;i<rooms.length;i++){const a=rooms[i-1],b=rooms[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy),0,1);offer(a.x+dx*t,a.y+dy*t,58)}
 return best||{x:px,y:py,d:0};
}
function bsCaveWalkable228(px,py,margin=0){return !bsCave228||bsCaveClosest228(px,py,margin).d<.01}
function bsWorldChunk228(gx,gy,si){
 const key=`${si}:${bsCave228?bsCave228.key:'surface'}:${gx}:${gy}`;if(bsBiomeChunks228.has(key)){const c=bsBiomeChunks228.get(key);bsBiomeChunks228.delete(key);bsBiomeChunks228.set(key,c);return c}
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const cfg=bsWorldConfig228(si);
 for(let tx=0;tx<8;tx++)for(let ty=0;ty<8;ty++){
  const wx=gx*256+tx*32,wy=gy*256+ty*32,h=bgHash(wx/32,wy/32,22813+si);
  if(bsCave228){const open=bsCaveWalkable228(wx+16,wy+16);if(open&&typeof bsCaveFloor230==='function')bsCaveFloor230(g,tx*32,ty*32,wx,wy);else bsTile228(g,open?BS_WORLD_TILES228.floor:BS_WORLD_TILES228.wall,tx*32,ty*32);if(!open){g.fillStyle='#08090dbb';g.fillRect(tx*32,ty*32,32,32)}}
  else{const blend=clamp(bsBiomeNoise228(wx,wy,si)*2.8*bsBiomeTune228.biomes,0,2),lo=Math.floor(blend),hi=Math.min(2,lo+1),a=cfg.floors[lo],b=cfg.floors[hi];bsTile228(g,a[Math.floor(h*a.length)],tx*32,ty*32);if(hi!==lo){g.globalAlpha=blend-lo;bsTile228(g,b[Math.floor(h*b.length)],tx*32,ty*32);g.globalAlpha=1}}
 }
 if(bsBiomeChunks228.size>=24){const oldest=bsBiomeChunks228.keys().next().value;bsGpu.disposeBake192(bsBiomeChunks228.get(oldest));bsBiomeChunks228.delete(oldest)}
 bsBiomeChunks228.set(key,c);return c;
}
bsDrawPcgFloor=(si=stage)=>{if(!bsImageReady(bsTerrain228))return;x.save();x.imageSmoothingEnabled=false;for(let gx=Math.floor(camX/256);gx<=Math.floor((camX+W)/256);gx++)for(let gy=Math.floor(camY/256);gy<=Math.floor((camY+H)/256);gy++)x.drawImage(bsWorldChunk228(gx,gy,si),gx*256-camX,gy*256-camY);x.restore()};
function bsEntrance228(gx,gy,si=stage){
 if(bsBiomeTune228.caves<=0||bgHash(gx,gy,22831+si*23)>=Math.min(1,.7*bsBiomeTune228.caves))return null;
 const p={gx,gy,x:gx*1100+420,y:gy*1100+220,key:`cave:${si}:${gx}:${gy}`};
 return Math.abs(p.x)>7000||Math.abs(p.y)>7000?null:p;
}
function bsNearEntrance228(wx,wy,margin=110){for(let gx=Math.floor(wx/1100)-1;gx<=Math.floor(wx/1100)+1;gx++)for(let gy=Math.floor(wy/1100)-1;gy<=Math.floor(wy/1100)+1;gy++){const p=bsEntrance228(gx,gy);if(p&&Math.hypot(wx-p.x,wy-p.y)<margin)return true}return false}
function bsComputeWorldProp228(gx,gy,large=false){
 if(!bsPcgBackgroundEnabled183())return null;
 const cell=large?340:130,seed=22841+stage*37+(large?199:0),density=(large?.4:.38)*(large?bsBiomeTune228.landmarks:bsBiomeTune228.props);
 if(bgHash(gx,gy,seed)>=Math.min(.85,density))return null;
 const wx=(gx+.25+bgHash(gx,gy,seed+1)*.5)*cell,wy=(gy+.25+bgHash(gx,gy,seed+2)*.5)*cell;
 if(Math.hypot(wx,wy)<130||Math.abs(wx)>8000||Math.abs(wy)>8000||bsNearEntrance228(wx,wy)||!bsCaveWalkable228(wx,wy,80))return null;
 const cfg=bsWorldConfig228(),biome=bsBiomeAt228(wx,wy),prop=cfg.props[biome],size=(large?1.55:1)*prop.size;
 if(!large){const cx=Math.floor(wx/340),cy=Math.floor(wy/340);for(let a=cx-1;a<=cx+1;a++)for(let b=cy-1;b<=cy+1;b++){const p=bsWorldProp228(a,b,true);if(p&&Math.abs(wx-p.wx)<(size+p.size)*.5+12&&Math.abs(wy-p.wy)<(size+p.size)*.65+12)return null}}
 return{gx,gy,wx,wy,size,tile:bsCave228?cfg.props.find(p=>!p.tree)?.tile??prop.tile:prop.tile,tree:prop.tree,key:`world:${stage}:${bsCave228?'cave':'surface'}:${large}:${gx}:${gy}`};
}
function bsWorldProp228(gx,gy,large=false){
 const key=`${stage}:${bsCave228?bsCave228.key:'surface'}:${large}:${gx}:${gy}`;
 if(bsWorldPropCache228.has(key))return bsWorldPropCache228.get(key);
 const p=bsComputeWorldProp228(gx,gy,large);if(bsWorldPropCache228.size>=8192)bsWorldPropCache228.delete(bsWorldPropCache228.keys().next().value);bsWorldPropCache228.set(key,p);return p;
}
function bsForWorldProps228(fn,aroundPlayer=false){
 if(!bsPcgBackgroundEnabled183())return;
 const ax=aroundPlayer?player.x-160:camX-160,ay=aroundPlayer?player.y-160:camY-160,bx=aroundPlayer?player.x+160:camX+W+160,by=aroundPlayer?player.y+160:camY+H+160;
 for(const large of [true,false]){const cell=large?340:130;for(let gx=Math.floor(ax/cell);gx<=Math.floor(bx/cell);gx++)for(let gy=Math.floor(ay/cell);gy<=Math.floor(by/cell);gy++){const p=bsWorldProp228(gx,gy,large);if(p)fn(p)}}
}
function bsDrawWorldDetail228(){
 if(!bsPcgBackgroundEnabled183()||bsBiomeTune228.details<=0)return;
 x.save();for(let gx=Math.floor(camX/48);gx<=Math.floor((camX+W)/48);gx++)for(let gy=Math.floor(camY/48);gy<=Math.floor((camY+H)/48);gy++){
  if(bgHash(gx,gy,22851+stage)>=Math.min(1,.55*bsBiomeTune228.details))continue;
  const wx=gx*48+bgHash(gx,gy,22852)*36,wy=gy*48+bgHash(gx,gy,22853)*36;if(!bsCaveWalkable228(wx,wy))continue;
  const green=[0,1,2,4,8,12,14,16].includes(stage)&&!bsCave228,sx=wx-camX,sy=wy-camY;
  x.globalAlpha=.42;x.fillStyle=green?'#95aa53':stage===7?'#c5e6ed':'#a19079';
  for(let j=0;j<3;j++){x.beginPath();x.ellipse(sx+j*2.5,sy+(j%2)*2,green?2:1.3,green?.65:1,((gx+gy+j)%5)*.6,0,Math.PI*2);x.fill();}
 }x.restore();
}
// Retire every old cyber scenery owner, including invisible collision/light sources.
bsDrawPcgFloorDetails=bsDrawWorldDetail228;
bsDrawPcgProps=bsDrawPcgMegaProps=bsDrawNeonTechLayer=bsDrawPcgTraffic=bsDrawPcgLifeField=bsDrawScenery224=()=>{};
bsPcgPropPoint=bsPcgMegaPoint=bsNeonPoint=bsPcgLifePoint=()=>null;
bsVisiblePcgLights=bsVisibleNeonLights=()=>[];
bsDrawPcgFogScatter=bsDrawPcgMegaFog=()=>{};
bsResolvePcgSolidCollision=()=>{

 if(!player)return;

 bsForWorldProps228(
  p=>{
   const footprint=
    p.tree
     ?{
       shape:'rect',
       cx:p.wx,
       cy:p.wy-player.r*1.2,
       rx:Math.max(3,p.size*.055)+player.r,
       ry:player.r*1.2
      }
     :{
       shape:'rect',
       cx:p.wx,
       cy:p.wy-4,
       rx:p.size*.19+player.r,
       ry:7+player.r
      };

   const beforeX=player.x,beforeY=player.y;

   bsPushPlayerFootprint(
    footprint,
    p.key
   );

   if(
    p.tree&&
    (
     player.x!==beforeX||
     player.y!==beforeY
    )
   ){
    bsRuntime.diagnostics?.sample?.(
     'tree:collision-288',
     {
      key:p.key,
      size:p.size,
      ground:{x:p.wx,y:p.wy},
      playerBefore:{x:beforeX,y:beforeY},
      playerAfter:{x:player.x,y:player.y},
      footprint:{...footprint},
      contract:'collision bottom = tree base; top = base - (player height * 1.2)'
     }
    )
   }
  },
  true
 );

 if(bsCave228){

  const p=
   bsCaveClosest228(
    player.x,
    player.y,
    player.r+8
   );

  player.x=p.x;
  player.y=p.y
 }
};

// 0.9.266 active simulation collision convergence.
resolvePlayerDecorCollision=
 (...args)=>
  bsResolvePcgSolidCollision(
   ...args
  );

const bsWorldTrap228=bsTrapAnchor;
bsTrapAnchor=(gx,gy,si=stage)=>{
 if(!bsPcgElementsEnabled193())return null;const p=_bsTrapAnchor159(gx,gy,si);if(!p||Math.abs(p.wx)>8000||Math.abs(p.wy)>8000||bsNearEntrance228(p.wx,p.wy)||!bsCaveWalkable228(p.wx,p.wy,64))return null;
 for(const large of [false,true]){const c=large?340:130;for(let a=Math.floor(p.wx/c)-1;a<=Math.floor(p.wx/c)+1;a++)for(let b=Math.floor(p.wy/c)-1;b<=Math.floor(p.wy/c)+1;b++){const q=bsWorldProp228(a,b,large);if(q&&Math.hypot(p.wx-q.wx,p.wy-q.wy)<q.size*.65+45)return null}}
 return p;
};

function bsDrawStairsSprite228(
 ctx,
 img,
 exit,
 dx,
 dy,
 dw,
 dh
){

 if(!bsImageReady(img))
  return false;

 if(
  !exit&&
  img.naturalWidth>=1024&&
  img.naturalHeight>=256
 ){

  ctx.drawImage(
   img,

   512,
   128,
   256,
   128,

   dx,
   dy,
   dw,
   dh
  );

  return true
 }

 ctx.drawImage(
  img,
  dx,
  dy,
  dw,
  dh
 );

 return true
}

function bsDrawEntrances228(){

 if(
  !bsPcgBackgroundEnabled183()&&
  !bsCave228
 )return;

 const draw=(p,exit)=>{

  const img=
   exit
    ?bsCaveExit228
    :bsCaveEntrance228;

  if(!bsImageReady(img))
   return;

  x.save();

  x.imageSmoothingEnabled=false;

  if(exit){

   bsDrawStairsSprite228(
    x,
    img,
    true,

    p.x-camX-36,
    p.y-camY-55,

    72,
    64
   );

  }else{

   // Down source is 256x128.
   // Preserve its 2:1 silhouette.
   bsDrawStairsSprite228(
    x,
    img,
    false,

    p.x-camX-48,
    p.y-camY-32,

    96,
    48
   )
  }

  x.restore()
 };

 if(bsCave228){

  draw(
   bsCave228,
   true
  );

 }else{

  for(
   let gx=
    Math.floor(camX/1100)-1;

   gx<=
    Math.floor(
     (camX+W)/1100
    )+1;

   gx++
  )

  for(
   let gy=
    Math.floor(camY/1100)-1;

   gy<=
    Math.floor(
     (camY+H)/1100
    )+1;

   gy++
  ){

   const p=
    bsEntrance228(
     gx,
     gy
    );

   if(p)
    draw(
     p,
     false
    )
  }
 }
}
drawBackground=()=>{
 bsForegroundProps224.length=0;bsDrawPcgFloor(stage);bsDrawWorldDetail228();
 if(typeof bsDrawDinkWorld252==='function')bsDrawDinkWorld252();
 if(bsPcgBackgroundEnabled183()){
  if(!bsCave228){const weather=bsWeatherStateAt(time||0);bsDrawWeatherGroundAccumulation(weather);bsWeatherGroundShadow(weather)}
  for(const mark of bsScorches)bsDrawScorch(mark);
  bsForWorldProps228(p=>{if(!p.tree)bsQueueScenery224(p,()=>bsTile228(x,p.tile,Math.round(p.wx-camX-p.size/2),Math.round(p.wy-camY-p.size),p.size))});
 }
 bsDrawCaveWalls228();bsDrawStageTraps();bsDrawEntrances228();if(!bsCave228&&!bsWorldArena192())bsDrawWorldBorder192();
};
function bsBeginCaveTransition228(entrance,exit=false){
 if(bsTransition228||bsCaveCooldown228>0||scene!=='play'||bsWorldArena192())return false;
 bsTransition228={elapsed:0,switched:false,entrance:{...entrance},exit};return true;
}
function bsResetWorld228(){bsCave228=null;bsTransition228=null;bsCaveCooldown228=1;bsBiomeStage228=stage;bsClearBiomeChunks228()}
const bsWorldReset228=reset;reset=(...args)=>{const r=bsWorldReset228(...args);bsResetWorld228();return r};
const bsBiomeUpdate228=update;
update=dt=>{
 if(bsBiomeStage228!==stage){bsResetWorld228();bsBiomeStage228=stage}
 if(bsTransition228&&scene==='play'){
  const t=bsTransition228;t.elapsed+=Math.max(0,Math.min(dt,.1));
  if(!t.switched&&t.elapsed>=.4){bsCave228=t.exit?null:{...t.entrance};t.switched=true;player.x=t.entrance.x;player.y=t.entrance.y+52;bsClearBiomeChunks228();bsSyncWorldCamera192();bsCaveCooldown228=2;
   if(bsCave228)for(const e of enemies){const p=bsCaveClosest228(e.x,e.y,20);e.x=p.x;e.y=p.y}
  }
  if(t.elapsed>=.8)bsTransition228=null;return;
 }
 const result=bsBiomeUpdate228(dt);if(scene!=='play')return result;
 bsCaveCooldown228=Math.max(0,bsCaveCooldown228-dt);
 if(bsCave228){bsResolvePcgSolidCollision();for(const e of enemies){const p=bsCaveClosest228(e.x,e.y,Math.min(20,e.r||7));e.x=p.x;e.y=p.y}}
 if(bsCaveCooldown228===0){if(bsCave228){if(Math.hypot(player.x-bsCave228.x,player.y-bsCave228.y)<19)bsBeginCaveTransition228(bsCave228,true)}else if(bsPcgBackgroundEnabled183()){
  const gx=Math.floor(player.x/1100),gy=Math.floor(player.y/1100);for(let a=gx-1;a<=gx+1;a++)for(let b=gy-1;b<=gy+1;b++){const p=bsEntrance228(a,b);if(p&&Math.hypot(player.x-p.x,player.y-p.y)<19)bsBeginCaveTransition228(p)}
 }}return result;
};
const bsWorldDraw228=draw;
const bsCaveFade228=document.createElement('div');bsCaveFade228.id='bs-cave-fade';Object.assign(bsCaveFade228.style,{position:'fixed',inset:'0',background:'#000',opacity:'0',pointerEvents:'none',zIndex:'99997',display:'none'});document.body.appendChild(bsCaveFade228);
draw=(...args)=>{const r=bsWorldDraw228(...args);bsCaveFade228.style.display=bsTransition228&&scene==='play'?'block':'none';if(bsTransition228&&scene==='play'){const alpha=bsTransition228.elapsed<.4?bsTransition228.elapsed/.4:1-(bsTransition228.elapsed-.4)/.4;bsCaveFade228.style.opacity=String(clamp(alpha,0,1));x.save();x.globalAlpha=clamp(alpha,0,1);x.fillStyle='#000';x.fillRect(0,0,W,H);x.restore()}return r};
const bsWorldCheckpoint228=checkpoint;
checkpoint=(...args)=>{const r=bsWorldCheckpoint228(...args);if(scene==='play'&&localStorage.byteSwarmRun){const d=JSON.parse(localStorage.byteSwarmRun);d.cave228=bsCave228?{...bsCave228}:null;localStorage.byteSwarmRun=JSON.stringify(d)}return r};
const bsWorldResume228=resume;
resume=(...args)=>{const cave=(()=>{try{return JSON.parse(localStorage.byteSwarmRun||'{}').cave228}catch{return null}})();const done=r=>{if(scene==='play'){bsResetWorld228();if(cave&&Number.isFinite(cave.x)&&Number.isFinite(cave.y)&&Math.abs(cave.x)<7100&&Math.abs(cave.y)<7100){bsCave228=cave;bsResolvePcgSolidCollision()}bsCaveCooldown228=2}return r};const r=bsWorldResume228(...args);return r?.then?r.then(done):done(r)};
const bsBiomeInspect228=bsRuntime.inspect;
bsRuntime.inspect=()=>{const prior=bsBiomeInspect228();if(prior.menuSettings){prior.menuSettings.pcgTuning={...saved.worldTuning228};prior.menuSettings.note='World sliders control biome props, large landmarks, ground detail, biome variation, cave entrances and traps. Old cyber scenery is retired.'}return {...prior,world:{theme:bsWorldConfig228().name,biome:bsWorldConfig228().biomes[player?bsBiomeAt228(player.x,player.y):0],cave:bsCave228?{...bsCave228}:null,transition:!!bsTransition228,tuning:{...saved.worldTuning228},cachedChunks:bsBiomeChunks228.size}}};
for(let i=0;i<20;i++){BS_STAGE_PCG[i].name=BS_WORLD_CATALOG228[i].name;BS_MAP_CATALOG[i].name=BS_WORLD_CATALOG228[i].name;BS_MAP_CATALOG[i].description=BS_WORLD_CATALOG228[i].biomes.slice(1).join(' / ')}
window.ByteSwarmWorld228={config:bsWorldConfig228,entrance:bsEntrance228,enter:bsBeginCaveTransition228,set:bsSetBiome228,cave:()=>bsCave228,walkable:bsCaveWalkable228,rooms:bsCaveRooms228,prop:bsWorldProp228};

// Environment state is stage-aware; underground never receives outdoor rain/hail or sun rays.
bsWeatherPick=(day,slot)=>{
 const pools=stage===7?['snow','snow','fog','sun']:[3,6,10,13,15,19].includes(stage)?['sun','sun','cloud','fog']:[1,8,12].includes(stage)?['rain','cloud','fog','sun']:['sun','cloud','rain','fog'];
 return pools[Math.floor(bgHash(day+11,slot+17,stage*23+228)*pools.length)];
};
const bsCaveWeatherState228=bsWeatherStateAt;
bsWeatherStateAt=t=>{const s=bsCaveWeatherState228(t);return bsCave228?{...s,weather:'fog',ambient:.78,nightAmount:0,night:0,sunWarm:0,cloudShade:0,haze:.17,tint:null,overlayAlpha:0,shadowStrength:.18}:s};
const bsCaveWeatherFx228=bsWeatherEffectsEnabled212;
bsWeatherEffectsEnabled212=()=>!bsCave228&&bsCaveWeatherFx228();
function bsDrawCaveWalls228(){
 if(!bsCave228)return;
 for(let gx=Math.floor(camX/32)-1;gx<=Math.floor((camX+W)/32)+1;gx++)for(let gy=Math.floor(camY/32)-1;gy<=Math.floor((camY+H)/32)+2;gy++){
  const wx=gx*32,wy=gy*32;if(bsCaveWalkable228(wx+16,wy+16))continue;
  if(![[0,-32],[0,32],[-32,0],[32,0]].some(([dx,dy])=>bsCaveWalkable228(wx+16+dx,wy+16+dy)))continue;
  bsQueueScenery224({wy:wy+32},()=>{const id=BS_WORLD_TILES228.wall;x.drawImage(bsTerrain228,id%16*36+2,Math.floor(id/16)*36+2,32,32,wx-camX,wy-camY-20,32,52)});
 }
}
// The title preview uses the same new scenery as gameplay, with a harmless focus point.
bsDrawSafeTitlePcg=()=>{
 const old={camX,camY,player},si=stage;camX=si*97+performance.now()/1000*3;camY=si*63;player={x:camX+W/2,y:camY+H/2,r:7};
 try{drawBackground();return{cfg:bsPcgCfg(si),state:bsWeatherStateAt(time||0)}}finally{camX=old.camX;camY=old.camY;player=old.player}
};

// ============================================================================
// MERGED FROM: src/modules/88-library-effects.js
// ============================================================================
// Authored particle sheets: 8x8 fixed 128px frames. Never trim frames independently.
const BS_PARTICLE_IDS228=[1,2,6,7,8,9,10,12,13,14];
const bsParticleArt228=Object.fromEntries(BS_PARTICLE_IDS228.map(n=>[n,new Image()])),bsShotArt228=new Image();
const bsFxEntries228=bsGameplayCommonAssetEntries;
bsGameplayCommonAssetEntries=()=>[...bsFxEntries228(),...BS_PARTICLE_IDS228.map(n=>bsEntry(bsParticleArt228[n],`assets/fx-228/particle-${String(n).padStart(2,'0')}.png`)),bsEntry(bsShotArt228,'assets/fx-228/shots.png')];
function bsDrawParticle228(id,progress,px,py,w,h=w,alpha=1){
 const img=bsParticleArt228[id];if(!bsImageReady(img))return false;
 const f=clamp(Math.floor(progress*64),0,63);x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=alpha;
 x.drawImage(img,(f%8)*128,Math.floor(f/8)*128,128,128,px-w/2,py-h/2,w,h);x.restore();return true;
}
function bsDrawLibraryRing228(r){
 const progress=clamp(1-r.life/r.maxLife,0,1),radius=r.drawRadius||r.radius;
 let id,size=radius*2,alpha=.7;
 if(r.ringKind==='phase'){id=weapons.aura.evolved?9:13;size=r.radius*2.25;alpha=.45}
 else if(r.ringKind==='voidphase'){id=8;size=radius*2.1;alpha=.7}
 else if(r.ringKind==='firepool'){id=10;size=r.radius*2.3;alpha=.55}
 else if(r.ringKind==='pulse'){id=7;size=r.radius*2.2;alpha=.7}
 else if(r.ringKind==='spore'){id=12;size=Math.max(9,radius*2);alpha=.65}
 else return false;
 if(!bsDrawParticle228(id,progress,r.x,r.y,size,r.ringKind==='firepool'?size*1.2:size,alpha))return false;
 return true;
}
function bsShotChoice228(s){
 const status=s.bsAssholeStatusKey||s.bsBossStatus171||'';
 if(/poison|acid/.test(status))return 4;if(/burn|fire/.test(status))return 3;if(/chill|ice|cold/.test(status))return 0;if(/corrupt|confus/.test(status))return 2;if(/stun/.test(status))return 6;
 if(s.type==='knifeShot')return 7;if(s.type==='ram')return 0;
 if(s.type==='bossShot')return Number.isInteger(s.bsBossArtId)?s.bsBossArtId%7:Math.max(0,bossDefs.findIndex(b=>b[1]===s.style))%7;
 return 1;
}
const bsOldEnemyShot228=bsDrawEnemyShot212;
bsDrawEnemyShot212=s=>{
 if(s.type==='ram'||(s.type==='bossShot'&&s.bsBossArtId===1)||s.type==='poop'||s.type==='storeShot'||!bsImageReady(bsShotArt228))return bsOldEnemyShot228(s);
 if(!['shot','knifeShot','ram','bossShot'].includes(s.type))return bsOldEnemyShot228(s);
 const id=bsShotChoice228(s),src=BS_SHOT_RECTS228[id],r=clamp(s.r||3,2,9),height=id<3?r*3:id===6?r*4:r*6,width=id<3?height*src.w/src.h:id===7?r*1.7:r*4;
 const angle=Math.atan2(s.vy??0,s.vx??1)+Math.PI/2;
 x.save();x.translate(s.x,s.y);x.rotate(angle);x.imageSmoothingEnabled=true;
 // Bright leading tip is centered on the collision point; the tail follows velocity.
 x.drawImage(bsShotArt228,src.x,src.y,src.w,src.h,-width/2,id===6?-height/2:id<3?-r*.5:-r,width,height);
 x.globalAlpha=.85;x.fillStyle='#fff8d8';x.beginPath();x.arc(0,0,id<3?Math.max(.4,r*.16):Math.max(.75,r*.32),0,Math.PI*2);x.fill();x.restore();
};
// Firing flashes belong to the shooter, never to the traveling projectile.
const bsMuzzles229=[];
function bsAddMuzzle229(s,e){
 if(!e||s.type==='ram'||(s.type==='bossShot'&&s.bsBossArtId===1)||!bsEffectsEnabled()||!['shot','ram','bossShot'].includes(s.type))return;
 const id=bsShotChoice228(s);if(id>2||bsMuzzles229.length>=32)return;
 bsMuzzles229.push({enemy:e,id,age:0,angle:Math.atan2(s.vy??0,s.vx??1)+Math.PI/2,size:clamp(s.r||3,2,9)*2});
}
const bsAnnotate229=bsAnnotateEnemyShot;
bsAnnotateEnemyShot=(s,e)=>{const r=bsAnnotate229(s,e);bsAddMuzzle229(s,e);return r};
const bsStatusShot229=bsAssholeFireStatusShot;
bsAssholeFireStatusShot=e=>{const n=enemyShots.length,r=bsStatusShot229(e);if(enemyShots.length>n)bsAddMuzzle229(enemyShots[enemyShots.length-1],e);return r};
function bsDrawMuzzles229(ox,oy){
 if(!bsImageReady(bsShotArt228))return;
 for(const p of bsMuzzles229){if(p.enemy.hp<=0)continue;const src=BS_MUZZLE_RECTS229[p.id];x.save();x.translate(p.enemy.x-camX+ox,p.enemy.y-camY+oy);x.rotate(p.angle);x.globalAlpha=1-p.age/.14;x.drawImage(bsShotArt228,src.x,src.y,src.w,src.h,-p.size/2,-p.size/2,p.size,p.size);x.restore()}
}
// A bounded impact list adds texture without changing damage, hit tests or projectile motion.
const bsLibraryImpacts228=[];let bsImpactClock228=0;
const bsLibraryDamage228=damage;
damage=(e,amount,col,crit,key,...rest)=>{
 const before=e?.hp,result=bsLibraryDamage228(e,amount,col,crit,key,...rest);
 if(e&&e.hp<before&&bsEffectsEnabled()&&bsLibraryImpacts228.length<24&&(e.hp<=0||bsImpactClock228<=0)){
  bsLibraryImpacts228.push({x:e.x,y:e.y,age:0,id:e.hp<=0?2:key==='flame'?6:key==='void'?8:14,size:e.hp<=0?32:18});bsImpactClock228=.04;
 }return result;
};
const bsFxUpdate228=update;update=dt=>{const r=bsFxUpdate228(dt);if(scene==='play'&&!bsTransition228){for(let i=bsMuzzles229.length-1;i>=0;i--){bsMuzzles229[i].age+=dt;if(bsMuzzles229[i].age>=.14)bsMuzzles229.splice(i,1)}bsImpactClock228=Math.max(0,bsImpactClock228-dt);for(const p of bsLibraryImpacts228)p.age+=dt;for(let i=bsLibraryImpacts228.length-1;i>=0;i--)if(bsLibraryImpacts228[i].age>=.5)bsLibraryImpacts228.splice(i,1)}return r};
const bsFxForeground228=bsDrawForegroundProps224;
bsDrawForegroundProps224=(ox=0,oy=0)=>{bsDrawMuzzles229(ox,oy);for(const p of bsLibraryImpacts228)bsDrawParticle228(p.id,p.age/.5,p.x-camX+ox,p.y-camY+oy,p.size,p.size,.65);return bsFxForeground228(ox,oy)};
const bsFxReset228=reset;reset=(...args)=>{bsMuzzles229.length=0;bsLibraryImpacts228.length=0;bsImpactClock228=0;return bsFxReset228(...args)};
window.ByteSwarmEffects228={draw:bsDrawParticle228,shot:bsShotChoice228};

// ============================================================================
// MERGED FROM: src/modules/89-lucipurr-caves.js
// ============================================================================
// Cave-only encounter: the guaranteed cat is independent of scenery density.
const bsCaveArt230=new Image(),bsCatSounds230=['catMewfood230','catMewpurr230','catSoftmew230'];
Object.assign(BS_SFX_PATHS,{catMewfood230:'assets/SFX/cat_mewfood.wav',catMewpurr230:'assets/SFX/cat_mewpurr.wav',catSoftmew230:'assets/SFX/cat_softmew.wav'});
const bsCaveAssets230=bsTitleAssetEntries;
bsTitleAssetEntries=si=>[...bsCaveAssets230(si),bsEntry(bsCaveArt230,'assets/caves-230/cave-decor.png')];
const BS_CAVE_NAMES230=['WET LIMESTONE','FUNGAL HOLLOW','CRYSTAL CHAMBER'];
let bsShrinePurchases232={},bsShrineClaims230={},bsShrineMenu230=null,bsShrineDrama230=0,bsShrineClock230=0,bsShrineLatch230=null;
function bsCaveTheme230(){return bsCave228?Math.floor(bgHash(bsCave228.gx,bsCave228.gy,stage+230)*3):0}
function bsCaveTile230(ctx,id,px,py,w=32,h=w){if(bsImageReady(bsCaveArt230))ctx.drawImage(bsCaveArt230,id*36+2,2,32,32,px,py,w,h)}
function bsCaveFloor230(ctx,px,py,wx,wy){bsCaveTile230(ctx,1+bsCaveTheme230(),px,py);if(bgHash(wx/32,wy/32,230)>.78){ctx.globalAlpha=.22;bsCaveTile230(ctx,5,px,py);ctx.globalAlpha=1}}
function bsLucipurr230(){if(!bsCave228)return null;const room=bsCaveRooms228()[1];return{x:room.x,y:room.y-35,key:bsCave228.key}}
function bsShrineClear230(wx,wy,margin=100){const p=bsLucipurr230();return p&&Math.hypot(wx-p.x,wy-p.y)<margin}
const bsPropCompute230=bsComputeWorldProp228;
bsComputeWorldProp228=(...args)=>{const p=bsPropCompute230(...args);return p&&(bsShrineClear230(p.wx,p.wy,100+p.size/2)||(bsCave228&&BS_WORLD_TILES228.sources[p.tile]==='statues/statue_cat'))?null:p};
const bsTrap230=bsTrapAnchor;
bsTrapAnchor=(...args)=>{const p=bsTrap230(...args);return p&&bsShrineClear230(p.wx,p.wy,120)?null:p};
const bsBreakable230=bsInteractableCandidate218;
bsInteractableCandidate218=(...args)=>{const p=bsBreakable230(...args);return p&&bsCave228&&(bsShrineClear230(p.x,p.y,100)||!bsCaveWalkable228(p.x,p.y,40))?null:p};
function bsDrawCaveDecor230(){
 if(!bsCave228||!bsImageReady(bsCaveArt230))return;
 if(bsPcgBackgroundEnabled183()&&bsBiomeTune228.details>0)for(let gx=Math.floor(camX/64);gx<=Math.floor((camX+W)/64);gx++)for(let gy=Math.floor(camY/64);gy<=Math.floor((camY+H)/64);gy++){
  const h=bgHash(gx,gy,230+stage),wx=gx*64+16,wy=gy*64+16;if(h>.3*bsBiomeTune228.details||!bsCaveWalkable228(wx,wy,60)||bsShrineClear230(wx,wy)||Math.hypot(wx-bsCave228.x,wy-bsCave228.y)<95)continue;
  const theme=bsCaveTheme230(),id=theme===0?(h<.15?4:8):theme===1?(h<.19?6:9):(h<.15?7:8),size=id===4?56:id===6?23:32;
  bsCaveTile230(x,id,wx-camX-size/2,wy-camY-size/2,size);
 }
 if(bsPcgBackgroundEnabled183()&&bsBiomeTune228.details>0){const room=bsCaveRooms228()[2],theme=bsCaveTheme230();for(let i=0;i<3;i++){const size=theme===0?42:22;bsCaveTile230(x,[4,6,9][theme],room.x+45+i*16-camX,room.y+40+(i%2)*12-camY,size)}}
 const p=bsLucipurr230();x.save();x.globalAlpha=.16+.07*Math.sin(bsShrineClock230*2);x.fillStyle='#ff244e';x.beginPath();x.ellipse(p.x-camX,p.y-camY-4,31,12,0,Math.PI*2);x.fill();x.restore();
 bsQueueScenery224({wy:p.y},()=>bsCaveTile230(x,0,p.x-camX-36,p.y-camY-67,72));
 if(Math.hypot(player.x-p.x,player.y-p.y)<120)text('LUCIPURR',p.x-camX,p.y-camY-76,7,C.pink,'center');
}
const bsBackground230=drawBackground;drawBackground=()=>{bsBackground230();bsDrawCaveDecor230()};
function bsDrawCaveHaze230(){
 if(!bsCave228)return;
 const drama=Math.min(1,bsShrineDrama230),clock=bsShrineClock230;
 x.save();x.fillStyle=drama?'#c91035':['#aebbc2','#9db18b','#9bafcf'][bsCaveTheme230()];x.globalAlpha=.035+drama*.13;x.fillRect(0,0,W,H);
 for(let i=0;i<5;i++){x.globalAlpha=.018+drama*.045;x.beginPath();x.ellipse(W*(i/4)+Math.sin(clock*.14+i)*40,H*(.25+.5*Math.sin(i*2+clock*.06)),140,45,Math.sin(clock*.1+i)*.2,0,Math.PI*2);x.fill()}
 if(drama){x.globalAlpha=drama*.24;x.fillStyle='#ff4262';for(let i=0;i<4;i++)x.fillRect((Math.sin(clock*17+i)*.5+.5)*W,((clock*38+i*57)%H),40+i*15,1+i%2)}x.restore();
}
const bsGameDraw230=drawGame;drawGame=(...args)=>{const r=bsGameDraw230(...args);bsDrawCaveHaze230();return r};
const bsShrineUi230=document.createElement('div');bsShrineUi230.id='bs-lucipurr';bsShrineUi230.hidden=true;
bsShrineUi230.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="bs-luci-title"><h2 id="bs-luci-title">LUCIPURR</h2><p class="speech"></p><p class="balance"></p><div class="actions"></div><small>ARROWS / D-PAD: SELECT · ENTER / A: CONFIRM · P / B: LEAVE</small></section>';
const bsShrineStyle230=document.createElement('style');bsShrineStyle230.textContent='#bs-lucipurr[hidden]{display:none!important}#bs-lucipurr{position:fixed;inset:0;z-index:99990;display:grid;place-items:center;background:radial-gradient(ellipse,#bc123c44,transparent 75%);padding:16px;font-family:monospace;color:#fff0ed}#bs-lucipurr section{width:min(580px,90vw);max-height:88vh;overflow:auto;box-sizing:border-box;padding:22px;background:#150e19ed;border:2px solid #db3e64;box-shadow:0 0 60px #c5003155;text-align:center}#bs-lucipurr h2{color:#ff6689;letter-spacing:5px;margin:0 0 14px}#bs-lucipurr p{line-height:1.5}#bs-lucipurr .balance{color:#f6de8f}#bs-lucipurr button{display:block;width:100%;padding:12px;margin:9px 0;border:1px solid #975c70;background:#261727;color:#fff;font:inherit;cursor:pointer}#bs-lucipurr button:focus,#bs-lucipurr button.active{outline:2px solid #ffe491;background:#502338}#bs-lucipurr button:disabled{opacity:.45}#bs-lucipurr small{font-size:11px;color:#c9a6b2}';document.head.appendChild(bsShrineStyle230);document.body.appendChild(bsShrineUi230);
bsShrineUi230.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')e.preventDefault()});
function bsRunGold230(){return Math.max(0,Math.floor((saved.coins||0)-(runStartCoins||0)))}
function bsShrineSound230(){const key=bsCatSounds230[Math.floor(Math.random()*bsCatSounds230.length)];bsPlaySfx(key,.85,0);return key}
function bsShrineOpen230(){const p=bsLucipurr230();if(!p||scene!=='play'||bsTransition228||bsShrineMenu230)return false;bsShrineMenu230={key:p.key,age:0,selection:0,confirm:null,message:null};bsShrineLatch230=p.key;bsShrineDrama230=2.5;shake=Math.max(shake,5);bsShrineRender230();return true}
function bsShrineClose230(){bsShrineMenu230=null;bsShrineUi230.hidden=true;for(const k in pressed)pressed[k]=false;checkpoint()}
function bsShrineActions230(){const m=bsShrineMenu230,rank=bsPoopTechRank();if(m.confirm)return[{label:'CONFIRM '+(m.confirm==='gold'?`${(rank+1)*100} GOLD`:'HALF MY CURRENT HP'),act:()=>bsShrinePay230(m.confirm)},{label:'GO BACK',act:()=>{m.confirm=null;bsShrineRender230()}}];
 const rows=[];if(!bsShrineClaims230[m.key])rows.push({label:'HEAR PROPHECY · FREE POWERUP',act:bsShrineGift230});if(rank<4&&!bsShrinePurchases232[m.key]){rows.push({label:`PAY ${(rank+1)*100} RUN GOLD`,disabled:bsRunGold230()<(rank+1)*100,act:()=>{m.confirm='gold';bsShrineRender230()}});rows.push({label:'SACRIFICE HALF CURRENT HP',act:()=>{m.confirm='blood';bsShrineRender230()}})}rows.push({label:'LEAVE THE CAT ALONE',act:bsShrineClose230});return rows}
function bsShrineRender230(){const m=bsShrineMenu230;if(!m)return;bsShrineUi230.hidden=false;const rank=bsPoopTechRank(),key=bsPoopTechNextKey(),name=rank<4?(key?BS_POOP_TECH_DEFS[key].name:BS_POOP_TECH_DEFS.evolved.name):'ALL FOUR TIERS OWNED';
 bsShrineUi230.querySelector('.speech').textContent=m.age<1.2?'Lucipurr demands a sacrifice… of blood.':m.message||(bsShrinePurchases232[m.key]?'One blessing per cat. Find another shrine for your next rank.':m.confirm==='blood'?`Offer ${Number((player.hp/2).toFixed(2))} HP. You keep half your current HP.`:rank<4?`Actually, ${(rank+1)*100} gold. Blood clogs the coin slot.`:'Your warranty is now spiritually void.');
 bsShrineUi230.querySelector('.balance').textContent=`${BS_CAVE_NAMES230[bsCaveTheme230()]} · ${name} · RUN GOLD ${bsRunGold230()} · HP ${Number(player.hp.toFixed(2))}`;
 const box=bsShrineUi230.querySelector('.actions');box.replaceChildren();const rows=bsShrineActions230();m.selection=Math.min(m.selection,rows.length-1);rows.forEach((row,i)=>{const b=document.createElement('button');b.textContent=row.label;b.disabled=!!row.disabled||m.age<1.2;b.classList.toggle('active',i===m.selection);b.onclick=()=>{if(bsShrineMenu230&&m.age>=1.2)row.act()};box.appendChild(b)});
}
function bsShrineGift230(){const m=bsShrineMenu230;if(!m||m.age<1.2||bsShrineClaims230[m.key])return false;bsShrineClaims230[m.key]=true;const sayings=['Your printer knows what you did.','The moon is an unpaid intern.','Your socks have formed a union.','A potato somewhere is disappointed in you.'];const kind=bsPickPowerup(),name=({deathRay:'DEATH RAY',magnet:'MAGNET MAYHEM',firewall:'FIREWALL BURST',overclock:'OVERCLOCK',ghost:'GHOST MODE',byteBomb:'BYTE BOMB'})[kind]||kind;m.message=sayings[Math.floor(Math.random()*sayings.length)]+' — LUCIPURR GIFT: '+name+'. Collect the labeled drop beside you.';specialDrops.push({x:player.x+22,y:player.y,kind,life:45,shrineReward234:name});bsShrineDrama230=2.5;shake=5;bsShrineSound230();checkpoint();bsShrineRender230();return true}
function bsShrinePay230(method){const m=bsShrineMenu230,rank=bsPoopTechRank();if(!m||m.age<1.2||m.confirm!==method||rank>=4||bsShrinePurchases232[m.key])return false;const price=(rank+1)*100;if(method==='gold'){if(bsRunGold230()<price)return false;saved.coins-=price}else if(method==='blood'){if(!(player.hp>0))return false;player.hp/=2}else return false;
 const key=bsPoopTechNextKey();applyUpgrade(key?bsPoopTechChoice(key):bsPoopEvoChoice());bsShrinePurchases232[m.key]=true;m.confirm=null;m.message=method==='blood'?'Payment accepted. Deliciously irresponsible.':'Payment accepted. No refunds. No gods. Only cats.';bsShrineDrama230=3;shake=7;bsShrineSound230();save();checkpoint();bsShrineRender230();return true}
const bsShrineInput230=input;input=()=>{if(!bsShrineMenu230)return bsShrineInput230();try{const m=bsShrineMenu230,rows=bsShrineActions230();if(pressed.p)return bsShrineClose230();if(m.age<1.2)return;if(pressed.ArrowDown||pressed.s)m.selection=(m.selection+1)%rows.length;if(pressed.ArrowUp||pressed.w)m.selection=(m.selection+rows.length-1)%rows.length;if(pressed.Enter||pressed[' ']){const row=rows[m.selection];if(!row.disabled)row.act()}else if(pressed.ArrowDown||pressed.s||pressed.ArrowUp||pressed.w)bsShrineRender230()}finally{for(const k in pressed)pressed[k]=false}};
const bsShrineUpdate230=update;update=dt=>{bsShrineClock230+=dt;if(scene==='play'){bsShrineDrama230=Math.max(0,bsShrineDrama230-dt)}if(bsShrineMenu230){if(scene!=='play'||!bsCave228){bsShrineClose230();return}const before=bsShrineMenu230.age;bsShrineMenu230.age+=dt;shake=Math.max(0,shake-dt*5);if(before<1.2&&bsShrineMenu230.age>=1.2)bsShrineRender230();return}const r=bsShrineUpdate230(dt);if(scene==='play'&&bsCave228&&!bsTransition228){const p=bsLucipurr230(),d=Math.hypot(player.x-p.x,player.y-p.y);if(d>100)bsShrineLatch230=null;if(d<46&&bsShrineLatch230!==p.key)bsShrineOpen230()}return r};
const bsShrineCheckpoint230=checkpoint;checkpoint=(...args)=>{const r=bsShrineCheckpoint230(...args);if(scene==='play'&&localStorage.byteSwarmRun){const d=JSON.parse(localStorage.byteSwarmRun);d.shrineClaims230=bsShrineClaims230;d.shrinePurchases232=bsShrinePurchases232;localStorage.byteSwarmRun=JSON.stringify(d)}return r};
const bsShrineReset230=reset;reset=(...args)=>{bsShrinePurchases232={};bsShrineClaims230={};bsShrineMenu230=null;bsShrineLatch230=null;bsShrineDrama230=0;bsShrineUi230.hidden=true;return bsShrineReset230(...args)};
// Restore after the asset gate actually finishes; legacy outer wrappers may drop its Promise.
let bsResumeSnapshot230=null,bsResumePromise230=null;
const bsShrineGate230=bsRunAfterAssets;
bsRunAfterAssets=(si,fn)=>{const snapshot=bsResumeSnapshot230;const promise=bsShrineGate230(si,()=>{const r=fn();if(snapshot&&scene==='play'){
 bsResetWorld228();const c=snapshot.cave228;if(c&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&Math.abs(c.x)<7100&&Math.abs(c.y)<7100){bsCave228=c;bsResolvePcgSolidCollision();bsSyncWorldCamera192()}
 bsShrinePurchases232=Object.fromEntries(Object.entries(snapshot.shrinePurchases232||{}).filter(([k,v])=>k.startsWith('cave:')&&v===true));bsCaveCooldown228=2;bsShrineClaims230=Object.fromEntries(Object.entries(snapshot.shrineClaims230||{}).filter(([k,v])=>k.startsWith('cave:')&&v===true));bsShrineLatch230=bsCave228?.key||null;
 for(const key of Object.keys(bsPoopTechState))bsPoopTechState[key]=!!snapshot.poopTech?.[key];bsPoopSplats=[];bsPoopPlayerPrev={x:player.x,y:player.y};checkpoint();
 }return r});if(snapshot)bsResumePromise230=promise;return promise};
const bsShrineResume230=resume;resume=(...args)=>{try{bsResumeSnapshot230=JSON.parse(localStorage.byteSwarmRun||'null')}catch{bsResumeSnapshot230=null}bsResumePromise230=null;try{const r=bsShrineResume230(...args);return bsResumePromise230||r}finally{bsResumeSnapshot230=null}};
window.ByteSwarmLucipurr230={statue:bsLucipurr230,open:bsShrineOpen230,pay:bsShrinePay230,gift:bsShrineGift230,close:bsShrineClose230};
