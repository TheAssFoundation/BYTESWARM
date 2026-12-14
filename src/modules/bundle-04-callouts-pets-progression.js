'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-04-callouts-pets-progression.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/41-cyber-announcement-flair.js
// ============================================================================
// ============================================================================
// CALLOUT OWNER — 0.9.283
// ============================================================================
// INTENT: one authoritative path for boss/event announcements and floating text.
// OWNS: bossCall(), bsPushText(), player-callout lane, boss/event draw, callout flair.
// READS: player/text pools, Glitch Goblin font state, world visibility, scene/stage.
// EXPOSES: bossCall, bsPushText, bsDrawFloatingTexts283, bsDrawBossCallout283.
// CHANGE: removed the old render-core callout draw, old bossCall wrapper, old
// delegated floating-text fallback and wave-local callout renderer.
// ============================================================================

let bsCyberAnnouncement283=null,bsCyberAnnouncementSerial283=0,bsPlayerCalloutSlot283=null;

const BS_CYBER_ANNOUNCE_LABELS283=Object.freeze({
 system:'SYS//FAULT',boss:'BOSS//SIGNAL',elite:'ELITE//INBOUND',power:'POWER//EVENT',reward:'LOOT//SECURED',ngplus:'NG+//LINK',event:'EVENT//FEED'
});
function bsCalloutKind283(message){
 const s=String(message).toUpperCase();
 if(s.includes('SYSTEM GLITCH'))return 'system';
 if(s.includes('NEW GAME+'))return 'ngplus';
 if(s.includes('ELITE'))return 'elite';
 if(s.includes('OVERLORD')||s.includes('POOP SAGE')||s.includes('JOINED THE SWARM')||s.includes('SHIT HITS')||s.includes('HOLY SHIT')||s.includes('FAN STIRS')||s.includes('ILL WIND'))return 'boss';
 if(s.includes('SECURED')||s.includes('COINS'))return 'reward';
 if(s.includes('DEATH RAY')||s.includes('MAGNET MAYHEM')||s.includes('FIREWALL')||s.includes('OVERCLOCK')||s.includes('GHOST MODE')||s.includes('BYTE BOMB'))return 'power';
 return 'event'
}
function bsCalloutColor283(kind,col){
 if(kind==='system')return C.pink;if(kind==='boss')return C.red;if(kind==='elite')return C.orange;if(kind==='ngplus')return C.red;if(kind==='power')return C.cyan;if(kind==='reward')return C.green;return col||C.orange
}
function bossCall(message,t=2,col=C.yellow){
 const s=String(message).toUpperCase(),kind=bsCalloutKind283(s),duration=Math.max(2,Number(t)||2),finalCol=bsCalloutColor283(kind,col);
 bsCyberAnnouncement283={serial:++bsCyberAnnouncementSerial283,s,kind,duration,col:finalCol,born:performance.now()};
 bossCallout={s,t:duration,col:finalCol};
 return bossCallout
}
function bsIsPlayerCallout283(x0,y0,label){
 if(!player||scene!=='play')return false;
 const s=String(label??'');if(/^\s*-\d/.test(s)||/^RESIST\b/i.test(s))return false;
 return Math.hypot((+x0||0)-player.x,(+y0||0)-player.y)<=52
}
function bsPushText(x0,y0,t,s,col){
 const label=String(s),isPlayer=bsIsPlayerCallout283(x0,y0,label),life=isPlayer?Math.max(2,+t||0):(+t||0);
 if(isPlayer&&bsPlayerCalloutSlot283&&bsPlayerCalloutSlot283.t>0){
  const q=bsPlayerCalloutSlot283;q.x=x0;q.y=y0;q.t=life;q.s=label;q.col=col;return q
 }
 const q=bsPoolTake('text');q.x=x0;q.y=y0;q.t=life;q.s=label;q.col=col;q.bsPlayerCallout283=isPlayer;texts.push(q);
 if(isPlayer)bsPlayerCalloutSlot283=q;return q
}
function bsDrawFloatingTexts283(){
 for(const q of texts){
  if(!q||!bsWorldPointVisible(q.x,q.y,48))continue;
  if(q.bsPlayerCallout283)text(q.s,q.x,q.y,7,q.col,'center');
  else{bsLegacyTextPush();try{text(q.s,q.x,q.y,7,q.col,'center')}finally{bsLegacyTextPop()}}
 }
 if(bsPlayerCalloutSlot283&&!texts.includes(bsPlayerCalloutSlot283))bsPlayerCalloutSlot283=null
}
function bsCyberAnnouncementActive283(){return !!(scene==='play'&&bossCallout&&bsCyberAnnouncement283&&bossCallout.s===bsCyberAnnouncement283.s)}
function bsCyberAnnouncementFade283(){
 if(!bsCyberAnnouncementActive283())return 0;const d=bsCyberAnnouncement283.duration,left=Math.max(0,bossCallout.t),p=1-left/d;
 return Math.max(0,Math.min(1,Math.min(left/.16,p/.11+1)))
}
function bsCyberDrawChevron283(cx,cy,dir,col,alpha){
 x.save();x.globalAlpha=alpha;x.strokeStyle=col;x.lineWidth=1.25;x.beginPath();x.moveTo(cx-dir*6,cy-4);x.lineTo(cx,cy);x.lineTo(cx-dir*6,cy+4);x.stroke();x.restore()
}
function bsDrawBossCallout283(){
 if(scene!=='play'||!bossCallout)return;
 const m=bsCyberAnnouncement283||{serial:0,s:bossCallout.s,kind:'event',duration:Math.max(2,bossCallout.t),col:bossCallout.col},now=performance.now(),a=bsCyberAnnouncementFade283()||1,col=m.col||bossCallout.col||C.orange,kind=m.kind||'event',x0=W/2-150,x1=W/2+150,y0=62,y1=80,scan=((now*.085+(m.serial||0)*43)%286);
 rect(x0,y0,300,18,C.ink);
 text(bossCallout.s,W/2,71,9,col,'center');
 x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.28+.48*a;x.fillStyle=col;
 x.fillRect(x0-4,y0-2,62,1);x.fillRect(x1-58,y1+2,62,1);x.fillRect(x0+7+scan,y0-1,18,1);x.fillRect(x0-4,y0-2,1,6);x.fillRect(x1+3,y1-3,1,6);
 x.globalAlpha=.22*a;x.fillStyle=C.cyan;x.fillRect(x0+18,y1+2,26,1);x.fillStyle=C.pink;x.fillRect(x1-44,y0-2,26,1);x.restore();
 const label=BS_CYBER_ANNOUNCE_LABELS283[kind]||BS_CYBER_ANNOUNCE_LABELS283.event;text(label,x0+5,58,5,col);text(`STAGE ${String(stage+1).padStart(2,'0')}`,x1-5,58,5,C.muted,'right');
 bsCyberDrawChevron283(W/2-70,48,1,C.cyan,.55);bsCyberDrawChevron283(W/2+70,48,-1,C.pink,.55)
}
window.ByteSwarmCallouts283=Object.freeze({boss:bossCall,push:bsPushText,drawFloating:bsDrawFloatingTexts283,drawBoss:bsDrawBossCallout283});

// ============================================================================
// MERGED FROM: src/modules/42-site-links-mechanics.js
// ============================================================================
// v0.9.80: first-party source/forum/privacy links + concise roster mechanic descriptions.

const BS_SOURCE_FORUM_BUTTON={x:300,y:20,w:92,h:18};
const BS_PRIVACY_BUTTON={x:300,y:40,w:92,h:18};
const BS_ROSTER_MECHANICS={
 byte:'AUTO-TARGET BOLTS · RELIABLE STARTER',
 baron:'SPINNING BOOMER CHIP · WIDE RETURN ARC',
 knife:'RAPID NEEDLES · FAST STRAIGHT DPS',
 bike:'ORBITAL DISK · CONTACT DAMAGE AROUND YOU',
 scooter:'SPARK FAN · MULTI-SHOT ELECTRIC SPREAD',
 corbie:'LOCAL XP HOOVER · 2-HIT PROP BONKS · NO DPS'
};

function bsFirstPartyPage(path){
 try{
  const hosted=location.protocol==='http:'||location.protocol==='https:';
  const u=hosted?new URL(path,location.origin):new URL(String(path).replace(/^\//,''),location.href);
  const w=window.open(u.href,'_blank','noopener,noreferrer');
  if(!w&&hosted)location.href=u.href
 }catch(err){bsRuntime.fatal('site-link',err)}
}

const _titleMenuItems0980=titleMenuItems;
titleMenuItems=()=>{
 const items=_titleMenuItems0980();
 if(!items.some(v=>v[1]==='sourceForum'))items.push(['SOURCE / FORUM','sourceForum','small']);
 if(!items.some(v=>v[1]==='privacy'))items.push(['PRIVACY','privacy','small']);
 return items
};

const _titleAction0980=titleAction;
titleAction=()=>{
 const action=titleMenuItems()[selected]?.[1];
 if(action==='sourceForum'){uiBlip();bsFirstPartyPage('/source/');return}
 if(action==='privacy'){uiBlip();bsFirstPartyPage('/privacy.html');return}
 _titleAction0980()
};

function bsDrawSiteLinkButton(button,label,action,col){
 const idx=titleMenuItems().findIndex(v=>v[1]===action),active=selected===idx;
 rect(button.x,button.y,button.w,button.h,active?C.grid:'rgba(8,12,28,.88)');
 x.strokeStyle=active?C.yellow:col;x.lineWidth=1;x.strokeRect(button.x,button.y,button.w,button.h);
 text(label,button.x+button.w/2,button.y+button.h/2,action==='sourceForum'?6:6,active?C.yellow:col,'center')
}

const _drawTitle0980=drawTitle0750;
drawTitle0750=()=>{
 _drawTitle0980();
 bsDrawSiteLinkButton(BS_SOURCE_FORUM_BUTTON,'SOURCE / FORUM','sourceForum',C.cyan);
 bsDrawSiteLinkButton(BS_PRIVACY_BUTTON,'PRIVACY','privacy',C.pink)
};

// Keep existing art/menu behavior intact; add one selected-row explanation in the free strip.
const _drawCharacterMenu0980=drawCharacterMenu;
drawCharacterMenu=()=>{
 _drawCharacterMenu0980();
 const key=characterMenuSel<bsCharacterOrder.length?bsCharacterOrder[characterMenuSel]:'corbie';
 rect(64,200,352,17,'rgba(5,8,20,.92)');x.strokeStyle='rgba(105,215,255,.30)';x.strokeRect(64,200,352,17);
 text(`MECHANIC: ${BS_ROSTER_MECHANICS[key]||'SELECT A LOADOUT'}`,W/2,208,5,C.cyan,'center')
};

// ============================================================================
// MERGED FROM: src/modules/43-cat-pets-liquor-descriptions.js
// ============================================================================
// v0.9.80: three real cat pets, playable Liquor Baron art swap, and readable mechanics copy.
// This intentionally loads after the historical Corbie/roster modules so old saves migrate cleanly
// while the retired placeholder pet logic remains dormant for compatibility.

const BS_CAT_PET_COST=5;
const BS_CAT_PET_ORDER=['lucipurr','smokey','chonk'];
const BS_CAT_PETS={
 lucipurr:{name:'LUCIPURR',role:'ATTACK CAT',summary:'INDEPENDENT HUNTER',description:'Attacks enemies now and then.'},
 smokey:{name:'SMOKEY',role:'UTILITY CAT',summary:'FOOD RETRIEVAL',description:'Fetches food and brings it back to you.'},
 chonk:{name:'CHONK',role:'DEFENSE CAT',summary:'MOBILE FORTIFICATION',description:'Blocks incoming enemy projectiles with girth.'}
};

const BS_WEAPON_MECHANICS={
 wand:'Seeking tracer bolts curve toward the current target.',
 axe:'Heavy crescent sweeps arc through targets and knock them back.',
 aura:'A moving burn ring expands and contracts around you.',
 orb:'Nested orbital disks deal contact damage and intercept ranged shots.',
 fireball:'Accelerating corkscrew fireballs burn whatever they hit.',
 ice:'Parallel fast ice rails pierce lanes and slow normal enemies.',
 spark:'Zig-zag electric bolts shock normal enemies while tracking forward.',
 needle:'A tight machine-gun burst fires rapid needles down one barrel.',
 shuriken:'A rotating pinwheel throws blades in every direction.',
 flame:'Burning pools scatter around you and repeatedly scorch their area.',
 holy:'A radial nova starts slow, accelerates outward, and pierces crowds.',
 bomb:'Grenades are lobbed one at a time, then explode on impact or expiry.',
 laser:'A short-lived hitscan-style segmented laser burns a straight lane.',
 fork:'An arcing lightning beam travels, branches after a short distance, then decays.',
 saw:'A wide rotating buzzsaw halo shreds enemies and blocks shots.',
 shield:'Tight shield drones orbit you, hurt contacts, and intercept projectiles.',
 mace:'Heavy tethered maces swing like pendulums in front of you.',
 comet:'Comets spawn above the target area and dive into the battlefield.',
 slime:'Slime globs brake into lingering acid puddles and slow normal enemies.',
 bone:'Thrown bones ricochet three times at fixed angles in flight.',
 rose:'Growing thorn-vine lashes radiate outward from the player.',
 void:'A phasing void ring poisons targets caught by its moving edge.',
 boomer:'Wide side-cast chips curve outward, reverse, and return to you.',
 drill:'Dead-straight accelerating drills carry very high natural pierce.',
 star:'Falling stars attack the target area from above instead of your hand.',
 bubble:'Growing bubbles drift forward, then pop into radial droplets.',
 tooth:'Blood-seeking fangs home outward, return to you, and heal on hits.',
 mushroom:'Spore clouds bloom around you and poison enemies inside them.',
 cross:'A rotating cardinal cross fires piercing arms around the player.',
 cannon:'One enormous cannon shell delivers heavy impact and knockback.',
 boombox:'Sequential concentric bass beats pulse outward at different speeds.',
 mirror:'Paired shots launch from opposite sides and cross through the target.',
 phoenix:'Twin wing arcs of feathers curl outward and back toward the victim.',
 rainbow:'A sweeping multicolor segmented beam cuts across the target lane.'
};
const BS_EVOLUTION_MECHANICS={
 spiral:'Adds a rotating spiral-style attack pattern.',rail:'Becomes a concentrated high-speed rail pattern.',nova:'Expands into a stronger radial nova pattern.',burst:'Adds a denser burst pattern around the target direction.',cleave:'Widens into a heavier close-range cleaving pattern.',fan:'Expands into a denser fan pattern.',orbit:'Adds stronger and denser orbital coverage.',prism:'Splits into a multi-lane prism pattern.',meteor:'Turns into repeated falling meteor strikes.',fork:'Produces a denser branching fork pattern.',rainbow:'Becomes a broader sweeping rainbow beam.',wave:'Expands into a much denser radial wave.',cross:'Adds a stronger cross-pattern barrage.'
};

let runPetKey=null,bsPetState=null;

function bsSyncLegacyPetFlags(){
 saved.corbieUnlocked=BS_CAT_PET_ORDER.some(k=>!!saved.petsUnlocked?.[k]);
 saved.corbieEquipped=!!(saved.selectedPet&&saved.petsUnlocked?.[saved.selectedPet]);
}
function bsEnsureCatPetSave(){
 saved.petsUnlocked=Object.assign({},saved.petsUnlocked||{});
 if(!saved.catPets0980Migrated){
  // The old single Corbie slot becomes Lucipurr so nobody loses a paid pet unlock.
  if(saved.corbieUnlocked)saved.petsUnlocked.lucipurr=true;
  if(saved.corbieEquipped&&saved.petsUnlocked.lucipurr)saved.selectedPet='lucipurr';
  saved.catPets0980Migrated=true;
 }
 if(!BS_CAT_PETS[saved.selectedPet]||!saved.petsUnlocked[saved.selectedPet])saved.selectedPet=null;
 bsSyncLegacyPetFlags()
}
bsEnsureCatPetSave();save();

function bsSelectedPetKey(){return saved.selectedPet&&saved.petsUnlocked?.[saved.selectedPet]?saved.selectedPet:null}
function bsSelectedPetDef(){let k=bsSelectedPetKey();return k?BS_CAT_PETS[k]:null}
function bsUnlockedPetCount(){return BS_CAT_PET_ORDER.reduce((n,k)=>n+(saved.petsUnlocked?.[k]?1:0),0)}
function bsCatPetMenuIndexToKey(i){return i>=bsCharacterOrder.length?BS_CAT_PET_ORDER[i-bsCharacterOrder.length]||null:null}
function bsCharacterPetEntryCount(){return bsCharacterOrder.length+BS_CAT_PET_ORDER.length}

function bsToggleCatPet(key){
 const d=BS_CAT_PETS[key];bsRequire(d,`Unknown cat pet: ${key}`,'pet');
 if(!saved.petsUnlocked[key]){
  if((saved.bosses||0)<BS_CAT_PET_COST){characterNotice='NEED 5 BOSS CORES';beep(130,.08,'square',.07);return}
  saved.bosses-=BS_CAT_PET_COST;saved.petsUnlocked[key]=true;saved.selectedPet=key;
  characterNotice=`${d.name} UNLOCKED + EQUIPPED`;beep(1240,.14,'triangle',.1)
 }else if(saved.selectedPet===key){
  saved.selectedPet=null;characterNotice=`${d.name} IS RESTING`;uiBlip()
 }else{
  saved.selectedPet=key;characterNotice=`${d.name} EQUIPPED`;uiBlip()
 }
 bsSyncLegacyPetFlags();save();
}

// ---------- PLAYABLE LIQUOR BARON: EXACT ASSET SWAP, MECHANICS UNCHANGED ----------
const bsPlayableBaronArt=new Image();let bsPlayableBaronArtReady=false;
const BS_PLAYABLE_BARON_SCALE=1;
bsLoadBootImage(bsPlayableBaronArt,'assets/liquor-baron-1.png',()=>bsPlayableBaronArtReady=true);
function bsDrawPlayableBaronLocal(width=38,height=50,alpha=1,anchorFeet=false){
 bsRequire(bsPlayableBaronArtReady,'Playable Liquor Baron art is unavailable','render');
 let sw=width*BS_PLAYABLE_BARON_SCALE,sh=height*BS_PLAYABLE_BARON_SCALE,dy=anchorFeet?(height-sh)/2:0;
 x.save();x.globalAlpha=alpha;
 x.drawImage(bsPlayableBaronArt,0,0,bsPlayableBaronArt.naturalWidth,bsPlayableBaronArt.naturalHeight,-sw/2,-sh/2+dy,sw,sh);
 x.restore()
}
const _drawCharacterPortraitCat0980=drawCharacterPortrait;
drawCharacterPortrait=(key,cx,cy,size=24,alpha=1)=>{
 if(key!=='baron')return _drawCharacterPortraitCat0980(key,cx,cy,size,alpha);
 x.save();x.translate(cx,cy);bsDrawPlayableBaronLocal(size*.76,size,alpha);x.restore()
};
const _drawArtHeroCat0980=drawArtHero;
drawArtHero=()=>{
 if(runCharacterKey!=='baron')return _drawArtHeroCat0980();
 let squish=player.move?Math.sin(time*16)*.075:Math.sin(time*4)*.025,face=player.face||1,jx=player.hit>0?Math.sin(performance.now()*.18)*2.2:0,jy=player.hit>0?Math.cos(performance.now()*.21)*1.2:0;
 x.save();x.translate(player.x+jx,player.y-10+jy);x.scale(face*(1+squish),1-squish);bsDrawPlayableBaronLocal(38,50,1,true);x.restore()
};
const _bsDrawTrailsCat0980=bsDrawTrails;
bsDrawTrails=()=>{
 if(runCharacterKey!=='baron')return _bsDrawTrailsCat0980();
 let strength=bsMotionTrailStrength();if(strength<=0)return;
 for(let gi=Math.max(0,playerGhosts.length-bsPerfCount(playerGhosts.length,2));gi<playerGhosts.length;gi++){
  let g=playerGhosts[gi],life=Math.max(0,g.t/Math.max(.01,g.maxT||BS_PLAYER_TRAIL_LIFE)),face=g.face||1;x.save();x.translate(Math.round(g.x-camX),Math.round(g.y-camY-10));x.scale(face,1);x.globalAlpha=(.08+.18*life)*strength;x.filter='brightness(28%) saturate(55%)';bsDrawPlayableBaronLocal(38,50,1,true);x.restore()
 }
};

// ---------- CAT ART ----------
const BS_CAT_ATLAS_FILES=Object.freeze({
 lucipurr:'assets/cat-atlases/lucipurr-animation.png',
 smokey:'assets/cat-atlases/smokey-animation.png',
 chonk:'assets/cat-atlases/chonk-animation.png'
});
const BS_CAT_ATLAS_DISPLAY=Object.freeze({lucipurr:{w:38,h:29},smokey:{w:40,h:30},chonk:{w:39,h:32}});
const bsCatAtlasArt=Object.fromEntries(BS_CAT_PET_ORDER.map(key=>[key,new Image()]));
function bsEnsureCatAtlas(key){let img=bsCatAtlasArt[key],path=BS_CAT_ATLAS_FILES[key];if(img&&path&&!img.src)img.src=path;return img}
const _bsGameplayCommonAssetEntriesCat098=bsGameplayCommonAssetEntries;
bsGameplayCommonAssetEntries=()=>{
 const entries=_bsGameplayCommonAssetEntriesCat098(),key=bsSelectedPetKey();
 if(key)entries.push(bsEntry(bsCatAtlasArt[key],BS_CAT_ATLAS_FILES[key]));
 return entries
};
function bsCatAtlasFrame(key,pose,phase){
 let tick=Math.max(0,Math.floor((+phase||0)*8));
 if(key==='lucipurr'){
  if(pose==='crouch')return 2+tick%2;
  if(pose==='pounce')return 4+tick%2;
  if(pose==='slash')return 6+tick%2;
  if(pose==='recover')return 8+tick%4;
  return tick%4
 }
 if(key==='smokey'){
  if(pose==='fetch')return 4+tick%2;
  if(pose==='carry')return 6+tick%5;
  return tick%4
 }
 if(pose==='block')return 4+tick%4;
 if(pose==='recover')return 8+tick%4;
 return tick%4
}
function bsDrawCatAtlasLocal(key,scale=1,pose='walk',phase=0,alpha=1){
 const img=bsEnsureCatAtlas(key);if(!bsImageReady(img))return;
 const frame=bsCatAtlasFrame(key,pose,phase),cellW=img.naturalWidth/4,cellH=img.naturalHeight/3,d=BS_CAT_ATLAS_DISPLAY[key],w=d.w*scale,h=d.h*scale;
 x.save();x.globalAlpha=alpha;x.drawImage(img,(frame%4)*cellW,Math.floor(frame/4)*cellH,cellW,cellH,-w/2,-h/2,w,h);x.restore()
}
function bsDrawCatPetLocal(key,scale=1,pose='walk',phase=0,alpha=1){
 if(BS_CAT_ATLAS_FILES[key])return bsDrawCatAtlasLocal(key,scale,pose,phase,alpha)
}
function bsPetIcon(key,cx,cy,scale=1,alpha=1){x.save();x.translate(cx,cy);bsDrawCatPetLocal(key,scale,key==='chonk'?'guard':'walk',performance.now()/1000,alpha);x.restore()}
// Historical callers now render the selected real cat instead of the retired orb placeholder.
drawCorbieIcon=(cx,cy,scale=1,t=0)=>{let key=bsSelectedPetKey()||BS_CAT_PET_ORDER.find(k=>saved.petsUnlocked?.[k]);if(key)bsPetIcon(key,cx,cy,scale, saved.selectedPet?1:.55)};

// v0.9.114: the real cat roster fully supersedes the retired Corbie runtime.
// Historical render/update wrappers still sit in the compatibility chain. Neutralize those
// runtime hooks explicitly so one equipped cat can never be drawn or simulated twice.
function bsRetireLegacyCorbieRuntime(){runCorbie=false}
drawCorbiePet=()=>{};
corbieWorldPosition=()=>null;
corbieUtilityTick=()=>{};
bsRetireLegacyCorbieRuntime();

// ---------- PET SIMULATION ----------
function bsResetPetState(){
 let key=runPetKey;if(!key||!player){bsPetState=null;return}
 bsPetState={key,x:player.x-24,y:player.y+12,vx:0,vy:0,face:1,mode:'idle',timer:rand(.4,1.1),target:null,tx:player.x,ty:player.y,slashT:0,guardT:0,carryT:0,blockAnim:0}
}
function bsPetMoveToward(st,tx,ty,speed,dt,stop=0){
 let dx=tx-st.x,dy=ty-st.y,d=Math.hypot(dx,dy)||1;if(d<=stop)return d;let step=Math.min(d-stop,speed*dt);st.x+=dx/d*step;st.y+=dy/d*step;if(Math.abs(dx)>1)st.face=dx>=0?1:-1;return d
}
function bsPetKeepSane(st,maxDist=420){let dx=st.x-player.x,dy=st.y-player.y;if(dx*dx+dy*dy>maxDist*maxDist){st.x=player.x-28;st.y=player.y+14;st.mode='idle';st.timer=.4;st.target=null}}
function bsLucipurrPickTarget(){let candidates=enemies.filter(e=>e&&e.hp>0);return candidates.length?candidates[Math.floor(Math.random()*candidates.length)]:null}
function bsLucipurrStrike(st,e){
 if(!e||!(e.hp>0))return;let base=12+stage*.7+Math.floor((time||0)/120)*1.5,hit=e.boss?base*.72:base;damage(e,hit,'#b879ff',false,null);
 let dx=e.x-st.x,dy=e.y-st.y,d=Math.hypot(dx,dy)||1;if(!e.boss){e.knockVX=(e.knockVX||0)+dx/d*65;e.knockVY=(e.knockVY||0)+dy/d*65}
 for(let i=0;i<5;i++)bsPushParticle(e.x,e.y,rand(-30,30),rand(-30,30),rand(.12,.28),'#b879ff');beep(690,.035,'square',.035)
}
function bsTickLucipurr(st,dt){
 bsPetKeepSane(st,460);st.timer-=dt;
 if(st.mode==='idle'||st.mode==='wander'){
  if(st.timer<=0){let target=bsLucipurrPickTarget();if(target){st.target=target;st.mode='stalk';st.timer=2.4}else{let a=Math.random()*Math.PI*2,r=rand(45,150);st.tx=player.x+Math.cos(a)*r;st.ty=player.y+Math.sin(a)*r;st.mode='wander';st.timer=rand(.8,1.8)}}
  bsPetMoveToward(st,st.tx||player.x-40,st.ty||player.y+20,48,dt,6);return
 }
 let e=st.target;
 if(!e||!(e.hp>0)){st.target=null;st.mode='idle';st.timer=rand(.3,.8);return}
 if(st.mode==='stalk'){
  let d=bsPetMoveToward(st,e.x,e.y,74,dt,42);if(d<=45||st.timer<=0){st.mode='crouch';st.timer=.24;st.face=e.x>=st.x?1:-1}return
 }
 if(st.mode==='crouch'){
  if(st.timer<=0){let a=Math.atan2(e.y-st.y,e.x-st.x);st.vx=Math.cos(a)*260;st.vy=Math.sin(a)*260;st.mode='pounce';st.timer=.34}return
 }
 if(st.mode==='pounce'){
  st.x+=st.vx*dt;st.y+=st.vy*dt;let d=Math.hypot(e.x-st.x,e.y-st.y);if(d<e.r+11||st.timer<=0){bsLucipurrStrike(st,e);st.mode='slash';st.timer=.14}return
 }
 if(st.mode==='slash'){if(st.timer<=0){st.mode='recover';st.timer=.48}return}
 if(st.mode==='recover'){bsPetMoveToward(st,player.x-42*st.face,player.y+18,62,dt,18);if(st.timer<=0){st.target=null;st.mode='idle';st.timer=rand(.5,1.2)}}
}
function bsNearestFood(st){let best=null,bestD=Infinity;for(const l of loot){if(l?.taken||l?.type!=='food'||!(l.life>0))continue;let dx=l.x-st.x,dy=l.y-st.y,d=dx*dx+dy*dy;if(d<bestD){bestD=d;best=l}}return best}
function bsCollectFoodForPlayer(l,st){
 if(!l||l.taken)return;l.taken=true;let at=loot.indexOf(l);if(at>=0)loot.splice(at,1);if(st)st.carryT=.9;player.hp=Math.min(player.max,player.hp+player.max*.15);bsPushText(player.x,player.y-15,.8,'SMOKEY +15% HP',C.green);beep(980,.10,'triangle',.08)
}
function bsTickSmokey(st,dt){
 st.carryT=Math.max(0,(st.carryT||0)-dt);
 bsPetKeepSane(st,520);let food=bsNearestFood(st);
 if(food){st.mode='fetch';let d=bsPetMoveToward(st,food.x,food.y,118,dt,0);if(d<10)bsCollectFoodForPlayer(food,st);return}
 st.mode='follow';let a=(time||0)*.55,tx=player.x+Math.cos(a)*44,ty=player.y+18+Math.sin(a*.7)*16;bsPetMoveToward(st,tx,ty,54,dt,7)
}
function bsChonkBodyBlock(st,dt){
 // Projectiles disappear only when they actually intersect Chonk's considerable hit body.
 for(const s of enemyShots){if(!(s?.life>0))continue;let nx=s.x+(s.vx||0)*dt,ny=s.y+(s.vy||0)*dt,dx=nx-st.x,dy=ny-st.y,rr=(s.r||3)+15;if(dx*dx+dy*dy<=rr*rr){s.life=0;st.blockAnim=.5;for(let i=0;i<4;i++)bsPushParticle(st.x,st.y,rand(-20,20),rand(-20,20),.18,C.cyan)}}
 for(const e of enemies){
  if(!(e?.hp>0))continue;let dx=e.x-st.x,dy=e.y-st.y,d=Math.hypot(dx,dy)||1,rr=(e.r||6)+16;if(d>rr)continue;
  e._chonkHitT=Math.max(0,(e._chonkHitT||0)-dt);let push=e.boss?10:30;e.x+=dx/d*push*dt;e.y+=dy/d*push*dt;
  if(e._chonkHitT<=0){e._chonkHitT=.72;st.blockAnim=.5;damage(e,e.boss?5:9,C.orange,false,null);if(!e.boss){e.knockVX=(e.knockVX||0)+dx/d*85;e.knockVY=(e.knockVY||0)+dy/d*85}beep(105,.035,'square',.025)}
 }
}
function bsTickChonk(st,dt){
 st.blockAnim=Math.max(0,(st.blockAnim||0)-dt);bsPetKeepSane(st,260);let px=player.x-(player.face||1)*24,py=player.y+12;bsPetMoveToward(st,px,py,42,dt,5);bsChonkBodyBlock(st,dt)
}
function bsTickActivePet(dt){
 if(scene!=='play'||!runPetKey||!player)return;if(!bsPetState||bsPetState.key!==runPetKey)bsResetPetState();let st=bsPetState;if(!st)return;
 if(runPetKey==='lucipurr')bsTickLucipurr(st,dt);else if(runPetKey==='smokey')bsTickSmokey(st,dt);else if(runPetKey==='chonk')bsTickChonk(st,dt)
}
function bsDrawActivePet(){
 if(scene!=='play'||!runPetKey||!bsPetState)return;let st=bsPetState,sx=st.x-camX,sy=st.y-camY;if(sx<-40||sx>W+40||sy<-40||sy>H+40)return;
 let pose=runPetKey==='lucipurr'?(st.mode==='crouch'?'crouch':st.mode==='pounce'?'pounce':st.mode==='slash'?'slash':st.mode==='recover'?'recover':'walk'):runPetKey==='smokey'?(st.carryT>0?'carry':st.mode==='fetch'?'fetch':'walk'):(st.blockAnim>0?'block':'guard');
 x.save();x.translate(Math.round(sx),Math.round(sy));x.scale(st.face||1,1);bsDrawCatPetLocal(runPetKey,runPetKey==='chonk'?1.06:.86,pose,time||0,1);x.restore()
}

const _startCat0980=start;
start=()=>{bsEnsureCatPetSave();_startCat0980();bsRetireLegacyCorbieRuntime();runPetKey=bsSelectedPetKey();bsResetPetState()};
const _resumeCat0980=resume;
resume=()=>{
 let d=null;try{d=JSON.parse(localStorage.byteSwarmRun||'null')}catch(_){ }
 _resumeCat0980();bsRetireLegacyCorbieRuntime();runPetKey=(d&&BS_CAT_PETS[d.pet]&&saved.petsUnlocked?.[d.pet])?d.pet:bsSelectedPetKey();bsResetPetState()
};
const _checkpointCat0980=checkpoint;
checkpoint=()=>{
 bsRetireLegacyCorbieRuntime();_checkpointCat0980();if(scene!=='play')return;try{let d=JSON.parse(localStorage.byteSwarmRun||'{}');d.pet=runPetKey||null;delete d.corbie;localStorage.byteSwarmRun=JSON.stringify(d)}catch(_){ }
};
const _updateCat0980=update;
update=(dt)=>{bsRetireLegacyCorbieRuntime();if(scene==='play')bsTickActivePet(dt);_updateCat0980(dt)};
const _drawGameCat0980=drawGame;
drawGame=()=>{bsRetireLegacyCorbieRuntime();_drawGameCat0980();bsDrawActivePet()};

// Chonk's physical interception is primary; this small guarded hit reduction handles contact/hazard
// cases where the danger itself reaches the player while Chonk is literally standing on them.
const _hurtCat0980=hurt;
hurt=(n,source)=>{
 if(runPetKey==='chonk'&&bsPetState&&player&&Math.hypot(bsPetState.x-player.x,bsPetState.y-player.y)<38){
  let now=performance.now();if(!bsPetState.guardT||now-bsPetState.guardT>650){bsPetState.guardT=now;n*=.62;bsPushText(player.x,player.y-19,.45,'CHONK BLOCK',C.cyan)}
 }
 return _hurtCat0980(n,source)
};

// ---------- CHARACTER + PET MENU ----------
function bsPetStatusLabel(key){return saved.selectedPet===key?'EQUIPPED':saved.petsUnlocked?.[key]?'UNLOCKED':'5 CORES'}
function bsReadableBodyLines(body,maxWidth=390,size=6,maxLines=2){
 const words=String(body||'').trim().split(/\s+/).filter(Boolean),maxChars=Math.max(16,Math.floor(maxWidth/(size*.62))),lines=[];let line='',i=0;
 for(;i<words.length;i++){
  let word=words[i],test=line?`${line} ${word}`:word;
  if(test.length<=maxChars||!line){line=test;continue}
  lines.push(line);line=word;if(lines.length>=maxLines-1){i++;break}
 }
 if(lines.length<maxLines&&line){
  if(i<words.length){let tail=[line,...words.slice(i)].join(' ');if(tail.length>maxChars)tail=tail.slice(0,Math.max(1,maxChars-1)).trimEnd()+'…';line=tail}
  lines.push(line)
 }
 return lines.slice(0,maxLines)
}
function bsDrawReadableBody(body,cx,y,maxWidth=390,size=6,col=C.muted,maxLines=2){
 const lines=bsReadableBodyLines(body,maxWidth,size,maxLines);
 bsLegacyTextPush();try{for(let i=0;i<lines.length;i++)text(lines[i],cx,y+i*(size+2),size,col,'center')}finally{bsLegacyTextPop()}
}
function drawCharacterMenu(){
 bsDrawMenuPcgBackdrop(.20);
 text('CHARACTERS + CAT PETS',W/2,25,15,C.cyan,'center');text(`BOSS CORES: ${saved.bosses} · UNLOCK COST: 5`,W/2,41,7,C.green,'center');
 text('CHARACTERS',128,51,7,C.cyan,'center');text('CAT PETS',351,51,7,C.pink,'center');
 const charX=24,charW=210,charTop=58,charH=25,charStep=29;
 for(let i=0;i<bsCharacterOrder.length;i++){
  let key=bsCharacterOrder[i],d=bsCharacterDefs[key],unlocked=!!saved.charactersUnlocked[key],active=characterMenuSel===i,chosen=saved.selectedCharacter===key,y=charTop+i*charStep;
  rect(charX,y,charW,charH,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:(chosen?C.cyan:C.muted);x.strokeRect(charX,y,charW,charH);drawCharacterPortrait(key,charX+18,y+12,20,unlocked?1:.35);
  text(`${active?'> ':''}${d.name}`,charX+34,y+8,7,active?C.yellow:C.white);text(`START: ${weapons[d.weapon]?.name||d.weapon}`,charX+34,y+18,5,C.muted);text(chosen?'SELECTED':unlocked?'OPEN':'5 CORES',charX+charW-7,y+13,5,chosen?C.cyan:unlocked?C.green:C.orange,'right')
 }
 const petX=246,petW=210,petTop=58,petH=38,petStep=44;
 for(let p=0;p<BS_CAT_PET_ORDER.length;p++){
  let key=BS_CAT_PET_ORDER[p],d=BS_CAT_PETS[key],idx=bsCharacterOrder.length+p,active=characterMenuSel===idx,unlocked=!!saved.petsUnlocked?.[key],equipped=saved.selectedPet===key,y=petTop+p*petStep;
  rect(petX,y,petW,petH,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:(equipped?C.cyan:C.muted);x.strokeRect(petX,y,petW,petH);bsPetIcon(key,petX+23,y+19,key==='chonk'?.92:.88,unlocked?1:.32);
  text(`${active?'> ':''}${d.name}`,petX+46,y+10,8,active?C.yellow:C.white);text(d.role,petX+46,y+22,6,key==='lucipurr'?C.pink:key==='smokey'?C.cyan:C.orange);text(bsPetStatusLabel(key),petX+petW-7,y+19,5,equipped?C.cyan:unlocked?C.green:C.orange,'right');bsDrawReadableBody(d.description,petX+123,y+29,154,4.5,C.muted,2)
 }
 const selectedPet=bsCatPetMenuIndexToKey(characterMenuSel),selectedChar=characterMenuSel<bsCharacterOrder.length?bsCharacterOrder[characterMenuSel]:null;
 rect(32,196,416,35,'rgba(5,8,20,.94)');x.strokeStyle='rgba(105,215,255,.34)';x.strokeRect(32,196,416,35);
 if(selectedPet){let d=BS_CAT_PETS[selectedPet];text(`${d.name} · ${d.summary}`,W/2,203,6,C.cyan,'center');bsDrawReadableBody(d.description,W/2,213,390,6,C.muted,2)}
 else if(selectedChar){let d=bsCharacterDefs[selectedChar],body=BS_WEAPON_MECHANICS[d.weapon]||weapons[d.weapon]?.desc||'';text(`${d.name} · ${weapons[d.weapon]?.name||d.weapon}`,W/2,203,6,C.cyan,'center');bsDrawReadableBody(body,W/2,213,390,6,C.muted,2)}
 if(characterNotice)text(characterNotice,W/2,237,6,characterNotice.includes('NEED')?C.red:C.green,'center');drawBigButton(155,244,170,20,'← BACK TO TITLE',false,C.muted)
}
function characterMenuAction(){let key=bsCatPetMenuIndexToKey(characterMenuSel);if(key)bsToggleCatPet(key);else if(characterMenuSel<bsCharacterOrder.length)unlockOrSelectCharacter(bsCharacterOrder[characterMenuSel])}

// Title status: keep old achievement compatibility flags, but never call the pets Corbie.
const _drawTitleCat0980=drawTitle0750;
drawTitle0750=()=>{
 _drawTitleCat0980();let pet=bsSelectedPetDef(),petText=pet?`${pet.name} EQUIPPED`:bsUnlockedPetCount()?'CATS RESTING':'NO PET';rect(54,237,372,17,'rgba(7,10,24,.92)');text(`COINS ${saved.coins}   ·   BOSS CORES ${saved.bosses}   ·   ${petText}`,W/2,245,7,C.green,'center')
};

// ---------- CONSISTENT MECHANICS + COUNTS IN LEVEL / ELITE STASH ----------
function bsChoiceCountText(u){
 if(!u)return '1 PICK';
 const [type,key]=u;
 if(type==='weapon'){let w=weapons[key];return w?`TIER ${Math.min(w.level+1,w.max)}/${w.max}`:'1 PICK'}
 if(type==='item'){let it=items[key];return it?`TIER ${Math.min(it.level+1,it.max)}/${it.max}`:'1 PICK'}
 if(type==='evolve'){let w=weapons[key];return w?`${w.level}/${w.max} · EVO`:'EVOLVE'}
 if(type==='tempMagnet')return '10 SEC';
 if(type==='food')return '15% HP';
 if(type==='coins')return '10 BASE';
 return '1 PICK'
}
function bsWeaponChoiceDescription(u){
 if(!u)return 'Applies this reward immediately.';
 const [type,key]=u;
 if(type==='weapon')return BS_WEAPON_MECHANICS[key]||weapons[key]?.desc||'Adds this combat program to your loadout.';
 if(type==='item')return items[key]?.desc||String(u[3]||'Improves this passive item.').replace(/^TIER\s+\d+\/\d+\s*·\s*/i,'');
 if(type==='evolve'){let ev=evo[key],pattern=ev?.[2];return BS_EVOLUTION_MECHANICS[pattern]||'Upgrades the weapon into its evolved attack pattern.'}
 if(type==='tempMagnet')return 'Pulls loose pickups from across the screen for 10 seconds.';
 if(type==='food')return 'Restores 15% of your maximum HP immediately.';
 if(type==='coins')return 'Banks this coin reward immediately.';
 return String(u[3]||'Applies this reward immediately.').replace(/^TIER\s+\d+\/\d+\s*·\s*/i,'')
}
function bsDrawChoiceDescription(u,cx,y,maxWidth){
 bsDrawReadableBody(bsWeaponChoiceDescription(u),cx,y,maxWidth,6,C.muted,2)
}
function bsDrawMechanicChoiceRow(u,i,yy,active){
 let magnet=u[0]==='tempMagnet',icon=(u[0]==='item'||u[0]==='weapon'||u[0]==='evolve')?u[1]:null,left=magnet||icon?100:78,count=bsChoiceCountText(u),partner=discoveredPartnerText(u[0],u[1]);
 rect(60,yy,360,36,active?C.grid:C.night);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(60,yy,360,36);
 if(magnet){rect(72,yy+7,4,10,C.cyan);rect(84,yy+7,4,10,C.cyan);rect(74,yy+15,12,4,C.cyan)}
 if(u[0]==='item')drawItemIcon(u[1],82,yy+15);else if(u[0]==='weapon')drawWeaponIcon(u[1],82,yy+15);else if(u[0]==='evolve')drawEvolutionIcon(u[1],82,yy+15);
 text(`${active?'> ':''}${u[2]}`,left,yy+9,9,active?C.yellow:C.white);text(count,410,yy+9,5,active?C.yellow:C.cyan,'right');
 bsDrawChoiceDescription(u,partner?235:250,yy+21,partner?245:305);
 if(partner){text('EVO',410,yy+24,5,C.pink,'right');text(partner,410,yy+32,5,C.cyan,'right')}
}
drawLevel=()=>{
 drawGame();rect(0,0,W,H,'rgba(5,7,18,.72)');panel(36,220);text('LEVEL UP!',W/2,52,18,C.yellow,'center');text('CHOOSE ONE BYTE',W/2,69,8,C.muted,'center');let top=80,rowStep=42;
 choices.forEach((u,i)=>bsDrawMechanicChoiceRow(u,i,top+i*rowStep,i===selected));let yy=top+choices.length*rowStep,active=selected===choices.length,can=rerollsLeft>0;rect(60,yy,360,28,active&&can?C.grid:C.night);x.strokeStyle=can?(active?C.yellow:C.cyan):C.muted;x.strokeRect(60,yy,360,28);text(`${active?'> ':''}REROLL  ×${rerollsLeft}`,W/2,yy+14,9,can?(active?C.yellow:C.cyan):C.muted,'center')
};
drawChest=()=>{
 drawGame();rect(0,0,W,H,'rgba(5,7,18,.72)');panel(30,228);text('ELITE STASH',W/2,47,17,C.yellow,'center');text(`${chestLeft} CORE${chestLeft===1?'':'S'} REMAIN`,W/2,64,7,C.muted,'center');let top=75,rowStep=42;
 choices.forEach((u,i)=>bsDrawMechanicChoiceRow(u,i,top+i*rowStep,i===selected));let yy=top+choices.length*rowStep,active=selected===choices.length,can=rerollsLeft>0;rect(60,yy,360,28,active&&can?C.grid:C.night);x.strokeStyle=can?(active?C.yellow:C.cyan):C.muted;x.strokeRect(60,yy,360,28);text(`${active?'> ':''}REROLL  ×${rerollsLeft}`,W/2,yy+14,9,can?(active?C.yellow:C.cyan):C.muted,'center')
};

// Stable Steam achievement ID stays untouched; presentation now reflects the real pet roster.
if(Array.isArray(BS_ACHIEVEMENTS)){
 let a=BS_ACHIEVEMENTS.find(v=>v.id==='ACH_CORBIE');if(a){a.name='CAT PROCESS ONLINE';a.desc='Unlock any cat pet.'}
}
const _bsAchievementReconcileCat0980=bsAchievementReconcile;
bsAchievementReconcile=()=>{bsSyncLegacyPetFlags();return _bsAchievementReconcileCat0980()};

// Save/cloud import can replace saved after this module has initialized. Re-normalize on every load.
const _loadCat0980=load;
load=()=>{_loadCat0980();bsEnsureCatPetSave();bsRetireLegacyCorbieRuntime();save()};

// ============================================================================
// MERGED FROM: src/modules/44-mechglass-ui.js
// ============================================================================
// v0.9.92 MECHGLASS UI
// Shared procedural machinery/glass skin for Level Up, Elite Stash, and gameplay callouts.
// Gameplay mechanics stay untouched; this module owns presentation + matching choice hit geometry only.

const BS_MECHGLASS={
 metal0:'#080b14',metal1:'#151a29',metal2:'#2a3142',metal3:'#454e65',
 glass:'rgba(5,9,20,.955)',glassSoft:'rgba(9,13,29,.90)',pink:'#ff4fa3',cyan:'#69efff',gold:'#ffd35f'
};
const BS_MECH_CHOICE_LAYOUT=Object.freeze({panelX:14,panelY:22,panelW:452,panelH:236,cardX:31,cardY:68,cardW:134,cardH:134,gap:7,rerollX:145,rerollY:218,rerollW:190,rerollH:24});
function bsChoiceCardX212(i){const l=BS_MECH_CHOICE_LAYOUT,n=choices.length;return(W-(n*l.cardW+Math.max(0,n-1)*l.gap))/2+i*(l.cardW+l.gap)}

function bsMechMotionAmount(){
 const fx=typeof bsEffectsEnabled==='function'?(bsEffectsEnabled()?1:0):(saved?.effects===false?0:1);
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 return reduced?0:Math.max(.22,fx)
}
function bsMechTime(){return performance.now()*.001*bsMechMotionAmount()}
function bsMechRoundRect(px,py,pw,ph,r,fill,stroke,line=1){
 r=Math.max(0,Math.min(r,pw/2,ph/2));x.save();x.beginPath();x.moveTo(px+r,py);x.lineTo(px+pw-r,py);x.quadraticCurveTo(px+pw,py,px+pw,py+r);x.lineTo(px+pw,py+ph-r);x.quadraticCurveTo(px+pw,py+ph,px+pw-r,py+ph);x.lineTo(px+r,py+ph);x.quadraticCurveTo(px,py+ph,px,py+ph-r);x.lineTo(px,py+r);x.quadraticCurveTo(px,py,px+r,py);x.closePath();if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=line;x.stroke()}x.restore()
}
function bsMechBolt(cx,cy,col=BS_MECHGLASS.metal3){
 x.save();x.fillStyle='#05070d';x.fillRect(cx-2,cy-2,4,4);x.fillStyle=col;x.fillRect(cx-1,cy-1,2,2);x.fillStyle='rgba(255,255,255,.22)';x.fillRect(cx-1,cy-1,1,1);x.restore()
}
function bsMechGear(cx,cy,r,teeth=10,angle=0,accent=BS_MECHGLASS.pink,alpha=.9){
 x.save();x.translate(cx,cy);x.rotate(angle);x.globalAlpha=alpha;
 x.fillStyle=BS_MECHGLASS.metal1;x.strokeStyle=BS_MECHGLASS.metal3;x.lineWidth=1;
 x.beginPath();for(let i=0;i<teeth*2;i++){let a=i*Math.PI/teeth,rr=i%2?r-2:r+2,px=Math.cos(a)*rr,py=Math.sin(a)*rr;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.fill();x.stroke();
 x.fillStyle=BS_MECHGLASS.metal0;x.beginPath();x.arc(0,0,r*.56,0,Math.PI*2);x.fill();x.strokeStyle=accent;x.globalAlpha=alpha*.72;x.beginPath();x.arc(0,0,r*.34,0,Math.PI*2);x.stroke();
 x.globalAlpha=alpha*.82;x.fillStyle=accent;for(let i=0;i<4;i++){let a=i*Math.PI/2;x.fillRect(Math.cos(a)*r*.43-1,Math.sin(a)*r*.43-1,2,2)}x.restore()
}
function bsMechEdgePoint(px,py,pw,ph,d){
 const per=2*(pw+ph);d=((d%per)+per)%per;
 if(d<pw)return{x:px+d,y:py,dx:1,dy:0};d-=pw;
 if(d<ph)return{x:px+pw,y:py+d,dx:0,dy:1};d-=ph;
 if(d<pw)return{x:px+pw-d,y:py+ph,dx:-1,dy:0};d-=pw;
 return{x:px,y:py+ph-d,dx:0,dy:-1}
}
function bsMechDrawTracer(px,py,pw,ph,accent,phase){
 if(bsMechMotionAmount()<=0)return;
 const per=2*(pw+ph),d=phase*42%per,p=bsMechEdgePoint(px,py,pw,ph,d),q=bsMechEdgePoint(px,py,pw,ph,d+18);
 x.save();x.globalCompositeOperation='lighter';x.shadowColor=accent;x.shadowBlur=7;x.globalAlpha=.88;x.strokeStyle=accent;x.lineWidth=2;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.stroke();x.restore()
}
function bsMechFrame(px,py,pw,ph,{accent=BS_MECHGLASS.pink,secondary=BS_MECHGLASS.cyan,gold=false,gears=true,compact=false,phase=0}={}){
 const t=bsMechTime()+phase;
 x.save();
 // Fluorescent underglow stays at the perimeter; the center remains dark and stable.
 x.shadowColor=accent;x.shadowBlur=compact?5:10;x.globalAlpha=.42;x.strokeStyle=accent;x.lineWidth=compact?2:3;x.strokeRect(px+2,py+2,pw-4,ph-4);x.shadowBlur=0;x.globalAlpha=1;
 bsMechRoundRect(px,py,pw,ph,compact?4:7,BS_MECHGLASS.metal0,BS_MECHGLASS.metal3,2);
 const g=x.createLinearGradient(px,py,px,py+ph);g.addColorStop(0,'rgba(16,22,40,.97)');g.addColorStop(.45,BS_MECHGLASS.glass);g.addColorStop(1,'rgba(4,7,16,.98)');bsMechRoundRect(px+6,py+6,pw-12,ph-12,compact?2:5,g,'rgba(105,239,255,.23)',1);
 // Steel rails and fluorescent energy channels.
 x.fillStyle=BS_MECHGLASS.metal2;x.fillRect(px+10,py+3,pw-20,3);x.fillRect(px+10,py+ph-6,pw-20,3);x.fillRect(px+3,py+10,3,ph-20);x.fillRect(px+pw-6,py+10,3,ph-20);
 x.globalCompositeOperation='lighter';x.globalAlpha=.62+.12*Math.sin(t*2.2);x.fillStyle=accent;x.fillRect(px+24,py+5,Math.max(18,pw*.18),1);x.fillRect(px+pw-Math.max(18,pw*.18)-24,py+ph-6,Math.max(18,pw*.18),1);x.fillStyle=secondary;x.globalAlpha=.52;x.fillRect(px+pw*.42,py+5,pw*.16,1);x.fillRect(px+pw*.33,py+ph-6,pw*.14,1);x.globalCompositeOperation='source-over';x.globalAlpha=1;
 // Mechanical corner blocks + bolts.
 const cw=compact?12:18,ch=compact?8:11;for(const [bx,by,sx,sy] of [[px+1,py+1,1,1],[px+pw-cw-1,py+1,-1,1],[px+1,py+ph-ch-1,1,-1],[px+pw-cw-1,py+ph-ch-1,-1,-1]]){
  x.fillStyle=BS_MECHGLASS.metal2;x.fillRect(bx,by,cw,ch);x.fillStyle=gold?BS_MECHGLASS.gold:accent;x.globalAlpha=.65;x.fillRect(bx+(sx>0?3:cw-5),by+(sy>0?2:ch-4),2,2);x.globalAlpha=1;bsMechBolt(bx+(sx>0?cw-4:4),by+(sy>0?ch-3:3));
 }
 if(!compact){
  // Vents/power cells deliberately sit outside the reading zone.
  x.fillStyle=BS_MECHGLASS.metal2;x.fillRect(px+pw/2-24,py+1,48,7);x.fillRect(px+pw/2-24,py+ph-8,48,7);
  for(let i=0;i<5;i++){x.fillStyle=i%2?secondary:accent;x.globalAlpha=.45+.22*Math.sin(t*3+i);x.fillRect(px+pw/2-17+i*8,py+3,5,2);x.fillRect(px+pw/2-17+i*8,py+ph-6,5,2)}x.globalAlpha=1;
 }
 if(gears){let speed=bsMechMotionAmount();bsMechGear(px+16,py+compact?ph/2:17,compact?7:10,10,t*.8*speed,accent,compact?.62:.86);if(!compact)bsMechGear(px+pw-16,py+ph-17,10,10,-t*.63*speed,secondary,.82)}
 // Almost invisible glass scanlines add texture without fighting copy.
 x.globalAlpha=.035;x.fillStyle=secondary;for(let yy=py+14;yy<py+ph-12;yy+=10)x.fillRect(px+12,yy,pw-24,1);x.globalAlpha=1;
 bsMechDrawTracer(px+6,py+6,pw-12,ph-12,accent,t);
 x.restore()
}
function bsMechChoicePips(u,px,py,pw,active,accent){
 const [type,key]=u;let max=0,shown=0;
 if(type==='weapon'&&weapons[key]){max=weapons[key].max;shown=Math.min(weapons[key].level+1,max)}
 else if(type==='item'&&items[key]){max=items[key].max;shown=Math.min(items[key].level+1,max)}
 else if(type==='evolve'&&weapons[key]){max=weapons[key].max;shown=max}
 if(!max)return;
 let sw=4,gap=2,total=max*sw+(max-1)*gap,start=px+(pw-total)/2;
 for(let i=0;i<max;i++){x.fillStyle=i<shown?(active?accent:C.cyan):BS_MECHGLASS.metal2;x.fillRect(Math.round(start+i*(sw+gap)),py,sw,3)}
}
function bsDrawModernApple(cx,cy,scale=1){
 x.save();x.translate(cx,cy);x.scale(scale,scale);
 x.fillStyle=C.red;x.beginPath();x.arc(0,1,7,0,Math.PI*2);x.fill();
 x.fillStyle=C.green;x.fillRect(1,-9,2,5);x.fillRect(3,-8,4,2);
 x.restore()
}
function bsMechChoiceIcon(u,cx,cy){
 const [type,key]=u;
 if(type==='item')return drawItemIcon(key,cx,cy,22);
 if(type==='weapon')return drawWeaponIcon(key,cx,cy,22);
 if(type==='evolve')return drawEvolutionIcon(key,cx,cy,22);
 if(type==='tempMagnet'){x.save();x.strokeStyle=C.cyan;x.lineWidth=3;x.beginPath();x.arc(cx,cy,8,.12,Math.PI-.12);x.stroke();x.fillStyle=C.pink;x.fillRect(cx-9,cy-1,4,8);x.fillStyle=C.cyan;x.fillRect(cx+5,cy-1,4,8);x.restore();return}
 if(type==='food'){bsDrawModernApple(cx,cy,1);return}
 if(type==='coins'){x.save();x.fillStyle=C.yellow;x.beginPath();x.arc(cx,cy,8,0,Math.PI*2);x.fill();x.strokeStyle=C.orange;x.lineWidth=2;x.stroke();x.fillStyle=C.orange;x.fillRect(cx-1,cy-5,2,10);x.restore()}
}
function bsMechChoiceCard(u,i,px,py,pw,ph,active,accent){
 const t=bsMechTime()+i*.73,partner=discoveredPartnerText(u[0],u[1]),count=bsChoiceCountText(u),name=String(u[2]||'REWARD');
 x.save();x.shadowColor=active?accent:'transparent';x.shadowBlur=active?8:0;bsMechRoundRect(px,py,pw,ph,4,active?'rgba(11,19,38,.985)':'rgba(5,9,20,.965)',active?accent:'rgba(99,126,164,.56)',active?2:1);x.shadowBlur=0;
 // Corner brackets give selection a shape cue in addition to color.
 const bc=active?accent:BS_MECHGLASS.metal3;x.strokeStyle=bc;x.lineWidth=1.5;for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){let cx=px+(sx>0?5:pw-5),cy=py+(sy>0?5:ph-5);x.beginPath();x.moveTo(cx,cy+sy*7);x.lineTo(cx,cy);x.lineTo(cx+sx*7,cy);x.stroke()}
 if(active){x.fillStyle=C.white;x.beginPath();x.moveTo(px-5,py+ph/2);x.lineTo(px-1,py+ph/2-4);x.lineTo(px-1,py+ph/2+4);x.closePath();x.fill();bsMechDrawTracer(px+2,py+2,pw-4,ph-4,accent,t)}
 bsMechChoiceIcon(u,px+pw/2,py+22);
 let fs=name.length>19?6:7;text(name,px+pw/2,py+46,fs,active?C.yellow:C.white,'center');text(count,px+pw/2,py+58,5,active?accent:C.cyan,'center');
 bsDrawReadableBody(bsWeaponChoiceDescription(u),px+pw/2,py+72,pw-16,6,C.muted,3);
 if(partner){text('EVO WITH',px+pw/2,py+101,5,C.pink,'center');bsLegacyTextPush();try{text(partner,px+pw/2,py+111,5,C.cyan,'center')}finally{bsLegacyTextPop()}}
 bsMechChoicePips(u,px,py+ph-10,pw,active,accent);x.restore()
}
function bsMechChoiceCards(accent){
 const l=BS_MECH_CHOICE_LAYOUT;
 for(let i=0;i<choices.length;i++)bsMechChoiceCard(choices[i],i,bsChoiceCardX212(i),l.cardY,l.cardW,l.cardH,i===selected,accent)
}
function bsMechReroll(accent){
 const l=BS_MECH_CHOICE_LAYOUT,active=selected===choices.length,can=rerollsLeft>0;
 bsMechRoundRect(l.rerollX,l.rerollY,l.rerollW,l.rerollH,4,active&&can?'rgba(18,26,48,.98)':'rgba(6,10,22,.94)',can?(active?accent:C.cyan):C.muted,active&&can?2:1);
 if(active&&can){x.fillStyle=C.white;x.beginPath();x.moveTo(l.rerollX-5,l.rerollY+12);x.lineTo(l.rerollX-1,l.rerollY+8);x.lineTo(l.rerollX-1,l.rerollY+16);x.closePath();x.fill()}
 text(`REROLL  ×${rerollsLeft}`,l.rerollX+l.rerollW/2,l.rerollY+12,8,can?(active?C.yellow:C.cyan):C.muted,'center')
}
function bsMechModalBackdrop(accent){
 rect(0,0,W,H,'rgba(2,4,12,.62)');
 x.save();let rg=x.createRadialGradient(W/2,H/2,10,W/2,H/2,220);rg.addColorStop(0,'rgba(255,79,163,.12)');rg.addColorStop(.55,'rgba(105,239,255,.035)');rg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=rg;x.fillRect(0,0,W,H);x.restore();
 const l=BS_MECH_CHOICE_LAYOUT;bsMechFrame(l.panelX,l.panelY,l.panelW,l.panelH,{accent,secondary:C.cyan,gold:accent===BS_MECHGLASS.gold,gears:true})
}

drawLevel=()=>{
 drawGame();bsMechModalBackdrop(BS_MECHGLASS.pink);text('LEVEL UP',W/2,41,17,C.cyan,'center');text('CHOOSE ONE BYTE',W/2,57,7,C.muted,'center');bsMechChoiceCards(BS_MECHGLASS.pink);bsMechReroll(BS_MECHGLASS.pink)
};
drawChest=()=>{
 drawGame();bsMechModalBackdrop(BS_MECHGLASS.gold);text('ELITE STASH',W/2,40,17,C.yellow,'center');text(`${chestLeft} CORE${chestLeft===1?'':'S'} REMAIN · VAULT OPEN`,W/2,57,7,C.cyan,'center');bsMechChoiceCards(BS_MECHGLASS.gold);bsMechReroll(BS_MECHGLASS.gold)
};


// ============================================================================
// MERGED FROM: src/modules/45-mechglass-menu-cohesion.js
// ============================================================================
// v0.9.94 MECHGLASS menu cohesion
// Brings the smoked-glass fill + cyan/pink edge language from Level Up / Elite Stash
// to the rest of the canvas menus without turning every utility screen into a gear factory.

const BS_UI_GLASS_FILL='rgba(5,9,20,.965)';
const BS_UI_GLASS_FILL_SOFT='rgba(8,13,28,.925)';
const BS_UI_GLASS_ACTIVE='rgba(13,22,43,.985)';
const BS_UI_EDGE_DIM='rgba(99,126,164,.42)';

function bsUiGlassBox(px,py,pw,ph,{active=false,accent=BS_MECHGLASS.cyan,secondary=BS_MECHGLASS.pink,fill=BS_UI_GLASS_FILL,phase=0,trace=true,line=1}={}){
 const col=active?accent:BS_UI_EDGE_DIM;
 x.save();
 if(active){x.shadowColor=accent;x.shadowBlur=7;x.globalAlpha=.60;x.strokeStyle=accent;x.lineWidth=2;x.strokeRect(px+1,py+1,pw-2,ph-2);x.shadowBlur=0;x.globalAlpha=1}
 bsMechRoundRect(px,py,pw,ph,3,active?BS_UI_GLASS_ACTIVE:fill,col,active?2:line);
 // Tiny opposing rails carry the cyan/pink MECHGLASS identity without stealing reading room.
 x.globalCompositeOperation='lighter';x.globalAlpha=active?.72:.34;
 x.fillStyle=accent;x.fillRect(px+8,py+1,Math.max(12,pw*.22),1);
 x.fillStyle=secondary;x.fillRect(px+pw-Math.max(12,pw*.18)-8,py+ph-2,Math.max(12,pw*.18),1);
 x.globalCompositeOperation='source-over';x.globalAlpha=1;
 // Corner brackets are the shared visual cue used by Level Up / Stash cards.
 x.strokeStyle=active?accent:'rgba(105,239,255,.27)';x.lineWidth=1;
 const b=5;for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){let cx=px+(sx>0?4:pw-4),cy=py+(sy>0?4:ph-4);x.beginPath();x.moveTo(cx,cy+sy*b);x.lineTo(cx,cy);x.lineTo(cx+sx*b,cy);x.stroke()}
 if(active&&trace)bsMechDrawTracer(px+2,py+2,pw-4,ph-4,accent,bsMechTime()+phase);
 x.restore()
}
function bsUiSection(px,py,pw,ph,accent=BS_MECHGLASS.cyan,secondary=BS_MECHGLASS.pink){
 bsUiGlassBox(px,py,pw,ph,{accent,secondary,fill:'rgba(5,9,20,.90)',trace:false});
 x.save();x.globalAlpha=.18;x.fillStyle=secondary;x.fillRect(px+1,py+1,2,ph-2);x.fillStyle=accent;x.fillRect(px+pw-3,py+1,2,ph-2);x.restore()
}
function bsUiRow(px,py,pw,ph,active=false,accent=BS_MECHGLASS.pink,secondary=BS_MECHGLASS.cyan){
 bsUiGlassBox(px,py,pw,ph,{active,accent,secondary,fill:active?BS_UI_GLASS_ACTIVE:BS_UI_GLASS_FILL_SOFT,phase:(py+px)*.01})
}

// Shared buttons now use the same smoked glass and moving selected edge as MECHGLASS cards.
drawBigButton=(px,py,w,h,label,active=false,col=C.muted)=>{
 const accent=active?BS_MECHGLASS.pink:(col===C.orange?C.orange:col===C.green?C.green:BS_MECHGLASS.cyan);
 bsUiGlassBox(px,py,w,h,{active,accent,secondary:BS_MECHGLASS.pink,fill:BS_UI_GLASS_FILL_SOFT,phase:py*.013});
 text(`${active?'> ':''}${label}`,px+w/2,py+h/2,8,active?C.yellow:C.white,'center')
};
// Legacy utility panels keep their geometry but inherit the new surface/edge language.
panel=(py,ph)=>bsUiSection(45,py,390,ph,BS_MECHGLASS.cyan,BS_MECHGLASS.pink);

// ---- TITLE + SAVE ----
drawTitle0750=()=>{
 const controller=activeInput==='controller',stageName=stage===0?'CEO OVERLORD':stage===1?'POOP SAGE':bossDefs[stage-2][0],items=titleMenuItems(),titleBg=bsDrawSafeTitlePcg(),cfg=titleBg.cfg;
 bsUiSection(34,10,412,248,BS_MECHGLASS.cyan,BS_MECHGLASS.pink);
 bsUiSection(44,16,392,46,BS_MECHGLASS.pink,BS_MECHGLASS.cyan);
 bsUiSection(50,67,380,47,BS_MECHGLASS.cyan,BS_MECHGLASS.pink);
 bsUiSection(58,117,364,121,BS_MECHGLASS.cyan,BS_MECHGLASS.pink);
 drawCharacterPortrait(saved.selectedCharacter||'byte',70,42,27,1);
 if(bsUnlockedPetCount())drawCorbieIcon(110,42,bsSelectedPetKey()?.92:.72,performance.now()/1000);
 x.save();x.shadowColor=C.cyan;x.shadowBlur=7;text('BYTE',W/2,29,18,C.cyan,'center');x.shadowColor=C.pink;text('SWARM',W/2,49,18,C.pink,'center');x.restore();
 text(cfg?.name||'BYTE GRID',W/2,60,5,C.cyan,'center');
 drawBigButton(56,72,368,23,`‹  STAGE ${stage+1}/${saved.stageUnlock}: ${stageName}  ›`,false,C.blue);
 if(saved.ngPlusUnlocked)drawBigButton(150,98,180,12,`NG+ ${saved.ngPlusEnabled?'ON':'OFF'} · G/R3`,false,saved.ngPlusEnabled?C.red:C.orange);
 else text(`NG+ LOCKED · ${bsClearedStageCount()}/20 BOSS STAGES`,W/2,104,5,C.muted,'center');
 let top=118,rowH=24;for(let i=0;i<items.length;i++)if(items[i][2]!=='small')drawBigButton(64,top+i*rowH,352,20,items[i][0],selected===i,items[i][1]==='characters'?C.cyan:items[i][1]==='save'?C.green:C.muted);
 let pet=bsSelectedPetDef(),petText=pet?`${pet.name} EQUIPPED`:bsUnlockedPetCount()?'CATS RESTING':'NO PET';bsUiGlassBox(58,242,364,12,{accent:BS_MECHGLASS.cyan,secondary:BS_MECHGLASS.pink,fill:'rgba(5,9,20,.93)',trace:false});text(`COINS ${saved.coins}   ·   BOSS CORES ${saved.bosses}   ·   ${petText}`,W/2,248,6,C.green,'center');
 text(`v${GAME_VERSION}`,8,262,6,C.muted);text(controller?'A/LB SELECT · B/LT BACK':'ENTER SELECT · P BACK',W-8,262,6,C.muted,'right');
 drawAchievementTitleButton();bsDrawSiteLinkButton(BS_SOURCE_FORUM_BUTTON,'SOURCE / FORUM','sourceForum',C.cyan);bsDrawSiteLinkButton(BS_PRIVACY_BUTTON,'PRIVACY','privacy',C.pink);
 if(titleSaveOpen){let l=titleSaveLayout();rect(0,0,W,H,'rgba(2,4,12,.46)');bsRequire(typeof bsFillHiResRect==='function','High-resolution UI rectangle renderer is missing','ui');bsFillHiResRect(0,0,W,H,'rgba(2,4,12,.46)');
  // Text lives on a separate high-resolution canvas above the pixel-art UI. Clear the
  // title-menu text under this modal so the MECHGLASS smoke can actually occlude it.
  // The save-dialog labels are drawn again immediately afterward on the clean text plane.
  ux.clearRect(l.panelX,l.panelY,l.panelW,l.panelH);
  bsUiSection(l.panelX,l.panelY,l.panelW,l.panelH,BS_MECHGLASS.cyan,BS_MECHGLASS.pink);text('SAVE DATA',W/2,l.titleY,13,C.cyan,'center');for(let i=0;i<titleSaveActions.length;i++)drawBigButton(l.rowX,l.rowY+i*l.rowH,l.rowW,l.buttonH,titleSaveActions[i][0],titleSaveSelected===i,titleSaveActions[i][1]==='resetSave'?C.orange:C.muted);drawBigButton(l.closeX,l.closeY,l.closeW,l.closeH,'← CLOSE',false,C.muted)}
};
// Site-link/achievement micro-buttons get the same surface without changing hitboxes.
bsDrawSiteLinkButton=(button,label,action,col)=>{const idx=titleMenuItems().findIndex(v=>v[1]===action),active=selected===idx;bsUiGlassBox(button.x,button.y,button.w,button.h,{active,accent:col,secondary:col===C.pink?C.cyan:C.pink,fill:BS_UI_GLASS_FILL_SOFT,phase:button.y*.1});text(label,button.x+button.w/2,button.y+button.h/2,6,active?C.yellow:col,'center')};
drawAchievementTitleButton=()=>{let items=titleMenuItems(),idx=items.findIndex(v=>v[1]==='achievements'),active=selected===idx,b=BS_ACH_TITLE_BUTTON;bsUiGlassBox(b.x,b.y,b.w,b.h,{active,accent:BS_MECHGLASS.gold,secondary:BS_MECHGLASS.pink,fill:BS_UI_GLASS_FILL_SOFT,phase:3});drawPixelTrophy(b.x+b.w/2,b.y+b.h/2-1,.72,true)};

// ---- CHARACTER + PET ROSTER ----
drawCharacterMenu=()=>{
 bsDrawMenuPcgBackdrop(.20);
 text('CHARACTERS + CAT PETS',W/2,25,15,C.cyan,'center');text(`BOSS CORES: ${saved.bosses} · UNLOCK COST: 5`,W/2,41,7,C.green,'center');
 text('CHARACTERS',128,51,7,C.cyan,'center');text('CAT PETS',351,51,7,C.pink,'center');
 const charX=24,charW=210,charTop=58,charH=24,charStep=27;
 for(let i=0;i<bsCharacterOrder.length;i++){
  let key=bsCharacterOrder[i],d=bsCharacterDefs[key],unlocked=!!saved.charactersUnlocked[key],active=characterMenuSel===i,chosen=saved.selectedCharacter===key,y=charTop+i*charStep;
  bsUiRow(charX,y,charW,charH,active,active?BS_MECHGLASS.pink:(chosen?BS_MECHGLASS.cyan:BS_MECHGLASS.cyan));drawCharacterPortrait(key,charX+18,y+12,20,unlocked?1:.35);
  text(`${active?'> ':''}${d.name}`,charX+36,y+8,7,active?C.yellow:C.white);text(`START: ${weapons[d.weapon]?.name||d.weapon}`,charX+36,y+18,5,C.muted);text(chosen?'SELECTED':unlocked?'OPEN':'5 CORES',charX+charW-7,y+13,5,chosen?C.cyan:unlocked?C.green:C.orange,'right')
 }
 const petX=246,petW=210,petTop=58,petH=40,petStep=46;
 for(let p=0;p<BS_CAT_PET_ORDER.length;p++){
  let key=BS_CAT_PET_ORDER[p],d=BS_CAT_PETS[key],idx=bsCharacterOrder.length+p,active=characterMenuSel===idx,unlocked=!!saved.petsUnlocked?.[key],equipped=saved.selectedPet===key,y=petTop+p*petStep;
  bsUiRow(petX,y,petW,petH,active,active?BS_MECHGLASS.pink:(equipped?BS_MECHGLASS.cyan:BS_MECHGLASS.cyan));bsPetIcon(key,petX+23,y+19,key==='chonk'?.92:.88,unlocked?1:.32);
  text(`${active?'> ':''}${d.name}`,petX+46,y+10,8,active?C.yellow:C.white);text(d.role,petX+46,y+22,6,key==='lucipurr'?C.pink:key==='smokey'?C.cyan:C.orange);text(bsPetStatusLabel(key),petX+petW-7,y+19,5,equipped?C.cyan:unlocked?C.green:C.orange,'right');bsDrawReadableBody(d.description,petX+123,y+29,154,4.5,C.muted,2)
 }
 const selectedPet=bsCatPetMenuIndexToKey(characterMenuSel),selectedChar=characterMenuSel<bsCharacterOrder.length?bsCharacterOrder[characterMenuSel]:null;
 bsUiSection(24,198,432,35,BS_MECHGLASS.cyan,BS_MECHGLASS.pink);
 if(selectedPet){let d=BS_CAT_PETS[selectedPet];text(`${d.name} · ${d.summary}`,W/2,203,6,C.cyan,'center');bsDrawReadableBody(d.description,W/2,213,390,6,C.muted,2)}
 else if(selectedChar){let d=bsCharacterDefs[selectedChar],body=BS_WEAPON_MECHANICS[d.weapon]||weapons[d.weapon]?.desc||'';text(`${d.name} · ${weapons[d.weapon]?.name||d.weapon}`,W/2,203,6,C.cyan,'center');bsDrawReadableBody(body,W/2,213,390,6,C.muted,2)}
 if(characterNotice)text(characterNotice,W/2,237,6,characterNotice.includes('NEED')?C.red:C.green,'center');drawBigButton(155,244,170,20,'← BACK TO TITLE',false,C.muted)
};

// ---- META + EVOLUTION REFERENCE ----
drawMeta=()=>{
 bsDrawMenuPcgBackdrop(.24);text('META POWERUPS',W/2,34,15,C.cyan,'center');text(`COINS: ${saved.coins}  |  ALL POWER TREES CAP AT LV 20`,W/2,50,7,C.green,'center');
 const entries=metaEntries(),visible=6,rowH=28,top=57;ensureMetaVisible();
 for(let slot=0;slot<visible;slot++){const i=metaScroll+slot;if(i>=entries.length)break;const e=entries[i],yy=top+slot*rowH,active=i===selected;bsUiRow(32,yy,416,24,active,BS_MECHGLASS.pink,BS_MECHGLASS.cyan);
  if(e.type==='upgrade'){const u=e.data,cost=metaCost(u[1]),lv=saved[u[1]],cap=u[1]==='rerolls'?5:20,can=saved.coins>=cost&&lv<cap;text(`${active?'> ':''}${u[0]}  LV ${lv}/${cap}`,44,yy+9,8,active?C.yellow:C.white);text(lv>=cap?'MAXED':`COST ${cost}`,44,yy+18,7,can?C.green:C.red)}
  else{const [label,key]=e.data;let shown=label;if(key==='resetSave'&&performance.now()<resetSaveArmedUntil)shown='PRESS AGAIN TO RESET';text(`${active?'> ':''}${shown}`,44,yy+13,8,key==='resetSave'?C.orange:C.cyan)}
 }
 drawBigButton(54,232,116,28,'▲ UP');drawBigButton(182,232,116,28,'← BACK');drawBigButton(310,232,116,28,'DOWN ▼')
};
drawEvolutionReference=()=>{
 bsDrawMenuPcgBackdrop(.24);text('EVOLUTIONS',W/2,29,16,C.cyan,'center');
 const groups=Object.keys(items).map(ik=>({item:ik,weapons:Object.keys(evo).filter(wk=>evo[wk][0]===ik)})).filter(g=>g.weapons.length),visibleRows=4,rowH=46,startY=48,totalRows=groups.length,maxScroll=Math.max(0,totalRows-visibleRows);evoScrollRow=Math.max(0,Math.min(maxScroll,evoScrollRow));
 for(let vr=0;vr<visibleRows;vr++){let gi=evoScrollRow+vr;if(gi>=groups.length)continue;let g=groups[gi],y=startY+vr*rowH,w1=g.weapons[0],w2=g.weapons[1];bsUiGlassBox(34,y,412,40,{accent:vr%2?BS_MECHGLASS.pink:BS_MECHGLASS.cyan,secondary:vr%2?BS_MECHGLASS.cyan:BS_MECHGLASS.pink,fill:BS_UI_GLASS_FILL_SOFT,trace:false});drawItemIcon(g.item,57,y+20,18);
  const known1=!!saved.evoDiscovered?.[`${w1}:${g.item}`];if(known1){drawWeaponIcon(w1,118,y+20,16);text('+',142,y+20,8,C.white,'center');drawItemIcon(g.item,164,y+20,16);text('=',186,y+20,8,C.white,'center');drawEvolutionIcon(w1,210,y+20,16)}else{text('?',118,y+20,12,C.muted,'center');text('+',142,y+20,8,C.muted,'center');text('?',164,y+20,12,C.muted,'center');text('=',186,y+20,8,C.muted,'center');text('?',210,y+20,12,C.muted,'center')}
  text('OR',246,y+20,7,C.cyan,'center');if(w2){const known2=!!saved.evoDiscovered?.[`${w2}:${g.item}`];if(known2){drawWeaponIcon(w2,286,y+20,16);text('+',310,y+20,8,C.white,'center');drawItemIcon(g.item,332,y+20,16);text('=',354,y+20,8,C.white,'center');drawEvolutionIcon(w2,378,y+20,16)}else{text('?',286,y+20,12,C.muted,'center');text('+',310,y+20,8,C.muted,'center');text('?',332,y+20,12,C.muted,'center');text('=',354,y+20,8,C.muted,'center');text('?',378,y+20,12,C.muted,'center')}}else text('—',332,y+20,10,C.muted,'center')
 }
 drawBigButton(54,232,116,28,'▲ UP');drawBigButton(182,232,116,28,'← BACK');drawBigButton(310,232,116,28,'DOWN ▼')
};

// ---- ACHIEVEMENTS ----
drawAchievements=()=>{
 bsDrawMenuPcgBackdrop(.24);drawPixelTrophy(39,30,1,true);text('ACHIEVEMENTS',56,28,15,C.cyan);text(`${bsAchievementCount()} / ${BS_ACHIEVEMENTS.length}`,438,29,8,C.green,'right');text(`STEPPED IN SHIT ${bsShitStepCount()} · LOCAL · STEAM READY`,56,42,6,C.muted);
 ensureAchievementVisible();const top=50,rowH=25,visible=7;for(let slot=0;slot<visible;slot++){let i=achievementScroll+slot;if(i>=BS_ACHIEVEMENTS.length)break;let a=BS_ACHIEVEMENTS[i],unlocked=bsAchievementUnlocked(a.id),active=i===achievementSel,yy=top+slot*rowH;bsUiRow(32,yy,416,22,active,active?BS_MECHGLASS.pink:(unlocked?BS_MECHGLASS.cyan:BS_MECHGLASS.cyan));drawPixelTrophy(48,yy+11,.58,unlocked);text(`${active?'> ':''}${a.name}`,62,yy+7,7,active?C.yellow:unlocked?C.white:C.muted);text(a.desc,62,yy+16,6,unlocked?C.cyan:C.muted);text(bsAchievementStatusText(a,unlocked),438,yy+11,6,unlocked?C.green:C.muted,'right')}
 if(achievementScroll>0)text('▲',W/2,47,7,C.white,'center');if(achievementScroll+visible<BS_ACHIEVEMENTS.length)text('▼',W/2,228,7,C.white,'center');drawBigButton(54,236,116,26,'▲ UP',false,C.muted);drawBigButton(182,236,116,26,'← BACK',false,C.muted);drawBigButton(310,236,116,26,'DOWN ▼',false,C.muted)
};
drawAchievementToast=()=>{if(!bsAchievementToast||bsAchievementToast.t<=0)return;let a=Math.min(1,bsAchievementToast.t/.25,(3-bsAchievementToast.t)/.25+1);x.save();x.globalAlpha=clamp(a,0,1);bsUiGlassBox(112,8,256,28,{accent:BS_MECHGLASS.gold,secondary:BS_MECHGLASS.pink,fill:BS_UI_GLASS_FILL});drawPixelTrophy(130,22,.7,true);text('ACHIEVEMENT UNLOCKED',146,16,6,C.yellow);text(bsAchievementToast.name,146,27,8,C.white);x.restore()};

// ---- IN-RUN MENUS ----
drawPause=()=>{
 drawGame();rect(0,0,W,H,'rgba(2,4,12,.72)');panel(20,236);text('PAUSED',W/2,37,16,C.cyan,'center');
 text('WEAPONS',54,55,8,C.yellow);let ws=Object.values(weapons).filter(w=>w.level);ws.slice(0,6).forEach((w,i)=>{let yy=68+i*14;w.evolved?drawEvolutionIcon(w.key,53,yy,12):drawWeaponIcon(w.key,53,yy,12);text(w.evolved?evo[w.key][1]:w.name,64,yy,6,C.white);text(w.evolved?'●':dots(w.level,8),144,yy,6,w.evolved?C.yellow:w.col)});
 text('ITEMS',292,55,8,C.green);let its=Object.values(items).filter(i=>i.level);its.slice(0,6).forEach((it,i)=>{let yy=68+i*14;drawItemIcon(it.key,290,yy,12);text(it.name,301,yy,6,C.white);text(dots(it.level,5),402,yy,6,it.col)});
 const labels=['RESUME','EVOLUTIONS','SETTINGS','EXIT TO MENU'];for(let i=0;i<4;i++)drawBigButton(100,159+i*25,280,22,labels[i],pauseMenuSel===i,i===3?C.orange:C.muted)
};
function bsDrawSettingRow210(r,yy,active,raw){
 if(!bsAdjustableSetting210(r)){bsUiRow(60,yy,360,20,active,BS_MECHGLASS.pink,BS_MECHGLASS.cyan);text(`${active?'> ':''}${r.label}`,73,yy+10,7,active?C.yellow:C.white);text(raw,406,yy+10,7,C.cyan,'right');return}
 bsUiRow(60,yy,208,20,active,BS_MECHGLASS.pink,BS_MECHGLASS.cyan);
 text(`${active?'> ':''}${r.label}`,69,yy+10,Math.min(7,200/(r.label.length*.8+2)),active?C.yellow:C.white);
 bsUiRow(278,yy,36,20,active,BS_MECHGLASS.cyan,BS_MECHGLASS.pink);text('◀',296,yy+10,8,C.cyan,'center');
 bsUiRow(384,yy,36,20,active,BS_MECHGLASS.cyan,BS_MECHGLASS.pink);text('▶',402,yy+10,8,C.cyan,'center');
 text(String(raw).replace(/[◀▶‹›]/g,''),349,yy+10,6,C.yellow,'center');
}
drawSettingsDev=()=>{
 ensureSettingsVisible();drawGame();rect(0,0,W,H,'rgba(2,4,12,.76)');panel(18,234);text('SETTINGS',W/2,35,16,C.cyan,'center');const rows=settingsRows(),vis=7,rowH=22,top=49;
 for(let slot=0;slot<vis;slot++){let i=settingsScroll+slot;if(i>=rows.length)break;let r=rows[i],yy=top+slot*rowH;bsDrawSettingRow210(r,yy,settingsSel===i,(typeof r.value==='function'?r.value():r.value)??'')}
 drawBigButton(54,211,116,26,'▲ UP');drawBigButton(182,211,116,26,'← BACK');drawBigButton(310,211,116,26,'DOWN ▼');text(`DIFFICULTY: ADAPTIVE ${saved.adaptiveAI?'ON':'OFF'} · SPEED ${enemySpeedModes[Math.max(0,Math.min(2,Math.floor(saved.enemySpeedMode??1)))].name}`,W/2,246,6,C.orange,'center');text(activeInput==='touch'?'WHOLE BOX IS TAP TARGET':'UP/DOWN SELECT · LEFT/RIGHT ADJUST · ENTER ACTION',W/2,259,6,C.muted,'center')
};
drawDevSettings=()=>{
 ensureDevVisible();drawGame();rect(0,0,W,H,'rgba(2,4,12,.78)');panel(18,234);text('DEV SETTINGS',W/2,34,16,C.cyan,'center');text('LIVE TUNING · SAVED LOCALLY',W/2,46,7,C.green,'center');const rows=devRows(),vis=7,rowH=22,top=54;
 for(let slot=0;slot<vis;slot++){let i=devSettingsScroll+slot;if(i>=rows.length)break;let r=rows[i],yy=top+slot*rowH;bsDrawSettingRow210(r,yy,devSettingsSel===i,devDisplayValue(r))}
 drawBigButton(54,211,116,26,'▲ UP');drawBigButton(182,211,116,26,'← BACK');drawBigButton(310,211,116,26,'DOWN ▼');text(`${devSettingsScroll+1}-${Math.min(devSettingsScroll+vis,rows.length)} / ${rows.length}`,W/2,247,6,C.muted,'center');text('SELECT ROW · LEFT/RIGHT KEYS OR TAP ARROW BUTTONS',W/2,259,6,C.muted,'center')
};

// ---- END-OF-RUN SUMMARY ----
drawRunSummary=(result)=>{
 drawGame();rect(0,0,W,H,'rgba(2,4,12,.74)');const rs=lastRunSummary||saved.runHistory?.[0]||{result,stage:stage+1,time:Math.floor(time||0),kills:kills||0,coins:0,bosses:0,weapons:[],items:[],evos:[],topDamage:null};panel(20,232);
 text(result==='victory'?'STAGE CLEARED!':'SYSTEM FAILURE',W/2,37,18,result==='victory'?C.yellow:C.red,'center');text(`STAGE ${rs.stage}   TIME ${String(Math.floor(rs.time/60)).padStart(2,'0')}:${String(rs.time%60).padStart(2,'0')}   KILLS ${rs.kills}`,W/2,54,8,C.white,'center');text(`COINS ${rs.coins}   BOSSES ${rs.bosses}${rs.topDamage?`   TOP ${weapons[rs.topDamage.key]?.name||rs.topDamage.key} ${rs.topDamage.damage}`:''}`,W/2,67,7,C.green,'center');
 text('WEAPONS',52,84,7,C.yellow);rs.weapons.slice(0,6).forEach((w,i)=>{let yy=98+i*14;w.evolved?drawEvolutionIcon(w.key,56,yy,15):drawWeaponIcon(w.key,56,yy,15);text(w.evolved?'●':dots(w.level,8),72,yy,6,w.evolved?C.yellow:(weapons[w.key]?.col||C.white))});text('ITEMS',184,84,7,C.green);rs.items.slice(0,6).forEach((it,i)=>{let yy=98+i*18;drawItemIcon(it.key,188,yy,15);text(dots(it.level,5),204,yy,6,items[it.key]?.col||C.white)});text('EVOLUTIONS',316,84,7,C.cyan);(rs.evos||[]).slice(0,6).forEach((k,i)=>{let yy=98+i*18;drawEvolutionIcon(k,320,yy,15);text('●',336,yy,6,C.yellow)});
 if(result==='defeat')bsDrawKillingBlow217(rs);
 // The later end-screen controller layer owns these actions once loaded. Drawing a fixed
 // default underneath it doubled the labels whenever keyboard/gamepad focus moved.
 if(!window.ByteSwarmEndRunActions128){if(result==='victory')drawBigButton(120,212,240,20,'TITLE',true,C.yellow);else{drawBigButton(120,207,240,18,'TRY AGAIN',true,C.yellow);drawBigButton(120,230,240,18,'TITLE',false,C.muted)}}
};

// ============================================================================
// MERGED FROM: src/modules/46-ghost-mode-telegraph.js
// ============================================================================
// v0.9.96 GHOST MODE TELEGRAPH
// Gameplay behavior stays the same six-second invulnerability. This layer only makes the
// state readable: HUD countdown, ethereal player alpha, and a final warning flash.

const BS_GHOST_MODE_SECONDS=6;
// Environment trap presentation treats p=.83 as the tail edge of its active telegraph.
// Reuse that timing edge here: the last 17% of Ghost Mode (~1.02 s) is the expiry warning.
const BS_GHOST_TRAP_TELEGRAPH_END=.83;
const BS_GHOST_FLASH_SECONDS=BS_GHOST_MODE_SECONDS*(1-BS_GHOST_TRAP_TELEGRAPH_END);
const BS_GHOST_FLASH_HZ=8;
const BS_GHOST_BASE_OPACITY=.50;
const BS_GHOST_FLASH_LOW=.22;
const BS_GHOST_FLASH_HIGH=.82;

function bsGhostModeLeft(){return Math.max(0,Number(player?.ghostMode)||0)}
function bsGhostModeWarning(){let left=bsGhostModeLeft();return left>0&&left<=BS_GHOST_FLASH_SECONDS}
function bsGhostModeTargetOpacity(){
 const left=bsGhostModeLeft();if(!(left>0))return 1;
 if(left>BS_GHOST_FLASH_SECONDS)return BS_GHOST_BASE_OPACITY;
 const elapsed=BS_GHOST_FLASH_SECONDS-left,phase=Math.floor(elapsed*BS_GHOST_FLASH_HZ*2);
 return phase&1?BS_GHOST_FLASH_LOW:BS_GHOST_FLASH_HIGH
}
// The current gameplay pipeline intentionally draws the hero twice (world pass + on-top pass).
// Convert the requested final opacity to a per-pass alpha so two identical source-over draws land
// at the intended visible opacity instead of accidentally making "50%" look ~75% opaque.
function bsGhostModePerPassAlpha(target){target=bsClamp(target,0,1);return 1-Math.sqrt(1-target)}

const _drawArtHero0996=drawArtHero;
drawArtHero=()=>{
 const left=bsGhostModeLeft();if(!(left>0))return _drawArtHero0996();
 x.save();x.globalAlpha*=bsGhostModePerPassAlpha(bsGhostModeTargetOpacity());
 try{return _drawArtHero0996()}finally{x.restore()}
};

function bsDrawGhostModeTimer(){
 const left=bsGhostModeLeft();if(scene!=='play'||!(left>0))return;
 const warning=bsGhostModeWarning(),blink=warning&&(Math.floor((BS_GHOST_FLASH_SECONDS-left)*BS_GHOST_FLASH_HZ*2)&1),yy=(player.magnetBoost||0)>0?60:48;
 bsLegacyTextPush();
 try{text(`GHOST MODE ${Math.ceil(left)}s`,W-8,yy,7,warning?(blink?C.white:C.pink):C.cyan,'right')}
 finally{bsLegacyTextPop()}
}

const _drawGame0996=drawGame;
drawGame=()=>{let r=_drawGame0996();if(scene==='play')bsDrawGhostModeTimer();return r};

window.ByteSwarmGhostMode={
 durationSeconds:BS_GHOST_MODE_SECONDS,
 flashSeconds:BS_GHOST_FLASH_SECONDS,
 trapTelegraphEnd:BS_GHOST_TRAP_TELEGRAPH_END,
 left:bsGhostModeLeft,
 warning:bsGhostModeWarning,
 targetOpacity:bsGhostModeTargetOpacity
};

// ============================================================================
// MERGED FROM: src/modules/47-pinata-poop-polish.js
// ============================================================================
// v0.9.110 PINATA + POOP + STASH POLISH
// Presentation stays bounded: normal death poofs pick one curated color per enemy,
// fireworks are extremely rare, stash gems are decorative only, and death-poop traps cap at four.

const BS_DEATH_POOP_CHANCE=.0035;
const BS_DEATH_POOP_ACTIVE_SECONDS=20;
const BS_DEATH_POOP_FADE_SECONDS=2;
const BS_DEATH_POOP_MAX=4;
const BS_DEATH_POOP_RADIUS=10;
let bsDeathPoopTraps=[];

function bsDrawRainbowEvoTag(px,py){
 const motion=typeof bsMechMotionAmount==='function'?bsMechMotionAmount():1;
 const phase=motion>0?performance.now()*.065*motion:210;
 const letters='EVO';
 for(let i=0;i<letters.length;i++){
  const hue=(phase+i*118)%360;
  text(letters[i],px+i*5,py,6,`hsl(${hue}, 96%, 70%)`)
 }
}

function bsDrawEliteStashGemRain(){
 const motion=typeof bsMechMotionAmount==='function'?bsMechMotionAmount():1,t=performance.now()*.001;
 x.save();x.beginPath();x.rect(20,28,440,205);x.clip();x.globalCompositeOperation='lighter';
 for(let i=0;i<24;i++){
  const def=BS_GEM_VARIANTS[(i*5+2)%BS_GEM_VARIANTS.length],speed=18+(i%6)*5;
  const px=24+((i*83+17)%432),base=(i*47+13)%236,py=24+((base+t*speed*motion)%236),spin=t*(i%2?.72:-.58)*motion+i*.37,s=def.size*(.58+(i%4)*.08);
  x.save();x.translate(px,py);x.rotate(spin);x.globalAlpha=.13+(i%5)*.025;x.fillStyle=def.col;bsGemPath(def.shape,s+1.6);x.fill();x.globalAlpha=.32;x.fillStyle=def.accent;bsGemPath(def.shape,Math.max(.8,s*.34));x.fill();x.restore()
 }
 x.restore()
}

function bsSpawnDeathPoopTrap(px,py){
 if(!bsPcgElementsEnabled193())return;
 if(bsDeathPoopTraps.length>=BS_DEATH_POOP_MAX)bsDeathPoopTraps.shift();
 bsDeathPoopTraps.push({x:px,y:py,age:0,seed:Math.random()*Math.PI*2})
}
function bsConsumeDeathPoopTrap(t){
 t.dead=true;
 bsStatusApply('chill',1,3.4);
 bsStatusApply('confuse',1,3.2);
 bsSystemGlitchFx=Math.max(bsSystemGlitchFx,.82);
 shake=Math.max(shake,2.4);
 bossCall("OH, YOU REALLY STEPPED IN IT THIS TIME DIDN'T YOU?",2.35,C.orange)
}
function bsTickDeathPoopTraps(dt){
 for(const t of bsDeathPoopTraps){
  t.age+=dt;
  if(t.dead||t.age>=BS_DEATH_POOP_ACTIVE_SECONDS)continue;
  if(Math.hypot(player.x-t.x,player.y-t.y)<BS_DEATH_POOP_RADIUS+player.r)bsConsumeDeathPoopTrap(t)
 }
 bsDeathPoopTraps=bsDeathPoopTraps.filter(t=>!t.dead&&t.age<BS_DEATH_POOP_ACTIVE_SECONDS+BS_DEATH_POOP_FADE_SECONDS)
}
function bsDrawDeathPoopTrap(t){
 const sx=t.x-camX,sy=t.y-camY;if(sx<-18||sx>W+18||sy<-18||sy>H+18)return;
 const fade=t.age<=BS_DEATH_POOP_ACTIVE_SECONDS?1:1-(t.age-BS_DEATH_POOP_ACTIVE_SECONDS)/BS_DEATH_POOP_FADE_SECONDS;
 const frame=Math.floor(t.age*7+t.seed*.45)%6,col=frame%3,row=Math.floor(frame/3);
 bsRequire(bsImageReady(deathPoopArt),'Dancing turd atlas unavailable','render');
 x.save();x.translate(Math.round(sx),Math.round(sy));x.globalAlpha=bsClamp(fade,0,1);
 x.drawImage(deathPoopArt,col*128,row*128,128,128,-8,-8,16,16);x.restore()
}
function bsDrawDeathPoopTraps(){for(const t of bsDeathPoopTraps)bsDrawDeathPoopTrap(t)}

// Observe the fully wrapped damage pipeline so achievements/adaptive/NG+/SFX behavior remains authoritative.
const _damage09110=damage;
damage=(e,n,col,heal=false,sourceAsset='')=>{
 const wasAlive=!!(e&&e.hp>0),regular=!!(e&&!e.boss&&!e.elite),px=e?.x,py=e?.y;
 _damage09110(e,n,col,heal,sourceAsset);
 if(wasAlive&&regular&&e&&e.hp<=0&&scene==='play'&&Math.random()<BS_DEATH_POOP_CHANCE)bsSpawnDeathPoopTrap(px,py)
};

const _start09110=start;
start=(...args)=>{bsDeathPoopTraps=[];return _start09110(...args)};

const _update09110=update;
update=(dt)=>{
 const before=scene,r=_update09110(dt);
 if(before!=='chest'&&scene==='chest')bsPlaySfx('coin',.78,160);
 if(scene==='play')bsTickDeathPoopTraps(dt);
 return r
};

const _bsDrawStageTraps09110=bsDrawStageTraps;
bsDrawStageTraps=()=>{const r=_bsDrawStageTraps09110();if(['play','pause','level','chest'].includes(scene))bsDrawDeathPoopTraps();return r};

// Final pause renderer: the evolved pip stays, with an animated Glitch Goblin EVO badge beside it.
drawPause=()=>{
 drawGame();rect(0,0,W,H,'rgba(2,4,12,.72)');panel(16,246);text('PAUSED',W/2,37,16,C.cyan,'center');
 text('WEAPONS',54,55,8,C.yellow);let ws=Object.values(weapons).filter(w=>w.level);ws.slice(0,6).forEach((w,i)=>{let yy=68+i*14;w.evolved?drawEvolutionIcon(w.key,53,yy,12):drawWeaponIcon(w.key,53,yy,12);text(w.evolved?evo[w.key][1]:w.name,64,yy,6,C.white);if(w.evolved){text('●',176,yy,6,C.yellow);bsDrawRainbowEvoTag(184,yy)}else text(dots(w.level,8),176,yy,6,w.col)});
 text('ITEMS',292,55,8,C.green);let its=Object.values(items).filter(i=>i.level);its.slice(0,6).forEach((it,i)=>{let yy=68+i*14;drawItemIcon(it.key,290,yy,12);text(it.name,301,yy,6,C.white);text(dots(it.level,5),402,yy,6,it.col)});
 const labels=['RESUME','EVOLUTIONS','SETTINGS','EXIT TO MENU'];for(let i=0;i<4;i++)drawBigButton(100,159+i*25,280,22,labels[i],pauseMenuSel===i,i===3?C.orange:C.muted)
};

// Final stash renderer: actual gem silhouettes rain behind the reward cards; no gameplay gems are spawned.
drawChest=()=>{
 drawGame();bsMechModalBackdrop(BS_MECHGLASS.gold);bsDrawEliteStashGemRain();text('ELITE STASH',W/2,40,17,C.yellow,'center');text(`${chestLeft} CORE${chestLeft===1?'':'S'} REMAIN · VAULT OPEN`,W/2,57,7,C.cyan,'center');bsMechChoiceCards(BS_MECHGLASS.gold);bsMechReroll(BS_MECHGLASS.gold)
};

window.ByteSwarmPinataPoopPolish={
 deathFireworkChance:BS_DEATH_FIREWORK_CHANCE,
 deathPoopChance:BS_DEATH_POOP_CHANCE,
 deathPoopActiveSeconds:BS_DEATH_POOP_ACTIVE_SECONDS,
 deathPoopFadeSeconds:BS_DEATH_POOP_FADE_SECONDS,
 deathPoopMax:BS_DEATH_POOP_MAX,
 activePoopTraps:()=>bsDeathPoopTraps.length
};

// ============================================================================
// MERGED FROM: src/modules/48-exhaustion-auto.js
// ============================================================================
// v0.9.111 EXHAUSTION AUTO-PICK QOL
// Once normal progression is exhausted, repeating the same fallback reward three times
// unlocks a run-scoped ALWAYS choice. Opting in auto-applies that reward for future
// exhausted level-ups, removing repetitive menu stops without changing reward values.

const BS_EXHAUSTION_STREAK_REQUIRED=3;
let bsExhaustionLast=null;
let bsExhaustionStreak=0;
let bsExhaustionAuto=null;

function bsIsExhaustionReward(u){return !!u&&(u[0]==='food'||u[0]==='coins')}
function bsExhaustionLabel(type){return type==='food'?'APPLE':'10 COINS'}
function bsExhaustionColor(type){return type==='food'?C.green:C.yellow}
function bsExhaustionAutoChoice(type){
 return type==='food'
  ?['food','apple','ALWAYS APPLE','AUTO-PICK APPLE FOR THE REST OF THIS RUN','exhaustAuto']
  :['coins','coins','ALWAYS 10 COINS','AUTO-PICK COINS FOR THE REST OF THIS RUN','exhaustAuto']
}
function bsRecordExhaustionPick(type){
 if(type!==bsExhaustionLast){bsExhaustionLast=type;bsExhaustionStreak=1}
 else bsExhaustionStreak++;
 if(bsExhaustionStreak===BS_EXHAUSTION_STREAK_REQUIRED){
  bossCall(`${bsExhaustionLabel(type)} ×3 · ALWAYS OPTION UNLOCKED`,1.25,bsExhaustionColor(type))
 }
}
function bsResetExhaustionAuto(){bsExhaustionLast=null;bsExhaustionStreak=0;bsExhaustionAuto=null}
function bsApplyAutomaticExhaustionReward(){
 const type=bsExhaustionAuto;if(type!=='food'&&type!=='coins')return false;
 const reward=type==='food'?['food','apple','APPLE','RESTORE 15% HP']:['coins','coins','10 COINS','BANK IT'];
 applyUpgrade(reward);
 if(type==='coins')bsPushText(player.x,player.y-12,.7,'AUTO +10 COINS',C.yellow);
 checkpoint();
 return true
}

const _exhaustedChoices09111=exhaustedChoices;
exhaustedChoices=()=>{
 const out=_exhaustedChoices09111();
 if(!bsExhaustionAuto&&bsExhaustionStreak>=BS_EXHAUSTION_STREAK_REQUIRED&&bsExhaustionLast){
  out.push(bsExhaustionAutoChoice(bsExhaustionLast))
 }
 return out
};

const _bsChoiceCount09111=bsChoiceCountText;
bsChoiceCountText=(u)=>u?.[4]==='exhaustAuto'?'AUTO RUN':_bsChoiceCount09111(u);
const _bsChoiceDesc09111=bsWeaponChoiceDescription;
bsWeaponChoiceDescription=(u)=>u?.[4]==='exhaustAuto'
 ?`Auto-picks ${bsExhaustionLabel(u[0])} on every future exhausted level-up this run.`
 :_bsChoiceDesc09111(u);

const _applyExhaustion245=applyUpgrade;
applyUpgrade=(u)=>{
 const exhaustionMenu=(scene==='level'||scene==='chest')&&Array.isArray(choices)&&choices.includes(u)&&choices.every(bsIsExhaustionReward);
 if(exhaustionMenu&&bsIsExhaustionReward(u)){
  if(u?.[4]==='exhaustAuto'){
   bsExhaustionAuto=u[0];bsExhaustionLast=u[0];bsExhaustionStreak=Math.max(bsExhaustionStreak,BS_EXHAUSTION_STREAK_REQUIRED);
   bossCall(`EXHAUSTION AUTO · ${bsExhaustionLabel(u[0])} LOCKED THIS RUN`,1.45,bsExhaustionColor(u[0]))
  }else bsRecordExhaustionPick(u[0])
 }
 return _applyExhaustion245(u)
};

const _levelUp09111=levelUp;
levelUp=()=>{
 if(bsExhaustionAuto&&scene!=='chest'&&upgradePool().length===0){
  if(bsApplyAutomaticExhaustionReward())return
 }
 return _levelUp09111()
};

const _start09111=start;
start=(...args)=>{bsResetExhaustionAuto();return _start09111(...args)};

const _resume09111=resume;
resume=(...args)=>{
 let d=null;try{d=JSON.parse(localStorage.byteSwarmRun||'null')}catch(_){ }
 bsExhaustionLast=d?.exhaustionLast==='food'||d?.exhaustionLast==='coins'?d.exhaustionLast:null;
 bsExhaustionStreak=Math.max(0,Math.floor(+d?.exhaustionStreak||0));
 bsExhaustionAuto=d?.exhaustionAuto==='food'||d?.exhaustionAuto==='coins'?d.exhaustionAuto:null;
 return _resume09111(...args)
};

const _checkpoint09111=checkpoint;
checkpoint=(...args)=>{
 const r=_checkpoint09111(...args);if(scene!=='play')return r;
 try{
  const d=JSON.parse(localStorage.byteSwarmRun||'{}');
  d.exhaustionLast=bsExhaustionLast;d.exhaustionStreak=bsExhaustionStreak;d.exhaustionAuto=bsExhaustionAuto;
  localStorage.byteSwarmRun=JSON.stringify(d)
 }catch(_){ }
 return r
};

window.ByteSwarmExhaustionAuto={
 streakRequired:BS_EXHAUSTION_STREAK_REQUIRED,
 state:()=>({last:bsExhaustionLast,streak:bsExhaustionStreak,auto:bsExhaustionAuto}),
 reset:bsResetExhaustionAuto
};

// ============================================================================
// MERGED FROM: src/modules/49-dev-unlock-difficulty-scaling.js
// ============================================================================
// v0.9.115 DEV UNLOCK + DIFFICULTY SCALING PASS
// Keeps test unlocks behind the existing hidden DEV menu, makes fixed difficulty affect
// enemy toughness/damage as well as movement speed, and lets Adaptive AI push harder
// while keeping the pressure readable: fixed difficulty owns baseline spawn rate, and
// Adaptive AI breathes in smooth three-minute waves with a near-death retreat governor.

// ----- FIXED DIFFICULTY: SPEED + HP + DAMAGE -----
// Preserve the historical enemySpeedModes array/name contract used throughout the UI,
// but enrich each profile with combat-stat multipliers. Speed remains deliberately less
// extreme than toughness/damage so HARD gets meaner without turning contact into teleporting.
Object.assign(enemySpeedModes[0],{mult:.85,hp:.84,eliteHp:.88,bossHp:.90,damage:.82});
Object.assign(enemySpeedModes[1],{mult:1.00,hp:1.00,eliteHp:1.00,bossHp:1.00,damage:1.00});
Object.assign(enemySpeedModes[2],{mult:1.15,hp:1.30,eliteHp:1.38,bossHp:1.42,damage:1.28});
enemySpeedModes[0].spawnRate=.80;enemySpeedModes[1].spawnRate=1.00;enemySpeedModes[2].spawnRate=1.50;
function bsDifficultyModeIndex(){return Math.max(0,Math.min(2,Math.floor(saved?.enemySpeedMode??1)))}
function bsDifficultyProfile(mode=bsDifficultyModeIndex()){
 const d=enemySpeedModes[Math.max(0,Math.min(2,Math.floor(mode)))];
 bsRequire(d&&Number.isFinite(d.hp)&&Number.isFinite(d.damage),`Invalid difficulty profile: ${mode}`,'difficulty');return d
}
function bsDifficultyHpMult(e,d=bsDifficultyProfile()){return e?.boss?d.bossHp:e?.elite?d.eliteHp:d.hp}

// All enemy constructors already converge through this final tuning hook. Apply fixed
// difficulty once after DEV, Adaptive and NG+ wrappers so every regular/elite/boss path gets it.
const _applyDevEnemy09115=applyDevEnemyTuningFromIndex;
applyDevEnemyTuningFromIndex=(startIndex=0)=>{
 const adaptiveDmAtSpawn=saved.adaptiveAI?adaptiveDamageMult():1;
 _applyDevEnemy09115(startIndex);const mode=bsDifficultyModeIndex(),d=bsDifficultyProfile(mode);
 for(let i=startIndex;i<enemies.length;i++){
  const e=enemies[i];if(!e||e._difficulty09115Applied!=null)continue;
  if(e._adaptiveSpawnApplied&&e._adaptiveDamageMult221==null)e._adaptiveDamageMult221=adaptiveDmAtSpawn;
  const hm=bsDifficultyHpMult(e,d);e.hp*=hm;e.max*=hm;e.damage*=d.damage;e._difficulty09115Applied=mode
 }
};

// Difficulty can be changed from Settings mid-run. Speed is read live already; rescale the
// current enemies' HP/damage by profile ratio so the rest of the difficulty contract changes live too.
const _cycleDifficulty09115=cycleEnemySpeedMode;
cycleEnemySpeedMode=(dir=1)=>{
 const oldMode=bsDifficultyModeIndex(),oldD=bsDifficultyProfile(oldMode);_cycleDifficulty09115(dir);
 const newMode=bsDifficultyModeIndex(),newD=bsDifficultyProfile(newMode);
 if(Array.isArray(enemies))for(const e of enemies){
  if(!e||e._difficulty09115Applied==null)continue;
  const oldHp=bsDifficultyHpMult(e,oldD),newHp=bsDifficultyHpMult(e,newD),hr=newHp/Math.max(.001,oldHp),dr=newD.damage/Math.max(.001,oldD.damage);
  e.hp*=hr;e.max*=hr;e.damage*=dr;e._difficulty09115Applied=newMode
 }
};

// ----- THREE-MINUTE ADAPTIVE PRESSURE WAVES -----
const BS_ADAPTIVE_EVAL_SECONDS=15,BS_ADAPTIVE_MIN=-.30,BS_ADAPTIVE_MAX=.75,BS_ADAPTIVE_WAVE_SECONDS=180;
const BS_ADAPTIVE_DANGER_HP=.30,BS_ADAPTIVE_CAUTION_HP=.45,BS_ADAPTIVE_FULL_HP=.60,BS_ADAPTIVE_RETREAT_SECONDS=18;
function bsAdaptiveEnsure221(){
 if(!bsAdaptive||typeof bsAdaptive!=='object')bsAdaptive={};
 if(!Number.isFinite(bsAdaptive.pressure))bsAdaptive.pressure=0;
 if(!Number.isFinite(bsAdaptive.evalT))bsAdaptive.evalT=BS_ADAPTIVE_EVAL_SECONDS;
 if(!Number.isFinite(bsAdaptive.lastKills))bsAdaptive.lastKills=kills||0;
 if(!Number.isFinite(bsAdaptive.lastLevel))bsAdaptive.lastLevel=level||1;
 if(!Number.isFinite(bsAdaptive.damageTaken))bsAdaptive.damageTaken=0;
 if(!Number.isFinite(bsAdaptive.skillTarget))bsAdaptive.skillTarget=clamp(Math.max(0,bsAdaptive.pressure),0,BS_ADAPTIVE_MAX);
 if(!Number.isFinite(bsAdaptive.dangerHold))bsAdaptive.dangerHold=0
}
resetAdaptiveDirector=()=>{bsAdaptive={pressure:0,evalT:BS_ADAPTIVE_EVAL_SECONDS,lastKills:0,lastLevel:1,damageTaken:0,skillTarget:0,dangerHold:0}};
bsAdaptiveEnsure221();bsAdaptive.evalT=Math.min(bsAdaptive.evalT,BS_ADAPTIVE_EVAL_SECONDS);
function bsAdaptiveWave221(){let phase=(((Number(time)||0)%BS_ADAPTIVE_WAVE_SECONDS)+BS_ADAPTIVE_WAVE_SECONDS)%BS_ADAPTIVE_WAVE_SECONDS/BS_ADAPTIVE_WAVE_SECONDS;return .5-.5*Math.cos(phase*Math.PI*2)}
function bsDifficultySpawnRate221(){let d=bsDifficultyProfile();return Number.isFinite(+d.spawnRate)?+d.spawnRate:1}
function bsAdaptiveSpawnRate221(){let p=adaptivePressure();return p>=0?1+p*.40:Math.max(.70,1+p)}
function bsSpawnRateMultiplier221(){return bsDifficultySpawnRate221()*bsAdaptiveSpawnRate221()}
adaptiveHpMult=(e)=>{let p=adaptivePressure();return e?.boss?1+p*.90:e?.elite?1+p*1.10:1+p*.95};
adaptiveDamageMult=()=>1+adaptivePressure()*.55;
adaptiveSpeedMult=()=>1+adaptivePressure()*.30;
adaptiveGlitchMult=()=>bsClamp(1+adaptivePressure()*1.85,.45,2.35);
adaptiveXpMult=()=>{let p=adaptivePressure();return p<0?1+(-p)*.70:1};
adaptiveFoodChance=()=>{let p=adaptivePressure();return p<0?(-p)*.016:0};
function bsAdaptiveTarget221(){
 bsAdaptiveEnsure221();let hpRatio=player?.max>0?player.hp/player.max:1,target=bsAdaptive.skillTarget*bsAdaptiveWave221();
 if(bsAdaptive.dangerHold>0||hpRatio<BS_ADAPTIVE_DANGER_HP)return BS_ADAPTIVE_MIN;
 if(hpRatio<BS_ADAPTIVE_CAUTION_HP)return Math.min(0,target);
 if(hpRatio<BS_ADAPTIVE_FULL_HP)target*=clamp((hpRatio-BS_ADAPTIVE_CAUTION_HP)/(BS_ADAPTIVE_FULL_HP-BS_ADAPTIVE_CAUTION_HP),0,1);
 return clamp(target,BS_ADAPTIVE_MIN,BS_ADAPTIVE_MAX)
}
adaptiveTick=(dt)=>{
 bsAdaptiveEnsure221();
 if(scene!=='play'||!saved.adaptiveAI){if(!saved.adaptiveAI&&Math.abs(bsAdaptive.pressure)>.001)bsAdaptive.pressure*=Math.pow(.35,dt);return}
 bsAdaptive.dangerHold=Math.max(0,bsAdaptive.dangerHold-dt);
 bsAdaptive.evalT-=dt;
 if(bsAdaptive.evalT<=0){
  bsAdaptive.evalT=BS_ADAPTIVE_EVAL_SECONDS;
  let dk=Math.max(0,(kills||0)-bsAdaptive.lastKills),dl=Math.max(0,(level||1)-bsAdaptive.lastLevel),hpRatio=player.max>0?player.hp/player.max:1,damageFrac=player.max>0?bsAdaptive.damageTaken/player.max:0;
  bsAdaptive.lastKills=kills||0;bsAdaptive.lastLevel=level||1;bsAdaptive.damageTaken=0;
  let score=0;
  if(damageFrac<.025&&dk>=38)score+=1;
  if(damageFrac===0&&dk>=58)score+=1;
  if(hpRatio>.82&&dk>=48)score+=.5;
  if(dl>=2&&damageFrac<.06)score+=.35;
  if(damageFrac>.20)score-=1;
  if(hpRatio<.38)score-=1;
  if(dk<15&&enemies.length>42)score-=.65;
  if(time>90&&dl===0)score-=.35;
  if(score>0)bsAdaptive.skillTarget=clamp(bsAdaptive.skillTarget+.075*Math.min(2.5,score),0,BS_ADAPTIVE_MAX);
  else if(score<0)bsAdaptive.skillTarget=clamp(bsAdaptive.skillTarget+.09*Math.max(-2.25,score),0,BS_ADAPTIVE_MAX);
  else bsAdaptive.skillTarget*=.94;
  if(hpRatio<BS_ADAPTIVE_DANGER_HP||damageFrac>=.18)bsAdaptive.dangerHold=Math.max(bsAdaptive.dangerHold,BS_ADAPTIVE_RETREAT_SECONDS)
 }
 const target=bsAdaptiveTarget221(),ease=1-Math.exp(-Math.max(0,dt)*.90);
 bsAdaptive.pressure=clamp(bsAdaptive.pressure+(target-bsAdaptive.pressure)*ease,BS_ADAPTIVE_MIN,BS_ADAPTIVE_MAX)
};

// Adaptive may make a hit scarier, but its extra damage is never allowed to be the
// difference between surviving and dying. Baseline difficulty damage can still kill normally.
const _hurtAdaptiveGovernor221=hurt;
hurt=(n,src=null,...rest)=>{
 let amount=Number(n);
 if(saved.adaptiveAI&&scene==='play'&&player&&Number.isFinite(amount)&&amount>0&&src){
  const dm=Number(src._adaptiveDamageMult221);
  if(Number.isFinite(dm)&&dm>1.0001){
   const armor=clamp(Number(player.armor)||0,0,.999),fullApplied=amount*(1-armor),baseAmount=amount/dm,baseApplied=baseAmount*(1-armor);
   if(fullApplied>=player.hp&&baseApplied<player.hp){
    const leaveOne=Math.max(0,(player.hp-1)/Math.max(.001,1-armor));amount=Math.min(baseAmount,leaveOne);
    bsAdaptiveEnsure221();bsAdaptive.dangerHold=Math.max(bsAdaptive.dangerHold,BS_ADAPTIVE_RETREAT_SECONDS)
   }
  }
 }
 return _hurtAdaptiveGovernor221(amount,src,...rest)
};

// Older resume wrapper clamps the saved pressure to the old +0.30 ceiling. Restore the
// checkpoint's full v0.9.115 range after the complete resume chain has run.
const _resume09115=resume;
resume=()=>{
 let d=null;try{d=JSON.parse(localStorage.byteSwarmRun||'null')}catch(_){ }
 _resume09115();
 if(scene==='play'&&d&&Number.isFinite(+d.adaptivePressure)){
  bsAdaptive.pressure=clamp(+d.adaptivePressure,BS_ADAPTIVE_MIN,BS_ADAPTIVE_MAX);
  bsAdaptiveEnsure221();bsAdaptive.skillTarget=clamp(Math.max(0,bsAdaptive.pressure),0,BS_ADAPTIVE_MAX);
  bsAdaptive.evalT=Math.min(bsAdaptive.evalT||BS_ADAPTIVE_EVAL_SECONDS,BS_ADAPTIVE_EVAL_SECONDS)
 }
};

// ----- DEV-ONLY UNLOCK-ALL TEST SWITCH -----
// This snapshots only unlock state, never coins/meta stats/achievements. Turning it OFF restores
// the snapshot. It intentionally does not fake stageCleared, so NG+ and stage-clear achievements
// still represent real clears outside the test switch.
function bsDevUnlockSnapshot(){
 return{
  stageUnlock:saved.stageUnlock,charactersUnlocked:{...(saved.charactersUnlocked||{})},selectedCharacter:saved.selectedCharacter||'byte',
  petsUnlocked:{...(saved.petsUnlocked||{})},selectedPet:saved.selectedPet||null,corbieUnlocked:!!saved.corbieUnlocked,corbieEquipped:!!saved.corbieEquipped,
  ngPlusUnlocked:!!saved.ngPlusUnlocked,ngPlusEnabled:!!saved.ngPlusEnabled,evoDiscovered:{...(saved.evoDiscovered||{})}
 }
}
function bsDevApplyUnlockAll(){
 saved.stageUnlock=20;
 saved.charactersUnlocked=Object.fromEntries(Object.keys(bsCharacterDefs).map(k=>[k,true]));
 saved.petsUnlocked=Object.fromEntries(BS_CAT_PET_ORDER.map(k=>[k,true]));
 if(!bsCharacterDefs[saved.selectedCharacter])saved.selectedCharacter='byte';
 if(!BS_CAT_PETS[saved.selectedPet])saved.selectedPet='lucipurr';
 saved.corbieUnlocked=true;saved.corbieEquipped=!!saved.selectedPet;
 saved.ngPlusUnlocked=true;
 saved.evoDiscovered=saved.evoDiscovered&&typeof saved.evoDiscovered==='object'?saved.evoDiscovered:{};
 for(const [weaponKey,[itemKey]] of Object.entries(evo))saved.evoDiscovered[`${weaponKey}:${itemKey}`]=1
}
function bsDevRestoreUnlockSnapshot(s){
 if(!s||typeof s!=='object')return;
 saved.stageUnlock=Math.max(1,Math.min(20,Math.floor(+s.stageUnlock||1)));
 saved.charactersUnlocked={...(s.charactersUnlocked||{byte:true})};saved.charactersUnlocked.byte=true;
 saved.selectedCharacter=bsCharacterDefs[s.selectedCharacter]&&saved.charactersUnlocked[s.selectedCharacter]?s.selectedCharacter:'byte';
 saved.petsUnlocked={...(s.petsUnlocked||{})};saved.selectedPet=BS_CAT_PETS[s.selectedPet]&&saved.petsUnlocked[s.selectedPet]?s.selectedPet:null;
 saved.corbieUnlocked=!!s.corbieUnlocked;saved.corbieEquipped=!!s.corbieEquipped&&saved.corbieUnlocked;
 saved.ngPlusUnlocked=!!s.ngPlusUnlocked;saved.ngPlusEnabled=!!s.ngPlusEnabled&&saved.ngPlusUnlocked;
 saved.evoDiscovered={...(s.evoDiscovered||{})};stage=Math.max(0,Math.min(saved.stageUnlock-1,stage||0))
}
function bsToggleDevUnlockAll(){
 if(!saved.devUnlockAllActive){
  saved.devUnlockAllSnapshot=bsDevUnlockSnapshot();saved.devUnlockAllActive=true;bsDevApplyUnlockAll();save();bossCall('DEV UNLOCK ALL · TEST CONTENT OPEN',1.2,C.cyan);beep(1180,.10,'triangle',.08)
 }else{
  bsDevRestoreUnlockSnapshot(saved.devUnlockAllSnapshot);saved.devUnlockAllActive=false;delete saved.devUnlockAllSnapshot;save();bossCall('DEV UNLOCK ALL · RESTORED',1.0,C.muted);uiBlip()
 }
}
saved.devUnlockAllActive=!!saved.devUnlockAllActive;
if(saved.devUnlockAllActive)bsDevApplyUnlockAll();

// Hide test-mode achievement grants from local/Steam progression. Existing earned achievements
// remain intact and can still sync; new unlocks simply do not fire while the switch is active.
const _bsUnlockAchievement09115=bsUnlockAchievement;
bsUnlockAchievement=(id)=>saved.devUnlockAllActive?false:_bsUnlockAchievement09115(id);

const _devRows09115=devRows;
devRows=()=>[
 {label:'DEV UNLOCK ALL',type:'action',value:()=>saved.devUnlockAllActive?'ON · RESTORE':'OFF · ENABLE',confirm(){bsToggleDevUnlockAll()}},
 ..._devRows09115()
];

window.ByteSwarmDifficultyDebug={
 profile:()=>({...bsDifficultyProfile()}),adaptive:()=>({pressure:bsAdaptive.pressure,skillTarget:bsAdaptive.skillTarget,wave:bsAdaptiveWave221(),spawnRate:bsSpawnRateMultiplier221(),dangerHold:bsAdaptive.dangerHold,min:BS_ADAPTIVE_MIN,max:BS_ADAPTIVE_MAX,evalSeconds:BS_ADAPTIVE_EVAL_SECONDS,waveSeconds:BS_ADAPTIVE_WAVE_SECONDS}),
 devUnlockAll:()=>!!saved.devUnlockAllActive
};

// ============================================================================
// MERGED FROM: src/modules/50-poop-tech-progression.js
// ============================================================================
// v0.9.116 POOP TECH PROGRESSION
// Turns the deliberately camouflaged death-poop hazard into a late-run utility chain without
// making the base trap obvious. Detection is local + intermittent, enemy-triggering is opt-in,
// and the evolved slick stays bounded so the joke never becomes an entity/perf problem.

const BS_POOP_TECH_DEFS=Object.freeze({
 stinkSensor:{name:'STINK SENSOR',gate:300,desc:'Nearby turds shimmer. Dignity remains undetected.'},
 biohazardBoots:{name:'BIOHAZARD BOOTS',gate:420,desc:'Kick turds into bug-slowing shit slicks.'},
 turdHerder:{name:'TURD HERDER / SEWER HACK',gate:540,desc:'Enemies trigger turds. Equal-opportunity filth.'},
 evolved:{name:'SEWER SOVEREIGN',gate:600,desc:'Bigger slicks linger, hurt, slow, and slide bugs.'}
});
const BS_POOP_SENSOR_RANGE=145;
const BS_POOP_SPLAT_BASE_RADIUS=36;
const BS_POOP_SPLAT_EVO_RADIUS=54;
const BS_POOP_SPLAT_BASE_LIFE=3.6;
const BS_POOP_SPLAT_EVO_LIFE=5.2;
let bsPoopTechState={stinkSensor:false,biohazardBoots:false,turdHerder:false,evolved:false};
let bsPoopSplats=[];
let bsPoopPlayerPrev={x:0,y:0};

function bsResetPoopTech(){
 bsPoopTechState={stinkSensor:false,biohazardBoots:false,turdHerder:false,evolved:false};
 bsPoopSplats=[];
 if(player)bsPoopPlayerPrev={x:player.x,y:player.y}
}
function bsPoopTechRank(){return bsPoopTechState.evolved?4:bsPoopTechState.turdHerder?3:bsPoopTechState.biohazardBoots?2:bsPoopTechState.stinkSensor?1:0}
function bsPoopTechNextKey(){return !bsPoopTechState.stinkSensor?'stinkSensor':!bsPoopTechState.biohazardBoots?'biohazardBoots':!bsPoopTechState.turdHerder?'turdHerder':null}
function bsPoopTechGateReady(key){let d=BS_POOP_TECH_DEFS[key];return !!d&&(saved?.devUnlockAllActive||time>=d.gate)}
function bsPoopTechChoice(key){let d=BS_POOP_TECH_DEFS[key];return['poopTech',key,d.name,d.desc]}
function bsPoopEvoChoice(){let d=BS_POOP_TECH_DEFS.evolved;return['poopEvolve','sewerSovereign',d.name,d.desc]}
function bsCanPoopEvolve(){return bsPoopTechState.stinkSensor&&bsPoopTechState.biohazardBoots&&bsPoopTechState.turdHerder&&!bsPoopTechState.evolved&&bsPoopTechGateReady('evolved')}
function bsPoopTechSummary(){return `${bsPoopTechState.stinkSensor?'S':'-'}${bsPoopTechState.biohazardBoots?'B':'-'}${bsPoopTechState.turdHerder?'H':'-'}${bsPoopTechState.evolved?' · EVO':''}`}
function bsPoopAchievementTrack(kind,value=1){
 if(saved?.devUnlockAllActive)return;
 if(kind==='poopTechRank')bsAchievementStatMax(kind,value);else bsAchievementStatAdd(kind,value);
 bsAchievementReconcile()
}

// ----- LEVEL / STASH PROGRESSION -----
const _upgradePool09116=upgradePool;
upgradePool=(ownedOnly=false)=>{
 const pool=_upgradePool09116(ownedOnly);
 if(!ownedOnly){let key=bsPoopTechNextKey();if(key&&bsPoopTechGateReady(key))pool.push(bsPoopTechChoice(key))}
 return pool
};
const _levelUp09116=levelUp;
levelUp=()=>{
 const r=_levelUp09116();
 // DEV UNLOCK ALL is also a QA accelerator: the next missing poop-tech step is guaranteed
 // into the first card instead of relying on RNG while the tester is trying to verify it.
 if(scene==='level'&&saved?.devUnlockAllActive){let key=bsPoopTechNextKey();if(key&&!choices.some(u=>u?.[0]==='poopTech'&&u?.[1]===key))choices[0]=bsPoopTechChoice(key)}
 return r
};
const _chestChoices09116=chestChoices;
chestChoices=()=>{
 const r=_chestChoices09116();
 if(bsCanPoopEvolve()){
  const evoChoice=bsPoopEvoChoice();choices=[evoChoice,...choices.filter(u=>u?.[0]!=='poopEvolve')].slice(0,3);selected=0
 }
 return r
};
const _applyUpgrade09116=applyUpgrade;
applyUpgrade=(u)=>{
 if(u?.[0]==='poopTech'){
  const key=u[1],fresh=Object.prototype.hasOwnProperty.call(bsPoopTechState,key)&&!bsPoopTechState[key];if(Object.prototype.hasOwnProperty.call(bsPoopTechState,key)){bsPoopTechState[key]=true;if(fresh)bsPoopAchievementTrack('poopTechRank',Math.min(3,bsPoopTechRank()));bsPushText(player.x,player.y-21,1.35,`${BS_POOP_TECH_DEFS[key].name} ONLINE`,C.cyan);beep(690+bsPoopTechRank()*90,.10,'triangle',.075)}return
 }
 if(u?.[0]==='poopEvolve'){
  const fresh=!bsPoopTechState.evolved;bsPoopTechState.evolved=true;if(fresh)bsPoopAchievementTrack('poopTechEvolutions',1);bsPushText(player.x,player.y-23,1.8,'SEWER SOVEREIGN!',C.yellow);bossCall('POOP TECH EVOLVED · THE FLOOR IS YOUR PROBLEM NOW',1.55,C.orange);beep(1240,.16,'square',.10);return
 }
 return _applyUpgrade09116(u)
};

// Integrate the special tech into the existing mechanic-card presentation with authored sprite art.
const _bsChoiceCountText09116=bsChoiceCountText;
bsChoiceCountText=(u)=>u?.[0]==='poopTech'?`${Math.min(3,bsPoopTechRank()+1)}/3 TECH`:u?.[0]==='poopEvolve'?'TECH EVO':_bsChoiceCountText09116(u);
const _bsWeaponChoiceDescription09116=bsWeaponChoiceDescription;
bsWeaponChoiceDescription=(u)=>u?.[0]==='poopTech'||u?.[0]==='poopEvolve'?String(u[3]||'Poop technology.'): _bsWeaponChoiceDescription09116(u);
const _bsMechChoiceIcon09116=bsMechChoiceIcon;
bsMechChoiceIcon=(u,cx,cy)=>{
 if(u?.[0]==='poopTech'||u?.[0]==='poopEvolve'){
  const key=u[0]==='poopEvolve'?'sewerSovereign':u[1],img=poopTechArt[key];
  bsRequire(img&&bsImageReady(img),`Poop Tech sprite unavailable: ${key}`,'render');
  x.drawImage(img,cx-14,cy-14,28,28);return
 }
 return _bsMechChoiceIcon09116(u,cx,cy)
};

// ----- TRAP TRIGGERING + SPLATS -----
const _bsConsumeDeathPoopTrap09116=bsConsumeDeathPoopTrap;
function bsPoopKickVector(){
 let dx=player.x-bsPoopPlayerPrev.x,dy=player.y-bsPoopPlayerPrev.y,d=Math.hypot(dx,dy);
 if(d<.01){dx=player.face||1;dy=0;d=1}return{x:dx/d,y:dy/d}
}
function bsSpawnPoopSplat(px,py,kx=0,ky=0){
 const evo=bsPoopTechState.evolved,r=evo?BS_POOP_SPLAT_EVO_RADIUS:BS_POOP_SPLAT_BASE_RADIUS,life=evo?BS_POOP_SPLAT_EVO_LIFE:BS_POOP_SPLAT_BASE_LIFE;
 if(bsPoopSplats.length>=6)bsPoopSplats.shift();bsPoopSplats.push({x:px+kx,y:py+ky,r,life,maxLife:life,seed:Math.random()*Math.PI*2,evolved:evo})
}
function bsPoopEnemySpeed(e){let rush=e.type==='scooterElite'&&e.rush>0?3.25:1;return Math.max(0,e.speed||0)*rush*(typeof enemySpeedMultiplier==='function'?enemySpeedMultiplier():1)}
function bsTriggerPoopByPlayer(t){
 bsPoopAchievementTrack('shitSteps',1);
 if(!bsPoopTechState.biohazardBoots){_bsConsumeDeathPoopTrap09116(t);return}
 t.dead=true;let v=bsPoopKickVector();bsSpawnPoopSplat(t.x,t.y,v.x*26,v.y*26);shake=Math.max(shake,1.25);for(let i=0;i<5;i++)bsPushParticle(t.x,t.y,rand(-34,34),rand(-26,20),.28,'#8a562f');bsPushText(player.x,player.y-16,.6,'BIOHAZARD KICK',C.cyan);beep(138,.045,'square',.04)
}
function bsTriggerPoopByEnemy(t,e){
 t.dead=true;bsSpawnPoopSplat(t.x,t.y);for(let i=0;i<4;i++)bsPushParticle(t.x,t.y,rand(-28,28),rand(-22,18),.24,'#8a562f');
 if(bsPoopEnemySpeed(e)>=30&&Math.random()<.10)bsPushText(e.x,e.y-(e.r||6)-8,.62,'OH SHIT',C.orange)
}
function bsTickPoopSplats(dt){
 for(const s of bsPoopSplats){
  s.life-=dt;if(s.life<=0)continue;let candidates=bsWeaponCandidates245(s.x,s.y,s.r+24);
  for(const e of candidates){
   if(!(e?.hp>0))continue;let dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy);if(d>s.r+(e.r||5))continue;
   if(!bsCrowdControlImmune(e))e.slow=Math.max(e.slow||0,s.evolved?.34:.22);
   if(s.evolved){
    e._bsPoopDotT=(e._bsPoopDotT||0)-dt;if(e._bsPoopDotT<=0){e._bsPoopDotT=.68;bsDotDamageTick=true;try{damage(e,e.boss?1.5:2.25,'#9fbf68',false,'poopTech')}finally{bsDotDamageTick=false}}
    if(!e.boss&&d>1){let sign=((e._bsSpawnId||1)&1)?1:-1,slide=36*dt;e.knockVX=(e.knockVX||0)+(-dy/d)*slide*sign;e.knockVY=(e.knockVY||0)+(dx/d)*slide*sign}
   }
  }
 }
 bsPoopSplats=bsPoopSplats.filter(s=>s.life>0)
}

// Replace only the death-poop collision tick from 0.9.110. The original player punishment remains
// byte-for-byte authoritative until BIOHAZARD BOOTS is actually owned.
bsTickDeathPoopTraps=(dt)=>{
 if(!bsPcgElementsEnabled193())return;
 for(const t of bsDeathPoopTraps){
  t.age+=dt;if(t.dead||t.age>=BS_DEATH_POOP_ACTIVE_SECONDS)continue;
  if(Math.hypot(player.x-t.x,player.y-t.y)<BS_DEATH_POOP_RADIUS+player.r){bsTriggerPoopByPlayer(t);continue}
  if(bsPoopTechState.turdHerder){
   const candidates=bsWeaponCandidates245(t.x,t.y,BS_DEATH_POOP_RADIUS+24);
   const hit=candidates.find(e=>e?.hp>0&&!e.boss&&Math.hypot(e.x-t.x,e.y-t.y)<BS_DEATH_POOP_RADIUS+(e.r||5));
   if(hit)bsTriggerPoopByEnemy(t,hit)
  }
 }
 bsTickPoopSplats(dt);
 bsDeathPoopTraps=bsDeathPoopTraps.filter(t=>!t.dead&&t.age<BS_DEATH_POOP_ACTIVE_SECONDS+BS_DEATH_POOP_FADE_SECONDS);
 bsPoopPlayerPrev={x:player.x,y:player.y}
};

// ----- SUBTLE DETECTION + FLOOR SLICK RENDERING -----
const _bsDrawDeathPoopTrap09116=bsDrawDeathPoopTrap;
bsDrawDeathPoopTrap=(t)=>{
 _bsDrawDeathPoopTrap09116(t);
 if(!bsPoopTechState.stinkSensor||t.dead||t.age>=BS_DEATH_POOP_ACTIVE_SECONDS)return;
 let d=Math.hypot(player.x-t.x,player.y-t.y);if(d>BS_POOP_SENSOR_RANGE)return;
 // A short, dim pulse every ~2.7s: enough to reward attention, never a permanent outline.
 let now=performance.now()*.001,phase=(now+t.seed)%2.7;if(phase>.52)return;let p=phase/.52,sx=t.x-camX,sy=t.y-camY;
 x.save();x.translate(Math.round(sx),Math.round(sy));x.globalAlpha=(1-p)*(.13+.06*(1-d/BS_POOP_SENSOR_RANGE));x.strokeStyle='#a4ad72';x.lineWidth=1;
 for(let i=0;i<2;i++){let r=9+i*5+p*7;x.beginPath();x.arc(0,-2-i*2,r,Math.PI*1.12,Math.PI*1.88);x.stroke()}
 if(p<.45){x.fillStyle='#bbc78a';x.fillRect(-7,-11,1,1);x.fillRect(6,-14,1,1)}x.restore()
};
function bsDrawPoopSplats(){
 for(const s of bsPoopSplats){
  let sx=s.x-camX,sy=s.y-camY;if(sx<-s.r-8||sx>W+s.r+8||sy<-s.r-8||sy>H+s.r+8)continue;let a=bsClamp(s.life/Math.min(1.2,s.maxLife),0,1),t=(time||0)+s.seed;
  x.save();x.translate(Math.round(sx),Math.round(sy));x.globalAlpha=.30*a;x.fillStyle=s.evolved?'#6d6031':'#72462a';x.beginPath();
  const pts=10;for(let i=0;i<pts;i++){let ang=i*Math.PI*2/pts,rr=s.r*(.68+.12*Math.sin(i*4.7+s.seed)+.06*Math.sin(t*2+i));let px=Math.cos(ang)*rr,py=Math.sin(ang)*rr;if(i===0)x.moveTo(px,py);else x.lineTo(px,py)}x.closePath();x.fill();
  x.globalAlpha=.40*a;x.fillStyle='#8a562f';for(let i=0;i<7;i++){let ang=i*2.399+s.seed,rr=s.r*(.18+(i%4)*.13);x.fillRect(Math.round(Math.cos(ang)*rr)-1,Math.round(Math.sin(ang)*rr)-1,3,2)}
  if(s.evolved){x.globalAlpha=.20*a;x.strokeStyle='#a4ad72';x.lineWidth=1.5;x.beginPath();x.arc(0,0,s.r*(.78+.03*Math.sin(t*3)),0,Math.PI*2);x.stroke()}
  x.restore()
 }
}
const _bsDrawDeathPoopTraps09116=bsDrawDeathPoopTraps;
bsDrawDeathPoopTraps=()=>{_bsDrawDeathPoopTraps09116();bsDrawPoopSplats()};

// ----- RUN / CHECKPOINT STATE -----
const _reset09116=reset;
reset=()=>{let r=_reset09116();bsResetPoopTech();return r};
const _resume09116=resume;
resume=()=>{
 let d=null;try{d=JSON.parse(localStorage.byteSwarmRun||'null')}catch(_){ }
 const r=_resume09116();if(scene==='play'){
  const q=d?.poopTech||{};bsPoopTechState.stinkSensor=!!q.stinkSensor;bsPoopTechState.biohazardBoots=!!q.biohazardBoots;bsPoopTechState.turdHerder=!!q.turdHerder;bsPoopTechState.evolved=!!q.evolved;bsPoopSplats=[];bsPoopPlayerPrev={x:player.x,y:player.y}
 }return r
};
function bsWritePoopTechCheckpoint(){
 if(!localStorage.byteSwarmRun)return;try{let d=JSON.parse(localStorage.byteSwarmRun||'{}');d.poopTech={...bsPoopTechState};localStorage.byteSwarmRun=JSON.stringify(d)}catch(_){ }
}
const _checkpoint09116=checkpoint;
checkpoint=(...args)=>{let r=_checkpoint09116(...args);if(scene==='play')bsWritePoopTechCheckpoint();return r};

// Hidden dev menu QA ladder: SENSOR -> BOOTS -> HERDER -> EVO -> RESET. Each step drops a
// test turd just ahead of the player, so the mechanic can be verified without waiting on RNG.
function bsDevCyclePoopTech(){
 if(!player)return;let rank=bsPoopTechRank();
 if(rank===0)bsPoopTechState.stinkSensor=true;
 else if(rank===1)bsPoopTechState.biohazardBoots=true;
 else if(rank===2)bsPoopTechState.turdHerder=true;
 else if(rank===3)bsPoopTechState.evolved=true;
 else bsResetPoopTech();
 let q=bsPoopTechRank();if(q>0)bsSpawnDeathPoopTrap(player.x+(player.face||1)*52,player.y+8);bsWritePoopTechCheckpoint();beep(q?820+q*75:320,.08,'triangle',.07)
}
const _devRows09116=devRows;
devRows=()=>[
 {label:'DEV POOP TECH',type:'action',value:()=>['OFF · SENSOR','SENSOR · BOOTS','BOOTS · HERDER','HERDER · EVO','EVO · RESET'][bsPoopTechRank()],confirm(){bsDevCyclePoopTech()}},
 ..._devRows09116()
];

const _drawPause09116=drawPause;
drawPause=()=>{_drawPause09116();text(`POOP TECH  ${bsPoopTechSummary()}`,W/2,146,5,bsPoopTechState.evolved?C.yellow:C.muted,'center')};

window.ByteSwarmPoopTech={
 state:()=>({...bsPoopTechState}),rank:bsPoopTechRank,splats:()=>bsPoopSplats.length,
 sensorRange:BS_POOP_SENSOR_RANGE,baseSplatRadius:BS_POOP_SPLAT_BASE_RADIUS,evolvedSplatRadius:BS_POOP_SPLAT_EVO_RADIUS,
 devCycle:bsDevCyclePoopTech
};
