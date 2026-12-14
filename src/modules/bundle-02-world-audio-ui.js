'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-02-world-audio-ui.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/23-pcg-biome-audio.js
// ============================================================================
// Byte Swarm modular extraction: original lines 3045-3071.
// stage PCG biome/environment and audio expansion.

// === v0.8.10 STAGE PCG BIOME / CYBER ENVIRONMENT + AUDIO EXPANSION ===
// Twenty deterministic stage profiles. Each stage keeps its original floor art as the visual DNA,
// then PCG builds districts, color variants, cyber infrastructure, animated props and optional life.
// Decorative only: this pass does not alter player/enemy collision, spawn logic, or combat balance.
const BS_STAGE_PCG=[
 {name:'OVERCLOCK DISTRICT',region:480,propCell:190,propDensity:.58,life:'eyes',lifeDensity:.56,accents:['#55e8ff','#ff58b7','#83ffca'],tints:['#143956','#442448','#174b3f'],props:['server','relay','terminal','conduit'],detail:.82,glow:1.00},
 {name:'CACHE DRAINS',region:440,propCell:205,propDensity:.48,life:'fiber',lifeDensity:.48,accents:['#72ffc2','#ffb45f','#57d9ff'],tints:['#173d34','#463321','#17384a'],props:['vent','conduit','server','cooler'],detail:.70,glow:.88},
 {name:'SPIDER BUS',region:520,propCell:185,propDensity:.54,life:'fiber',lifeDensity:.62,accents:['#b184ff','#58e7ff','#ff67c3'],tints:['#33274d','#173d4b','#48263e'],props:['relay','dish','holo','conduit'],detail:.88,glow:1.06},
 {name:'OM NOMMINING OF THE LAMB',region:470,propCell:170,propDensity:.65,life:'sparks',lifeDensity:.42,accents:['#ffad63','#ff5d79','#64e4ff'],tints:['#4a2d1d','#173b49','#4a4220'],props:['crates','fan','cooler','server'],detail:.82,glow:.98},
 {name:'GLITCH GARDEN',region:410,propCell:210,propDensity:.44,life:'eyes',lifeDensity:.72,accents:['#ff68c4','#77ff9a','#7adfff'],tints:['#48233f','#21462e','#19394a'],props:['holo','terminal','relay','reactor'],detail:.92,glow:1.08},
 {name:'ARCADE GRID',region:500,propCell:185,propDensity:.58,life:'pulses',lifeDensity:.58,accents:['#59e7ff','#ffe96c','#ff5caa'],tints:['#173c50','#49431c','#49213a'],props:['terminal','holo','server','tower'],detail:.90,glow:1.10},
 {name:'KERNEL FOUNDRY',region:560,propCell:190,propDensity:.56,life:'sparks',lifeDensity:.62,accents:['#ff775c','#ffbd60','#5de6ff'],tints:['#4c241e','#49351f','#173b4b'],props:['vent','reactor','tower','cooler'],detail:.75,glow:1.12},
 {name:'COLD STORAGE',region:460,propCell:220,propDensity:.46,life:'crystals',lifeDensity:.52,accents:['#9cf5ff','#74aaff','#f2fbff'],tints:['#22414a','#243452','#39434d'],props:['server','cooler','terminal','panel'],detail:.68,glow:.90},
 {name:'PACKET MARSH',region:430,propCell:205,propDensity:.49,life:'reeds',lifeDensity:.66,accents:['#63ffd5','#a5ff62','#61bfff'],tints:['#174338','#33481f','#1a3850'],props:['relay','conduit','vent','terminal'],detail:.80,glow:.94},
 {name:'CRT GRAVEYARD',region:530,propCell:165,propDensity:.67,life:'pulses',lifeDensity:.38,accents:['#b28cff','#66d8ff','#ff6ba6'],tints:['#332a4b','#1b3c4c','#462439'],props:['terminal','crates','holo','fan'],detail:.86,glow:1.00},
 {name:'SOLAR ARRAY',region:620,propCell:230,propDensity:.50,life:'pulses',lifeDensity:.46,accents:['#ffd86d','#5fe6ff','#ff9b62'],tints:['#4a421e','#163e4d','#49301f'],props:['panel','relay','tower','conduit'],detail:.66,glow:.90},
 {name:'DEEP STORAGE',region:500,propCell:175,propDensity:.62,life:'fiber',lifeDensity:.35,accents:['#8cf0c1','#79b8ff','#eef7ff'],tints:['#254238','#26384b','#3d4247'],props:['server','crates','cooler','tower'],detail:.63,glow:.82},
 {name:'WIRE HIVE',region:390,propCell:215,propDensity:.42,life:'eyes',lifeDensity:.82,accents:['#ffe66f','#ff70c7','#61e9ff'],tints:['#49421f','#4a2540','#173d4c'],props:['relay','reactor','conduit','holo'],detail:.94,glow:1.12},
 {name:'FIREWALL BASTION',region:610,propCell:180,propDensity:.66,life:'sparks',lifeDensity:.34,accents:['#ff625c','#62e9ff','#ffba5c'],tints:['#4c211f','#173f4d','#49321f'],props:['tower','reactor','vent','server'],detail:.74,glow:1.15},
 {name:'HOLO BAZAAR',region:420,propCell:180,propDensity:.63,life:'pulses',lifeDensity:.55,accents:['#ff65c4','#63ebff','#b388ff'],tints:['#492440','#173e4c','#34284c'],props:['holo','terminal','relay','panel'],detail:.96,glow:1.18},
 {name:'NULL SECTOR',region:580,propCell:235,propDensity:.38,life:'crystals',lifeDensity:.42,accents:['#9e74ff','#d7f7ff','#647cff'],tints:['#2b2345','#344247','#222b4a'],props:['monolith','reactor','dish','conduit'],detail:.58,glow:1.06},
 {name:'BIOCHIP NURSERY',region:430,propCell:215,propDensity:.43,life:'eyes',lifeDensity:.76,accents:['#70ff9d','#65eaff','#ff73b8'],tints:['#20472d','#173f4c','#47243d'],props:['terminal','reactor','relay','server'],detail:.90,glow:1.05},
 {name:'MAINFRAME CATHEDRAL',region:650,propCell:200,propDensity:.56,life:'reeds',lifeDensity:.34,accents:['#ffe58a','#6ee9ff','#f5fbff'],tints:['#4a4027','#173d4a','#3c4144'],props:['tower','monolith','relay','holo'],detail:.76,glow:1.20},
 {name:'QUANTUM YARD',region:470,propCell:185,propDensity:.58,life:'crystals',lifeDensity:.58,accents:['#62d6ff','#ff67c7','#9a79ff'],tints:['#173b4d','#49243f','#2e274d'],props:['reactor','dish','panel','conduit'],detail:.92,glow:1.18},
 {name:'ROOT KERNEL',region:700,propCell:180,propDensity:.68,life:'pulses',lifeDensity:.50,accents:['#eafcff','#55e9ff','#ff5d79'],tints:['#394348','#173f4c','#4a2029'],props:['monolith','tower','reactor','server'],detail:1.00,glow:1.28}
];

// ============================================================================
// MERGED FROM: src/modules/24-pcg-density-variety.js
// ============================================================================
// Byte Swarm modular extraction: original lines 3072-3279.
// PCG density, prop variety, motion and environment systems.

// === v0.8.10 PCG DENSITY / VARIETY EXPANSION ===
// Keep each stage's authored PCG identity, but feed it a denser two-layer prop field,
// extra stage-specific cyber set dressing, and richer floor/living detail.
const BS_PCG_STAGE_EXTRAS=[
 ['building','beacon','scanner','kiosk'],
 ['pipe','generator','kiosk','beacon'],
 ['building','sign','scanner','drone'],
 ['generator','pipe','pylon','scrap'],
 ['kiosk','sign','beacon','drone'],
 ['building','sign','scanner','arcade'],
 ['generator','pylon','pipe','beacon'],
 ['cooler','scanner','kiosk','beacon'],
 ['pipe','pump','beacon','drone'],
 ['building','sign','scrap','scanner'],
 ['panelbank','pylon','beacon','scanner'],
 ['building','generator','pipe','kiosk'],
 ['sign','beacon','drone','scanner'],
 ['building','pylon','generator','pipe'],
 ['kiosk','sign','arcade','beacon'],
 ['monolith','scanner','pylon','drone'],
 ['generator','kiosk','beacon','drone'],
 ['building','sign','pylon','scanner'],
 ['generator','scanner','panelbank','drone'],
 ['building','generator','pylon','beacon']
];
const BS_PCG_PRIMARY_DENSITY_BOOST=1.16,BS_PCG_SECONDARY_DENSITY=.34,BS_PCG_LIFE_DENSITY_BOOST=1.14,BS_PCG_DETAIL_BOOST=1.18;
// Cached normalized scalars; menu changes refresh these, never save/config work per point.
let bsPcgTuning208={floorProps:1,mega:1,neon:1,traps:1,detail:1,traffic:1,grassPlacement:.65,grassFill:1,grassInteraction:1};
function bsGrassCluster208(gx,gy,si){
 const cx=Math.floor(gx/4),cy=Math.floor(gy/4),seed=31000+si*97;
 if(bgHash(cx,cy,seed)>=Math.min(1,.72*bsPcgTuning208.grassPlacement))return false;
 const dx=gx-cx*4-(.8+bgHash(cx,cy,seed+1)*1.4),dy=gy-cy*4-(.8+bgHash(cx,cy,seed+2)*1.4);
 return dx*dx+dy*dy<5.2;
}
function bsGrassBend208(g){
 if(!player||bsPcgTuning208.grassInteraction<=0)return 0;
 const dx=g.wx-player.x,dy=g.wy-player.y,d2=dx*dx+dy*dy;
 if(d2>=4356)return 0;const d=Math.sqrt(d2);
 return dx/(d||1)*(1-d/66)*5*bsPcgTuning208.grassInteraction;
}
const bsPcgTileCache=new Map();
function bsPcgCfg(si=stage){return BS_STAGE_PCG[((si%20)+20)%20]}
function bsPcgRegion(wx,wy,cfg=bsPcgCfg(),si=stage){
 const rx=Math.floor(wx/cfg.region),ry=Math.floor(wy/cfg.region),seed=7100+si*211,
       h=bgHash(rx,ry,seed),variant=Math.min(2,Math.floor(h*3)),energy=bgHash(rx,ry,seed+13),structure=bgHash(rx,ry,seed+29);
 return{rx,ry,variant,energy,structure,key:`${si}:${rx}:${ry}`}
}
function bsPcgTintedTile(si,variant){
 const key=`${si}:${variant}`,cached=bsPcgTileCache.get(key);if(cached)return cached;
 const atlasIndex=Math.floor(si/6),tileIndex=si%6,img=stageTileAtlases[atlasIndex];
 bsRequire(img&&img.complete&&img.naturalWidth>0,`PCG stage tile atlas unavailable for stage ${si+1}`,'render');
 const cols=3,rows=2,cw=Math.floor(img.width/cols),ch=Math.floor(img.height/rows),cv=document.createElement('canvas');
 cv.width=160;cv.height=160;const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 g.drawImage(img,(tileIndex%cols)*cw,Math.floor(tileIndex/cols)*ch,cw,ch,0,0,160,160);
 const cfg=bsPcgCfg(si),tint=cfg.tints[variant%cfg.tints.length],accent=cfg.accents[variant%cfg.accents.length];
 g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=.16;g.fillStyle=tint;g.fillRect(0,0,160,160);g.restore();
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=.055+.025*variant;g.fillStyle=accent;
 for(let y=18+variant*7;y<160;y+=42+variant*5)g.fillRect(0,y,160,1);
 for(let x0=27+variant*11;x0<160;x0+=58)g.fillRect(x0,0,1,160);
 g.restore();
 bsPcgTileCache.set(key,cv);return cv
}
function bsDrawPcgFloor(si){
 const cfg=bsPcgCfg(si),tile=160,pad=tile,fromX=Math.floor((camX-pad)/tile),toX=Math.floor((camX+W+pad)/tile),fromY=Math.floor((camY-pad)/tile),toY=Math.floor((camY+H+pad)/tile);
 x.save();x.imageSmoothingEnabled=false;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){
  const wx=gx*tile,wy=gy*tile,r=bsPcgRegion(wx+tile*.5,wy+tile*.5,cfg,si),cv=bsPcgTintedTile(si,r.variant);
  if(cv)x.drawImage(cv,Math.floor(wx-camX),Math.floor(wy-camY),tile+1,tile+1);
 }
 x.restore()
}
function bsDrawPcgDistricts(si){
 const cfg=bsPcgCfg(si),pad=cfg.region,fromX=Math.floor((camX-pad)/cfg.region),toX=Math.floor((camX+W+pad)/cfg.region),fromY=Math.floor((camY-pad)/cfg.region),toY=Math.floor((camY+H+pad)/cfg.region);
 x.save();x.imageSmoothingEnabled=false;
 for(let rx=fromX;rx<=toX;rx++)for(let ry=fromY;ry<=toY;ry++){
  const r=bsPcgRegion((rx+.5)*cfg.region,(ry+.5)*cfg.region,cfg,si),accent=cfg.accents[r.variant],sx=Math.floor(rx*cfg.region-camX),sy=Math.floor(ry*cfg.region-camY),m=24+Math.floor(r.energy*36),w=cfg.region-m*2,h=cfg.region-m*2;
  if(r.structure>.24){x.globalAlpha=.045+.025*r.energy;x.fillStyle='#050a13';x.fillRect(sx+m,sy+m,w,h);x.globalAlpha=.10;x.strokeStyle=accent;x.lineWidth=1;x.strokeRect(sx+m+.5,sy+m+.5,w-1,h-1)}
  x.globalAlpha=.10+.05*r.energy;x.fillStyle=accent;
  if(r.structure>.52){let ly=sy+Math.floor(cfg.region*(.28+.38*bgHash(rx,ry,8300+si)));x.fillRect(sx,ly,cfg.region,1);for(let q=0;q<cfg.region;q+=28)x.fillRect(sx+q,ly-2,7,1)}
  if(r.structure>.72){let lx=sx+Math.floor(cfg.region*(.25+.45*bgHash(rx,ry,8400+si)));x.fillRect(lx,sy,1,cfg.region);for(let q=0;q<cfg.region;q+=34)x.fillRect(lx-2,sy+q,1,8)}
 }
 x.restore()
}
function bsDrawPcgFloorDetails(si){
 const cfg=bsPcgCfg(si),cell=64,pad=cell,fromX=Math.floor((camX-pad)/cell),toX=Math.floor((camX+W+pad)/cell),fromY=Math.floor((camY-pad)/cell),toY=Math.floor((camY+H+pad)/cell);
 x.save();x.imageSmoothingEnabled=false;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){
  const roll=bgHash(gx,gy,8700+si*43),q=bsVisualScale();if(bsPcgTuning208.detail<=0||roll>=Math.min(1,Math.min(.94,(cfg.detail*BS_PCG_DETAIL_BOOST)*.72+.25)*(.45+.55*q)*bsPcgTuning208.detail*3))continue;
  const wx=gx*cell+8+bgHash(gx,gy,8711+si)*48,wy=gy*cell+8+bgHash(gx,gy,8723+si)*48,r=bsPcgRegion(wx,wy,cfg,si),accent=cfg.accents[r.variant],sx=Math.floor(wx-camX),sy=Math.floor(wy-camY),kind=Math.floor(bgHash(gx,gy,8731+si)*7);
  x.globalAlpha=.12+.07*bgHash(gx,gy,8741+si);x.fillStyle=accent;
  if(kind===0){let len=8+Math.floor(bgHash(gx,gy,8753+si)*18);x.fillRect(sx,sy,len,1);x.fillRect(sx+len-1,sy-4,1,5);x.fillRect(sx+len-3,sy-4,4,1)}
  else if(kind===1){x.strokeStyle=accent;x.strokeRect(sx,sy,8+(gx&3)*2,6+(gy&3)*2);x.fillRect(sx+2,sy+2,2,1)}
  else if(kind===2){for(let q=0;q<4;q++)x.fillRect(sx+q*3,sy+(q&1),1,5)}
  else if(kind===3){x.fillRect(sx,sy,2,2);x.globalAlpha*=.55;x.fillRect(sx-4,sy,10,1);x.fillRect(sx,sy-4,1,10)}
  else if(kind===4){for(let q=0;q<3;q++){x.strokeStyle=accent;x.strokeRect(sx+q*5,sy-(q&1)*2,4,4);x.fillRect(sx+q*5+1,sy-(q&1)*2+1,2,1)}}
  else if(kind===5){let len=10+Math.floor(bgHash(gx,gy,8761+si)*14);x.fillRect(sx,sy,len,1);for(let q=2;q<len;q+=5)x.fillRect(sx+q,sy-2,1,5);x.globalAlpha*=.7;x.fillRect(sx+len,sy-1,3,3)}
  else{for(let q=0;q<6;q++){let xx=sx+Math.floor(bgHash(gx+q,gy,8773+si)*14)-7,yy=sy+Math.floor(bgHash(gx,gy+q,8781+si)*10)-5;x.fillRect(xx,yy,1+(q&1),1)}}
 }
 x.restore()
}
function bsPcgPropPoint(gx,gy,cfg=bsPcgCfg(),si=stage,layer=0){
 const seed=9100+si*137+layer*1907,
       density=layer===0?Math.min(.92,cfg.propDensity*BS_PCG_PRIMARY_DENSITY_BOOST+.035):Math.min(.52,BS_PCG_SECONDARY_DENSITY+cfg.propDensity*.16),
       roll=bgHash(gx,gy,seed);if(roll>=Math.min(1,density*bsPcgTuning208.floorProps))return null;
 const cell=layer===0?cfg.propCell:Math.max(112,Math.floor(cfg.propCell*.72)),
       jx=(bgHash(gx,gy,seed+11)-.5)*cell*.62,jy=(bgHash(gx,gy,seed+17)-.5)*cell*.62,
       wx=gx*cell+cell*.5+jx,wy=gy*cell+cell*.5+jy,r=bsPcgRegion(wx,wy,cfg,si),
       extras=BS_PCG_STAGE_EXTRAS[si]||[],pool=layer===0?cfg.props.concat(extras):extras.concat(cfg.props),
       type=pool[Math.floor(bgHash(gx,gy,seed+23)*pool.length)%pool.length],
       scale=(layer===0?.72:.55)+bgHash(gx,gy,seed+31)*(layer===0?.76:.55),phase=bgHash(gx,gy,seed+37)*Math.PI*2;
 return{gx,gy,wx,wy,type,scale,phase,variant:r.variant,layer,key:`prop:${si}:${layer}:${gx}:${gy}`}
}
function bsForVisiblePcgProps(fn,margin=70){
 const cfg=bsPcgCfg();
 for(let layer=0;layer<2;layer++){
  const cell=layer===0?cfg.propCell:Math.max(112,Math.floor(cfg.propCell*.72)),
        fromX=Math.floor((camX-margin)/cell)-1,toX=Math.floor((camX+W+margin)/cell)+1,
        fromY=Math.floor((camY-margin)/cell)-1,toY=Math.floor((camY+H+margin)/cell)+1;
  // Solid props must remain visible at every quality level. Density thinning here
  // previously hid their artwork without removing their player collision footprint.
  for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){let p=bsPcgPropPoint(gx,gy,cfg,stage,layer);if(p)fn(p,cfg)}
 }
}
// Cheap fake-light bridge for the WebGL presenter. Only strongly emissive PCG props are
// eligible and only a handful of the nearest/strongest visible ones survive each frame.
const BS_PCG_LIGHT_TYPES=new Set(['beacon','reactor','sign','pylon']);
function bsPcgLightFromProp(p,cfg){
 if(!p||!BS_PCG_LIGHT_TYPES.has(p.type))return null;
 const s=p.scale,a=cfg.accents[p.variant%cfg.accents.length],b=cfg.accents[(p.variant+1)%cfg.accents.length];
 let ox=0,oy=-12*s,r=86,intensity=.72,col=a;
 if(p.type==='beacon'){oy=-25*s;r=112;intensity=.92;col=a}
 else if(p.type==='reactor'){oy=-4*s;r=102;intensity=.82;col=a}
 else if(p.type==='sign'){oy=-17*s;r=92;intensity=.72;col=a}
 else if(p.type==='pylon'){oy=-34*s;r=96;intensity=.78;col=b}
 return{wx:p.wx+ox,wy:p.wy+oy,radius:r*Math.max(.72,Math.min(1.35,s)),intensity,color:col,phase:p.phase,key:p.key}
}
let bsPcgLightCacheKey='',bsPcgLightCache=[];
function bsFramePcgLights(){
 const q=bsVisualScale(),key=`${stage}|${time||0}|${camX}|${camY}|${q}`;if(key===bsPcgLightCacheKey)return bsPcgLightCache;
 const out=[];bsForVisiblePcgProps((p,cfg)=>{let L=bsPcgLightFromProp(p,cfg);if(!L)return;let sx=L.wx-camX,sy=L.wy-camY;if(sx<-220||sx>W+220||sy<-220||sy>H+220)return;let cx=sx-W*.5,cy=sy-H*.5;L.score=L.intensity*L.radius-Math.hypot(cx,cy)*.12;out.push(L)},220);
 out.sort((a,b)=>b.score-a.score);bsPcgLightCacheKey=key;bsPcgLightCache=out;return out
}
function bsVisiblePcgLights(maxLights=6){return bsFramePcgLights().slice(0,Math.max(0,maxLights|0))}
function bsNearestPcgLampWorld(wx,wy,maxDist=190){
 let best=null,bd=maxDist;for(const L of bsFramePcgLights()){let d=Math.hypot(L.wx-wx,L.wy-wy);if(d<bd){bd=d;best=L}}if(best)return{...best,distance:bd};return null
}
function bsPcgGlow(px,py,col,r=18,a=.12){
 x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='lighter';let g=x.createRadialGradient(px,py,1,px,py,r);g.addColorStop(0,col);g.addColorStop(.22,col);g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=a;x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2);x.restore()
}
function bsDrawPcgProp(p,cfg,scatterOnly=false){
 const sx=Math.round(p.wx-camX),sy=Math.round(p.wy-camY),s=p.scale,a=cfg.accents[p.variant%cfg.accents.length],b=cfg.accents[(p.variant+1)%cfg.accents.length],dark='#0b101b',body='#182238',t=time||0;
 if(scatterOnly){if(!['crates','conduit','pipe','scrap'].includes(p.type))bsPcgGlow(sx,sy-8*s,a,28*s,.09*cfg.glow);return}
 x.save();x.translate(sx,sy);x.imageSmoothingEnabled=false;
 const glow=(gx,gy,r=18,alpha=.12,col=a)=>bsPcgGlow(sx+gx,sy+gy,col,r*s,alpha*cfg.glow);
 if(p.type==='server'){
  let w=18*s,h=30*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+2,-h+2,w-4,h-4);x.globalAlpha=.65;x.fillStyle=a;for(let q=0;q<4;q++)x.fillRect(-w/2+4,-h+6+q*6,w-8,1);x.globalAlpha=1;x.fillStyle=b;x.fillRect(w/2-5,-h+4,2,2);glow(w/2-4,-h+5,13,.10,b)
 }else if(p.type==='relay'||p.type==='dish'){
  let h=28*s;x.fillStyle=dark;x.fillRect(-3*s,-h,6*s,h);x.fillStyle=body;x.fillRect(-1*s,-h,2*s,h);x.strokeStyle=a;x.globalAlpha=.8;x.beginPath();x.arc(0,-h,8*s,p.phase+t*.22,p.phase+t*.22+Math.PI*1.2);x.stroke();x.globalAlpha=1;x.fillStyle=b;x.fillRect(-1,-h-1,3,3);glow(0,-h,17,.13,b)
 }else if(p.type==='terminal'){
  let w=20*s,h=24*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+2,-h+2,w-4,h-4);x.fillStyle=a;x.globalAlpha=.68;x.fillRect(-w/2+4,-h+5,w-8,7*s);x.globalAlpha=.9;x.fillStyle='#efffff';let scan=((t*8+p.phase*5)%(Math.max(2,7*s)))|0;x.fillRect(-w/2+5,-h+5+scan,w-10,1);x.globalAlpha=1;glow(0,-h+8*s,19,.12,a)
 }else if(p.type==='holo'){
  let w=24*s,h=22*s;x.fillStyle=dark;x.fillRect(-w/2,0,w,3*s);x.globalAlpha=.18;x.fillStyle=a;x.fillRect(-w/2,-h,w,h);x.globalAlpha=.75;x.strokeStyle=a;x.strokeRect(-w/2,-h,w,h);let yy=-h+((t*9+p.phase*4)%h);x.fillStyle='#efffff';x.globalAlpha=.4;x.fillRect(-w/2+2,yy,w-4,1);x.globalAlpha=1;glow(0,-h*.45,24,.10,a)
 }else if(p.type==='conduit'){
  x.fillStyle=dark;x.fillRect(-20*s,-3*s,40*s,6*s);x.fillStyle=body;x.fillRect(-19*s,-1*s,38*s,2*s);x.fillStyle=a;x.globalAlpha=.5;x.fillRect(-15*s,0,30*s,1);x.globalAlpha=1;for(let q=-1;q<=1;q++)x.fillRect(q*9*s-1,-2*s,2,4*s)
 }else if(p.type==='vent'||p.type==='cooler'||p.type==='fan'){
  let r=11*s;x.fillStyle=dark;x.fillRect(-r,-r,r*2,r*2);x.strokeStyle=a;x.globalAlpha=.55;x.strokeRect(-r+2,-r+2,r*2-4,r*2-4);x.translate(0,0);x.rotate(t*(p.type==='fan'?1.9:1.0)+p.phase);x.globalAlpha=.65;x.fillStyle=body;for(let q=0;q<4;q++){x.rotate(Math.PI/2);x.fillRect(1,-2,7*s,4)}x.globalAlpha=1;glow(0,0,15,.07,a)
 }else if(p.type==='reactor'){
  let r=12*s;x.fillStyle=dark;x.beginPath();x.arc(0,-4*s,r,0,Math.PI*2);x.fill();x.strokeStyle=a;x.globalAlpha=.8;x.beginPath();x.arc(0,-4*s,r*.72,t*.5+p.phase,t*.5+p.phase+Math.PI*1.45);x.stroke();x.fillStyle='#f4ffff';x.globalAlpha=.85;x.fillRect(-2*s,-6*s,4*s,4*s);x.globalAlpha=1;glow(0,-4*s,27,.16,a)
 }else if(p.type==='tower'||p.type==='monolith'){
  let w=(p.type==='monolith'?22:28)*s,h=(p.type==='monolith'?42:34)*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+2,-h+2,w-4,h-4);x.fillStyle=a;x.globalAlpha=.48;x.fillRect(-w/2+3,-h+4,2,h-8);x.fillRect(w/2-5,-h+4,2,h-8);x.globalAlpha=.75;for(let q=0;q<3;q++)if(((q+Math.floor(t*2+p.phase))&1)===0)x.fillRect(-3*s,-h+7*s+q*8*s,6*s,2*s);x.globalAlpha=1;glow(0,-h*.58,22,.10,a)
 }else if(p.type==='panel'){
  let w=30*s,h=14*s;x.save();x.transform(1,-.15,0,1,0,0);x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle='#17304a';x.fillRect(-w/2+2,-h+2,w-4,h-4);x.strokeStyle=a;x.globalAlpha=.55;for(let q=-1;q<=1;q++)x.strokeRect(q*w/3-4*s,-h+3,8*s,h-6);x.restore();x.globalAlpha=1;glow(0,-h*.55,17,.06,a)
 }else if(p.type==='building'){
  let w=(30+((p.gx+p.gy)&1)*8)*s,h=(38+((p.gx-p.gy)&3)*5)*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+2,-h+3,w-4,h-3);x.fillStyle=a;x.globalAlpha=.28;x.fillRect(-w/2+3,-h+5,2,h-9);x.fillRect(w/2-5,-h+5,2,h-9);x.globalAlpha=.72;for(let yy=-h+8;yy<-6;yy+=7*s)for(let xx=-w/2+6;xx<w/2-4;xx+=7*s)if((Math.floor(xx+yy+p.gx+p.gy)&1)===0)x.fillRect(xx,yy,3*s,2*s);x.globalAlpha=1;x.fillStyle=b;x.fillRect(-3*s,-h-4*s,6*s,4*s);glow(0,-h*.56,30,.10,a);glow(0,-h-2*s,14,.11,b)
 }else if(p.type==='beacon'){
  let h=24*s;x.fillStyle=dark;x.fillRect(-3*s,-h,6*s,h);x.fillStyle=body;x.fillRect(-1*s,-h+3,2*s,h-3);let blink=.45+.55*(Math.sin(t*4+p.phase)>.15?1:0);x.globalAlpha=blink;x.fillStyle=a;x.fillRect(-3*s,-h-3*s,6*s,4*s);x.globalAlpha=1;glow(0,-h-1*s,22,.14*blink,a)
 }else if(p.type==='scanner'){
  let w=28*s,h=10*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+2,-h+2,w-4,h-4);let scan=-w/2+3+((t*14+p.phase*9)%(w-6));x.fillStyle=a;x.globalAlpha=.9;x.fillRect(Math.round(scan),-h+3,2,h-6);x.globalAlpha=1;glow(scan,-h*.55,13,.10,a)
 }else if(p.type==='kiosk'||p.type==='arcade'){
  let w=(p.type==='arcade'?18:16)*s,h=(p.type==='arcade'?28:22)*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+2,-h+2,w-4,h-4);x.fillStyle=a;x.globalAlpha=.72;x.fillRect(-w/2+4,-h+4,w-8,8*s);x.fillStyle=b;x.globalAlpha=.9;x.fillRect(-2*s,-h+7*s,4*s,2*s);x.globalAlpha=1;glow(0,-h+8*s,18,.13,a)
 }else if(p.type==='generator'||p.type==='pump'){
  let w=24*s,h=16*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+2,-h+2,w-4,h-4);x.strokeStyle=a;x.globalAlpha=.72;x.beginPath();x.arc(-5*s,-h*.55,5*s,t*1.4+p.phase,t*1.4+p.phase+Math.PI*1.45);x.stroke();x.fillStyle=b;x.fillRect(4*s,-h+5,5*s,3*s);x.globalAlpha=1;glow(-5*s,-h*.55,18,.10,a)
 }else if(p.type==='pipe'){
  let vertical=((p.gx+p.gy)&1)===0;x.fillStyle=dark;if(vertical){x.fillRect(-4*s,-28*s,8*s,28*s);x.fillStyle=body;x.fillRect(-2*s,-27*s,4*s,26*s);let yy=-26*s+((t*9+p.phase*4)%(24*s));x.fillStyle=a;x.globalAlpha=.8;x.fillRect(-2*s,yy,4*s,2*s)}else{x.fillRect(-24*s,-5*s,48*s,10*s);x.fillStyle=body;x.fillRect(-23*s,-3*s,46*s,6*s);let xx=-22*s+((t*10+p.phase*5)%(44*s));x.fillStyle=a;x.globalAlpha=.8;x.fillRect(xx,-3*s,3*s,6*s)}x.globalAlpha=1
 }else if(p.type==='pylon'){
  let h=34*s;x.strokeStyle=body;x.lineWidth=Math.max(1,2*s);x.beginPath();x.moveTo(-12*s,0);x.lineTo(0,-h);x.lineTo(12*s,0);x.moveTo(-8*s,-10*s);x.lineTo(8*s,-10*s);x.moveTo(-5*s,-21*s);x.lineTo(5*s,-21*s);x.stroke();x.fillStyle=a;x.globalAlpha=.85;x.fillRect(-2*s,-h-2*s,4*s,4*s);x.globalAlpha=1;glow(0,-h,18,.11,a)
 }else if(p.type==='sign'){
  let w=30*s,h=16*s;x.fillStyle=dark;x.fillRect(-2*s,-7*s,4*s,7*s);x.globalAlpha=.18;x.fillStyle=a;x.fillRect(-w/2,-h-7*s,w,h);x.globalAlpha=.8;x.strokeStyle=a;x.strokeRect(-w/2,-h-7*s,w,h);x.fillStyle=b;let pulse=((Math.floor(t*3+p.phase)&1)?1:.55);x.globalAlpha=pulse;x.fillRect(-w/2+4,-h-2*s,w-8,2*s);x.globalAlpha=1;glow(0,-h*.55-7*s,25,.10,a)
 }else if(p.type==='drone'){
  let bob=Math.sin(t*2.8+p.phase)*3*s,orbit=Math.sin(t*.9+p.phase)*5*s;x.fillStyle=dark;x.fillRect(orbit-7*s,bob-11*s,14*s,5*s);x.fillStyle=body;x.fillRect(orbit-5*s,bob-10*s,10*s,3*s);x.fillStyle=a;x.fillRect(orbit-1*s,bob-12*s,2*s,2*s);x.fillStyle=b;x.globalAlpha=.8;x.fillRect(orbit-8*s,bob-9*s,2*s,1);x.fillRect(orbit+6*s,bob-9*s,2*s,1);x.globalAlpha=1;glow(orbit,bob-10*s,16,.10,a)
 }else if(p.type==='panelbank'){
  let w=34*s,h=16*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);for(let q=0;q<3;q++){x.fillStyle='#17304a';x.fillRect(-w/2+2+q*11*s,-h+2,9*s,h-4);x.strokeStyle=a;x.globalAlpha=.5;x.strokeRect(-w/2+3+q*11*s,-h+3,7*s,h-6)}x.globalAlpha=1;glow(0,-h*.55,22,.06,a)
 }else if(p.type==='scrap'){
  x.fillStyle=dark;for(let q=0;q<5;q++){let ox=(q-2)*6*s,oy=-((q*3+p.gx)&5)*s;x.fillRect(ox-4*s,oy-8*s,8*s,8*s);x.strokeStyle=q&1?a:b;x.globalAlpha=.25;x.strokeRect(ox-3*s,oy-7*s,6*s,6*s)}x.globalAlpha=1
 }else if(p.type==='crates'){
  x.fillStyle=dark;for(let q=0;q<3;q++){let ox=(q-1)*8*s,oy=-(q&1)*5*s;x.fillRect(ox-5*s,oy-10*s,10*s,10*s);x.strokeStyle=a;x.globalAlpha=.28;x.strokeRect(ox-4*s,oy-9*s,8*s,8*s)}x.globalAlpha=1
 }
 x.restore()
}
function bsDrawPcgProps(){bsForVisiblePcgProps((p,cfg)=>bsDrawPcgProp(p,cfg,false))}
function bsDrawPcgFogScatter(){bsForVisiblePcgProps((p,cfg)=>bsDrawPcgProp(p,cfg,true),110)}
function bsPcgLifePoint(gx,gy,cfg=bsPcgCfg(),si=stage){
 if(cfg.life==='none'||!bsGrassCluster208(gx,gy,si)||bsPcgTuning208.grassFill<=0)return null;
 const seed=10100+si*173,roll=bgHash(gx,gy,seed);if(roll>=Math.min(1,Math.min(.94,cfg.lifeDensity*BS_PCG_LIFE_DENSITY_BOOST+.025)*bsPcgTuning208.grassFill))return null;
 if(cfg.life==='eyes')return bsWireClusterPoint(gx,gy);
 const cell=54,wx=gx*cell+27+(bgHash(gx,gy,seed+11)-.5)*28,wy=gy*cell+27+(bgHash(gx,gy,seed+17)-.5)*28,phase=bgHash(gx,gy,seed+23)*Math.PI*2,variant=Math.floor(bgHash(gx,gy,seed+29)*3),size=.75+bgHash(gx,gy,seed+31)*.8;
 return{gx,gy,wx,wy,phase,variant,size,key:`life:${si}:${cfg.life}:${gx}:${gy}`}
}
function bsDrawPcgLife(g,cfg){
 if(!g||bsDestroyedGrass.has(g.key))return;if(cfg.life==='eyes'){bsDrawWireCluster(g);return}
 const sx=Math.round(g.wx-camX),sy=Math.round(g.wy-camY);if(sx<-20||sx>W+20||sy<-20||sy>H+20)return;
 const a=cfg.accents[g.variant%cfg.accents.length],b=cfg.accents[(g.variant+1)%cfg.accents.length],t=time||0,sway=Math.sin(t*2.0+g.phase)*2*g.size;
 x.save();x.translate(sx,sy);x.imageSmoothingEnabled=false;
 x.transform(1,0,-bsGrassBend208(g)/18,1,0,0);
 if(cfg.life==='fiber'){
  x.globalAlpha=.7;x.fillStyle='#111827';x.fillRect(-4,0,8,1);for(let i=0;i<4;i++){let xx=(i-1.5)*2,hh=5+i*2;x.fillStyle=a;for(let q=0;q<hh;q++)x.fillRect(Math.round(xx+sway*q/hh*.35),-q,1,1);x.fillStyle=b;x.fillRect(Math.round(xx+sway*.35),-hh,2,2)}
 }else if(cfg.life==='reeds'){
  x.globalAlpha=.65;for(let i=0;i<5;i++){let xx=(i-2)*2,hh=6+((i+g.variant)%5);x.fillStyle=a;x.fillRect(xx,-hh,1,hh);x.fillStyle=b;x.fillRect(xx+Math.round(sway*.25),-hh,1,2)}
 }else if(cfg.life==='sparks'){
  x.globalAlpha=.55;x.fillStyle='#151b24';x.fillRect(-5,-1,10,3);x.fillStyle=a;for(let i=0;i<3;i++){let yy=-2-((t*(8+i*3)+g.phase*10+i*7)%15),xx=Math.sin(t*3+i+g.phase)*4;x.fillRect(Math.round(xx),Math.round(yy),1,2)}
 }else if(cfg.life==='crystals'){
  let pulse=.55+.35*Math.sin(t*2.5+g.phase);x.globalAlpha=.5+pulse*.2;x.fillStyle=a;x.fillRect(-1,-7*g.size,3,7*g.size);x.fillRect(-4,-4*g.size,2,4*g.size);x.fillStyle=b;x.fillRect(0,-7*g.size,1,5*g.size);x.globalAlpha=1;bsPcgGlow(sx,sy-5*g.size,a,12*g.size,.055*cfg.glow)
 }else if(cfg.life==='pulses'){
  x.globalAlpha=.35;x.fillStyle=a;x.fillRect(-7,0,14,1);let px=-7+((t*(8+g.variant*2)+g.phase*6)%14);x.globalAlpha=.9;x.fillStyle=b;x.fillRect(Math.round(px),-1,2,3)
 }
 x.restore()
}
function bsDrawPcgLifeField(){
 if(!bsGrassEnabled193())return;
 const cfg=bsPcgCfg(),cell=54,pad=30,fromX=Math.floor((camX-pad)/cell)-1,toX=Math.floor((camX+W+pad)/cell)+1,fromY=Math.floor((camY-pad)/cell)-1,toY=Math.floor((camY+H+pad)/cell)+1;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){let q=bsVisualScale();if(q<.999&&bgHash(gx,gy,15800+stage*37)>(.38+.62*q))continue;let g=bsPcgLifePoint(gx,gy,cfg,stage);if(g)bsDrawPcgLife(g,cfg)}
}
// Make blast-reactive procedural life use the same run-local destroyed set as the original wire grass.
const _bsBlastTerrain0800=bsBlastTerrain;
bsBlastTerrain=(cx,cy,radius,power=1)=>{
 _bsBlastTerrain0800(cx,cy,radius,power);if(!bsGrassEnabled193())return;const cfg=bsPcgCfg(),cell=54,fromX=Math.floor((cx-radius)/cell)-1,toX=Math.floor((cx+radius)/cell)+1,fromY=Math.floor((cy-radius)/cell)-1,toY=Math.floor((cy+radius)/cell)+1;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){let g=bsPcgLifePoint(gx,gy,cfg,stage);if(g&&!bsDestroyedGrass.has(g.key)&&(g.wx-cx)**2+(g.wy-cy)**2<=radius*radius)bsDestroyedGrass.add(g.key)}
};
// Replace the old repeated-floor background with per-stage PCG districts and stage-authored props.
drawBackground=function(){
 const si=((stage%20)+20)%20,state=bsWeatherStateAt(time||0);rect(0,0,W,H,C.night);
 bsDrawPcgFloor(si);bsDrawPcgDistricts(si);bsDrawPcgFloorDetails(si);bsDrawWeatherGroundAccumulation(state);bsWeatherGroundShadow(state);
 for(const m of bsScorches)bsDrawScorch(m);
 bsDrawPcgTraffic(si);bsDrawPcgLifeField();bsDrawPcgProps();bsDrawNeonTechLayer();bsDrawStageTraps();bsDrawPcgMegaProps(si);
};
// Fog already proved the fake-volumetric trick works; let generated emissives participate too.
const _bsDrawPixelFog0800=bsDrawPixelFog;
bsDrawPixelFog=(t)=>{_bsDrawPixelFog0800(t);bsDrawPcgFogScatter()};

// ============================================================================
// MERGED FROM: src/modules/25-source-bgm-ranged.js
// ============================================================================
// Byte Swarm modular extraction: original lines 3280-3402.
// source BGM integration and ranged-fire reliability fixes.

// === v0.7.80 SOURCE BGM + RANGED FIRE RELIABILITY PASS ===
// Source music files expected in assets/BGM/:
// BGM-1.mp3 ... BGM-20.mp3, BGM-boss-1.mp3 ... BGM-boss-10.mp3, BGM-start-screen.mp3
// Each stage uses its same-numbered track; every boss encounter randomly locks one of ten boss tracks.
const bsBgmPaths={start:'assets/BGM/BGM-start-screen.mp3'};
for(let i=1;i<=20;i++)bsBgmPaths[`stage${i}`]=`assets/BGM/BGM-${i}.mp3`;
for(let i=1;i<=10;i++)bsBgmPaths[`boss${i}`]=`assets/BGM/BGM-boss-${i}.mp3`;
const bsBgmElement=window.ByteSwarmBootstrap?.bgm;bsRequire(bsBgmElement instanceof HTMLAudioElement,'Bootstrap BGM element is missing','audio');
bsBgmElement.loop=true;
bsBgmElement.preload='auto';
bsBgmElement.playsInline=true;
let bsBgmNode=null,bsBgmTrackNode=null,bsBgmKey=bsBgmElement.src?'start':null,bsBgmFailedKey=null,bsBossMusicPick=1,bsBossWasActive=false;
const bsBgmLocalFile=location.protocol==='file:';
const bsBgmBuffered205=!bsBgmLocalFile;
// Hosted BGM uses the existing AudioContext, not HTML media transport.
// One retained decoded track and one serial load; no soundtrack-sized cache.
const bsBufferBgm205={buffer:null,bufferKey:null,source:null,offset:0,startedAt:0,loading:null,loadingKey:null,abort:null,failed:new Set(),stats:{loads:0,decodedBytes:0,maxDecodedBytes:0,decodeMs:0,starts:0,stops:0,discardedLoads:0}};
function bsBufferedBgmPosition205(){const s=bsBufferBgm205;return s.buffer?((s.offset+(s.source?Math.max(0,audio.currentTime-s.startedAt):0))%s.buffer.duration):0}
function bsStopBufferedBgm205(clearKey=false){
 const s=bsBufferBgm205;bsBgmSilenced182=true;bsSyncDirectBgmVolume();
 if(s.source){s.offset=bsBufferedBgmPosition205();const node=s.source;s.source=null;node.onended=null;node.stop();node.disconnect();node.buffer=null;s.stats.stops++;bsBgmStats182.pauseRequests++}
 bsBgmPlaying187=false;bsBgmPlayPending182=null;
 if(clearKey){bsBgmKey=null;s.buffer=null;s.bufferKey=null;s.offset=0;s.stats.decodedBytes=0;s.abort?.abort()}
}
function bsStartBufferedBgm205(key){
 if(!key||key==='__PAUSE__')return;
 if(saved?.music===false||(saved?.musicVolume??10)<=0||document.hidden){bsStopBufferedBgm205();return}
 const s=bsBufferBgm205;
 if(bsBgmKey!==key){bsStopBufferedBgm205(true);bsBgmKey=key;bsBgmFailedKey=null}
 bsBgmSilenced182=false;bsSyncDirectBgmVolume();
 if(!audio||audio.state!=='running'||!bsBgmTrackNode||s.source||s.failed.has(key))return;
 if(s.bufferKey!==key){bsLoadBufferedBgm205(key);return}
 const node=audio.createBufferSource();node.buffer=s.buffer;node.loop=true;node.connect(bsBgmTrackNode);
 s.startedAt=audio.currentTime;s.source=node;
 try{node.start(0,s.offset);s.stats.starts++;bsBgmStats182.playRequests++;bsBgmStats182.playSettled++;bsBgmPlaying187=true;bsBgmPlayPending182=null;}
 catch(error){s.source=null;node.disconnect();bsBgmPlaying187=false;s.failed.add(key);bsBgmFailedKey=key;bsRuntime.fatal('audio:bgm-buffer:'+key,error)}
}
function bsLoadBufferedBgm205(key){
 const s=bsBufferBgm205;if(s.loading||s.failed.has(key))return;
 const context=audio,controller=new AbortController();s.abort=controller;s.loadingKey=key;s.stats.loads++;
 let timer;const task=(async()=>{
  try{
   timer=setTimeout(()=>controller.abort(),20000);
   const response=await fetch(bsBgmPaths[key],{signal:controller.signal});if(!response.ok)throw Error('Required music fetch failed: '+response.status);
   const bytes=await response.arrayBuffer();clearTimeout(timer);
   if(bsBgmKey!==key){s.stats.discardedLoads++;return}
   const start=performance.now(),buffer=await context.decodeAudioData(bytes);s.stats.decodeMs+=performance.now()-start;
   if(bsBgmKey!==key||audio!==context){s.stats.discardedLoads++;return}
   if(!buffer.duration||!Number.isFinite(buffer.duration))throw Error('Invalid decoded music duration');
   s.buffer=buffer;s.bufferKey=key;s.offset=0;s.stats.decodedBytes=buffer.length*buffer.numberOfChannels*4;s.stats.maxDecodedBytes=Math.max(s.stats.maxDecodedBytes,s.stats.decodedBytes);
   
   // Playback is decided by the next normal music tick. A late load cannot resume
   // a paused, hidden, muted or superseded scene from its async continuation.
  }catch(error){if(bsBgmKey!==key){s.stats.discardedLoads++;return}s.failed.add(key);bsBgmFailedKey=key;bsRuntime.fatal('audio:bgm-buffer:'+key,error)}
  finally{clearTimeout(timer);s.loading=null;s.loadingKey=null;s.abort=null}
 })();s.loading=task;return task;
}
function bsBufferedBgmSnapshot205(){const s=bsBufferBgm205;return{...bsBgmStats182,backend:'decoded-buffer',phases:JSON.parse(JSON.stringify(bsBgmPhases187)),silenced:bsBgmSilenced182,pendingPlay:!!s.loading,paused:!s.source,muted:bsBgmSilenced182||saved?.music===false||(saved?.musicVolume??10)<=0,readyState:s.buffer?4:0,currentTime:bsBufferedBgmPosition205(),track:bsBgmKey,buffer:{...s.stats,loadingKey:s.loadingKey,retainedTracks:s.buffer?1:0},note:'Hosted Web Audio BGM: no HTML media play/load/pause on scene transitions. One retained track; serial decode. Pause preserves offset.'}}
function bsBgmDiagnosticState205(){const s=bsBgmSnapshot182();return{backend:s.backend||'html-media',track:s.track,paused:s.paused,pending:s.pendingPlay,readyState:s.readyState,currentTime:s.currentTime??bsBgmElement.currentTime,context:audio?.state||null}}

let bsBgmSilenced182=false,bsBgmPlayPending182=null,bsBgmPlaySeq182=0,bsBgmRetryAt182=0;
const bsBgmStats182={ticks:0,playRequests:0,playSettled:0,playRejected:0,pauseRequests:0,volumeWrites:0,lastPlaySettleMs:null,lastPauseCallMs:null,lastPauseEventMs:null,pauseRequestedAt:null};
let bsBgmPlaying187=false,bsBgmVolumeState187=null;
const bsBgmPhases187={};
function bsMusicPhase187(label,fn){return fn()}
// Full-track EBU R128 measurements use the loudest early-stage song (stage 3,
// -13.42 LUFS) as the ceiling. Quieter music is preserved; only louder tracks
// are attenuated so late stages stop jumping above the established mix.
const BS_BGM_TRACK_GAIN=Object.freeze({stage9:.627,stage11:.906,stage12:.855,stage14:.601,stage15:.605,stage16:.729,stage20:.484,boss2:.671,boss6:.976,boss9:.987});
function bsBgmTrackGain(key=bsBgmKey){let gain=BS_BGM_TRACK_GAIN[key];return Number.isFinite(gain)?gain:1}

function bsSyncDirectBgmVolume(){
 let mv=Math.max(0,Math.min(10,saved?.musicVolume??10))/10;
 const muted=bsBgmSilenced182||saved?.music===false||mv<=0;
 const state=bsBgmVolumeState187;
 if(state&&state.muted===muted&&state.mv===mv&&state.key===bsBgmKey&&state.node===bsBgmTrackNode)return;
 bsMusicPhase187('controls',()=>{
 if(!bsBgmBuffered205&&bsBgmElement.muted!==muted){bsBgmElement.muted=muted;bsBgmStats182.volumeWrites++}
 let trackGain=bsBgmTrackGain();
 if(!bsBgmLocalFile){
  if(!bsBgmBuffered205&&bsBgmElement.volume!==1){bsBgmElement.volume=1;bsBgmStats182.volumeWrites++}
  const gain=muted?0:trackGain;
  if(bsBgmTrackNode&&Math.abs(bsBgmTrackNode.gain.value-gain)>1e-6){bsBgmTrackNode.gain.value=gain;bsBgmStats182.volumeWrites++}
  return
 }
 // Hosted path = master(.55) * music(.34) * BS_BGM_GAIN_SCALAR * slider. Match it when file:// bypasses WebAudio.
 const volume=muted?0:Math.max(0,Math.min(1,.55*.34*BS_BGM_GAIN_SCALAR*mv*trackGain));
 if(Math.abs(bsBgmElement.volume-volume)>1e-6){bsBgmElement.volume=volume;bsBgmStats182.volumeWrites++}
 });
 bsBgmVolumeState187={muted,mv,key:bsBgmKey,node:bsBgmTrackNode};
}
function bsConnectBgm(){
 if(bsBgmBuffered205){if(audio&&!bsBgmTrackNode){bsBgmTrackNode=audio.createGain();bsBgmTrackNode.gain.value=0;bsBgmTrackNode.connect(audio.music)}return}
 if(bsBgmLocalFile){bsSyncDirectBgmVolume();return}
 if(!audio||bsBgmNode)return;
 bsBgmNode=audio.createMediaElementSource(bsBgmElement);bsRequire(bsBgmNode,'BGM media source node allocation failed','audio');
 bsRequire(audio.music,'Music audio bus is missing','audio');bsBgmTrackNode=audio.createGain();bsBgmTrackNode.gain.value=bsBgmTrackGain();bsBgmNode.connect(bsBgmTrackNode);bsBgmTrackNode.connect(audio.music);
}
function bsBossAlive(){
 return Array.isArray(enemies)&&enemies.some(e=>e?.boss&&e.hp>0);
}
function bsDesiredBgmKey(){
 // Controls keeps the current track and playback offset; never select a new song.
 if(scene==='controls')return bsBgmKey;
 // Main-menu family all shares the start-screen track.
 if(scene==='title'||scene==='tutorial'||scene==='characters'||scene==='meta'||scene==='achievements'){
  bsBossWasActive=false;
  return 'start';
 }
 // Pause-family screens preserve position but stay silent, matching the old synth behavior.
 if(scene==='pause'||scene==='settings'||scene==='devsettings'||scene==='evolutions')return '__PAUSE__';
 if(scene==='dead'||scene==='deathfx'||scene==='victory'){
  bsBossWasActive=false;
  return null;
 }
 if(scene==='play'||scene==='level'||scene==='chest'){
  let bossNow=bsBossAlive();
  if(bossNow){
   if(!bsBossWasActive){bsBossMusicPick=1+Math.floor(Math.random()*10);bsBossWasActive=true}
   return `boss${bsBossMusicPick}`;
  }
  bsBossWasActive=false;
  bsRequire(stage>=0&&stage<20,`Invalid stage for BGM: ${stage}`,'audio');return `stage${stage+1}`;
 }
 bsRequire(false,`No BGM state defined for scene: ${scene}`,'audio');
}
function bsStopBgm(clearKey=false){
 if(bsBgmBuffered205)return bsStopBufferedBgm205(clearKey);
 // Close both output gates before synchronous checkpoint/UI work can stall JS.
 if(bsBgmSilenced182&&!bsBgmPlaying187&&!bsBgmPlayPending182){if(clearKey)bsBgmKey=null;return}
 bsBgmSilenced182=true;bsBgmPlaying187=false;bsSyncDirectBgmVolume();
 if(bsBgmPlayPending182){bsBgmPlaySeq182++;bsBgmPlayPending182=null}
 if(!bsBgmElement.paused){
  const t=performance.now();bsBgmStats182.pauseRequests++;bsBgmStats182.pauseRequestedAt=t;
  bsMusicPhase187('pause',()=>bsBgmElement.pause());bsBgmStats182.lastPauseCallMs=performance.now()-t
 }
 if(clearKey)bsBgmKey=null
}
function bsStartBgmKey(key,forcePlay=false){
 if(bsBgmBuffered205)return bsStartBufferedBgm205(key);
 if(!key||key==='__PAUSE__')return;
 if(saved?.music===false||(saved?.musicVolume??10)<=0||document.hidden){bsStopBgm(false);return}
 let src=bsBgmPaths[key];bsRequire(src,`Missing BGM mapping: ${key}`,'audio');
 if(bsBgmKey===key&&bsBgmPlaying187&&!bsBgmSilenced182){bsSyncDirectBgmVolume();return}
 if(bsBgmKey!==key){
  bsStopBgm(false);bsBgmKey=key;bsBgmFailedKey=null;bsBgmRetryAt182=0;
  bsMusicPhase187('load',()=>{bsBgmElement.src=src;bsBgmElement.currentTime=0;bsBgmElement.load()});
 }
 bsBgmSilenced182=false;
 bsSyncDirectBgmVolume();
 if(bsBgmFailedKey===key)return;
 // A user gesture may retry a rejected start, never re-play an active track.
 if(bsBgmPlayPending182||(!forcePlay&&performance.now()<bsBgmRetryAt182))return;
 if(!bsBgmElement.paused){bsBgmPlaying187=true;return}
 const seq=++bsBgmPlaySeq182,t=performance.now();bsBgmStats182.playRequests++;bsBgmPlayPending182=seq;
 const settle=(error)=>{
  if(seq!==bsBgmPlaySeq182)return;
  bsBgmPlayPending182=null;bsBgmStats182.lastPlaySettleMs=performance.now()-t;
  if(error){bsBgmStats182.playRejected++;bsBgmRetryAt182=performance.now()+1000;if(error.name!=='NotAllowedError'&&error.name!=='AbortError')console.warn('BYTE SWARM BGM play rejected:',error)}
  else{bsBgmStats182.playSettled++;bsBgmRetryAt182=0;bsBgmPlaying187=true}
 };
 try{
  const p=bsMusicPhase187('play',()=>bsBgmElement.play());if(p?.then)p.then(()=>settle(null),settle);else settle(null)
 }catch(error){settle(error)}
}
function bsBgmSnapshot182(){if(bsBgmBuffered205)return bsBufferedBgmSnapshot205();return{...bsBgmStats182,phases:JSON.parse(JSON.stringify(bsBgmPhases187)),silenced:bsBgmSilenced182,pendingPlay:!!bsBgmPlayPending182,paused:bsBgmElement.paused,muted:bsBgmElement.muted,readyState:bsBgmElement.readyState,track:bsBgmKey,note:'Cumulative media-control counts and synchronous transition phases; not audible output latency or buffer overflow detection'}}
bsBgmElement.addEventListener('pause',()=>{
 bsBgmPlaying187=false;
 if(bsBgmStats182.pauseRequestedAt!==null)bsBgmStats182.lastPauseEventMs=performance.now()-bsBgmStats182.pauseRequestedAt
});
bsBgmElement.addEventListener('ended',()=>{bsBgmPlaying187=false});
bsBgmElement.addEventListener('emptied',()=>{bsBgmPlaying187=false});
if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{
 if(document.hidden)bsStopBgm(false);
 else bsSourceMusicTick(false)
});
if(typeof addEventListener==='function')addEventListener('pagehide',()=>bsStopBgm(false));
function bsSourceMusicTick(forcePlay=false){
 bsBgmStats182.ticks++;
 if(saved?.music===false||(saved?.musicVolume??10)<=0||document.hidden){bsStopBgm(false);return}
 bsConnectBgm();
 let desired=bsDesiredBgmKey();
 if(desired==='__PAUSE__'){bsStopBgm(false);return}
 if(!desired){bsStopBgm(true);return}
 bsStartBgmKey(desired,forcePlay);
}
bsBgmElement.addEventListener('error',()=>{bsBgmFailedKey=bsBgmKey;const code=bsBgmElement.error?.code??'unknown';bsRuntime.fatal(`audio:bgm:${bsBgmKey}`,new Error(`Required BGM failed to load (media code ${code}): ${bsBgmElement.src}`))});

// Replace the old procedural chiptune scheduler with the source-track manager.
// Existing SFX still use WebAudio exactly as before.
chipMusic=(dt)=>bsSourceMusicTick(false);

// User input already wakes WebAudio. Use that same gesture to unlock HTML media
// playback too, without gating any control method behind input detection.
const _wakeAudio0780=wakeAudio;
wakeAudio=(forcePlay=true)=>{
 _wakeAudio0780();
 bsConnectBgm();
 bsSourceMusicTick(forcePlay);
};

// Music toggles/volume already route through audio.music. When settings change,
// make sure the source element resumes/stops immediately as appropriate.
const _syncAudioVolumes0780=syncAudioVolumes;
syncAudioVolumes=()=>{
 _syncAudioVolumes0780();
 bsSyncDirectBgmVolume();
 if(saved?.music===false)bsStopBgm(false);
 else bsSourceMusicTick(true);
};

// ============================================================================
// MERGED FROM: src/modules/26-ngplus-sfx-megacity.js
// ============================================================================
// Byte Swarm modular extraction: original lines 3403-3647.
// New Game+, authored SFX and megacity/living-PCG systems.

// === v0.8.20 NEW GAME+ / AUTHORED SFX / MEGACITY LIFE PASS ===
// Feature bump from the tested v0.8.11 baseline. Core combat paths remain intact;
// NG+ stacks on top of the existing dev tuning, fixed difficulty and adaptive director.

// ----- NEW GAME+ -----
let runNgPlus=false;
function bsClearedStageCount(){let n=0;for(let i=1;i<=20;i++)if(saved?.stageCleared?.[String(i)])n++;return n}
function bsAllBossStagesCleared(){return bsClearedStageCount()===20}
function bsRefreshNgPlusUnlock(){
 let was=!!saved.ngPlusUnlocked;
 if(bsAllBossStagesCleared())saved.ngPlusUnlocked=true;
 if(!saved.ngPlusUnlocked)saved.ngPlusEnabled=false;
 if(saved.ngPlusUnlocked&&!was){save();return true}
 return false
}
if(saved){saved.ngPlusUnlocked=!!saved.ngPlusUnlocked||bsAllBossStagesCleared();saved.ngPlusEnabled=!!saved.ngPlusEnabled&&saved.ngPlusUnlocked;save()}
function bsToggleNgPlus(){if(!saved.ngPlusUnlocked)return;saved.ngPlusEnabled=!saved.ngPlusEnabled;save();uiBlip()}
function bsNgHpMult(e){return e?.boss?1.90:e?.elite?1.72:1.55}

const _checkpoint0820=checkpoint;
checkpoint=()=>{
 _checkpoint0820();
 if(scene!=='play')return;
 try{let d=JSON.parse(localStorage.byteSwarmRun||'{}');d.ngPlus=!!runNgPlus;localStorage.byteSwarmRun=JSON.stringify(d)}catch(e){}
};
const _start0820=start;
start=()=>{
 bsRefreshNgPlusUnlock();runNgPlus=!!(saved.ngPlusUnlocked&&saved.ngPlusEnabled);
 _start0820();
 if(scene==='play'&&runNgPlus)bossCall('NEW GAME+ · THE SWARM REMEMBERS YOU.',1.7,C.red)
};
const _resume0820=resume;
resume=()=>{
 let d=null;try{d=JSON.parse(localStorage.byteSwarmRun||'null')}catch(e){}
 runNgPlus=!!d?.ngPlus;_resume0820();
 if(scene==='play'&&runNgPlus)bossCall('NEW GAME+ RESUMED',.9,C.red)
};
const _buildRunSummary0820=buildRunSummary;
buildRunSummary=(result)=>{let r=_buildRunSummary0820(result);if(result==='victory')bsRefreshNgPlusUnlock();return r};

// Spawn-time toughness stacks after dev + adaptive multipliers and is applied once.
const _applyDevEnemy0820=applyDevEnemyTuningFromIndex;
applyDevEnemyTuningFromIndex=(startIndex=0)=>{
 _applyDevEnemy0820(startIndex);
 if(!runNgPlus)return;
 for(let i=startIndex;i<enemies.length;i++){
  let e=enemies[i];if(!e||e._ngPlusApplied)continue;e._ngPlusApplied=true;
  let hm=bsNgHpMult(e);e.hp*=hm;e.max*=hm;
  if(Number.isFinite(e.shot)&&e.shot>0)e.shot*=.86;
  if(Number.isFinite(e.throwT)&&e.throwT>0)e.throwT*=.86;
 }
};
const _enemySpeed0820=enemySpeedMultiplier;
enemySpeedMultiplier=()=>_enemySpeed0820()*(runNgPlus?1.16:1);

// NG+ increases swarm density without touching the normal spawn timer code.
const _enemy0820=enemy;
enemy=(forceElite=false)=>{
 _enemy0820(forceElite);
 if(runNgPlus&&!forceElite){
  if(Math.random()<.62)_enemy0820(false);
  if((time||0)>360&&Math.random()<.14)_enemy0820(false);
 }
};

// ----- AUTHORED MP3 SFX -----
// Hosted/launcher effects use decoded buffers. Only file:// retains media playback.
const BS_SFX_PATHS={
 bossJingle:'assets/SFX/SFX-boss-jingle.mp3',chestOpen:'assets/SFX/SFX-chest-open.mp3',coin:'assets/SFX/SFX-coin.mp3',evolution:'assets/SFX/SFX-evolution.mp3',
 explosion2:'assets/SFX/SFX-explosion-2.mp3',explosion3:'assets/SFX/SFX-explosion-3.mp3',explosion4:'assets/SFX/SFX-explosion-4.mp3',explosionSmall:'assets/SFX/SFX-explosion-small.mp3',
 levelUp:'assets/SFX/SFX-level-up.mp3',logo:'assets/SFX/SFX-logo.mp3',magnet:'assets/SFX/SFX-magnet.mp3',pause:'assets/SFX/SFX-pause.mp3',systemGlitch:'assets/SFX/SFX-system-glitch.mp3',
 death0:'assets/SFX/SFX-player-death.mp3',death1:'assets/SFX/SFX-player-death-1.mp3',death2:'assets/SFX/SFX-player-death-2.mp3',playerHit:'assets/SFX/SFX-player-hit.mp3',
 uiBack:'assets/SFX/SFX-ui-back.mp3',uiConfirm:'assets/SFX/SFX-ui-confirm.mp3'
};
const bsSfxClips=new Map();
const bsSfxMultipliers=new Map();
function bsApplySfxGain(key,a){
 const mult=bsSfxMultipliers.get(key)??1,volume=bsSfxVolume(mult*bsSfxKeyGain(key));
 if(a.volume!==volume)a.volume=volume;if(a.muted!==(volume<=0))a.muted=volume<=0;return true
}
function bsSfxKeyGain(key){return typeof key==='string'&&key.startsWith('explosion')?.5:1}
function bsSfxVolume(mult=1){let sv=Math.max(0,Math.min(10,saved?.soundVolume??10))/10;return saved?.sound===false?0:Math.max(0,Math.min(1,.55*sv*mult))}
function bsGetSfxClip(key){
 let a=bsSfxClips.get(key);if(a)return a;
 let src=BS_SFX_PATHS[key];bsRequire(src,`Missing authored SFX mapping: ${key}`,'audio');
 a=new Audio();a.preload='auto';a.playsInline=true;a.addEventListener('error',()=>{const code=a.error?.code??'unknown';bsRuntime.fatal(`audio:sfx:${key}`,new Error(`Required SFX failed to load (media code ${code}): ${src}`))},{once:true});a.src=src;bsSfxClips.set(key,a);a.load();return a
}
// v0.9.10: authored SFX are lazy-loaded on first use so startup bandwidth belongs to the loader/menu first.

function bsPlayFileSfx187(key,mult=1){
 if(saved?.sound===false||(saved?.soundVolume??10)<=0)return false;
 let a,p;
 const prepare=typeof bsAudioPhaseStart185==='function'?bsAudioPhaseStart185('sample.prepare'):null;
 try{a=bsGetSfxClip(key);bsSfxMultipliers.set(key,mult);if(!bsApplySfxGain(key,a))return false}
 finally{if(typeof bsAudioPhaseEnd185==='function')bsAudioPhaseEnd185('sample.prepare',prepare)}
 const seek=typeof bsAudioPhaseStart185==='function'?bsAudioPhaseStart185('sample.seek'):null;
 try{a.currentTime=0}finally{if(typeof bsAudioPhaseEnd185==='function')bsAudioPhaseEnd185('sample.seek',seek)}
 const play=typeof bsAudioPhaseStart185==='function'?bsAudioPhaseStart185('sample.play'):null;
 try{p=a.play()}finally{if(typeof bsAudioPhaseEnd185==='function')bsAudioPhaseEnd185('sample.play',play)}
 if(p?.catch)p.catch(err=>{if(err?.name!=='AbortError'&&err?.name!=='NotAllowedError')console.warn(`BYTE SWARM SFX play rejected: ${key}`,err)});return true
}

// One decoded asset and at most one active source per key, matching the old
// restart-on-repeat behavior. AudioBufferSourceNode itself is one-shot, not pooled.
const bsSfxBuffers187=new Map(),bsSfxLoads187=new Map(),bsSfxVoices187=new Map(),bsSfxFailed187=new Set(),bsSfxGainRoutes187=new Map();
const bsSfxBufferStats187={ready:0,decodedBytes:0,started:0,ended:0,restarted:0,notReadyDrops:0,suspendedDrops:0,failures:0,lastFailure:null,fetchMaxMs:0,decodeMaxMs:0};
let bsSfxWarmPromise187=null,bsSfxMemoryLimit187=32*1024*1024;
function bsSfxFailure187(key,error,phase){
 if(bsSfxFailed187.has(key))return;
 bsSfxFailed187.add(key);bsSfxBufferStats187.failures++;
 bsSfxBufferStats187.lastFailure={key,phase,message:String(error.message).slice(0,100)};
 bsRuntime.diagnostics?.record('ERROR','audio:sfx',error,{key,phase,backend:'decoded-buffer'});
}
async function bsLoadSfxBuffer187(key){
 if(bsSfxBuffers187.has(key))return true;
 if(bsSfxLoads187.has(key))return bsSfxLoads187.get(key);
 const src=BS_SFX_PATHS[key];bsRequire(src,`Missing authored SFX mapping: ${key}`,'audio');
 if(!audio?.sfx||location.protocol==='file:')return false;
 const context=audio,controller=new AbortController();let timer;
 const task=(async()=>{
  try{
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('Audio preload timeout'))},12000)});
   const buffer=await Promise.race([(async()=>{
    let t=performance.now();const response=await fetch(src,{signal:controller.signal});
    if(!response.ok)throw new Error('Audio fetch failed');
    const bytes=await response.arrayBuffer();bsSfxBufferStats187.fetchMaxMs=Math.max(bsSfxBufferStats187.fetchMaxMs,performance.now()-t);
    t=performance.now();const decoded=await context.decodeAudioData(bytes);
    bsSfxBufferStats187.decodeMaxMs=Math.max(bsSfxBufferStats187.decodeMaxMs,performance.now()-t);return decoded
   })(),timeout]);
   const bytes=buffer.length*buffer.numberOfChannels*4;
   if(bsSfxBufferStats187.decodedBytes+bytes>bsSfxMemoryLimit187)throw new Error('Audio memory budget exceeded');
   const gain=context.createGain();gain.connect(context.sfx);bsSfxGainRoutes187.set(key,{gain,appliedGain:1});
   bsSfxBuffers187.set(key,buffer);bsSfxBufferStats187.ready++;bsSfxBufferStats187.decodedBytes+=bytes;return true
  }catch(error){
   bsSfxFailure187(key,error,'preload');
   return false
  }
  finally{clearTimeout(timer)}
 })();
 // Retain failures too: a bad file must not create an every-shot fetch/retry loop.
 bsSfxLoads187.set(key,task);return task
}
function bsWarmSfx187(){
 if(location.protocol==='file:'||saved?.sound===false||(saved?.soundVolume??10)<=0||!audio?.sfx)return false;
 if(bsSfxWarmPromise187)return bsSfxWarmPromise187;
 // decodeAudioData uses the context rate. High-rate desktop audio must not
 // accidentally hit a budget sized for the same assets decoded at 48 kHz.
 bsSfxMemoryLimit187=32*1024*1024*Math.max(1,(audio.sampleRate||48000)/48000);
 audio.addEventListener?.('statechange',()=>{if(audio.state!=='running')for(const key of bsSfxVoices187.keys())bsStopSampleVoice187(key)});
 // All 19 small assets share a single bounded preload window. Decoding is async;
 // no fetch, decode or delayed-play continuation exists on the combat path.
 bsSfxWarmPromise187=Promise.all(Object.keys(BS_SFX_PATHS).map(bsLoadSfxBuffer187)).then(results=>results.every(Boolean));
 return bsSfxWarmPromise187
}
function bsStopSampleVoice187(key){
 const voice=bsSfxVoices187.get(key);if(!voice)return;
 bsSfxVoices187.delete(key);voice.source.onended=null;
 try{voice.source.stop()}finally{voice.source.disconnect()}
}
bsSoundSampleBackend=(key,mult=1)=>{
 if(saved?.sound===false||(saved?.soundVolume??10)<=0)return false;
 if(location.protocol==='file:')return bsPlayFileSfx187(key,mult);
 const prepare=typeof bsAudioPhaseStart185==='function'?bsAudioPhaseStart185('sample.prepare'):null;
 let buffer;
 try{
  bsRequire(Object.prototype.hasOwnProperty.call(BS_SFX_PATHS,key),`Missing authored SFX mapping: ${key}`,'audio');
  if(bsSfxFailed187.has(key))return false;
  if(!audio?.sfx||audio.state!=='running'){bsSfxBufferStats187.suspendedDrops++;return false}
  buffer=bsSfxBuffers187.get(key);if(!buffer){bsSfxBufferStats187.notReadyDrops++;return false}
 }finally{if(typeof bsAudioPhaseEnd185==='function')bsAudioPhaseEnd185('sample.prepare',prepare)}
 const stamp=typeof bsAudioPhaseStart185==='function'?bsAudioPhaseStart185('sample.start'):null;
 let source;
 try{
  if(bsSfxVoices187.has(key)){bsStopSampleVoice187(key);bsSfxBufferStats187.restarted++}
  const route=bsSfxGainRoutes187.get(key),gain=Math.max(0,Math.min(Math.max(1,bsSfxKeyGain(key)),mult*bsSfxKeyGain(key)));
  if(route.appliedGain!==gain){route.gain.gain.value=gain;route.appliedGain=gain}
  source=audio.createBufferSource();source.buffer=buffer;source.connect(route.gain);
  const voice={source};source.onended=()=>{
   source.disconnect();bsSfxBufferStats187.ended++;
   if(bsSfxVoices187.get(key)===voice)bsSfxVoices187.delete(key)
  };
  source.start();bsSfxVoices187.set(key,voice);bsSfxBufferStats187.started++;return true
 }catch(error){if(source){source.onended=null;source.disconnect()}bsSfxFailure187(key,error,'start');return false}
 finally{if(typeof bsAudioPhaseEnd185==='function')bsAudioPhaseEnd185('sample.start',stamp)}
};
function bsSfxBufferSnapshot187(){return{...bsSfxBufferStats187,backend:location.protocol==='file:'?'media-file':'decoded-buffer',active:bsSfxVoices187.size,assets:Object.keys(BS_SFX_PATHS).length,memoryLimitBytes:bsSfxMemoryLimit187}}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
 if(document.hidden)for(const key of bsSfxVoices187.keys())bsStopSampleVoice187(key)
});
// Authored samples play at event time. gateMs is a per-sample DROP gate, never a delay queue.
function bsPlaySfx(key,mult=1,gateMs=0){return bsSound('sample',key,0,'',mult,'sample',20,gateMs)}
function bsSyncSfxVolumes(){
 if(saved?.sound===false||(saved?.soundVolume??10)<=0){for(const key of bsSfxVoices187.keys())bsStopSampleVoice187(key)}
 for(const [key,a] of bsSfxClips){
 if(saved?.sound===false||(saved?.soundVolume??10)<=0){if(!a.paused)a.pause();if(a.muted!==true)a.muted=true;continue}
 bsApplySfxGain(key,a)
}}
const _syncAudioVolumes0820=syncAudioVolumes;
syncAudioVolumes=()=>{_syncAudioVolumes0820();bsSyncSfxVolumes();bsWarmSfx187()};

let bsLogoPlayed=false;
const _wakeAudio0820=wakeAudio;
wakeAudio=(forcePlay=true)=>{let logo=!bsLogoPlayed&&scene==='title';_wakeAudio0820(forcePlay);bsWarmSfx187();if(logo){bsLogoPlayed=bsPlaySfx('logo',.82,1000)||false}};
const _boss0820=boss;
boss=(...args)=>{_boss0820(...args);bsPlaySfx('bossJingle',.90,500)};
const _levelUp0820=levelUp;
levelUp=()=>{_levelUp0820();bsPlaySfx('levelUp',.78,120)};
const _flameWipe0820=flameWipe;
flameWipe=()=>{_flameWipe0820();bsPlaySfx(Math.random()<.5?'explosion2':'explosion3',.78,160)};
const _bsTriggerPowerup0820=bsTriggerPowerup;
bsTriggerPowerup=(kind)=>{_bsTriggerPowerup0820(kind);if(kind==='magnet')bsPlaySfx('magnet',.86,120);else if(kind==='byteBomb')bsPlaySfx('explosionSmall',.92,120)};
const _applyUpgrade0820=applyUpgrade;
applyUpgrade=(u)=>{_applyUpgrade0820(u);if(u?.[0]==='evolve')bsPlaySfx('evolution',.92,220);else if(u?.[0]==='coins')bsPlaySfx('coin',.74,80);else if(u?.[0]==='tempMagnet')bsPlaySfx('magnet',.84,120)};
const _damage0820=damage;
damage=(e,n,col,heal=false,sourceAsset='')=>{let wasBoss=!!e?.boss,wasAlive=!!(e&&e.hp>0);_damage0820(e,n,col,heal,sourceAsset);if(wasBoss&&wasAlive&&e&&e.hp<=0)bsPlaySfx('explosion4',.95,250)};
const _hurt0820=hurt;
hurt=(n)=>{
 let before=player?.hp??0;_hurt0820(n*(runNgPlus?1.24:1));let after=player?.hp??before;
 if(after<before){if(scene==='deathfx'||scene==='dead')bsPlaySfx('death'+Math.floor(Math.random()*3),.95,500);else bsPlaySfx('playerHit',.82,180)}
};

// ----- MORE LIVING PCG / LARGE PLAYER-ONLY OBSTACLES -----
const BS_PCG_MEGA_STAGE_TYPES=[
 ['datacenter','radardome','packetgate'],['coolingtower','railhub','datacenter'],['radardome','holoarch','packetgate'],['crane','railhub','datavault'],
 ['holoarch','powercore','datacenter'],['arcadehall','packetgate','radardome'],['coolingtower','powercore','crane'],['datavault','coolingtower','railhub'],
 ['railhub','packetgate','radardome'],['datacenter','crane','holoarch'],['radardome','powercore','packetgate'],['datavault','railhub','coolingtower'],
 ['holoarch','powercore','radardome'],['datavault','coolingtower','crane'],['arcadehall','holoarch','packetgate'],['powercore','datavault','radardome'],
 ['datacenter','holoarch','powercore'],['datavault','packetgate','crane'],['powercore','railhub','radardome'],['datavault','powercore','packetgate']
];
function bsPcgMegaPoint(gx,gy,si=stage){
 let cfg=bsPcgCfg(si),cell=Math.max(330,Math.floor(cfg.region*.72)),seed=12100+si*257,roll=bgHash(gx,gy,seed);if(roll>=Math.min(1,.47*bsPcgTuning208.mega))return null;
 let wx=gx*cell+cell*.5+(bgHash(gx,gy,seed+11)-.5)*cell*.48,wy=gy*cell+cell*.5+(bgHash(gx,gy,seed+17)-.5)*cell*.48;
 if(Math.hypot(wx,wy)<120)return null;
 let pool=BS_PCG_MEGA_STAGE_TYPES[((si%20)+20)%20],type=pool[Math.floor(bgHash(gx,gy,seed+23)*pool.length)%pool.length],r=bsPcgRegion(wx,wy,cfg,si);
 return{gx,gy,wx,wy,type,scale:.88+bgHash(gx,gy,seed+31)*.48,phase:bgHash(gx,gy,seed+37)*Math.PI*2,variant:r.variant,cell,key:`mega:${si}:${gx}:${gy}`}
}
function bsForVisiblePcgMegas(fn,margin=100){
 let si=((stage%20)+20)%20,cfg=bsPcgCfg(si),cell=Math.max(330,Math.floor(cfg.region*.72)),fromX=Math.floor((camX-margin)/cell)-1,toX=Math.floor((camX+W+margin)/cell)+1,fromY=Math.floor((camY-margin)/cell)-1,toY=Math.floor((camY+H+margin)/cell)+1;
 for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){let p=bsPcgMegaPoint(gx,gy,si);if(p)fn(p,cfg)}
}
function bsDrawPcgMega(p,cfg,scatterOnly=false){
 let sx=Math.round(p.wx-camX),sy=Math.round(p.wy-camY),s=p.scale,a=cfg.accents[p.variant%cfg.accents.length],b=cfg.accents[(p.variant+1)%cfg.accents.length],t=time||0,dark='#080d17',body='#17243a';
 if(scatterOnly){bsPcgGlow(sx,sy-22*s,a,44*s,.12*cfg.glow);return}
 x.save();x.translate(sx,sy);x.imageSmoothingEnabled=false;
 const glow=(gx,gy,r=28,alpha=.12,col=a)=>bsPcgGlow(sx+gx,sy+gy,col,r*s,alpha*cfg.glow);
 if(p.type==='datacenter'||p.type==='datavault'){
  let w=(p.type==='datavault'?66:56)*s,h=(p.type==='datavault'?52:46)*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+3,-h+4,w-6,h-4);
  for(let row=0;row<4;row++)for(let col=0;col<5;col++){let on=((row*5+col+Math.floor(t*2+p.phase))%4)!==0;x.globalAlpha=on?.72:.18;x.fillStyle=(row+col)&1?a:b;x.fillRect(-w/2+7+col*9*s,-h+8+row*8*s,5*s,3*s)}
  x.globalAlpha=1;x.fillStyle=b;x.fillRect(-8*s,-h-5*s,16*s,5*s);let scan=-w/2+5+((t*12+p.phase*9)%(w-10));x.fillStyle='#efffff';x.globalAlpha=.55;x.fillRect(scan,-h+5,1,h-10);x.globalAlpha=1;glow(0,-h*.58,44,.13,a);glow(0,-h-3*s,23,.12,b)
 }else if(p.type==='coolingtower'){
  let w=48*s,h=48*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+3,-h+4,w-6,h-4);x.strokeStyle=a;x.globalAlpha=.5;for(let q=0;q<5;q++)x.strokeRect(-w/2+6+q*8*s,-h+8,6*s,h-16);x.globalAlpha=1;
  x.save();x.translate(0,-h+12*s);x.rotate(t*1.7+p.phase);x.fillStyle=b;for(let q=0;q<6;q++){x.rotate(Math.PI/3);x.fillRect(2*s,-2*s,11*s,4*s)}x.restore();glow(0,-h+12*s,31,.12,b)
 }else if(p.type==='packetgate'||p.type==='holoarch'){
  let w=62*s,h=44*s;x.fillStyle=dark;x.fillRect(-w/2,-h,9*s,h);x.fillRect(w/2-9*s,-h,9*s,h);x.fillRect(-w/2,-h,w,8*s);x.fillStyle=body;x.fillRect(-w/2+2,-h+2,5*s,h-4);x.fillRect(w/2-7*s,-h+2,5*s,h-4);
  x.strokeStyle=a;x.globalAlpha=.7;x.strokeRect(-w/2+5,-h+5,w-10,h-10);let q=-w/2+8+((t*18+p.phase*8)%(w-16));x.fillStyle=b;x.globalAlpha=.9;x.fillRect(q,-h+10,3*s,h-19);x.globalAlpha=1;glow(0,-h*.55,42,.10,a)
 }else if(p.type==='radardome'){
  let r=23*s;x.fillStyle=dark;x.fillRect(-r,-12*s,r*2,12*s);x.fillStyle=body;x.beginPath();x.arc(0,-12*s,r,Math.PI,Math.PI*2);x.fill();x.strokeStyle=a;x.globalAlpha=.8;x.beginPath();x.moveTo(0,-12*s);x.lineTo(Math.cos(t*.9+p.phase)*r,-12*s+Math.sin(t*.9+p.phase)*r);x.stroke();x.globalAlpha=1;x.fillStyle=b;x.fillRect(-2*s,-14*s,4*s,4*s);glow(0,-14*s,34,.12,a)
 }else if(p.type==='powercore'){
  let r=22*s;x.fillStyle=dark;x.fillRect(-r,-r*2,r*2,r*2);x.fillStyle=body;x.fillRect(-r+3,-r*2+3,r*2-6,r*2-3);x.save();x.translate(0,-r);x.strokeStyle=a;x.lineWidth=Math.max(1,2*s);x.rotate(t*.8+p.phase);for(let q=0;q<3;q++){x.rotate(Math.PI/3);x.strokeRect(-14*s,-3*s,28*s,6*s)}x.restore();x.fillStyle='#f4ffff';x.fillRect(-4*s,-r-4*s,8*s,8*s);glow(0,-r,48,.20,a)
 }else if(p.type==='railhub'){
  let w=64*s,h=30*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+3,-h+3,w-6,h-3);x.fillStyle='#0c1525';x.fillRect(-w/2+6,-h+10,w-12,9*s);for(let q=0;q<4;q++){let xx=-w/2+8+((t*(15+q*2)+p.phase*11+q*17)%(w-16));x.fillStyle=q&1?a:b;x.fillRect(xx,-h+12,7*s,4*s)}glow(0,-h+14*s,36,.09,a)
 }else if(p.type==='crane'){
  let h=50*s;x.fillStyle=dark;x.fillRect(-6*s,-h,12*s,h);x.fillStyle=body;x.fillRect(-3*s,-h+3,6*s,h-3);x.save();x.translate(0,-h+6*s);x.rotate(Math.sin(t*.35+p.phase)*.42);x.fillStyle=dark;x.fillRect(-4*s,-4*s,45*s,8*s);x.fillStyle=a;x.globalAlpha=.55;x.fillRect(2*s,-1,35*s,2);x.globalAlpha=1;x.fillStyle=b;x.fillRect(35*s,4*s,3*s,15*s);x.restore();glow(0,-h+5*s,30,.10,a)
 }else if(p.type==='arcadehall'){
  let w=62*s,h=40*s;x.fillStyle=dark;x.fillRect(-w/2,-h,w,h);x.fillStyle=body;x.fillRect(-w/2+3,-h+3,w-6,h-3);let pulse=.4+.6*(.5+.5*Math.sin(t*3+p.phase));x.globalAlpha=pulse;x.fillStyle=a;x.fillRect(-w/2+7,-h+7,w-14,7*s);x.fillStyle=b;for(let q=0;q<4;q++)x.fillRect(-w/2+9+q*12*s,-h+19,7*s,10*s);x.globalAlpha=1;glow(0,-h+10*s,42,.15,a)
 }
 x.restore()
}
function bsDrawPcgMegaProps(){bsForVisiblePcgMegas((p,cfg)=>bsDrawPcgMega(p,cfg,false))}
function bsDrawPcgMegaFog(){bsForVisiblePcgMegas((p,cfg)=>bsDrawPcgMega(p,cfg,true),150)}

// Moving packet traffic rides district lanes. Purely visual and deterministic.
function bsDrawPcgTraffic(si){
 let cfg=bsPcgCfg(si),rgn=cfg.region,pad=rgn,fromX=Math.floor((camX-pad)/rgn),toX=Math.floor((camX+W+pad)/rgn),fromY=Math.floor((camY-pad)/rgn),toY=Math.floor((camY+H+pad)/rgn),t=time||0;
 x.save();x.imageSmoothingEnabled=false;
 for(let rx=fromX;rx<=toX;rx++)for(let ry=fromY;ry<=toY;ry++){
  let roll=bgHash(rx,ry,14100+si*61);if(bsPcgTuning208.traffic<=0||roll>=Math.min(1,.62*bsPcgTuning208.traffic))continue;let horiz=bgHash(rx,ry,14111+si)>.45,variant=Math.floor(bgHash(rx,ry,14123+si)*3),a=cfg.accents[variant%cfg.accents.length],dir=bgHash(rx,ry,14131+si)>.5?1:-1,speed=15+bgHash(rx,ry,14141+si)*24,offset=bgHash(rx,ry,14153+si)*rgn;
  x.globalAlpha=.10;x.fillStyle=a;
  if(horiz){let wy=ry*rgn+rgn*(.22+.56*bgHash(rx,ry,14161+si)),sy=Math.round(wy-camY),packetN=scene==='title'?4:bsPerf.level===2?4:bsPerf.level===1?3:2;x.fillRect(Math.round(rx*rgn-camX),sy,rgn,1);for(let q=0;q<packetN;q++){let local=((offset+dir*t*speed+q*rgn*.22)%rgn+rgn)%rgn,px=Math.round(rx*rgn+local-camX);x.globalAlpha=.55;x.fillRect(px,sy-1,7,3);x.globalAlpha=.18;x.fillRect(px-9*dir,sy,8,1)}}
  else{let wx=rx*rgn+rgn*(.22+.56*bgHash(rx,ry,14171+si)),sx=Math.round(wx-camX),packetN=scene==='title'?4:bsPerf.level===2?4:bsPerf.level===1?3:2;x.globalAlpha=.10;x.fillRect(sx,Math.round(ry*rgn-camY),1,rgn);for(let q=0;q<packetN;q++){let local=((offset+dir*t*speed+q*rgn*.22)%rgn+rgn)%rgn,py=Math.round(ry*rgn+local-camY);x.globalAlpha=.55;x.fillRect(sx-1,py,3,7);x.globalAlpha=.18;x.fillRect(sx,py-9*dir,1,8)}}
 }
 x.restore()
}

function bsPushPlayerEllipse(cx,cy,rx,ry){
 let dx=player.x-cx,dy=player.y-cy,nx=dx/rx,ny=dy/ry,d2=nx*nx+ny*ny;if(d2>=1)return;
 if(d2<.000001){dx=rx;dy=0;d2=1}
 let k=1/Math.sqrt(d2);player.x=cx+dx*k;player.y=cy+dy*k
}
function bsPushPlayerRect(cx,cy,rx,ry){
 let dx=player.x-cx,dy=player.y-cy,ax=Math.abs(dx),ay=Math.abs(dy);if(ax>=rx||ay>=ry)return;
 let px=rx-ax,py=ry-ay;
 if(px<py)player.x=cx+(dx<0?-rx:rx);else player.y=cy+(dy<0?-ry:ry)
}
const bsCollisionDiagnostics={corrections:0,last:null};
function bsPushPlayerFootprint(f,key){
 const beforeX=player.x,beforeY=player.y;
 if(f.shape==='rect')bsPushPlayerRect(f.cx,f.cy,f.rx,f.ry);else bsPushPlayerEllipse(f.cx,f.cy,f.rx,f.ry);
 if(player.x!==beforeX||player.y!==beforeY){bsCollisionDiagnostics.corrections++;bsCollisionDiagnostics.last={key:key||null,stage:stage+1,runSeconds:time,x:beforeX,y:beforeY,dx:player.x-beforeX,dy:player.y-beforeY,footprint:{...f}}}
}
function bsBasePropFootprint(p){
 let s=p.scale;if(p.type==='building')return{cx:p.wx,cy:p.wy-5*s,rx:15*s+player.r,ry:9*s+player.r};
 if(p.type==='tower')return{cx:p.wx,cy:p.wy-4*s,rx:13*s+player.r,ry:8*s+player.r};
 if(p.type==='monolith')return{cx:p.wx,cy:p.wy-4*s,rx:11*s+player.r,ry:8*s+player.r};return null
}
function bsMegaFootprint(p){
 let s=p.scale,map={datacenter:[23,10],datavault:[27,11],coolingtower:[20,10],packetgate:[25,9],holoarch:[25,9],radardome:[20,9],powercore:[20,10],railhub:[27,9],crane:[11,9],arcadehall:[26,10]},v=map[p.type]||[18,9];return{cx:p.wx,cy:p.wy-5*s,rx:v[0]*s+player.r,ry:v[1]*s+player.r}
}
function bsResolvePcgSolidCollision(){
 if(!player)return;let si=((stage%20)+20)%20,cfg=bsPcgCfg(si);
 for(let pass=0;pass<2;pass++){
  for(let layer=0;layer<2;layer++){
   let cell=layer===0?cfg.propCell:Math.max(112,Math.floor(cfg.propCell*.72)),range=90,fromX=Math.floor((player.x-range)/cell)-1,toX=Math.floor((player.x+range)/cell)+1,fromY=Math.floor((player.y-range)/cell)-1,toY=Math.floor((player.y+range)/cell)+1;
   for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){let p=bsPcgPropPoint(gx,gy,cfg,si,layer);if(!p)continue;let f=bsBasePropFootprint(p);if(f)bsPushPlayerFootprint(f,p.key)}
  }
  let mcell=Math.max(330,Math.floor(cfg.region*.72)),range=120,fromX=Math.floor((player.x-range)/mcell)-1,toX=Math.floor((player.x+range)/mcell)+1,fromY=Math.floor((player.y-range)/mcell)-1,toY=Math.floor((player.y+range)/mcell)+1;
  for(let gx=fromX;gx<=toX;gx++)for(let gy=fromY;gy<=toY;gy++){let p=bsPcgMegaPoint(gx,gy,si);if(!p)continue;let f=bsMegaFootprint(p);bsPushPlayerFootprint(f,p.key)}
 }
}
resolvePlayerDecorCollision=()=>bsResolvePcgSolidCollision();
const _bsDrawPcgFogScatter0820=bsDrawPcgFogScatter;
bsDrawPcgFogScatter=()=>{_bsDrawPcgFogScatter0820();bsDrawPcgMegaFog()};

// Final frame/input hooks: NG+ attack pressure + sound events + tiny HUD marker.
const _update0820=update;
update=(dt)=>{
 let beforeScene=scene,beforeCoins=saved?.coins||0;_update0820(dt);
 if(scene==='play'&&runNgPlus){for(const e of enemies){if(Number.isFinite(e.shot)&&e.shot>0)e.shot-=dt*.18;if(Number.isFinite(e.throwT)&&e.throwT>0)e.throwT-=dt*.12}}
 if(beforeScene!=='chest'&&scene==='chest')bsPlaySfx('chestOpen',.88,250);
 let delta=(saved?.coins||0)-beforeCoins;if(delta>0&&delta<100)bsPlaySfx('coin',.70,70)
};
const _drawGame0820=drawGame;
drawGame=()=>{_drawGame0820();if(runNgPlus){bsLegacyTextPush();try{text('NG+',8,H-7,6,C.red)}finally{bsLegacyTextPop()}}};
const _drawTitle0820=drawTitle0750;
drawTitle0750=()=>{
 _drawTitle0820();
 let cleared=bsClearedStageCount();
 // Clear and redraw the NG+ status strip a little lower so it no longer clips into the stage selector UI.
 rect(120,101,240,14,C.night);
 if(saved.ngPlusUnlocked) drawBigButton(150,102,180,12,`NG+ ${saved.ngPlusEnabled?'ON':'OFF'} · G/R3`,false,saved.ngPlusEnabled?C.red:C.orange);
 else text(`NG+ LOCKED · ${cleared}/20 BOSS STAGES`,W/2,111,6,C.muted,'center');
};

const _drawVictory0820=drawVictory;
drawVictory=()=>{_drawVictory0820();if(saved.ngPlusUnlocked&&bsAllBossStagesCleared())text('NEW GAME+ UNLOCKED',W/2,190,8,C.red,'center')};

// v0.8.30 performance guarantees: simulation/enemy counts are unchanged by the visual tier;
// only decorative rendering is reduced after sustained slow frames. Gem XP is batched, never discarded.

// ============================================================================
// MERGED FROM: src/modules/27-achievements-stage1.js
// ============================================================================
// Byte Swarm modular extraction: original lines 3648-3848.
// Steam-ready local achievements and Stage-1 elite cleanup.

// === v0.8.40 STEAM-PREP ACHIEVEMENTS + STAGE-1 ELITE CLEANUP ===
// Stable ACH_* IDs are intentionally the same strings to configure in Steamworks later.
const BS_ACHIEVEMENTS=[
 {id:'ACH_BOOT_SEQUENCE',name:'BOOT SEQUENCE',desc:'Start a run.'},
 {id:'ACH_FIRST_BYTE',name:'FIRST BYTE',desc:'Collect your first XP gem.'},
 {id:'ACH_LEVEL_10',name:'COMPILE 10',desc:'Reach level 10 in a run.'},
 {id:'ACH_LEVEL_25',name:'COMPILE 25',desc:'Reach level 25 in a run.'},
 {id:'ACH_BUG_100',name:'BUG SQUASHER',desc:'Defeat 100 enemies in one run.'},
 {id:'ACH_BUG_1000',name:'SWARM ERASER',desc:'Defeat 1,000 enemies in one run.'},
 {id:'ACH_MINUTE_ELITE',name:'MINUTE HAND',desc:'Defeat a minute elite.'},
 {id:'ACH_ELITE_STASH',name:'CORE DUMP',desc:'Open an elite stash.'},
 {id:'ACH_FIRST_EVOLUTION',name:'EVOLUTION',desc:'Evolve your first weapon.'},
 {id:'ACH_EVOLUTION_10',name:'COMPILER LIBRARY',desc:'Trigger 10 weapon evolutions across all runs.'},
 {id:'ACH_FULL_ARSENAL',name:'FULL ARSENAL',desc:'Fill all 6 weapon slots in one run.'},
 {id:'ACH_FULL_STACK',name:'FULL STACK',desc:'Fill all 6 passive slots in one run.'},
 {id:'ACH_STAGE_1',name:'ACCESS GRANTED',desc:'Clear Stage 1.'},
 {id:'ACH_CLEAR_5',name:'SECTOR HOPPER',desc:'Clear 5 different stages.'},
 {id:'ACH_CLEAR_10',name:'SYSTEM OPERATOR',desc:'Clear 10 different stages.'},
 {id:'ACH_CLEAR_20',name:'ROOT ACCESS',desc:'Clear all 20 stages.'},
 {id:'ACH_UNLOCK_CHARACTER',name:'NEW PROCESS',desc:'Unlock any extra character.'},
 {id:'ACH_FULL_ROSTER',name:'FULL ROSTER',desc:'Unlock every playable character.'},
 {id:'ACH_CORBIE',name:'CAT PROCESS ONLINE',desc:'Unlock Corbie.'},
 {id:'ACH_RANGED_DENIED',name:'PACKET FILTER',desc:'Block 100 ranged shots with Byte Aura or orbiters.'},
 {id:'ACH_BLOOD_BANK',name:'BLOOD BANK',desc:'Restore 100 HP with Vampire Tooth across all runs.'},
 {id:'ACH_DEATH_RAY',name:'ROOT BEAM',desc:'Trigger a Death Ray pickup.'},
 {id:'ACH_RARE_RUSH',name:'ONE IN TWO THOUSAND',desc:'Decompile a rare rush variant.'},
 {id:'ACH_HARD_CLEAR',name:'HARDWARE STRESS',desc:'Clear a stage on Hard / Fast.'},
 {id:'ACH_ADAPTIVE_CLEAR',name:'THE SWARM LEARNS',desc:'Clear a stage with Adaptive AI enabled.'},
 {id:'ACH_NGPLUS_UNLOCK',name:'THE SWARM REMEMBERS',desc:'Unlock New Game+.'},
 {id:'ACH_NGPLUS_CLEAR',name:'SECOND PASS',desc:'Clear any stage in New Game+.'},
 {id:'ACH_SHIT_HAPPENS',name:'SHIT HAPPENS',desc:'Step in your first suspicious floor deposit.',stat:'shitSteps',target:1},
 {id:'ACH_BROWN_SHOE_CLUB',name:'BROWN SHOE CLUB',desc:'Step in 25 turds. Pattern recognition failed.',stat:'shitSteps',target:25},
 {id:'ACH_POOP_TECH_SUPPORT',name:'POOP TECH SUPPORT',desc:'Install all three deeply regrettable modules.',stat:'poopTechRank',target:3},
 {id:'ACH_SEWER_SOVEREIGN',name:'THRONE ASCENDANT',desc:'Evolve Poop Tech. Plumbing has lost control.',stat:'poopTechEvolutions',target:1}
];
const BS_ACH_BY_ID=new Map(BS_ACHIEVEMENTS.map(a=>[a.id,a]));
const BS_ACH_TITLE_BUTTON={x:404,y:18,w:24,h:22};
let achievementSel=0,achievementScroll=0,bsAchievementToast=null,bsAchievementStatsDirty=false,bsAchievementPersistT=0;
function ensureAchievementSave(){
 saved.achievements=saved.achievements&&typeof saved.achievements==='object'?saved.achievements:{};
 saved.achievementStats=Object.assign({evolutions:0,blockedShots:0,toothHeal:0,shitSteps:0,poopTechRank:0,poopTechEvolutions:0},saved.achievementStats||{});
}
ensureAchievementSave();
function bsAchievementUnlocked(id){ensureAchievementSave();return !!saved.achievements[id]}
function bsAchievementCount(){ensureAchievementSave();return BS_ACHIEVEMENTS.reduce((n,a)=>n+(saved.achievements[a.id]?1:0),0)}
function bsSteamAchievementBridge(id){
 // Electron preload can expose window.byteSwarmSteam.unlockAchievement(id).
 // Browser/PWA builds simply ignore this hook and keep the same local achievement logic.
 try{window.byteSwarmSteam?.unlockAchievement?.(id)}catch(_){ }
}
function bsSyncAchievementsToSteam(){
 ensureAchievementSave();if(!window.byteSwarmSteam?.unlockAchievement)return false;
 for(const a of BS_ACHIEVEMENTS)if(saved.achievements[a.id])bsSteamAchievementBridge(a.id);
 return true
}
window.byteSwarmSyncAchievementsToSteam=bsSyncAchievementsToSteam;
function bsUnlockAchievement(id){
 ensureAchievementSave();if(saved.devUnlockAllActive||saved.achievements[id]||!BS_ACH_BY_ID.has(id))return false;
 saved.achievements[id]=Date.now();save();bsSteamAchievementBridge(id);
 let a=BS_ACH_BY_ID.get(id);bsAchievementToast={name:a.name,t:3};
 try{bsPlaySfx('uiConfirm',.72,100)}catch(_){uiBlip()}
 return true
}
function bsAchievementStatAdd(key,n=1){
 ensureAchievementSave();saved.achievementStats[key]=Math.max(0,(+saved.achievementStats[key]||0)+n);bsAchievementStatsDirty=true
}
function bsAchievementStatMax(key,n=0){
 ensureAchievementSave();saved.achievementStats[key]=Math.max(+saved.achievementStats[key]||0,+n||0);bsAchievementStatsDirty=true
}
function bsAchievementStatusText(a,unlocked=bsAchievementUnlocked(a.id)){
 if(unlocked)return'UNLOCKED';if(a.stat&&a.target)return`${Math.min(a.target,+saved.achievementStats[a.stat]||0)}/${a.target}`;return'LOCKED'
}
function bsShitStepCount(){ensureAchievementSave();return Math.max(0,+saved.achievementStats.shitSteps||0)}
function bsAchievementReconcile(){
 ensureAchievementSave();
 let history=Array.isArray(saved.runHistory)?saved.runHistory:[],historicalMaxKills=Math.max(+saved.maxKills||0,...history.map(r=>+r?.kills||0));
 if(!saved.achievementStats.historySeeded){
  saved.achievementStats.evolutions=Math.max(+saved.achievementStats.evolutions||0,history.reduce((n,r)=>n+(Array.isArray(r?.evos)?r.evos.length:0),0));
  saved.achievementStats.historySeeded=1;bsAchievementStatsDirty=true;
 }
 if((level||0)>=10)bsUnlockAchievement('ACH_LEVEL_10');
 if((level||0)>=25)bsUnlockAchievement('ACH_LEVEL_25');
 if(Math.max(kills||0,historicalMaxKills)>=100)bsUnlockAchievement('ACH_BUG_100');
 if(Math.max(kills||0,historicalMaxKills)>=1000)bsUnlockAchievement('ACH_BUG_1000');
 if(Object.values(weapons).filter(w=>w.level>0).length>=6||history.some(r=>Array.isArray(r?.weapons)&&r.weapons.length>=6))bsUnlockAchievement('ACH_FULL_ARSENAL');
 if(Object.values(items).filter(i=>i.level>0).length>=6||history.some(r=>Array.isArray(r?.items)&&r.items.length>=6))bsUnlockAchievement('ACH_FULL_STACK');
 if((saved.achievementStats.evolutions||0)>=1||history.some(r=>Array.isArray(r?.evos)&&r.evos.length))bsUnlockAchievement('ACH_FIRST_EVOLUTION');
 if((saved.achievementStats.evolutions||0)>=10)bsUnlockAchievement('ACH_EVOLUTION_10');
 if((saved.achievementStats.blockedShots||0)>=100)bsUnlockAchievement('ACH_RANGED_DENIED');
 if((saved.achievementStats.toothHeal||0)>=100)bsUnlockAchievement('ACH_BLOOD_BANK');
 if((saved.achievementStats.shitSteps||0)>=1)bsUnlockAchievement('ACH_SHIT_HAPPENS');
 if((saved.achievementStats.shitSteps||0)>=25)bsUnlockAchievement('ACH_BROWN_SHOE_CLUB');
 if((saved.achievementStats.poopTechRank||0)>=3)bsUnlockAchievement('ACH_POOP_TECH_SUPPORT');
 if((saved.achievementStats.poopTechEvolutions||0)>=1)bsUnlockAchievement('ACH_SEWER_SOVEREIGN');
 let cleared=bsClearedStageCount();
 if(saved.stageCleared?.['1'])bsUnlockAchievement('ACH_STAGE_1');
 if(cleared>=5)bsUnlockAchievement('ACH_CLEAR_5');
 if(cleared>=10)bsUnlockAchievement('ACH_CLEAR_10');
 if(cleared>=20)bsUnlockAchievement('ACH_CLEAR_20');
 let extras=bsCharacterOrder.filter(k=>k!=='byte'&&saved.charactersUnlocked?.[k]).length;
 if(extras>=1)bsUnlockAchievement('ACH_UNLOCK_CHARACTER');
 if(extras>=bsCharacterOrder.length-1)bsUnlockAchievement('ACH_FULL_ROSTER');
 if(saved.corbieUnlocked)bsUnlockAchievement('ACH_CORBIE');
 if(saved.ngPlusUnlocked)bsUnlockAchievement('ACH_NGPLUS_UNLOCK');
}
bsAchievementReconcile();bsSyncAchievementsToSteam();
function drawPixelTrophy(cx,cy,scale=1,unlocked=true){
 let col=unlocked?C.yellow:C.muted,shine=unlocked?C.white:C.grid,s=Math.max(1,Math.round(scale));
 x.save();x.translate(Math.round(cx),Math.round(cy));
 rect(-4*s,-5*s,8*s,6*s,col);rect(-3*s,1*s,6*s,2*s,col);rect(-1*s,3*s,2*s,3*s,col);rect(-4*s,6*s,8*s,2*s,col);
 rect(-7*s,-4*s,3*s,4*s,col);rect(4*s,-4*s,3*s,4*s,col);rect(-8*s,-3*s,2*s,3*s,col);rect(6*s,-3*s,2*s,3*s,col);
 rect(-2*s,-4*s,2*s,2*s,shine);x.restore()
}
function drawAchievementTitleButton(){
 let items=titleMenuItems(),idx=items.findIndex(v=>v[1]==='achievements'),active=selected===idx,b=BS_ACH_TITLE_BUTTON;
 rect(b.x,b.y,b.w,b.h,active?C.grid:'rgba(8,12,28,.88)');x.strokeStyle=active?C.yellow:C.cyan;x.lineWidth=1;x.strokeRect(b.x,b.y,b.w,b.h);
 drawPixelTrophy(b.x+b.w/2,b.y+b.h/2-1,.72,true);
}
function ensureAchievementVisible(){
 const visible=7,maxScroll=Math.max(0,BS_ACHIEVEMENTS.length-visible);achievementSel=clamp(achievementSel,0,BS_ACHIEVEMENTS.length-1);
 if(achievementSel<achievementScroll)achievementScroll=achievementSel;
 if(achievementSel>=achievementScroll+visible)achievementScroll=achievementSel-visible+1;
 achievementScroll=clamp(achievementScroll,0,maxScroll)
}
function drawAchievements(){
 bsDrawMenuPcgBackdrop(.24);
 drawPixelTrophy(39,30,1,true);text('ACHIEVEMENTS',56,28,15,C.cyan);text(`${bsAchievementCount()} / ${BS_ACHIEVEMENTS.length}`,438,29,8,C.green,'right');
 text(`STEPPED IN SHIT ${bsShitStepCount()} · LOCAL · STEAM READY`,56,42,6,C.muted);
 ensureAchievementVisible();const top=50,rowH=25,visible=7;
 for(let slot=0;slot<visible;slot++){
  let i=achievementScroll+slot;if(i>=BS_ACHIEVEMENTS.length)break;let a=BS_ACHIEVEMENTS[i],unlocked=bsAchievementUnlocked(a.id),active=i===achievementSel,yy=top+slot*rowH;
  rect(32,yy,416,22,active?C.grid:C.night);x.strokeStyle=active?C.yellow:(unlocked?C.green:C.muted);x.strokeRect(32,yy,416,22);
  drawPixelTrophy(48,yy+11,.58,unlocked);text(`${active?'> ':''}${a.name}`,62,yy+7,7,active?C.yellow:unlocked?C.white:C.muted);
  text(a.desc,62,yy+16,6,unlocked?C.cyan:C.muted);text(bsAchievementStatusText(a,unlocked),438,yy+11,6,unlocked?C.green:C.muted,'right');
 }
 if(achievementScroll>0)text('▲',W/2,47,7,C.white,'center');if(achievementScroll+visible<BS_ACHIEVEMENTS.length)text('▼',W/2,228,7,C.white,'center');
 drawBigButton(54,236,116,26,'▲ UP',false,C.muted);drawBigButton(182,236,116,26,'← BACK',false,C.muted);drawBigButton(310,236,116,26,'DOWN ▼',false,C.muted)
}

function drawAchievementToast(){
 if(!bsAchievementToast||bsAchievementToast.t<=0)return;let a=Math.min(1,bsAchievementToast.t/.25,(3-bsAchievementToast.t)/.25+1);
 x.save();x.globalAlpha=clamp(a,0,1);rect(112,8,256,28,'rgba(5,8,20,.94)');x.strokeStyle=C.yellow;x.strokeRect(112,8,256,28);drawPixelTrophy(130,22,.7,true);text('ACHIEVEMENT UNLOCKED',146,16,6,C.yellow);text(bsAchievementToast.name,146,27,8,C.white);x.restore()
}

// Achievement event hooks. All gameplay remains unchanged; these only observe finished actions.
const _start0840=start;
start=()=>{_start0840();if(scene==='play')bsUnlockAchievement('ACH_BOOT_SEQUENCE')};
const _gain0840=gain;
gain=(v)=>{_gain0840(v);bsUnlockAchievement('ACH_FIRST_BYTE');bsAchievementReconcile()};
const _applyUpgrade0840=applyUpgrade;
applyUpgrade=(u)=>{_applyUpgrade0840(u);if(u?.[0]==='evolve')bsAchievementStatAdd('evolutions',1);bsAchievementReconcile()};
const _blockShot0840=bsBlockableProjectileBlocked;
bsBlockableProjectileBlocked=(shot,dt)=>{let blocked=_blockShot0840(shot,dt);if(blocked){bsAchievementStatAdd('blockedShots',1);if((saved.achievementStats.blockedShots||0)>=100)bsUnlockAchievement('ACH_RANGED_DENIED')}return blocked};
const _damage0840=damage;
damage=(e,n,col,heal=false,sourceAsset='')=>{
 let wasAlive=!!(e&&e.hp>0),wasMinute=!!e?.minuteElite,wasRare=!!e?.rareBurstVariant,hpBefore=player?.hp??0;
 _damage0840(e,n,col,heal,sourceAsset);
 if(heal&&sourceAsset==='tooth'&&player){let restored=Math.max(0,player.hp-hpBefore);if(restored>0){bsAchievementStatAdd('toothHeal',restored);if((saved.achievementStats.toothHeal||0)>=100)bsUnlockAchievement('ACH_BLOOD_BANK')}}
 if(wasAlive&&e&&e.hp<=0){if(wasMinute)bsUnlockAchievement('ACH_MINUTE_ELITE');if(wasRare)bsUnlockAchievement('ACH_RARE_RUSH');bsAchievementReconcile()}
};
const _triggerPower0840=bsTriggerPowerup;
bsTriggerPowerup=(kind)=>{_triggerPower0840(kind);if(kind==='deathRay')bsUnlockAchievement('ACH_DEATH_RAY')};
const _unlockCharacter0840=unlockOrSelectCharacter;
unlockOrSelectCharacter=(key)=>{let before=!!saved.charactersUnlocked?.[key];_unlockCharacter0840(key);if(!before&&saved.charactersUnlocked?.[key])bsAchievementReconcile()};
const _toggleCorbie0840=toggleCorbie;
toggleCorbie=()=>{let before=!!saved.corbieUnlocked;_toggleCorbie0840();if(!before&&saved.corbieUnlocked)bsAchievementReconcile()};
const _buildSummary0840=buildRunSummary;
buildRunSummary=(result)=>{
 let hard=Number(saved.enemySpeedMode)===2,adaptive=!!saved.adaptiveAI,ng=!!runNgPlus,r=_buildSummary0840(result);
 if(result==='victory'){
  bsAchievementReconcile();if(hard)bsUnlockAchievement('ACH_HARD_CLEAR');if(adaptive)bsUnlockAchievement('ACH_ADAPTIVE_CLEAR');if(ng)bsUnlockAchievement('ACH_NGPLUS_CLEAR');if(saved.ngPlusUnlocked)bsUnlockAchievement('ACH_NGPLUS_UNLOCK')
 }
 return r
};
const _update0840=update;
update=(dt)=>{
 let before=scene;_update0840(dt);
 if(before!=='chest'&&scene==='chest')bsUnlockAchievement('ACH_ELITE_STASH');
 if(bsAchievementToast){bsAchievementToast.t-=dt;if(bsAchievementToast.t<=0)bsAchievementToast=null}
 bsAchievementPersistT+=dt;if(bsAchievementStatsDirty&&bsAchievementPersistT>=5){bsAchievementPersistT=0;bsAchievementStatsDirty=false;save()}
};

// Title trophy is a real sixth/seventh navigation target, but stays a compact icon instead of another giant row.
const _drawTitle0840=drawTitle0750;
drawTitle0750=()=>{_drawTitle0840();drawAchievementTitleButton()};

const _draw0840=draw;
draw=()=>{if(scene==='achievements')drawAchievements();else _draw0840();if(scene!=='achievements')drawAchievementToast()};

// ============================================================================
// MERGED FROM: src/modules/28-studio-splash.js
// ============================================================================
// Byte Swarm modular extraction: original lines 3849-3900.
// Commander Beef Studio boot splash.

// === COMMANDER BEEF STUDIO BOOT SPLASH ===
// Five-second studio card, then fade to black and reveal the normal title screen.
const bsStudioIntroArt=new Image();
const BS_STUDIO_HOLD_MS=5000,BS_STUDIO_FADE_OUT_MS=850,BS_STUDIO_REVEAL_MS=750;
let bsStudioIntroStart=null,bsStudioIntroDone=false;
function bsStartStudioIntro(){if(bsStudioIntroStart===null)bsStudioIntroStart=performance.now()}
bsLoadBootImage(bsStudioIntroArt,'assets/deadfish-studio-intro.jpg',bsStartStudioIntro);

function bsStudioIntroState(now=performance.now()){
 if(bsStudioIntroDone)return null;
 if(bsStudioIntroStart===null)return{phase:'loading',t:0};
 let elapsed=now-bsStudioIntroStart;
 if(elapsed<BS_STUDIO_HOLD_MS)return{phase:'hold',t:elapsed/BS_STUDIO_HOLD_MS};
 elapsed-=BS_STUDIO_HOLD_MS;
 if(elapsed<BS_STUDIO_FADE_OUT_MS)return{phase:'fadeOut',t:elapsed/BS_STUDIO_FADE_OUT_MS};
 elapsed-=BS_STUDIO_FADE_OUT_MS;
 if(elapsed<BS_STUDIO_REVEAL_MS)return{phase:'reveal',t:elapsed/BS_STUDIO_REVEAL_MS};
 bsStudioIntroDone=true;return null
}
function bsDrawStudioIntro(){
 let st=bsStudioIntroState();if(!st)return;
 x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;
 if(st.phase==='loading'||st.phase==='hold'||st.phase==='fadeOut'){
  rect(0,0,W,H,'#000');
  bsRequire(bsStudioIntroArt.complete&&bsStudioIntroArt.naturalWidth>0,'Studio intro art is unavailable','render');
  let scale=Math.min(W/bsStudioIntroArt.naturalWidth,H/bsStudioIntroArt.naturalHeight),dw=bsStudioIntroArt.naturalWidth*scale,dh=bsStudioIntroArt.naturalHeight*scale;
  x.globalAlpha=1;x.drawImage(bsStudioIntroArt,(W-dw)/2,(H-dh)/2,dw,dh)
  if(st.phase==='fadeOut'){x.globalAlpha=Math.min(1,st.t);rect(0,0,W,H,'#000');x.globalAlpha=1}
 }else if(st.phase==='reveal'){
  x.globalAlpha=Math.max(0,1-st.t);rect(0,0,W,H,'#000');x.globalAlpha=1
 }
 x.restore()
}

// Keep the title underneath ready, but make the boot splash completely non-interactive.

const _draw0831=draw;
draw=()=>{_draw0831();bsDrawStudioIntro()};

// ============================================================================
// MERGED FROM: src/modules/29-app-exit.js
// ============================================================================
// 0.9.113: browser/PWA Exit button removed. Browsers own their window/tab chrome, so the
// title screen now gives a passive keyboard shortcut hint instead of pretending JavaScript
// can reliably close a user-created tab or installed PWA window. Mobile gets no desktop hint.

const BS_EXIT_HINT={x:276,y:18,w:120,h:22};
let bsExitNoticeUntil=0,bsExitNoticeText='';

function bsExitPlatform(){
 const ua=String(navigator.userAgent||''),platform=String(navigator.userAgentData?.platform||navigator.platform||'');
 const touch=Number(navigator.maxTouchPoints||0)>0||('ontouchstart' in window);
 const ipad=/iPad/i.test(ua)||(platform==='MacIntel'&&Number(navigator.maxTouchPoints||0)>1);
 const ios=ipad||/iPhone|iPod/i.test(ua);
 const apple=ios||/Mac/i.test(platform)||/Mac OS X/i.test(ua);
 return{apple,ios,ipad,touch}
}
function bsIsMobileExitRuntime(){
 const p=bsExitPlatform(),ua=String(navigator.userAgent||''),uaMobile=navigator.userAgentData?.mobile===true;
 // Actual phones/tablets only. Touch-capable Windows hardware still gets the desktop shortcut hint.
 return uaMobile||p.ios||/Android|Mobile|Tablet|Silk|Kindle|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)
}
function bsExitShortcutText(){return bsExitPlatform().apple?'PRESS ⌘W TO EXIT GAME':'PRESS CTRL+W TO EXIT GAME'}

// Kept as an internal diagnostic compatibility hook. It no longer attempts a browser-level close.
function bsExitApplication(){
 try{save()}catch(_){ }
 if(window.ByteSwarmDesktop?.exitApplication){window.ByteSwarmDesktop.exitApplication();return}
 bsExitNoticeText=bsExitShortcutText();
 bsExitNoticeUntil=performance.now()+4200
}

function bsDrawExitTitleHint(){
 if(bsIsMobileExitRuntime())return;
 const b=BS_EXIT_HINT,label=bsExitShortcutText();
 if(typeof bsUiGlassBox==='function'&&typeof BS_MECHGLASS!=='undefined'){
  bsUiGlassBox(b.x,b.y,b.w,b.h,{active:false,accent:C.orange,secondary:BS_MECHGLASS.pink,fill:BS_UI_GLASS_FILL_SOFT,phase:4,trace:false});
 }else{
  rect(b.x,b.y,b.w,b.h,'rgba(8,12,28,.88)');x.strokeStyle=C.orange;x.lineWidth=1;x.strokeRect(b.x,b.y,b.w,b.h)
 }
 text(label,b.x+b.w/2,b.y+b.h/2,4.5,C.orange,'center');
 if(bsExitNoticeUntil>performance.now())text(bsExitNoticeText,W/2,234,6,C.orange,'center')
}

// Final title renderer still calls the historical function name; keep it as a passive alias.
const bsDrawExitTitleButton=bsDrawExitTitleHint;

// ============================================================================
// MERGED FROM: src/modules/30-diagnostics.js
// ============================================================================
// On-demand bug-report context. No frame sampling, audio wrappers, or polling.
if(window.ByteSwarmRuntime){
 const rt=window.ByteSwarmRuntime;
 rt.inspect=()=>({
  gameVersion:typeof GAME_VERSION==='string'?GAME_VERSION:null,
  scene,stage:stage+1,stageUnlock:saved?.stageUnlock||1,
  hasCheckpoint:!!hasCheckpoint,
  diagnosticPersistence:rt.diagnostics?.persistenceTiming?.()||null,
  textCache:typeof bsTextCacheStats!=='undefined'?{...bsTextCacheStats}:null,
  collision:typeof bsCollisionDiagnostics!=='undefined'?{...bsCollisionDiagnostics}:null,
  entities:{enemies:enemies?.length||0,bullets:bullets?.length||0,gems:gems?.length||0,loot:loot?.length||0},
  perf:typeof bsPerf==='object'?{level:bsPerf.level,emaMs:Number(bsPerf.emaMs?.toFixed?.(2)||bsPerf.emaMs)}:null,
  audio:typeof bsSoundStats==='object'?{combatGateMs:BS_COMBAT_SFX_MIN_INTERVAL_MS,policy:'drop-not-delay',...bsSoundStats,soundVolume:saved?.soundVolume??3,codedSfxVolume:saved?.codedSfxVolume??25,soundEnabled:saved?.sound!==false}:null,
  pools:typeof bsObjectPools==='object'?Object.fromEntries(Object.keys(bsObjectPools).map(k=>[k,{available:bsObjectPools[k].length,...bsPoolStats[k]}])):null,
  input:{active:activeInput,controller:typeof bsControllerDiagnostics==='function'?bsControllerDiagnostics():null},
  ngPlus:typeof runNgPlus!=='undefined'?!!runNgPlus:false,
  achievements:typeof bsAchievementCount==='function'?bsAchievementCount():null,
  diagnostics:rt.diagnostics?.stats?.()||null
 });
 rt.actions={
  ...(rt.actions||{}),
  exit:()=>bsExitApplication(),
  fullscreen:()=>enterFullscreen(),
  save:()=>save(),
  downloadDiagnostics:()=>rt.diagnostics.download(),
  clearDiagnostics:()=>rt.diagnostics.clear(),
  flushDiagnostics:()=>rt.diagnostics.flush()
 };
 window.ByteSwarmSaveActionHandlers=window.ByteSwarmSaveActionHandlers||{};
 window.ByteSwarmSaveActionHandlers.diagnosticLog=()=>{uiBlip();return rt.diagnostics.download()};
 if(Array.isArray(titleSaveActions)&&!titleSaveActions.some(v=>v[1]==='diagnosticLog'))titleSaveActions.push(['DIAG LOG','diagnosticLog']);
}
