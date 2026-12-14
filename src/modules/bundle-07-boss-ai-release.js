'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-07-boss-ai-release.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/68-boss-signature-attacks.js
// ============================================================================
// v0.9.164 NAMED BOSS SIGNATURE ATTACKS
// CEO and Poop Sage keep their bespoke controllers. Every later named boss gets
// its own projectile grammar instead of cycling the same six stock patterns.

// One boss-owned hazard: no accumulating particles or persistent player debuff.
const BS_SAGE_CLOUD={radius:92,warning:1.8,duration:8,damage:2,interval:1,speed:.65};
function bsSageCloudContains(c){return c&&c.phase==='active'&&c.age<BS_SAGE_CLOUD.duration&&Math.hypot(player.x-c.x,player.y-c.y)<=c.r}
function bsSageCloudSpeedMult(){
 for(const e of enemies)if(e.hp>0&&!e._bsPooled&&bsSageCloudContains(e.bsSageCloud))return BS_SAGE_CLOUD.speed;
 return 1
}
const _bsStatusSpeedSage=bsPlayerStatusSpeedMult;
bsPlayerStatusSpeedMult=()=>_bsStatusSpeedSage()*bsSageCloudSpeedMult();
const _bsPoopBossCloud=poopBoss;
poopBoss=function(e,dt){
 dt=Math.max(0,Math.min(.1,dt));
 if(e.hp<=0||e._bsPooled){e.bsSageCloud=null;return}
 if(e.intro>0)return _bsPoopBossCloud(e,dt);
 e.bsSageRecovery=Math.max(0,(e.bsSageRecovery||0)-dt);
 let c=e.bsSageCloud;
 if(c){
  c.age+=dt;
  if(c.phase==='warning'&&c.age>=BS_SAGE_CLOUD.warning){
   c.phase='active';c.age=0;c.tick=0;e.bsSageRecovery=1.6;
   bossCall('ASS-PLOSION! ...IT LINGERS.',1.8,C.orange)
  }else if(c.phase==='active'){
   if(c.age>=BS_SAGE_CLOUD.duration){e.bsSageCloud=null;e.bsSageCloudWait=6;c=null}
   else if(bsSageCloudContains(c)){
    c.tick+=dt;
    if(c.tick+1e-8>=BS_SAGE_CLOUD.interval){c.tick=0;hurt(BS_SAGE_CLOUD.damage,{type:'sageCloud'})}
   }else c.tick=0;
  }
 }else{
  e.bsSageCloudWait=(e.bsSageCloudWait??4)-dt;
  if(e.bsSageCloudWait<=0){
   c=e.bsSageCloud={x:player.x,y:player.y,r:BS_SAGE_CLOUD.radius,phase:'warning',age:0,tick:0};
   bossCall('A TERRIBLE PRESSURE BUILDS...',1.6,C.orange)
  }
 }
 // Give the warning breathing room; ordinary turds resume while the cloud lingers.
 if(c?.phase!=='warning'&&!e.bsSageRecovery)_bsPoopBossCloud(e,dt)
};
function bsDrawSageClouds(){
 for(const e of enemies){
  const c=e.bsSageCloud;if(!c||e.hp<=0||e._bsPooled)continue;
  x.save();
  if(c.phase==='warning'){
   x.globalAlpha=.12+.06*Math.sin(c.age*9);x.fillStyle='#c4db67';
   x.beginPath();x.arc(c.x,c.y,c.r,0,Math.PI*2);x.fill();
   x.globalAlpha=.8;x.strokeStyle='#e2de83';x.lineWidth=1.5;
   x.beginPath();x.arc(c.x,c.y,c.r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,c.age/BS_SAGE_CLOUD.warning));x.stroke();
  }else{
   const fade=Math.min(1,c.age/.3,(BS_SAGE_CLOUD.duration-c.age)/.8);
   x.globalAlpha=.16*Math.max(0,fade);x.fillStyle='#9dba49';
   x.beginPath();x.arc(c.x,c.y,c.r,0,Math.PI*2);x.fill();
   // Fixed-cost rolling lobes, always visible even when cosmetic FX are disabled.
   for(let i=0;i<18;i++){
    const a=i*2.39996+c.age*(i%2?.13:-.1),d=c.r*(.16+(i%4)*.14);
    const px=c.x+Math.cos(a)*d,py=c.y+Math.sin(a)*d;
    const r=c.r*(.24+.035*Math.sin(c.age*2.4+i));
    x.globalAlpha=(.10+.035*Math.sin(c.age*2+i))*Math.max(0,fade);
    x.fillStyle=i%3===0?'#756039':i%3===1?'#b2c958':'#788f39';
    x.beginPath();x.ellipse(px,py,r,r*.8,Math.sin(c.age+i)*.3,0,Math.PI*2);x.fill();
   }
   x.globalAlpha=.4*Math.max(0,fade);x.strokeStyle='#b3cb64';x.lineWidth=1;
   x.beginPath();x.arc(c.x,c.y,c.r,0,Math.PI*2);x.stroke();
  }
  x.restore()
 }
}

const BS_BOSS_SIGNATURES164=[
 'queen-web-rake','gyro-food-tornado','idol-corrupt-spiral','oracle-seeking-triad',
 'tyrant-spore-bloom','dragon-sweep-wall','lobster-twin-lasers','paladin-shield-counter',
 'necromancer-scan-cross','voidlandlord-rent-seekers','titan-spore-fibonacci','wyrm-token-spiral',
 'widow-wire-lattice','fortress-artillery-ring','pharaoh-pyramid-volley','monarch-tidal-crescent',
 'flower-plague-petals','leviathan-final-circuit'
];
const BS_BOSS_BASE_STYLES164=['web','burst','spiral','homing','bloom','wave','web','burst','spiral','homing','bloom','wave','web','burst','spiral','homing','bloom','wave'];

function bsBossShot164(e,angle,speed,options={}){
 bossShot(e,angle,speed,options.style||BS_BOSS_BASE_STYLES164[e.bossId]||e.style);
 const shot=enemyShots[enemyShots.length-1];
 shot.bsBossSignature=BS_BOSS_SIGNATURES164[e.bossId]||'unknown';
 shot.bsBossArtId=e.bossId;
 if(options.turn)shot.bsTurn=options.turn;
 if(options.homing)shot.bsHoming=options.homing;
 if(options.life)shot.life=options.life;
 if(options.radius)shot.r=options.radius;
 if(options.damage)shot.damage=options.damage;
 return shot
}
function bsBossRing164(e,count,speed,phase=0,options={}){for(let i=0;i<count;i++)bsBossShot164(e,phase+i*Math.PI*2/count,speed,options)}
function bsBossFan164(e,aim,count,spread,speed,options={}){for(let i=0;i<count;i++){let t=count===1?0:i/(count-1)-.5;bsBossShot164(e,aim+t*spread,speed,options)}}

// Bite is the telegraph. Two opposed food streams rotate with wide dodge lanes;
// recovery emits nothing. Clamped simulation steps cannot create catch-up floods.
function bsGyroBoss172(e,dt){
 const step=Math.max(0,Math.min(.1,dt)),hard=e.hp/e.max<.45;
 if(!e.bsGyroState){e.bsGyroState='bite';e.bsGyroClock=0;e.bsGyroVolley=0;e.bsGyroAngle=Math.atan2(player.y-e.y,player.x-e.x)}
 e.bsGyroClock+=step;
 if(e.bsGyroState==='bite'){
  if(e.bsGyroClock>=1.1){e.bsGyroState='spin';e.bsGyroClock=0;e.shot=0;beep(145,.12,'sawtooth',.07)}
  return
 }
 if(e.bsGyroState==='recover'){
  if(e.bsGyroClock>=1.3){e.bsGyroState='bite';e.bsGyroClock=0;e.bsGyroAngle=Math.atan2(player.y-e.y,player.x-e.x)}
  return
 }
 if(e.bsGyroClock>=2.4){e.bsGyroState='recover';e.bsGyroClock=0;return}
 e.shot-=step;if(e.shot>0)return;
 e.shot+=hard?.14:.18;
 const angle=e.bsGyroAngle+e.bsGyroVolley*.43;
 for(let side=0;side<2;side++){
  const sauce=(e.bsGyroVolley+side)&1;
  const shot=bsBossShot164(e,angle+side*Math.PI,sauce?100:128,{style:'burst',life:2.8,radius:sauce?5:4});
  shot.bsGyroVariant=sauce
 }
 e.bsGyroVolley++
}
patternBoss=(e,dt)=>{
 if(e.bossId===1)return bsGyroBoss172(e,dt);
 e.shot-=dt;if(e.shot>0)return;
 const aim=Math.atan2(player.y-e.y,player.x-e.x),hard=e.hp/e.max<.45,id=Math.max(0,Math.min(17,e.bossId|0)),phase=++e.phase;
 switch(id){
  case 0:
   bsBossFan164(e,aim,hard?7:5,.82,108,{style:'web'});bsBossShot164(e,aim-.72,88,{style:'web',turn:.56});bsBossShot164(e,aim+.72,88,{style:'web',turn:-.56});break;
  case 2:
   for(let i=0;i<(hard?6:4);i++){let side=i&1?1:-1;bsBossShot164(e,phase*.47+i*Math.PI/(hard?3:2),104+i*5,{style:'spiral',turn:side*.42})}break;
  case 3:
   bsBossFan164(e,aim,3,.72,78,{style:'homing',homing:1.45,life:4.4});bsBossShot164(e,aim,hard?168:148,{style:'homing',radius:4});break;
  case 4:
   bsBossRing164(e,hard?10:8,72,phase*.19,{style:'bloom',life:4.6,radius:hard?5:4});if(phase%2===0)bsBossFan164(e,aim,3,.48,108,{style:'bloom'});break;
  case 5:
   bsBossFan164(e,aim+(phase&1?.24:-.24),hard?9:7,1.04,142,{style:'wave',life:3});break;
  case 6: {
   const a=bsBossAnim144Source(e),height=BS_ENEMY_ANIM144_BOSS_HEIGHT[3]*BS_ENEMY_ANIM144_SCALE*BS_ENEMY_ANIM144_BOSS_SCALE;
   const face=facingScale(e,BS_ENEMY_ANIM144_BOSS_FACING[3]),jx=e.hit>0?Math.sin((time||0)*10.8)*2:0;
   for(let eye=0;eye<2;eye++){
    const p=bsLobsterEye223(e,eye,a,height,face,jx,bsLobsterEyeScratch223);
    for(let pulse=0;pulse<(hard?3:2);pulse++){
     const offset=pulse===2?(eye? .38:-.38):pulse===0?-.08:.08;
     const shot=bsBossShot164(e,p.angle+offset,pulse===2?148:hard?190:174,{style:'web',life:pulse===2?2.9:2.6,radius:3});
     shot.x=p.x;shot.y=p.y
    }
   }
   break
  }
  case 7:
   for(let i=-3;i<=3;i++)bsBossShot164(e,aim+Math.PI+i*.19,92,{style:'burst',turn:i*.045});bsBossShot164(e,aim,hard?178:154,{style:'burst',radius:hard?6:5});break;
  case 8: {
   const base=phase*.23+(phase&1?Math.PI/4:0);for(let i=0;i<4;i++)bsBossShot164(e,base+i*Math.PI/2,hard?142:122,{style:'spiral',life:3.8});
   if(hard)for(let i=0;i<4;i++)bsBossShot164(e,base+Math.PI/4+i*Math.PI/2,92,{style:'spiral',turn:i&1?.22:-.22});break
  }
  case 9:
   for(let i=0;i<(hard?6:4);i++)bsBossShot164(e,phase*.31+i*Math.PI*2/(hard?6:4),72,{style:'homing',turn:i&1?.5:-.5,homing:1.2,life:4.8});break;
  case 10: {
   const count=hard?13:9,golden=2.399963;for(let i=0;i<count;i++)bsBossShot164(e,phase*.16+i*golden,66+(i%3)*19,{style:'bloom',life:4.5});break
  }
  case 11:
   for(let i=0;i<(hard?8:6);i++)bsBossShot164(e,phase*.51+i*.34,86+i*8,{style:'wave',turn:.25});bsBossShot164(e,aim,hard?196:174,{style:'wave',radius:5});break;
  case 12:
   bsBossFan164(e,aim,hard?7:5,.76,112,{style:'web'});bsBossFan164(e,aim+Math.PI/2,hard?5:3,.5,88,{style:'web',turn:phase&1?.25:-.25});break;
  case 13:
   bsBossShot164(e,aim,70,{style:'burst',life:5.2,radius:7,damage:16});bsBossFan164(e,aim,3,.42,132,{style:'burst',radius:4});if(hard)bsBossRing164(e,6,84,phase*.22,{style:'burst'});break;
  case 14:
   for(const spread of [0,.32,.64]){if(spread===0)bsBossShot164(e,aim,152,{style:'spiral'});else{bsBossShot164(e,aim-spread,112+spread*38,{style:'spiral'});bsBossShot164(e,aim+spread,112+spread*38,{style:'spiral'})}}if(hard)bsBossShot164(e,aim+Math.PI,96,{style:'spiral',turn:.35});break;
  case 15:
   for(let i=-4;i<=4;i++){let offset=i*.16;bsBossShot164(e,aim+offset,96+Math.abs(i)*9,{style:'homing',turn:-Math.sign(i||1)*.28,life:4})}if(hard)bsBossShot164(e,aim,166,{style:'homing',homing:1});break;
  case 16: {
   const count=hard?12:10;for(let i=0;i<count;i++)bsBossShot164(e,phase*.27+i*Math.PI*2/count,72+(i%2)*35,{style:'bloom',turn:(phase&1?1:-1)*.16,life:4.6,radius:i%2?3:5});break
  }
  case 17:
   bsBossRing164(e,hard?12:8,88,phase*.33,{style:'wave',turn:phase&1?.18:-.18});bsBossFan164(e,aim,hard?5:3,.34,184,{style:'wave',life:2.5,radius:3});break;
 }
 e.shot=(hard?.58:.86)+([3,4,9,10,13,16].includes(id)?.16:0);beep(118+(id%6)*35,.07,id%3===0?'sawtooth':'triangle',.07)
};

window.ByteSwarmBossSignatures164={names:[...BS_BOSS_SIGNATURES164],baseStyles:[...BS_BOSS_BASE_STYLES164]};

// ============================================================================
// MERGED FROM: src/modules/70-ghost-material-final.js
// ============================================================================
// v0.9.167 FINAL GHOST MATERIAL
// Later authored player renderers replaced the old Ghost Mode wrapper. Apply the
// transparency at the final draw boundary and use a faint displaced silhouette,
// never placeholder orbit rings, to keep the invulnerability state readable.

const _bsDrawArtHeroGhost167=drawArtHero;
drawArtHero=()=>{
 const active=player&&player.ghostMode>0;
 if(!active)return _bsDrawArtHeroGhost167();
 const opacity=typeof bsGhostModeTargetOpacity==='function'?bsGhostModeTargetOpacity():.5;
 const perPass=typeof bsGhostModePerPassAlpha==='function'?bsGhostModePerPassAlpha(opacity):opacity;
 x.save();x.globalAlpha*=perPass;
 try{_bsDrawArtHeroGhost167()}finally{x.restore()}
 if(typeof bsEffectsEnabled==='function'&&!bsEffectsEnabled())return;
 const phase=(time||0)*5.3;
 x.save();x.globalCompositeOperation='screen';x.globalAlpha=.045;x.filter='hue-rotate(28deg) saturate(165%) brightness(135%)';x.translate(Math.sin(phase)*1.15,Math.cos(phase*.73)*.65);
 try{_bsDrawArtHeroGhost167()}finally{x.restore()}
};

window.ByteSwarmGhostMaterial167={opacity:.5,effect:'displaced-silhouette'};

// ============================================================================
// MERGED FROM: src/modules/71-release-readiness.js
// ============================================================================
// v0.9.168 RELEASE READINESS
// Exposes the run history already recorded by core, adds practical accessibility
// controls and additive keyboard remapping, and records useful run context.

const BS_BINDING_DEFAULTS_168=Object.freeze({
 up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',dash:'Space',pause:'KeyP',reroll:'KeyR',evolutions:'KeyO',fullscreen:'KeyF'
});
const BS_BINDING_LABELS_168=Object.freeze({up:'MOVE UP',down:'MOVE DOWN',left:'MOVE LEFT',right:'MOVE RIGHT',dash:'DASH',pause:'PAUSE / BACK',reroll:'REROLL',evolutions:'EVOLUTIONS',fullscreen:'FULLSCREEN'});
const BS_BINDING_KEYS_168=Object.keys(BS_BINDING_DEFAULTS_168);
const BS_BINDING_CANONICAL_168=Object.freeze({up:'w',down:'s',left:'a',right:'d',dash:' ',pause:'p',reroll:'r',evolutions:'o',fullscreen:'f'});
let bsKeybindSel168=0,bsKeybindScroll168=0,bsKeybindCapture168=null,bsRunHistoryScroll168=0,bsAccessibilitySel168=0,bsLastDamageCause168='';

function bsEnsureReleaseSave168(){
 saved.keyBindings=saved.keyBindings&&typeof saved.keyBindings==='object'?saved.keyBindings:{};
 for(const k of BS_BINDING_KEYS_168)if(typeof saved.keyBindings[k]!=='string'||!saved.keyBindings[k])saved.keyBindings[k]=BS_BINDING_DEFAULTS_168[k];
 saved.reducedFlashes=!!saved.reducedFlashes;
 saved.screenShake=Math.max(0,Math.min(10,Number.isFinite(+saved.screenShake)?Math.round(+saved.screenShake):10));
 saved.highContrastTelegraphs=!!saved.highContrastTelegraphs;
 saved.smallTextScale=[10,11,12].includes(+saved.smallTextScale)?+saved.smallTextScale:10
}
bsEnsureReleaseSave168();

function bsCodeLabel168(code){
 const names={Space:'SPACE',Escape:'ESC',Backspace:'BACKSPACE',ArrowUp:'UP ARROW',ArrowDown:'DOWN ARROW',ArrowLeft:'LEFT ARROW',ArrowRight:'RIGHT ARROW'};
 return names[code]||String(code||'').replace(/^Key/,'').replace(/^Digit/,'').replace(/([a-z])([A-Z])/g,'$1 $2').toUpperCase()
}
function bsResetBindings168(){saved.keyBindings={...BS_BINDING_DEFAULTS_168};save();uiBlip()}
function bsAssignBinding168(action,code){
 if(!action||!code)return;
 const old=saved.keyBindings[action],other=BS_BINDING_KEYS_168.find(k=>k!==action&&saved.keyBindings[k]===code);
 if(other)saved.keyBindings[other]=old;
 saved.keyBindings[action]=code;save();bsKeybindCapture168=null;uiBlip()
}

function bsReleaseCause168(src){
 if(!src)return'ENVIRONMENT';
 if(src.boss){let name=src.type==='ceo'?'CEO OVERLORD':src.type==='poopSage'?'POOP SAGE':bossDefs?.[src.bossId]?.[0];return String(name||'BOSS').toUpperCase()}
 const names={bossShot:'BOSS ATTACK',shot:'ENEMY FIRE',ram:'CEO RAM',poop:'HOSTILE FECAL MATTER',storeShot:'RETAIL VIOLENCE',knifeShot:'KNIFE DELIVERY',hail:'HAIL',trap:'STAGE HAZARD'};
 return names[src.type]||String(src.type||src.style||src.kind||'ENEMY CONTACT').replace(/([a-z])([A-Z])/g,'$1 $2').toUpperCase()
}
const _hurtRelease168=hurt;
hurt=(n,src=null)=>{if(scene==='play'&&+n>0)bsLastDamageCause168=bsReleaseCause168(src);return _hurtRelease168(n,src)};
const _startRelease168=start;
start=(...a)=>{bsLastDamageCause168='';return _startRelease168(...a)};
const _resumeRelease168=resume;
resume=(...a)=>{bsLastDamageCause168='';return _resumeRelease168(...a)};
const _buildRunSummary168=buildRunSummary;
buildRunSummary=(result)=>{let out=_buildRunSummary168(result);out.character=runCharacterKey||saved.selectedCharacter||'byte';out.pet=typeof runPetKey==='string'?runPetKey:null;out.killingBlow=result==='defeat'&&bsLastHit217?JSON.parse(JSON.stringify(bsLastHit217)):null;out.cause=out.killingBlow?`${out.killingBlow.sourceName}: ${out.killingBlow.attack}`:result==='defeat'?'UNIDENTIFIED DAMAGE':null;saved.runHistory[0]=out;save();return out};

// Accessibility is opt-in and presentation-only. Gameplay timing and hitboxes stay exact.
const _drawGameRelease168=drawGame;
drawGame=()=>{
 let oldShake=shake,oldFlash=typeof fxState==='object'?fxState.flash:0;
 shake=oldShake*(saved.screenShake/10);if(saved.reducedFlashes&&typeof fxState==='object')fxState.flash=Math.min(oldFlash,.08);
 try{return _drawGameRelease168()}finally{shake=oldShake;if(typeof fxState==='object')fxState.flash=oldFlash}
};
const _drawArtBugRelease168=drawArtBug;
drawArtBug=(e)=>{
 _drawArtBugRelease168(e);if(!saved.highContrastTelegraphs||!e||(e.hp??1)<=0||(!e.elite&&!e.boss))return;
 const r=(e.r||8)+(e.boss?10:7),phase=(time*2+(e.wiggle||0))%(Math.PI*2);x.save();x.translate(e.x,e.y);x.rotate(phase);x.strokeStyle=e.boss?'#fff36a':'#7ffcff';x.lineWidth=e.boss?2:1.5;x.setLineDash(e.boss?[5,3]:[2,3]);x.beginPath();
 if(e.boss){for(let i=0;i<4;i++){let a=-Math.PI/2+i*Math.PI/2,px=Math.cos(a)*r,py=Math.sin(a)*r;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath()}
 else{for(let i=0;i<3;i++){let a=-Math.PI/2+i*Math.PI*2/3,px=Math.cos(a)*r,py=Math.sin(a)*r;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath()}
 x.stroke();x.restore()
};
const _bsDrawHiResTextRelease168=bsDrawHiResText;
bsDrawHiResText=(t,px,py,size=8,col=C.white,align='left')=>_bsDrawHiResTextRelease168(t,px,py,(+size||8)<9?(+size||8)*(saved.smallTextScale/10):size,col,align);

const _settingsRowsRelease168=settingsRows;
settingsRows=()=>{
 const rows=_settingsRowsRelease168(),controls=Math.max(0,rows.findIndex(r=>r?.label==='CONTROLS'));
 rows.splice(controls+1,0,
  {label:'KEYBOARD BINDINGS',type:'action',value:()=>'EDIT',confirm(){scene='keybinds';bsKeybindSel168=0;bsKeybindScroll168=0;uiBlip()}},
  {label:'ACCESSIBILITY',type:'action',value:()=>'EDIT',confirm(){scene='accessibility';bsAccessibilitySel168=0;uiBlip()}},
  {label:'RUN HISTORY',type:'action',value:()=>`${(saved.runHistory||[]).length} RUNS`,confirm(){scene='runhistory';bsRunHistoryScroll168=0;uiBlip()}}
 );return rows
};

function bsDrawReleaseBackdrop168(title){bsDrawMenuPcgBackdrop(.20);rect(0,0,W,H,'rgba(2,4,12,.84)');panel(18,246);text(title,W/2,36,16,C.cyan,'center')}
function bsDrawKeybinds168(){
 bsDrawReleaseBackdrop168('KEYBOARD BINDINGS');let vis=7,max=Math.max(0,BS_BINDING_KEYS_168.length-vis);bsKeybindScroll168=clamp(bsKeybindScroll168,0,max);bsKeybindSel168=clamp(bsKeybindSel168,0,BS_BINDING_KEYS_168.length);
 for(let slot=0;slot<vis;slot++){let i=bsKeybindScroll168+slot,k=BS_BINDING_KEYS_168[i];if(!k)break;let y=54+slot*22,active=bsKeybindSel168===i;bsUiRow(55,y,370,20,active,BS_MECHGLASS.pink,BS_MECHGLASS.cyan);text(`${active?'> ':''}${BS_BINDING_LABELS_168[k]}`,68,y+10,7,active?C.yellow:C.white);text(bsKeybindCapture168===k?'PRESS A KEY · ESC CANCEL':bsCodeLabel168(saved.keyBindings[k]),412,y+10,7,bsKeybindCapture168===k?C.pink:C.cyan,'right')}
 let resetIndex=BS_BINDING_KEYS_168.length,y=54+(Math.min(vis-1,resetIndex-bsKeybindScroll168))*22;if(resetIndex>=bsKeybindScroll168&&resetIndex<bsKeybindScroll168+vis){let active=bsKeybindSel168===resetIndex;bsUiRow(55,y,370,20,active,BS_MECHGLASS.gold,BS_MECHGLASS.cyan);text(`${active?'> ':''}RESET DEFAULT KEYS`,W/2,y+10,7,active?C.yellow:C.white,'center')}
 drawBigButton(58,220,112,25,'▲ UP');drawBigButton(184,220,112,25,'← BACK');drawBigButton(310,220,112,25,'DOWN ▼');text('ENTER: REBIND · BACKSPACE: RESET KEY · R: RESET ALL',W/2,256,6,C.muted,'center')
}
function bsDrawAccessibility168(){
 bsDrawReleaseBackdrop168('ACCESSIBILITY');const rows=[['REDUCED FLASHES',saved.reducedFlashes?'ON':'OFF'],['SCREEN SHAKE',`${saved.screenShake*10}%`],['SHAPE TELEGRAPHS',saved.highContrastTelegraphs?'ON':'OFF'],['SMALL TEXT',`${saved.smallTextScale*10}%`]];
 rows.forEach((r,i)=>{let y=66+i*31,active=bsAccessibilitySel168===i;bsUiRow(62,y,356,26,active,BS_MECHGLASS.pink,BS_MECHGLASS.cyan);text(`${active?'> ':''}${r[0]}`,76,y+13,8,active?C.yellow:C.white);text(r[1],405,y+13,8,C.cyan,'right')});
 text('SHAPE TELEGRAPHS MARK ELITES WITH TRIANGLES AND BOSSES WITH DIAMONDS.',W/2,199,5.5,C.muted,'center');drawBigButton(58,220,112,25,'▲ UP');drawBigButton(184,220,112,25,'← BACK');drawBigButton(310,220,112,25,'DOWN ▼')
}
function bsCharacterName168(key){return bsCharacterDefs?.[key]?.name||String(key||'UNKNOWN').toUpperCase()}
function bsDrawRunHistory168(){
 bsDrawReleaseBackdrop168('RUN HISTORY');const rows=Array.isArray(saved.runHistory)?saved.runHistory:[],vis=6,max=Math.max(0,rows.length-vis);bsRunHistoryScroll168=clamp(bsRunHistoryScroll168,0,max);
 if(!rows.length)text('NO RUNS YET · GO BREAK SOMETHING',W/2,126,9,C.muted,'center');
 for(let slot=0;slot<vis;slot++){let r=rows[bsRunHistoryScroll168+slot];if(!r)break;let y=53+slot*27,win=r.result==='victory';bsUiRow(50,y,380,25,false,win?BS_MECHGLASS.gold:BS_MECHGLASS.pink,BS_MECHGLASS.cyan);text(`${win?'CLEAR':'FAIL'} · STAGE ${r.stage} · ${bsCharacterName168(r.character)}`,62,y+9,6.5,win?C.yellow:C.white);text(`${String(Math.floor((r.time||0)/60)).padStart(2,'0')}:${String((r.time||0)%60).padStart(2,'0')} · ${r.kills||0} KILLS${!win&&r.cause?` · ${r.cause}`:''}`,62,y+18,5.5,win?C.green:C.muted)}
 drawBigButton(58,220,112,25,'▲ UP');drawBigButton(184,220,112,25,'← BACK');drawBigButton(310,220,112,25,'DOWN ▼');text(`${rows.length?bsRunHistoryScroll168+1:0}-${Math.min(rows.length,bsRunHistoryScroll168+vis)} / ${rows.length}`,W/2,256,6,C.muted,'center')
}

function bsReleaseBackToSettings168(){scene='settings';ensureSettingsVisible();uiBlip()}
function bsAdjustAccessibility168(dir=1){
 if(bsAccessibilitySel168===0)saved.reducedFlashes=!saved.reducedFlashes;
 else if(bsAccessibilitySel168===1)saved.screenShake=clamp(saved.screenShake+dir,0,10);
 else if(bsAccessibilitySel168===2)saved.highContrastTelegraphs=!saved.highContrastTelegraphs;
 else if(bsAccessibilitySel168===3)saved.smallTextScale=clamp(saved.smallTextScale+dir,10,12);
 save();uiBlip()
}
const _drawRelease168=draw;
draw=()=>{if(scene==='keybinds')bsDrawKeybinds168();else if(scene==='accessibility')bsDrawAccessibility168();else if(scene==='runhistory')bsDrawRunHistory168();else _drawRelease168()};

try{BS_SCROLLABLE_SAFE_SCENES.add('keybinds');BS_SCROLLABLE_SAFE_SCENES.add('accessibility');BS_SCROLLABLE_SAFE_SCENES.add('runhistory')}catch(_){}

if(window.ByteSwarmRuntime){const oldInspect=window.ByteSwarmRuntime.inspect;window.ByteSwarmRuntime.inspect=()=>{let v=oldInspect?oldInspect():{};return{...v,releaseReadiness:{byteRunnerOpeningAssist:runCharacterKey==='byte'&&level<3,keyBindings:{...saved.keyBindings},accessibility:{reducedFlashes:saved.reducedFlashes,screenShake:saved.screenShake,highContrastTelegraphs:saved.highContrastTelegraphs,smallTextScale:saved.smallTextScale},runHistoryCount:(saved.runHistory||[]).length}}}}

// ============================================================================
// MERGED FROM: src/modules/72-boss-projectile-art.js
// ============================================================================
// v0.9.171: boss-owned art, independent of optional cosmetic effects.
// Stages 1/2 retain the user's RAMpocalypse and Poop Sage projectiles.
const BS_BOSS_PROJECTILE_FILES171=[
 "assets/boss-projectiles/03-spider-queen.png",
 "assets/boss-projectiles/04-gyro-meat-sauce.png",
 "assets/boss-projectiles/05-glitch-idol.png",
 "assets/boss-projectiles/06-void-oracle.png",
 "assets/boss-projectiles/07-mushroom-tyrant.png",
 "assets/boss-projectiles/08-arcade-dragon.png",
 "assets/boss-projectiles/09-laser-lobster.png",
 "assets/boss-projectiles/10-dumpster-paladin.png",
 "assets/boss-projectiles/11-crt-necromancer.png",
 "assets/boss-projectiles/12-voidlandlord.png",
 "assets/boss-projectiles/13-spore-titan.png",
 "assets/boss-projectiles/14-coin-op-wyrm.png",
 "assets/boss-projectiles/15-wire-widow.png",
 "assets/boss-projectiles/16-trash-fortress.png",
 "assets/boss-projectiles/17-hologram-pharaoh.png",
 "assets/boss-projectiles/18-abyss-monarch.png",
 "assets/boss-projectiles/19-plague-flower.png",
 "assets/boss-projectiles/20-arcade-leviathan.png"
];
const bsBossProjectileImages171=BS_BOSS_PROJECTILE_FILES171.map(()=>new Image());
const bsStageGameplayEntriesBefore171=bsStageGameplayAssetEntries;
bsStageGameplayAssetEntries=function(si){
 const entries=bsStageGameplayEntriesBefore171(si),id=bsStageIndex(si)-2;
 if(id>=0&&id<bsBossProjectileImages171.length)entries.push(bsEntry(bsBossProjectileImages171[id],BS_BOSS_PROJECTILE_FILES171[id]));
 return entries
};
function bsDrawBossProjectile171(s){
 const id=s.bsBossArtId,img=bsBossProjectileImages171[id];
 bsRequire(bsImageReady(img),'Boss projectile sheet not ready: '+id,'boss-projectile-art');
 const frame=id===1?((s.bsGyroVariant===1?2:0)+(((time*9)|0)&1)):(((time*9)|0)&3),spinning=id===0||(id===1&&s.bsGyroVariant!==1)||id===7||id===11||id===12;
 const angle=spinning?s.spin:Math.atan2(s.vy,s.vx)+(id===2?Math.PI/2:0);
 // Padding is baked into the 64px cells. Keep damage radius unchanged.
 const size=18+s.r*1.2;
 x.save();x.translate(s.x,s.y);x.rotate(angle);
 x.drawImage(img,(frame&1)*64,(frame>>1)*64,64,64,-size/2,-size/2,size,size);
 x.restore()
}
window.ByteSwarmBossProjectileArt171={files:BS_BOSS_PROJECTILE_FILES171.slice(),frames:4,cellSize:64};

// ============================================================================
// MERGED FROM: src/modules/73-dev-boss-test-arena.js
// ============================================================================
// One-off LOCAL QA feature. Set this flag false to remove entry points again.
// Loopback-only: the same files on the public site never expose this arena.
const BS_DEV_BOSS_TEST_ENABLED=true;
function bsBossTestAllowed(){return BS_DEV_BOSS_TEST_ENABLED&&['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname)}
let bsBossTestSession=null,bsBossTestStage=0,bsBossTestNotice='LOCAL ONLY';
function bsBossTestName(si=bsBossTestStage){return si===0?'CEO OVERLORD / RAMPOCALYPSE':si===1?'POOP SAGE':bossDefs[si-2][0]}

// Keep original references, including a paused run's live objects. Do not call
// reset/start/resume: their wrappers own progression and checkpoint side effects.
function bsBossTestSlots(){return[
 [()=>saved,v=>saved=v],[()=>player,v=>player=v],[()=>enemies,v=>enemies=v],
 [()=>enemyShots,v=>enemyShots=v],[()=>bullets,v=>bullets=v],[()=>gems,v=>gems=v],
 [()=>particles,v=>particles=v],[()=>texts,v=>texts=v],[()=>rings,v=>rings=v],[()=>loot,v=>loot=v],
 [()=>interactables,v=>interactables=v],[()=>specialDrops,v=>specialDrops=v],
 [()=>playerGhosts,v=>playerGhosts=v],[()=>bsExplosionFx,v=>bsExplosionFx=v],[()=>fxState,v=>fxState=v],
 [()=>stage,v=>stage=v],[()=>time,v=>time=v],[()=>scene,v=>scene=v],
 [()=>camX,v=>camX=v],[()=>camY,v=>camY=v],[()=>banner,v=>banner=v],[()=>shake,v=>shake=v],
 [()=>bossCallout,v=>bossCallout=v],[()=>bsBossLockFlash,v=>bsBossLockFlash=v],
 [()=>bsCyberAnnouncement,v=>bsCyberAnnouncement=v],[()=>bsCyberAnnouncementSerial,v=>bsCyberAnnouncementSerial=v],
 [()=>runCharacterKey,v=>runCharacterKey=v],[()=>runPetKey,v=>runPetKey=v],
 [()=>bsPlayerStatuses,v=>bsPlayerStatuses=v],[()=>bsSystemGlitchFreeze,v=>bsSystemGlitchFreeze=v],
 [()=>bsSystemGlitchFx,v=>bsSystemGlitchFx=v],[()=>bsStatusSourceSeq,v=>bsStatusSourceSeq=v],
 [()=>bsDashCamera128,v=>bsDashCamera128=v],[()=>bsPlayerTrailSpawnClock,v=>bsPlayerTrailSpawnClock=v],
 [()=>bsOmegaMovePhase,v=>bsOmegaMovePhase=v],[()=>bsOmegaFrameClock,v=>bsOmegaFrameClock=v],
 [()=>bsOmegaIdleSettled,v=>bsOmegaIdleSettled=v],[()=>bsOmegaAnimKey,v=>bsOmegaAnimKey=v],
 [()=>bsIdle144Frame,v=>bsIdle144Frame=v],[()=>bsIdle144Clock,v=>bsIdle144Clock=v],[()=>bsIdle144Wait,v=>bsIdle144Wait=v],
 [()=>bsAssetLoadBusy,v=>bsAssetLoadBusy=v],[()=>bsBossWasActive,v=>bsBossWasActive=v],
 [()=>bsBossMusicPick,v=>bsBossMusicPick=v]
]}

function bsBossTestReleaseActors(){
 for(const [kind,list] of [['enemy',enemies],['enemyShot',enemyShots],['ghost',playerGhosts],['particle',particles],['text',texts]]){
  for(const object of list)bsPoolRelease(kind,object);list.length=0
 }
}
function bsBossTestExit(){
 const s=bsBossTestSession;if(!s)return false;
 s.sequence++;bsBossTestReleaseActors();s.controls?.remove();bsHideStreamOverlay();
 for(const slot of s.slots)slot[1](slot[2]);
 bsBossTestSession=null;bsBossTestClearInput();bsBossTestNotice='LOCAL ONLY';
 // A fresh launcher has no player behind its title screen. Its exit must not
 // draw the pause-family menu against an undefined player.
 scene=s.returnScene;if(scene==='devsettings')ensureDevVisible();showCursor();return true
}
function bsBossTestControls(){
 const s=bsBossTestSession;if(!s)return;
 s.controls?.remove();const root=document.createElement('div');root.id='bs-boss-test-controls';
 Object.assign(root.style,{position:'fixed',left:'50%',top:'8px',transform:'translateX(-50%)',display:'flex',gap:'6px',flexWrap:'wrap',justifyContent:'center',width:'min(96vw,850px)',zIndex:'100002'});
 const actions=[['PREVIOUS BOSS',()=>bsBossTestStart((bsBossTestStage+19)%20)],['NEXT BOSS',()=>bsBossTestStart((bsBossTestStage+1)%20)],
  [s.lowHp?'HP 25% → FULL':'HP FULL → 25%',()=>{s.lowHp=!s.lowHp;bsBossTestReset();bsBossTestControls()}],
  ['RESET',()=>bsBossTestReset()],['EXIT TEST',()=>bsBossTestExit()]];
 for(const [label,fn] of actions){const b=document.createElement('button');b.type='button';b.className='bs-mech-button';b.textContent=label;
  Object.assign(b.style,{padding:'8px 10px',fontSize:'11px',minHeight:'36px'});
  bsBindDeveloperButton199(b,fn);root.appendChild(b)
 }
 document.body.appendChild(root);s.controls=root
}
function bsBossTestReset(){
 const s=bsBossTestSession;if(!s||s.loading)return false;
 bsBossTestReleaseActors();scene='play';player.x=0;player.y=0;player.hp=player.max;player.dashCooldown=0;
 camX=-W/2;camY=-H*.6;time=900;boss();
 const e=enemies[0];e.x=110;e.y=15;e.face=-1;e.hp=e.max*(s.lowHp?.25:1);
 banner=0;bossCallout=null;bsBossLockFlash=null;bsCyberAnnouncement=null;s.elapsed=0;s.contacts=0;
 bsBossTestClearInput();return true
}
async function bsBossTestStart(si=bsBossTestStage){
 if(!bsBossTestAllowed())return false;
 si=Math.max(0,Math.min(19,Math.floor(+si||0)));
 if(!bsBossTestSession){
  // A pending cloud operation must finish before its real local snapshot is
  // detached. Automatic and manual cloud entry points are guarded below.
  if(bsCloudBusy||bsAssetLoadBusy||bsCloudOverlay){bsBossTestNotice='CLOSE CLOUD / WAIT FOR SYNC';return false}
  const slots=bsBossTestSlots().map(slot=>[...slot,slot[0]()]),payload=makeSavePayload();
  bsBossTestSession={slots,payload,returnScene:player?'devsettings':'title',sequence:0,loading:true,lowHp:false,elapsed:0,contacts:0,controls:null};
  saved=JSON.parse(JSON.stringify(saved));
  player={x:0,y:0,r:7,hp:100,max:100,speed:72,inv:0,hit:0,armor:0,face:1,move:0,dashCooldown:0,dashCooldownReduction:0,dashLastX:1,dashLastY:0,ghostMode:0};
  enemies=[];enemyShots=[];bullets=[];gems=[];particles=[];texts=[];rings=[];loot=[];
  interactables=[];specialDrops=[];playerGhosts=[];bsExplosionFx=[];fxState={shock:0,heat:0,flash:0,warp:0};
  runCharacterKey=bsIdle144Key(saved.selectedCharacter||'byte');runPetKey=null;
  bsPlayerStatuses=Object.create(null);bsSystemGlitchFreeze=0;bsSystemGlitchFx=0;bsDashCamera128=null;
  bsIdle144Reset();bsOmegaFrameClock=0;bsOmegaIdleSettled=true;bsOmegaAnimKey=runCharacterKey;
  bsOmegaMovePhase=BS_OMEGA130_IDLE_FRAME[runCharacterKey];bsPlayerTrailSpawnClock=0;
 }
 const s=bsBossTestSession,sequence=++s.sequence;bsBossTestStage=si;s.loading=true;bsAssetLoadBusy=true;
 scene='play';stage=si;camX=-W/2;camY=-H*.6;bsBossTestControls();bsBossTestClearInput();
 try{
  await ByteSwarmAssetStreaming.ensureGameplayAssets(si);
  if(bsBossTestSession!==s||sequence!==s.sequence)return false;
  s.loading=false;bsAssetLoadBusy=false;bsBossTestReset();return true
 }catch(err){
  if(bsBossTestSession===s&&sequence===s.sequence){bsBossTestExit();bsBossTestNotice='ASSET LOAD FAILED'}
  return false
 }
}

function bsBossTestVector(){
 const movement=bsMovementVector199();let dx=movement.x,dy=movement.y;
 
 const q=Math.hypot(dx,dy);return q>.08?{x:dx/q,y:dy/q}:{x:0,y:0}
}
function bsBossTestDash(){
 const s=bsBossTestSession;if(!s||s.loading||player.dashCooldown>0)return false;
 const move=bsBossTestVector(),mouse=bsMouseFacingVector(),dir=Math.hypot(move.x,move.y)>.08?move:Math.hypot(mouse.x,mouse.y)>.08?mouse:{x:player.dashLastX,y:player.dashLastY};
 player.x+=dir.x*70;player.y+=dir.y*70;player.dashLastX=dir.x;player.dashLastY=dir.y;player.dashCooldown=10;return true
}
function bsBossTestTick(dt){
 const s=bsBossTestSession;if(!s||s.loading||scene!=='play')return;
 dt=Math.max(0,Math.min(.04,dt));s.elapsed+=dt;time+=dt;
 const move=bsBossTestVector(),sm=bsSageCloudSpeedMult();player.move=!!(move.x||move.y);player.x+=move.x*player.speed*sm*dt;player.y+=move.y*player.speed*sm*dt;
 if(move.x)player.face=move.x<0?-1:1;if(player.move){player.dashLastX=move.x;player.dashLastY=move.y}

 player.hp=player.max;player.dashCooldown=Math.max(0,player.dashCooldown-dt);camX=player.x-W/2;camY=player.y-H*.6;
 bsUpdateEnemyMovement(dt);bsUpdateEnemyProjectiles(dt);bossEnemyThrowTick(dt);
 for(const e of enemies){e.bsAnim131Phase=((e.bsAnim131Phase||0)+dt*6.5)%6;e.bsAnim144Phase=((e.bsAnim144Phase||0)+dt*6.5)%6}
 if(player.move){bsIdle144Reset();bsOmegaIdleSettled=false;bsOmegaFrameClock+=dt*10;while(bsOmegaFrameClock>=1){bsOmegaFrameClock--;bsOmegaMovePhase=(bsOmegaMovePhase+1)%6}}
 else{bsOmegaIdleSettled=true;bsOmegaMovePhase=BS_OMEGA130_IDLE_FRAME[runCharacterKey];if(bsIdle144Wait>0)bsIdle144Wait=Math.max(0,bsIdle144Wait-dt);else{bsIdle144Clock+=dt*10;while(bsIdle144Clock>=1){bsIdle144Clock--;bsIdle144Frame=(bsIdle144Frame+1)%12;if(bsIdle144Frame===0)bsIdle144Wait=1.8}}}
 if(bossCallout){bossCallout.t-=dt;if(bossCallout.t<=0)bossCallout=null}
}
function bsBossTestDraw(){
 const s=bsBossTestSession;rect(0,0,W,H,C.night);
 if(s.controls){const bounds=c.getBoundingClientRect();s.controls.style.top=`${Math.max(8,bounds.top+6)}px`;s.controls.style.width=`${Math.min(850,bounds.width*.96)}px`}
 if(s.loading){text(`LOADING BOSS ${bsBossTestStage+1} / 20`,W/2,H/2,14,C.cyan,'center');return}
 const img=stageTileAtlases[Math.floor(stage/6)];
 x.save();x.globalAlpha=.25;drawTiledStageFloor(img,stage%6,160);x.restore();
 x.save();x.translate(-camX,-camY);bsDrawSageClouds();
 for(const e of enemies){drawShadowFromBounds(enemyVisualBounds(e),.35);drawArtBug(e)}
 drawShadowFromBounds(playerVisualBounds(),.35);drawArtHero();bsDrawEnemyProjectiles();x.restore();
 bsUiGlassBox(12,31,W-24,31,{accent:C.cyan,secondary:C.pink,fill:'rgba(5,11,25,.88)'});
 text(`LOCAL BOSS TEST ${String(stage+1).padStart(2,'0')} / 20`,W/2,41,7,C.cyan,'center');
 text(bsBossTestName(stage),W/2,53,8,C.yellow,'center');
 text(scene==='play'?'IMMORTAL · NO PLAYER FIRE · NO SAVES OR REWARDS':'PAUSED · RESET TO RESUME OR EXIT TEST',12,H-24,5.5,C.green);
 text('SPACE DASH · R RESET · N HP PHASE · P / ESC EXIT',12,H-12,5.5,C.white);
 bsDrawPauseHud145();
 if(bossCallout)text(bossCallout.s,W/2,75,8,bossCallout.col||C.yellow,'center')
}

const _bsDevRowsBossTest=devRows;
devRows=()=>{
 const rows=_bsDevRowsBossTest();if(!bsBossTestAllowed())return rows;
 return[{label:'BOSS TEST STAGE',type:'range',bsBossTest:true,value:()=>`${bsBossTestStage+1} / 20`,confirm(){bsBossTestStage=(bsBossTestStage+1)%20}},
  {label:'START BOSS TEST',type:'action',value:()=>bsBossTestNotice,confirm(){void bsBossTestStart() }},...rows]
};
const _bsDevValueBossTest=devDisplayValue;devDisplayValue=row=>row.bsBossTest?row.value():_bsDevValueBossTest(row);
const _bsDevAdjustBossTest=applyDevRowAdjust;applyDevRowAdjust=(row,dir)=>{if(row.bsBossTest){bsBossTestStage=(bsBossTestStage+(dir<0?19:1))%20;uiBlip();return}return _bsDevAdjustBossTest(row,dir)};
const _bsUpdateBossTest=update;update=dt=>bsBossTestSession?bsBossTestTick(dt):_bsUpdateBossTest(dt);
const _bsDrawBossTest=draw;draw=()=>bsBossTestSession?bsBossTestDraw():_bsDrawBossTest();
// The dedicated launcher skips the studio overlay, so its text must not inherit
// that overlay's initial hidden-text interval.
const _bsIntroTextBossTest=bsStudioIntroTextOpacity;bsStudioIntroTextOpacity=()=>bsBossTestSession?1:_bsIntroTextBossTest();

const _bsDashBossTest=bsTryDash128;bsTryDash128=()=>bsBossTestSession?bsBossTestDash():_bsDashBossTest();

// These guards deliberately sit outside all earlier save/reward wrappers.
const _bsHurtBossTest=hurt;hurt=(...args)=>{if(bsBossTestSession){bsBossTestSession.contacts++;return}return _bsHurtBossTest(...args)};
const _bsDamageBossTest=damage;damage=(...args)=>bsBossTestSession?undefined:_bsDamageBossTest(...args);
const _bsSaveBossTest=save;save=(...args)=>bsBossTestSession?undefined:_bsSaveBossTest(...args);
const _bsCheckpointBossTest=checkpoint;checkpoint=(...args)=>bsBossTestSession?undefined:_bsCheckpointBossTest(...args);
const _bsPayloadBossTest=makeSavePayload;makeSavePayload=(...args)=>bsBossTestSession?JSON.parse(JSON.stringify(bsBossTestSession.payload)):_bsPayloadBossTest(...args);
const _bsImportBossTest=applyImportedSave;applyImportedSave=(...args)=>bsBossTestSession?false:_bsImportBossTest(...args);
const _bsSummaryBossTest=buildRunSummary;buildRunSummary=(...args)=>bsBossTestSession?null:_bsSummaryBossTest(...args);
const _bsCloudActiveBossTest=bsCloudGameplayActive;bsCloudGameplayActive=()=>!!bsBossTestSession||_bsCloudActiveBossTest();
const _bsCloudSyncBossTest=bsCloudSyncNow;bsCloudSyncNow=(...args)=>bsBossTestSession?Promise.resolve(false):_bsCloudSyncBossTest(...args);
const _bsCloudApplyBossTest=bsCloudApplyRemote;bsCloudApplyRemote=(...args)=>bsBossTestSession?Promise.resolve(false):_bsCloudApplyBossTest(...args);

window.ByteSwarmBossTest={enabled:bsBossTestAllowed(),start:bsBossTestStart,exit:bsBossTestExit,reset:bsBossTestReset,
 inspect:()=>({enabled:bsBossTestAllowed(),active:!!bsBossTestSession,loading:!!bsBossTestSession?.loading,stage:bsBossTestStage+1,name:bsBossTestName(),lowHp:!!bsBossTestSession?.lowHp,elapsed:bsBossTestSession?.elapsed||0,contacts:bsBossTestSession?.contacts||0})};
// Dedicated local launcher: ?boss-test=1 through ?boss-test=20. Boot still owns
// the asset gate and first frame; the launcher never changes saved Dev settings.
const bsBossTestLaunchParam=new URLSearchParams(location.search).get('boss-test');
if(bsBossTestAllowed()&&bsBossTestLaunchParam!==null){
 const requested=Math.max(1,Math.min(20,Math.floor(+bsBossTestLaunchParam||1)))-1,deadline=performance.now()+60000;
 const launch=()=>{if(window.ByteSwarmBoot?.started&&!bsAssetLoadBusy&&bsOmegaPlayerArtReady){void bsBossTestStart(requested)}else if(performance.now()<deadline)setTimeout(launch,100)};
 setTimeout(launch,100)
}

// ============================================================================
// MERGED FROM: src/modules/74-enemy-ai-worker.js
// ============================================================================
// One transferable buffer/in-flight job, 16 Hz planning, frame-rate integration.
// No waiting for workers. Main thread owns live positions, status and combat.
const bsEnemyAi178={worker:null,status:'idle',epoch:0,serial:0,pending:null,buffer:null,nextAt:0,lastClock:-1,lastStage:-1,jobs:0,completed:0,discarded:0,hits:0,fallbacks:0,packMs:0,applyMs:0,computeMs:0,roundTripMs:0,lastRoundTripMs:null,lastCount:0,cores:Math.max(1,Number(navigator.hardwareConcurrency)||2)};
// Observe worker dispatch only: no polling timers, extra jobs, affinity guesses,
// or changes to the existing 16 Hz / 150 ms validity / 2 s timeout policy.
const bsEnemyThread180={createdAt:null,phase:'not-created',bootReceiptMs:null,readyReceiptMs:null,importMs:null,firstJobReceiptMs:null,lastFailure:null,events:[],dispatchSamples:0,dispatchTotalMs:0,dispatchMaxMs:0,replyTotalMs:0,replyMaxMs:0,lastDispatchMs:null,lastReplyMs:null,clockRejected:0,postTotalMs:0,postMaxMs:0,lastTransferDetached:null,workerResources:[],pageResources:[],discardReasons:{},serviceWorker:{}};
function bsThreadAbsolute180(now=performance.now()){return Number.isFinite(performance.timeOrigin)?performance.timeOrigin+now:null}
function bsThreadEvent180(type,details={}){
 const d=bsEnemyThread180,event={type,atMs:Math.round(performance.now()),scene,visibility:document.visibilityState|| (document.hidden?'hidden':'visible'),...details};
 d.events.push(event);if(d.events.length>20)d.events.shift();
 globalThis.ByteSwarmRuntime?.diagnostics?.sample?.('enemy-worker:lifecycle',event);
}
function bsThreadResources180(){
 try{return (performance.getEntriesByType?.('resource')||[]).filter(e=>/\/enemy-ai-(worker|kernel)\.js(?:\?|$)/.test(e.name)).slice(-4).map(e=>({file:e.name.split('/').pop().split('?')[0],startMs:e.startTime,durationMs:e.duration,responseStartMs:e.responseStart,responseEndMs:e.responseEnd,transferBytes:e.transferSize,workerStartMs:e.workerStart||0,responseStatus:e.responseStatus??null}))}catch(_){return []}
}
function bsThreadServiceWorker180(){
 const sw=navigator.serviceWorker;
 bsEnemyThread180.serviceWorker={available:!!sw,controlled:!!sw?.controller,state:sw?.controller?.state||null};
 try{sw?.getRegistration?.().then(r=>{Object.assign(bsEnemyThread180.serviceWorker,{active:r?.active?.state||null,waiting:r?.waiting?.state||null,installing:r?.installing?.state||null})}).catch(()=>{})}catch(_){}
}
function bsThreadResult180(m,job,start){
 const d=bsEnemyThread180,end=bsThreadAbsolute180(start),sent=job.sentAbsolute;
 if(![end,sent,m.receivedAbsolute,m.finishedAbsolute].every(Number.isFinite))return;
 const dispatch=m.receivedAbsolute-sent,reply=end-m.finishedAbsolute,elapsed=start-job.sent;
 // Reject incompatible/shifted clocks rather than inventing negative queue latency.
 if(dispatch < -2 || reply < -2 || dispatch+reply>elapsed+5){d.clockRejected++;return}
 d.dispatchSamples++;d.lastDispatchMs=Math.max(0,dispatch);d.lastReplyMs=Math.max(0,reply);d.dispatchTotalMs+=d.lastDispatchMs;d.replyTotalMs+=d.lastReplyMs;d.dispatchMaxMs=Math.max(d.dispatchMaxMs,d.lastDispatchMs);d.replyMaxMs=Math.max(d.replyMaxMs,d.lastReplyMs);
}
function bsThreadSnapshot180(){
 const d=bsEnemyThread180;
 return {...d,events:d.events.slice(),discardReasons:{...d.discardReasons},pendingAgeMs:bsEnemyAi178.pending?Math.round(performance.now()-bsEnemyAi178.pending.sent):null,dispatchMeanMs:d.dispatchSamples?d.dispatchTotalMs/d.dispatchSamples:null,replyMeanMs:d.dispatchSamples?d.replyTotalMs/d.dispatchSamples:null,online:navigator.onLine??null,secureContext:globalThis.isSecureContext??null,note:'Dispatch/reply include message transport and event-loop scheduling, not OS core assignment or CPU priority. Startup receipts include main-thread delivery delay; missing resource timings do not prove no fetch.'}
}
function bsEnemyAiEligible178(e){return e&&e.hp>0&&!e.boss&&!e.elite&&!e.rareBurstVariant&&!e.bsSweep144&&!(e.confused>0)&&!(e.thrownT>0)&&!(e.grabT>0)&&(e.type==='bug'||e.type==='skitter'||e.type==='tank')}
function bsEnemyAiReset178(){const s=bsEnemyAi178;s.epoch++;s.nextAt=0;for(const e of enemies||[])delete e._bsAi178}
function bsEnemyAiStop178(reason){const s=bsEnemyAi178,d=bsEnemyThread180;d.pageResources=bsThreadResources180();d.lastFailure={reason,phase:d.phase,pendingId:s.pending?.id??null,pendingAgeMs:s.pending?Math.round(performance.now()-s.pending.sent):null};bsThreadEvent180('stop',d.lastFailure);s.worker?.terminate();s.worker=null;s.pending=null;s.buffer=null;s.status=reason;s.epoch++}
function bsEnemyAiTick178(){
 const s=bsEnemyAi178,now=performance.now();
 s.now=now;
 if(s.lastStage!==stage||time<s.lastClock){bsEnemyAiReset178();s.lastStage=stage} s.lastClock=time;
 if(scene!=='play'||document.hidden)return;
 if(s.pending){if(now-s.pending.sent>2000)bsEnemyAiStop178('timeout-fallback');return}
 if(now<s.nextAt||enemies.length<32||/fallback$/.test(s.status))return;
 if(!s.worker){
  if(typeof Worker==='undefined'||s.cores<2){s.status='unsupported-fallback';return}
  try{
   Object.assign(bsEnemyThread180,{createdAt:now,phase:'constructor',bootReceiptMs:null,readyReceiptMs:null,firstJobReceiptMs:null,importMs:null,workerResources:[]});bsThreadServiceWorker180();bsThreadEvent180('create');
   s.worker=new Worker('src/workers/enemy-ai-worker.js?v=0.9.180');s.status='running';bsEnemyThread180.phase='awaiting-startup-receipt';
   s.worker.onerror=e=>{bsThreadEvent180('worker-error',{message:String(e?.message||'no error detail').slice(0,240),line:e?.lineno??null,column:e?.colno??null});bsEnemyAiStop178('error-fallback')};s.worker.onmessageerror=()=>{bsThreadEvent180('deserialize-error');bsEnemyAiStop178('message-fallback')};
   s.worker.onmessage=({data:m})=>{
    const start=performance.now(),job=s.pending,d=bsEnemyThread180;
    if(m?.type==='enemy-thread-phase'){
     d.phase=m.phase;
     if(m.phase==='script-started')d.bootReceiptMs=start-d.createdAt;
     if(m.phase==='ready'){d.readyReceiptMs=start-d.createdAt;d.importMs=m.importMs;d.workerResources=m.resources||[];d.pageResources=bsThreadResources180()}
     if(m.phase==='first-job-received')d.firstJobReceiptMs=job?start-job.sent:null;
     bsThreadEvent180(m.phase,{jobId:m.id??null,importMs:m.importMs??null,message:m.message||null});return;
    }
    if(!job||m?.id!==job.id)return;
    d.phase='results-received';
    bsThreadResult180(m,job,start);
    s.pending=null;s.buffer=m.buffer;s.lastRoundTripMs=start-job.sent;s.roundTripMs+=s.lastRoundTripMs;s.computeMs+=m.computeMs||0;
    if(m.epoch!==s.epoch||scene!=='play'||document.hidden||start-job.sent>150){s.discarded++;const reason=m.epoch!==s.epoch?'epoch':document.hidden?'hidden':scene!=='play'?'scene':'late';d.discardReasons[reason]=(d.discardReasons[reason]||0)+1;return}
    const out=new Float64Array(m.buffer);
    if(m.count!==job.refs.length||out.length<m.count*10){bsEnemyAiStop178('invalid-fallback');return}
    for(let i=0;i<job.refs.length;i++){
     const [e,token]=job.refs[i],o=i*10;if(e._bsSpawnId!==token||e._bsPooled||!bsEnemyAiEligible178(e))continue;
     e._bsAi178={epoch:s.epoch,at:job.sent,px:job.px,py:job.py,nx:out[o],ny:out[o+1],d:out[o+2],extraX:out[o+3],extraY:out[o+4],rx:out[o+5],ry:out[o+6],side:job.sides[i],rangedSide:job.rangedSides[i]};
    }
    s.completed++;s.applyMs+=performance.now()-start;
   };
  }catch(e){bsThreadEvent180('creation-error',{message:String(e?.message||e).slice(0,240)});bsEnemyAiStop178('creation-fallback');return}
 }
 const start=performance.now(),refs=[],sides=[],rangedSides=[];
 for(const e of enemies)if(bsEnemyAiEligible178(e)){refs.push([e,e._bsSpawnId]);sides.push(e._trackSide??(Math.sin((e.wiggle||0)*7)>0?1:-1));rangedSides.push(e._rangedSide||1)}
 if(!refs.length)return;
 const size=refs.length*10*8,buffer=s.buffer?.byteLength>=size?s.buffer:new ArrayBuffer(size),data=new Float64Array(buffer);
 for(let i=0;i<refs.length;i++){const e=refs[i][0],o=i*10;data[o]=e.x;data[o+1]=e.y;data[o+2]=e.type==='bug'?0:e.type==='skitter'?1:2;data[o+3]=e.wiggle||0;data[o+4]=sides[i];data[o+5]=rangedSides[i]}
 const job={id:++s.serial,epoch:s.epoch,sent:now,sentAbsolute:bsThreadAbsolute180(),px:player.x,py:player.y,refs,sides,rangedSides};s.pending=job;s.buffer=null;s.nextAt=now+62.5;s.lastCount=refs.length;
 try{const postStart=performance.now();s.worker.postMessage({id:job.id,epoch:job.epoch,count:refs.length,buffer,px:player.x,py:player.y,pvx:bsEnemyAiPlayerVelocity178.x,pvy:bsEnemyAiPlayerVelocity178.y,clock:time},[buffer]);const postMs=performance.now()-postStart;bsEnemyThread180.postTotalMs+=postMs;bsEnemyThread180.postMaxMs=Math.max(bsEnemyThread180.postMaxMs,postMs);bsEnemyThread180.lastTransferDetached=buffer.byteLength===0;s.jobs++;if(s.jobs===1)bsThreadEvent180('first-job-posted',{jobId:job.id,count:refs.length,bytes:size})}catch(e){bsThreadEvent180('transfer-error',{message:String(e?.message||e).slice(0,240)});bsEnemyAiStop178('transfer-fallback')}
 s.packMs+=performance.now()-start;
}
const bsEnemyAiPlayerVelocity178={x:0,y:0};
function bsEnemyAiPlan178(e){
 const s=bsEnemyAi178,p=e._bsAi178;
 if(s.status==='running'&&bsEnemyAiEligible178(e)&&p&&p.epoch===s.epoch&&s.now-p.at<=150&&(player.x-p.px)**2+(player.y-p.py)**2<24*24&&(player.x-e.x)**2+(player.y-e.y)**2>24*24){s.hits++;return p}
 s.fallbacks++;return null
}
function bsEnemyAiSnapshot178(){const s=bsEnemyAi178;return{status:s.status,workers:s.worker?1:0,logicalProcessors:s.cores,inFlight:s.pending?1:0,lastCount:s.lastCount,jobs:s.jobs,completed:s.completed,discarded:s.discarded,planHits:s.hits,fallbacks:s.fallbacks,packMs:s.packMs,applyMs:s.applyMs,workerComputeMs:s.computeMs,roundTripMs:s.roundTripMs,lastRoundTripMs:s.lastRoundTripMs,planningHz:16,threadScheduling:bsThreadSnapshot180(),scope:'ordinary pursuit/weave/lead/reposition; combat and boss scripts remain main-thread'}}
addEventListener('pagehide',e=>{bsThreadEvent180('pagehide',{persisted:!!e.persisted});bsEnemyAiStop178('page-hidden')});
addEventListener('pageshow',e=>bsThreadEvent180('pageshow',{persisted:!!e.persisted}));
if(navigator.serviceWorker?.addEventListener)navigator.serviceWorker.addEventListener('controllerchange',()=>{bsThreadServiceWorker180();bsThreadEvent180('service-worker-controller-change')});
document.addEventListener('visibilitychange',()=>{bsThreadEvent180('visibilitychange');if(document.hidden)bsEnemyAiReset178()});
const _resetEnemyAi178=reset;reset=(...a)=>{bsEnemyAiReset178();return _resetEnemyAi178(...a)};

// ============================================================================
// MERGED FROM: src/modules/75-environment-diagnostics.js
// ============================================================================
// 183: isolate procedural scenery from combat, and measure the actual work.
// URL diagnostics remain available; normal settings can now isolate all PCG or grass live.
// Assets deliberately still load: this compares runtime work, not texture residency.
const bsEnvironmentParams183=new URLSearchParams(location.search);
const BS_PCG_BACKGROUND_ENABLED183=window.ByteSwarmConfig?.diagnostics?.pcgBackground!==false&&bsEnvironmentParams183.get('diag-pcg')!=='off';
const BS_ENTITY_SHADOWS_ENABLED183=window.ByteSwarmConfig?.diagnostics?.entityShadows!==false&&bsEnvironmentParams183.get('diag-shadows')!=='off';
const BS_ENVIRONMENT_KEY193='byteSwarmEnvironmentV1';
const bsEnvironmentPreferences193=(()=>{try{const p=JSON.parse(localStorage.getItem(BS_ENVIRONMENT_KEY193));return{pcg:p?.pcg!==false,grass:p?.grass!==false}}catch(_){return{pcg:true,grass:true}}})();
function bsPcgElementsEnabled193(){return bsEnvironmentPreferences193.pcg}
function bsPcgBackgroundEnabled183(){return BS_PCG_BACKGROUND_ENABLED183&&bsPcgElementsEnabled193()}
function bsGrassEnabled193(){return bsPcgBackgroundEnabled183()&&bsEnvironmentPreferences193.grass}
function bsSetEnvironment193(key,value){
 if(key!=='pcg'&&key!=='grass')throw new Error('Unknown environment setting');
 bsEnvironmentPreferences193[key]=!!value;
 try{localStorage.setItem(BS_ENVIRONMENT_KEY193,JSON.stringify(bsEnvironmentPreferences193))}catch(e){bsRuntime.diagnostics?.sample?.('environment:preference-save-failed',{message:String(e.message)})}
 // Release resident GPU tiles immediately, not just after the next scenery draw.
 bsClearWorldBakes192();bsPcgRawCache159.clear();bsPcgAcceptCache159.clear();bsPcgLightCacheKey='';bsPcgLightCache=[];
 if(!bsPcgElementsEnabled193()){bsHailTelegraph=null;bsHailImpactFx=0;bsHailIntensity=0;bsHailRollT=2.5}

 bsRuntime.diagnostics?.sample?.('environment:settings',{...bsEnvironmentPreferences193,grassEffective:bsGrassEnabled193()});
}
const _bsEnvironmentSettings193=settingsRows;
settingsRows=()=>{
 const rows=_bsEnvironmentSettings193(),at=rows.findIndex(r=>r.label==='SHADOWS')+1;
 rows.splice(at,0,
  {label:'PCG PROPS / GRASS / TRAPS',type:'toggle',value:()=>bsPcgElementsEnabled193()?'ON':'OFF',confirm(){bsSetEnvironment193('pcg',!bsPcgElementsEnabled193());uiBlip()}},
  {label:'GRASS',type:'toggle',value:()=>bsEnvironmentPreferences193.grass?'ON':'OFF',confirm(){bsSetEnvironment193('grass',!bsEnvironmentPreferences193.grass);uiBlip()}});
 return rows;
};
function bsEntityShadowsEnabled183(){return BS_ENTITY_SHADOWS_ENABLED183&&(typeof bsShadowsEnabled!=='function'||bsShadowsEnabled())}
// Replace complete entry points, not merely their draw primitives. In particular,
// explosion grass scans and per-entity night-light searches live outside background draw.
{
 const background=drawBackground,title=bsDrawSafeTitlePcg;
 drawBackground=function(){if(bsPcgBackgroundEnabled183())return background();rect(0,0,W,H,C.night);bsDrawPcgFloor(stage);bsDrawStageTraps()};
 bsDrawSafeTitlePcg=function(...args){
  if(bsPcgBackgroundEnabled183())return title(...args);
  x.save();try{x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';rect(0,0,W,H,C.night);bsDrawPcgFloor(stage)}finally{x.restore()}
  return{cfg:bsPcgCfg(((stage%20)+20)%20),state:bsWeatherStateAt(time||0)};
 };
 const collision=bsResolvePcgSolidCollision,blast=bsBlastTerrain,frameLights=bsFramePcgLights,lights=bsVisiblePcgLights,neon=bsVisibleNeonLights,nearest=bsNearestPcgLampWorld,fog=bsDrawPixelFog,scatter=bsDrawPcgFogScatter;
 const emptyLights=Object.freeze([]);
 bsResolvePcgSolidCollision=function(...args){if(bsPcgBackgroundEnabled183())return collision.apply(this,args)};
 bsBlastTerrain=function(...args){if(bsPcgBackgroundEnabled183())return blast.apply(this,args)};
 bsFramePcgLights=()=>bsPcgBackgroundEnabled183()?frameLights():emptyLights;
 bsVisiblePcgLights=function(...args){return bsPcgBackgroundEnabled183()?lights.apply(this,args):emptyLights};
 bsVisibleNeonLights=(...args)=>bsPcgBackgroundEnabled183()?neon(...args):emptyLights;
 bsNearestPcgLampWorld=(...args)=>bsPcgBackgroundEnabled183()?nearest(...args):null;
 bsDrawPixelFog=(...args)=>{if(bsPcgBackgroundEnabled183())return fog(...args)};
 bsDrawPcgFogScatter=(...args)=>{if(bsPcgBackgroundEnabled183())return scatter(...args)};
 // Retained damaging traps must not recursively generate decorative mega-props
 // through module67's captured functions. Use the same raw trap positions in both
 // damage and drawing; absence of decorations removes their overlap suppression.
 const trapAnchor=bsTrapAnchor,trapDraw=bsDrawStageTraps,trapTick=bsTickStageTraps;
 bsTrapAnchor=(...args)=>bsPcgElementsEnabled193()?(bsPcgBackgroundEnabled183()?trapAnchor(...args):_bsTrapAnchor159(...args)):null;
 bsDrawStageTraps=()=>{if(bsPcgElementsEnabled193())return trapDraw()};
 bsTickStageTraps=dt=>{if(bsPcgElementsEnabled193())return trapTick(dt);if(scene==='play'&&player)bsSyncWorldCamera192()};
 if(!bsPcgBackgroundEnabled183()){bsPcgRawCache159.clear();bsPcgAcceptCache159.clear();bsPcgLightCacheKey='';bsPcgLightCache=[]}
}
if(!BS_ENTITY_SHADOWS_ENABLED183)drawShadowFromBounds=()=>{};

// Preserve environment settings without timing wrappers or per-frame bookkeeping.
const _bsBreakableHits183=bsTickBreakableHits;
bsTickBreakableHits=function(dt){if(bsPcgElementsEnabled193())return _bsBreakableHits183(dt)};
const _bsEntityShadow183=drawShadowFromBounds;
drawShadowFromBounds=function(b,alpha){if(bsEntityShadowsEnabled183())return _bsEntityShadow183(b,alpha)};
const _bsEnvironmentDraw183=draw;
draw=function(){
 const r=_bsEnvironmentDraw183();
 if(!BS_PCG_BACKGROUND_ENABLED183||!BS_ENTITY_SHADOWS_ENABLED183){
  const label=`DIAG: ${!BS_PCG_BACKGROUND_ENABLED183?'SCENERY OFF ':''}${!BS_ENTITY_SHADOWS_ENABLED183?'SHADOWS OFF':''}`;
  text(label,W/2,H-5,5,C.yellow,'center');
 }
 return r;
};
window.ByteSwarmEnvironmentDiagnostics183=Object.freeze({get pcgBackground(){return bsPcgBackgroundEnabled183()},get pcgElements(){return bsPcgElementsEnabled193()},get grass(){return bsGrassEnabled193()},get entityShadows(){return bsEntityShadowsEnabled183()}});
const _bsEnvironmentInspect193=bsRuntime.inspect;
bsRuntime.inspect=()=>({..._bsEnvironmentInspect193(),environmentSettings:{pcgElements:bsPcgElementsEnabled193(),pcgBackground:bsPcgBackgroundEnabled183(),grassPreference:bsEnvironmentPreferences193.grass,grassEffective:bsGrassEnabled193()}});
