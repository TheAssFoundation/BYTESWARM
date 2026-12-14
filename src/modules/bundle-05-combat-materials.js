'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-05-combat-materials.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/51-playable-scale-progression-normalize.js
// ============================================================================
// v0.9.117 PLAYABLE ELITE SCALE + NORMAL PROGRESSION TEST PASS
// Match the three remaining unlockable minute-elite player characters to the exact .6
// presentation scale already used by playable Liquor Baron, while preserving authored facing,
// animation squish, trails, collision/gameplay stats, and the enemy/minute-elite render sizes.
// Keep normal progression as the default. DEV UNLOCK ALL is a private source-gated,
// reversible test switch; the separate Poop Tech ladder remains retired.

const BS_PLAYABLE_MINUTE_SCALE=1;
const BS_PLAYABLE_MINUTE_KEYS=new Set(['knife','bike','scooter']);
function bsIsScaledPlayableMinute(key){return BS_PLAYABLE_MINUTE_KEYS.has(key)}
function bsDrawScaledPlayableMinuteLocal(key,width=38,height=50,alpha=1,anchorFeet=false){
 const d=bsCharacterDefs[key];bsRequire(d&&Number.isInteger(d.eliteId),`Invalid scaled playable character: ${key}`,'render');
 bsRequire(minuteEliteArtReady,'Minute elite atlas is unavailable','render');
 const src=minuteEliteSourceRect(d.eliteId),sw=width*BS_PLAYABLE_MINUTE_SCALE,sh=height*BS_PLAYABLE_MINUTE_SCALE,dy=anchorFeet?(height-sh)/2:0;
 x.save();x.globalAlpha=alpha;x.drawImage(minuteEliteArt,src.sx,src.sy,src.sw,src.sh,-sw/2,-sh/2+dy,sw,sh);x.restore()
}

const _drawCharacterPortrait09117=drawCharacterPortrait;
drawCharacterPortrait=(key,cx,cy,size=24,alpha=1)=>{
 if(!bsIsScaledPlayableMinute(key))return _drawCharacterPortrait09117(key,cx,cy,size,alpha);
 x.save();x.translate(cx,cy);bsDrawScaledPlayableMinuteLocal(key,size*.76,size,alpha,false);x.restore()
};

const _drawArtHero09117=drawArtHero;
drawArtHero=()=>{
 if(!bsIsScaledPlayableMinute(runCharacterKey))return _drawArtHero09117();
 const d=currentCharacterDef(),squish=player.move?Math.sin(time*16)*.075:Math.sin(time*4)*.025,face=characterFacingScale(d,player.face||1),
       jx=player.hit>0?Math.sin(performance.now()*.18)*2.2:0,jy=player.hit>0?Math.cos(performance.now()*.21)*1.2:0;
 x.save();x.translate(player.x+jx,player.y-10+jy);x.scale(face*(1+squish),1-squish);bsDrawScaledPlayableMinuteLocal(runCharacterKey,38,50,1,true);x.restore()
};

const _bsDrawTrails09117=bsDrawTrails;
bsDrawTrails=()=>{
 if(!bsIsScaledPlayableMinute(runCharacterKey))return _bsDrawTrails09117();
 const d=currentCharacterDef(),strength=bsMotionTrailStrength();if(strength<=0)return;
 for(let gi=Math.max(0,playerGhosts.length-bsPerfCount(playerGhosts.length,2));gi<playerGhosts.length;gi++){
  const g=playerGhosts[gi],life=Math.max(0,g.t/Math.max(.01,g.maxT||BS_PLAYER_TRAIL_LIFE)),face=characterFacingScale(d,g.face||1);
  x.save();x.translate(Math.round(g.x-camX),Math.round(g.y-camY-10));x.scale(face,1);x.globalAlpha=(.08+.18*life)*strength;x.filter='brightness(28%) saturate(55%)';
  bsDrawScaledPlayableMinuteLocal(runCharacterKey,38,50,1,true);x.restore()
 }
};

// Flip this private source flag only in a local testing build. False means the row does not
// exist in-game and any previously active snapshot is restored to real progression.
const BS_ENABLE_DEV_UNLOCK_ALL_UI=false;
function bsNormalizeProgressionQaState09117(){
 if(BS_ENABLE_DEV_UNLOCK_ALL_UI||!saved?.devUnlockAllActive)return false;
 if(saved.devUnlockAllSnapshot&&typeof bsDevRestoreUnlockSnapshot==='function')bsDevRestoreUnlockSnapshot(saved.devUnlockAllSnapshot);
 saved.devUnlockAllActive=false;delete saved.devUnlockAllSnapshot;save();return true
}
const bsProgressionQaWasRestored09117=bsNormalizeProgressionQaState09117();
const _devRows09117=devRows;
devRows=()=>_devRows09117().filter(row=>row?.label!=='DEV POOP TECH'&&(BS_ENABLE_DEV_UNLOCK_ALL_UI||row?.label!=='DEV UNLOCK ALL'));

window.ByteSwarmProgressionTest09117={
 playableScale:BS_PLAYABLE_MINUTE_SCALE,
 scaledCharacters:()=>[...BS_PLAYABLE_MINUTE_KEYS],
 devUnlockActive:()=>!!saved.devUnlockAllActive,
 restoredQaSnapshot:()=>bsProgressionQaWasRestored09117
};

// ============================================================================
// MERGED FROM: src/modules/52-balance-weapon-identity-overhaul.js
// ============================================================================
// v0.9.123 BALANCE + WEAPON IDENTITY OVERHAUL
// Player-authored audit pass: trims runaway scaling, completes all 34 evolutions,
// fixes legacy meta/passive math, and gives the remaining placeholder weapons a real job.

const BS_BALANCE123_ARMOR_CAP=.50;
const BS_BALANCE123_META_ARMOR_PER_LEVEL=.0125; // 20 levels = 25%; FIREWALL supplies the other 25%.
const BS_BALANCE123_CORRUPTION_PER_LEVEL=.0125; // 20 levels = +25 percentage points before adaptive pressure.
const BS_BALANCE123_POWER_PER_TIER=.05;
const BS_BALANCE123_SPEED_PER_TIER=.05;
const BS_BALANCE123_GROWTH_PER_TIER=.05;
const BS_BALANCE123_VELOCITY_PER_TIER=.10;
const BS_BALANCE123_RADIUS_PER_TIER=.10;

const BS_BALANCE123_BASE_DAMAGE=Object.fromEntries(Object.entries(weapons).map(([k,w])=>[k,+w.damage||0]));
const BS_BALANCE123_CUSTOM_EVO_KEYS=new Set(['laser','saw','bone','boomer','mushroom','boombox']);
function bsBalance123ProjectileCap(){return typeof BS_WEAPON_PROJECTILE_CAP==='number'?BS_WEAPON_PROJECTILE_CAP:(typeof bsProjectileCap==='function'?bsProjectileCap():10)}
const BS_BALANCE123_EVO_DAMAGE_MULT=Object.freeze({
 wand:1.50,axe:1.50,aura:1.00,spark:1.30,holy:1.35,
 laser:1.25,fork:1.45,saw:1.35,bone:1.35,boomer:1.35,mushroom:1.35,boombox:1.35,rainbow:1.30
});

// User-approved two-recipes-per-passive cleanup. Boomer Chip and Spore Cloud keep the
// selected open slots; the other four custom evolutions wait for the new paired items.
Object.assign(evo,{
 boomer:['speed','RECURSIVE RETURN','return'],
 mushroom:['duration','PLAGUE BLOOM','plague']
});

const BS_BALANCE123_WEAPON_DESC=Object.freeze({
 wand:'Seeking tracer bolts.',
 axe:'Arcing flight path with knockback.',
 aura:'A pulsing ring that causes fire damage over time and blocks ranged attacks.',
 orb:'Discs shred your enemies.',
 fireball:'Fireball do what a fireball do.',
 ice:'Pointy icicles, ouch.',
 spark:'Chain lightning, need I say more?',
 needle:'A tight machine-gun burst fires rapid low-damage needles down one barrel.',
 shuriken:'Now you can pretend to be a ninja.',
 flame:'Fire rings that burn things.',
 holy:"It's raining holy water. That is water isn't it?",
 bomb:'Toss a bomb or two or three.',
 laser:'You become a laser turret.',
 fork:'Unlimited power!',
 saw:'Does this thing take gas?',
 shield:'Shieldy thing that blocks and attacks.',
 mace:'Stays in place and causes pain.',
 comet:'Comets rain down and explode.',
 slime:'Nasty, wash your hands.',
 bone:'Bonks nearest enemy then finds another to bonk.',
 rose:'Angry vines of doom.',
 void:'Once you stare at the abyss it stares back at you.',
 boomer:'Self-explanatory.',
 drill:'Pierce your foes with your thing.',
 star:'Cousin of the meteor.',
 bubble:'Bubbles trap and slow your enemies.',
 tooth:'This one sucks, no really!',
 mushroom:'Fungal DOT rings of gloom.',
 cross:'Bounces once.',
 cannon:'Knock, knock.',
 boombox:'Dub step inspired.',
 mirror:'Special mirrors that can reflect things.',
 phoenix:'Ka kah, ka kah.',
 rainbow:'Rainbow rays of killing.'
});
const BS_BALANCE123_EVO_DESC=Object.freeze({
 wand:'BYTESTORM keeps four smart tracers but trims the old evolution damage spike.',
 axe:'EXECUTIONER AXE keeps the heavy cleave identity with a smaller +50% base-damage evolution boost.',
 aura:'HEARTBREAK AURA expands the ring without adding another raw damage multiplier.',
 orb:'SINGULARITY DISK reaches a huge slow nested orbit while retaining the new lower contact damage.',
 fireball:'HELLFIRE ENGINE fires half as many evolved fireballs, but each detonation has double blast radius.',
 ice:'ABSOLUTE ZERO strengthens the six-lane pierce pattern and adds more natural pierce.',
 spark:'JACKPOT VOLT adds one more chain jump and raises base lightning damage by 30%.',
 needle:'NEEDLESTORM keeps the eight-shot cap and adds natural pierce to the lower-damage burst.',
 shuriken:'SHURIKEN STORM keeps the eight-blade cap and improves evolved damage/cadence without projectile inflation.',
 flame:'PHOENIX FURNACE keeps the eight-pool active cap and expands the burn field.',
 holy:'Holy Rain becomes a biblical plumbing issue.',
 bomb:'DOOM BLOOM adds a fourth serial grenade and retains the heavy blast identity.',
 laser:'QUADRAIL ARRAY turns the four precision shots into short-lived tracking hard-light cutting lanes.',
 fork:'THUNDER JUDGMENT adds a third simultaneous fork to the Palpatine discharge.',
 saw:'REAPER HALO enlarges the persistent saw orbit and strengthens its deliberately low contact damage.',
 shield:'AEGIS ARRAY widens the defensive formation without restoring the old excessive contact damage.',
 mace:'STARBREAKER keeps four oversized pendulum maces with evolved damage/cadence.',
 comet:'APOCALYPSE COMET keeps four heavy falling impacts with evolved damage and cadence.',
 slime:'ACID FLOOD enlarges the landing puddle and keeps the directional slime-wave identity.',
 bone:'MARROW RICOCHET adds one extra impact-triggered ricochet and more pierce.',
 rose:'BLOOD ROSE expands the thorn field and increases evolved damage.',
 void:'EVENT HORIZON expands the moving poison edge and increases evolved damage.',
 boomer:'RECURSIVE RETURN adds a second outbound-return cycle before the chips expire.',
 drill:'WORLD DRILL keeps the three-drill cap and adds more natural pierce.',
 star:'GALAXY FALL keeps the six-star cap with evolved damage/cadence.',
 bubble:'BUBBLE BLITZ keeps the eight-bubble hard cap while making the evolved bubbles larger and longer-lived.',
 tooth:'BLOOD BYTE strengthens fang tracking, return pressure, and natural pierce.',
 mushroom:'PLAGUE BLOOM produces larger, longer-lived poison clouds.',
 cross:'CRUCIFIX CASCADE doubles the cardinal arms and lets every arm keep its one impact ricochet.',
 cannon:'RAIL CANNON fires two enormous shells instead of one.',
 boombox:'SUBWOOFER SINGULARITY adds a fourth larger neon bass pulse with stronger phase distortion.',
 mirror:'INFINITE MIRROR keeps four slow reflectors, widens their orbit, and improves reflected-shot damage.',
 phoenix:'SKYFIRE PLUME keeps the eight-feather cap with evolved damage/cadence.',
 rainbow:'PRISM JACKPOT creates a temporary random prism node that explodes into a rotating multicolor kaleidoscope.'
});

function bsBalance123NormalizeSave(){
 saved.corruption=Math.max(0,Math.min(20,Math.floor(+saved.corruption||0)));
 saved.armor=Math.max(0,Math.min(20,Math.floor(+saved.armor||0)));
 return saved
}
bsBalance123NormalizeSave();save();
const _bsLoad123=load;
load=()=>{_bsLoad123();bsBalance123NormalizeSave();save()};

// Permanent meta labels now say what the code actually does.
for(const row of metaOptions){
 if(row[1]==='haste')row[0]='ATTACK COOLDOWN -3%';
 if(row[1]==='armor')row[0]='ARMOR +1.25%';
}
if(!metaOptions.some(v=>v[1]==='corruption'))metaOptions.splice(Math.max(0,metaOptions.length-1),0,['CORRUPTION +1.25%','corruption']);

// Player-authored concise passive copy. CLOCK CHIP is finalized again in module 54.
const BS_BALANCE123_ITEM_DESC=Object.freeze({
 hp:'+10 max HP',
 speed:'+5% move speed',
 magnet:'+30% gem pull',
 armor:'+5% damage resist',
 haste:'Reduces weapon cooldown 10%',
 power:'+5% weapon damage',
 growth:'+5% XP gain',
 luck:'+0.06 more chance to get rare drops from breakable loot',
 regen:'+0.4 HP per sec',
 duration:'+12% projectile life',
 pierce:'+1 projectile pierce',
 crit:'+5% critical chance',
 velocity:'+10% projectile speed',
 radius:'+10% attack size'
});
for(const [k,d] of Object.entries(BS_BALANCE123_ITEM_DESC))if(items[k])items[k].desc=d;
for(const [k,d] of Object.entries(BS_BALANCE123_WEAPON_DESC))if(weapons[k])weapons[k].desc=d;
if(typeof BS_WEAPON_MECHANICS==='object')Object.assign(BS_WEAPON_MECHANICS,BS_BALANCE123_WEAPON_DESC);

function bsBalance123MetaCdMult(){return Math.max(.40,1-Math.max(0,+saved.haste||0)*.03)}
function bsBalance123StarterKey(){try{return currentCharacterDef()?.weapon||null}catch(_){return null}}
function bsBalance123TierCdMult(level,isStarter){
 let lv=Math.max(0,Math.min(8,Math.floor(+level||0)));if(lv<=0)return 1;
 let reductions=Math.ceil(lv/2);
 // Starter-only handicap exists at tiers 1-2 and is fully gone at tier 3.
 if(isStarter&&lv<3)reductions=0;
 return Math.pow(.87,reductions)
}
function bsBalance123HasteCdMult(){
 let level=Math.max(0,Math.min(5,Math.floor(+(items.haste?.level||0))));
 return 1-level*.10
}
// Byte Runner alone gets a short opening assist: 100% more attacks per second
// while the player is XP level 1 or 2. 1 / 2 converts the rate increase to
// the equivalent cooldown multiplier; the assist is completely gone at level 3.
function bsBalance123ByteRunnerOpeningCdMult(){
 return runCharacterKey==='byte'&&Math.max(1,+level||1)<3?.5:1
}
function bsBalance123RecomputeCooldowns(){
 let starter=bsBalance123StarterKey(),haste=bsBalance123HasteCdMult(),meta=bsBalance123MetaCdMult(),opening=bsBalance123ByteRunnerOpeningCdMult();
 for(const [k,w] of Object.entries(weapons))w.cd=(BS_REVIEW_CD213[k]?.[w.evolved?8:Math.max(0,w.level-1)]??(w.baseCd*bsBalance123TierCdMult(w.level,k===starter)*(w.evolved?.72:1)))*haste*meta*opening
}
function bsBalance123NormalizePlayer(){
 if(!player)return;
 player.speed=72*(1+(+saved.speed||0)*.015)*(1+(items.speed?.level||0)*BS_BALANCE123_SPEED_PER_TIER);
 player.magnet=42*(1+(+saved.magnet||0)*.05)*Math.pow(1.30,items.magnet?.level||0);
 player.armor=Math.min(BS_BALANCE123_ARMOR_CAP,(+saved.armor||0)*BS_BALANCE123_META_ARMOR_PER_LEVEL+(items.armor?.level||0)*.05);
 player.growth=(1+(+saved.knowledge||0)*.025)*(1+(items.growth?.level||0)*BS_BALANCE123_GROWTH_PER_TIER);
 player.luck=(items.luck?.level||0)*.03;
 player.regen=(items.regen?.level||0)*.4;
 player.duration=Math.pow(1.12,items.duration?.level||0);
 player.pierce=items.pierce?.level||0;
 player.crit=(items.crit?.level||0)*.05;
 player.velocity=1+(items.velocity?.level||0)*BS_BALANCE123_VELOCITY_PER_TIER;
 player.radius=(1+(+saved.radius||0)*.02)*(1+(items.radius?.level||0)*BS_BALANCE123_RADIUS_PER_TIER);
 player.max=100+(+saved.hp||0)*10+(items.hp?.level||0)*10;
 player.hp=Math.min(player.max,Math.max(0,player.hp));
 bsBalance123RecomputeCooldowns()
}
function bsBalance123ResetWeaponDamage(){for(const [k,w] of Object.entries(weapons))w.damage=BS_BALANCE123_BASE_DAMAGE[k]??w.damage}

const _bsReset123=reset;
reset=()=>{_bsReset123();bsBalance123ResetWeaponDamage();bsBalanceArcs.length=0;bsHolyStorms.length=0;bsBassPulses.length=0};
// Run inside the asset gate's completion callback. Outer start/resume wrappers
// do not all return its Promise; normalizing there ran BEFORE reset/restore.
const _bsRunAfterAssets123=bsRunAfterAssets;
bsRunAfterAssets=(si,fn)=>_bsRunAfterAssets123(si,()=>{
 let r=fn();
 if(scene==='play'||scene==='tutorial'){
  bsBalance123NormalizePlayer();
  for(const w of Object.values(weapons))if(w.evolved){let m=BS_BALANCE123_EVO_DAMAGE_MULT[w.key]??2;w.damage=(BS_BALANCE123_BASE_DAMAGE[w.key]||w.damage)*m}
  checkpoint()
 }
 return r
});

// 50% means 50%. No meta/passive combination can cross it.
const _bsHurt123=hurt;
hurt=(n,src=null)=>{if(player)player.armor=Math.min(BS_BALANCE123_ARMOR_CAP,Math.max(0,+player.armor||0));return _bsHurt123(n,src)};

function bsBalance123Damage(w,levelStep=3){
 let base=(+w.damage||0)+(+saved.power||0)*2+Math.max(0,(w.level||1)-1)*levelStep;
 return base*(1+(items.power?.level||0)*BS_BALANCE123_POWER_PER_TIER)
}
bsWeaponDamage=(w)=>bsBalance123Damage(w,3);

// Bomb Satchel stays mechanically unchanged but now honors percentage OVERCLOCK.
bsQueueBombVolley=(w,count)=>{
 const spec={damage:bsBalance123Damage(w,3),speed:w.speed*player.velocity,life:1.25*player.duration,radius:4*player.radius,col:w.col,evo:!!w.evolved};
 for(let i=0;i<count&&bsBombThrowQueue.length<BS_BOMB_THROW_QUEUE_LIMIT;i++)bsBombThrowQueue.push({...spec})
};

// Re-normalize player stats and exact cooldowns after every ordinary upgrade.
const _bsApplyUpgrade123=applyUpgrade;
applyUpgrade=(u)=>{
 const type=u?.[0],key=u?.[1],preDamage=key&&weapons[key]?weapons[key].damage:0;
 let r=_bsApplyUpgrade123(u);
 if(type==='evolve'&&weapons[key]){
  let m=BS_BALANCE123_EVO_DAMAGE_MULT[key]??2;
  weapons[key].damage=(BS_BALANCE123_BASE_DAMAGE[key]||preDamage||weapons[key].damage)*m
 }
 if(type==='weapon'||type==='item'||type==='evolve')bsBalance123NormalizePlayer();
 return r
};

// Player XP level changes outside the normal upgrade path. Recompute at the
// boundary so level 3 removes Byte Runner's opening assist immediately.
const _bsGain123=gain;
gain=(v)=>{let before=level,r=_bsGain123(v);if(level!==before)bsBalance123RecomputeCooldowns();return r};

// MAGNET CORE is a real normal passive again.
const _bsUpgradePool123=upgradePool;
upgradePool=(ownedOnly=false)=>{
 let pool=_bsUpgradePool123(ownedOnly);
 if(!pool.some(u=>u?.[0]==='item'&&u?.[1]==='magnet')){
  let i=items.magnet,itemSlots=Object.values(items).filter(v=>v.level>0).length;
  if(i&&i.level<i.max&&!(!i.level&&(ownedOnly||itemSlots>=6)))pool.push(['item','magnet',`${i.name} ${i.level?'+1':'NEW'}`,i.level?`TIER ${i.level+1}/5 · ${i.desc}`:`TIER 0/5 · ${i.desc}`])
 }
 return pool
};

// Death fireworks are now a visible 1% rare flourish instead of 0.1%.
bsSpawnEnemyDeathFx=(e)=>{
 const col=e.boss?C.yellow:e.elite?C.orange:BS_DEATH_POOF_COLORS[Math.floor(Math.random()*BS_DEATH_POOF_COLORS.length)];
 if(!e.boss&&!e.elite&&Math.random()<.01){let n=bsPerfCount(22,8),phase=Math.random()*Math.PI*2;for(let i=0;i<n;i++){let a=phase+i*Math.PI*2/n,speed=rand(72,132);bsPushParticle(e.x,e.y,Math.cos(a)*speed,Math.sin(a)*speed,rand(.55,.95),col)}return{col,firework:true}}
 for(let i=0,n=bsPerfCount(e.boss?32:7,3);i<n;i++)bsPushParticle(e.x,e.y,rand(-65,65),rand(-65,65),rand(.25,.65),col);return{col,firework:false}
};

// CORRUPTION is the player-controlled side of SYSTEM GLITCH; positive adaptive pressure
// is the director side. Max adaptive pressure can drive any eligible elite/boss to 100%.
bsSystemGlitchSpawnChance=(e)=>{
 let chance=(e?.boss?.20:.05)+Math.min(.25,(+saved.corruption||0)*BS_BALANCE123_CORRUPTION_PER_LEVEL),p=adaptivePressure();
 if(saved.adaptiveAI&&p>0)chance+=(1-chance)*Math.min(1,p/.75);
 else if(saved.adaptiveAI&&p<0)chance*=Math.max(.35,1+p/.30*.65);
 return bsClamp(chance,0,1)
};

// First boss-toughness pass requested by the audit. Do not touch the global enemy ramp again
// until the post-overhaul fresh-run test gives real TTK data.
const _bsBoss123=boss;
boss=(...a)=>{let before=enemies.length,r=_bsBoss123(...a);for(let i=before;i<enemies.length;i++){let e=enemies[i];if(e?.boss&&!e._bossTough123){e.hp*=1.50;e.max*=1.50;e._bossTough123=true}}return r};

// ---------- PERFORMANCE-FRIENDLY VISUAL/ATTACK HELPERS ----------
let bsBalanceArcs=[],bsHolyStorms=[],bsBassPulses=[];
function bsBalance123AliveTargets(){return bsWeaponTargets245().filter(e=>e?.hp>0)}
function bsBalance123DistinctTargets(count){
 let list=bsBalance123AliveTargets().sort((a,b)=>{if(a.boss!==b.boss)return a.boss?-1:1;let da=(a.x-player.x)**2+(a.y-player.y)**2,db=(b.x-player.x)**2+(b.y-player.y)**2;return da-db});return list.slice(0,Math.max(0,count|0))
}
function bsBalance123TargetNear(x,y,r,excluded){
 let c=bsWeaponCandidates245(x,y,r).filter(e=>e?.hp>0&&!excluded.has(e));if(!c.length)return null;return c[Math.floor(Math.random()*c.length)]
}
function bsBalance123Arc(x0,y0,x1,y1,col='#7fe8ff',life=.18,width=2,seed=Math.random()*99){bsBalanceArcs.push({x0,y0,x1,y1,col,life,maxLife:life,width,seed})}
function bsBalance123DamageSegment(x0,y0,x1,y1,amount,key,width=5,hitSet=null){
 let dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy;if(l2<.01)return 0;let mx=(x0+x1)*.5,my=(y0+y1)*.5,reach=Math.sqrt(l2)*.5+width+24,n=0;
 for(const e of bsWeaponCandidates245(mx,my,reach)){if(!(e?.hp>0)||hitSet?.has(e))continue;let t=Math.max(0,Math.min(1,((e.x-x0)*dx+(e.y-y0)*dy)/l2)),px=x0+dx*t,py=y0+dy*t,ex=e.x-px,ey=e.y-py,rr=(e.r||5)+width;if(ex*ex+ey*ey<=rr*rr){if(hitSet)hitSet.add(e);damage(e,amount,weapons[key]?.col||C.white,false,key);n++}}
 return n
}
function bsBalance123OrbitEnsure(w,count,opt={}){
 let active=bullets.filter(b=>b?.type==='orb'&&b.asset===w.key&&b.life>0),desired=Math.min(bsBalance123ProjectileCap(),Math.max(1,count|0));
 for(let i=desired;i<active.length;i++)active[i].life=0;active=active.slice(0,desired);
 for(let i=active.length;i<desired;i++){let made=bsOrbitBullet(w,i,desired,opt);if(!made)break;active.push(made)}
 for(let i=0;i<active.length;i++){let b=active[i];b.life=Math.max(b.life,2.4);b.spin=(Number.isFinite(b.spin)?b.spin:i*Math.PI*2/desired);b.orbitRadius=typeof opt.radius==='function'?opt.radius(i):opt.radius;b.orbitSpeed=typeof opt.speed==='function'?opt.speed(i):opt.speed;b.r=(opt.r||5)*player.radius;b.damage=(bsBalance123Damage(w,4))*(opt.damage??1);b.bsShield=!!opt.shield;b.bsReflector=!!opt.reflector;b.evo=!!w.evolved}
 weaponBlip(w)
}

// Explosion override supports per-projectile evolved radius/damage without changing the frozen core table.
const _bsDetonate123=bsDetonateProjectile;
bsDetonateProjectile=(b,x0=b?.x,y0=b?.y)=>{
 if(!b||(!b.bsBlastRadiusMult&&!b.bsBlastDamageMult))return _bsDetonate123(b,x0,y0);
 if(b.exploded)return false;let cfg=bsExplosiveConfig(b.asset);if(!cfg)return false;b.exploded=true;x0=Number.isFinite(x0)?x0:b.x;y0=Number.isFinite(y0)?y0:b.y;
 let radius=cfg.radius*(b.bsBlastRadiusMult||1)*(player?.radius||1),damageAmount=Math.max(1,(b.damage||weapons[b.asset]?.damage||10)*cfg.damage*(b.bsBlastDamageMult||1)),candidates=bsWeaponCandidates245(x0,y0,radius+32);bsDamageOrigin={x:x0,y:y0};
 try{for(const e of candidates)if(e?.hp>0&&Math.hypot(e.x-x0,e.y-y0)<=radius+(e.r||0))damage(e,damageAmount,b.col||C.orange,false,b.asset)}finally{bsDamageOrigin=null}
 bsBlastTerrain(x0,y0,radius*1.08,cfg.terrain);let fx=bsPoolTake('blast');fx.x=x0;fx.y=y0;fx.radius=radius;fx.shake=cfg.shake||1;fx.life=fx.maxLife=BS_EXPLOSION_ATLAS_TIME;fx.col=b.col||weapons[b.asset]?.col||C.orange;fx.seed=(b._bsSpawnId||1)*.61803398875;bsExplosionFx.push(fx);if(bsExplosionFx.length>10)bsPoolRelease('blast',bsExplosionFx.shift());bsPlaySfx(bsExplosionSampleKey(cfg),Math.min(1,.72+radius/180),85);return true
};

function bsBalance123LaserSegment(w,target,ang,dist,range,width,damageMult,evolved=false){
 let b=bsPatternBullet(w,target,ang,{x:player.x+Math.cos(ang)*dist,y:player.y+Math.sin(ang)*dist,speed:0,life:evolved?.38:.12,r:Math.max(1.7,width*.45),pierce:99,damage:damageMult,freeTarget:true,skipArt:true,col:'#7ff8ff'});
 if(!b)return null;
 b.bsLaserSegment=true;b.bsBeamWidth=width;b.bsRayAngle=ang;b.bsLanceTarget=evolved?target:null;b.bsLanceFrac=dist/Math.max(1,range);b.bsLanceRange=range;b.bsHitRefresh=evolved?.095:0;b.bsHitRefreshT=b.bsHitRefresh;return b
}
function bsBalance123Laser(w){
 let n=Math.min(4,1+Math.floor((Math.max(1,w.level)-1)*3/7)),targets=bsBalance123DistinctTargets(n);if(!targets.length)return;
 let range=(92+(w.level-1)*12)*player.radius,width=(2.0+(w.level-1)*.34+(w.evolved?1.1:0))*player.radius,segments=Math.max(8,Math.ceil(range/(11*player.radius))),dmg=(1/3)*(w.evolved?.84:1);
 for(const t of targets){let a=Math.atan2(t.y-player.y,t.x-player.x);for(let i=1;i<=segments;i++)bsBalance123LaserSegment(w,t,a,range*i/segments,range,width,dmg,!!w.evolved)}weaponBlip(w)
}
function bsBalance123RainbowSegments(w,ox,oy,a,range,width,damageMult,phase=0){
 let segs=Math.min(bsBalance123ProjectileCap(),Math.max(9,Math.ceil(range/(11*player.radius))));for(let i=1;i<=segs;i++){let d=range*i/segs,b=bsPatternBullet(w,null,a,{x:ox+Math.cos(a)*d,y:oy+Math.sin(a)*d,speed:0,life:.16,r:Math.max(2,width*.42),pierce:99,damage:damageMult,freeTarget:true,skipArt:true,col:'#ffffff'});if(!b)break;b.bsRainbowSegment=true;b.bsBeamWidth=width;b.bsRayAngle=a;b.bsSpectrumPhase=phase+i*.31}
}
function bsBalance123Rainbow(w){
 let a=Math.random()*Math.PI*2,range=(105+(w.level-1)*11)*player.radius,width=(6+(w.level-1)*.72)*player.radius,damageMult=.12;
 if(!w.evolved)bsBalance123RainbowSegments(w,player.x,player.y,a,range,width,damageMult,Math.random()*6);
 else{
  let prismDist=44*player.radius,px=player.x+Math.cos(a)*prismDist,py=player.y+Math.sin(a)*prismDist,rays=5,rot=(Math.random()<.5?-1:1)*.22;
  for(let i=0;i<rays;i++)bsBalance123RainbowSegments(w,px,py,a+(i-(rays-1)/2)*.48+rot,range*.82,width*.82,damageMult*.42,i);
  let node=bsPatternBullet(w,null,0,{x:px,y:py,speed:0,life:.38,r:1,damage:0,freeTarget:true,skipArt:true});if(node)node.bsPrismNode=true
 }
 weaponBlip(w)
}
function bsBalance123Spark(w){
 let n=Math.min(3,1+Math.floor((w.level-1)*2/7)),starts=bsBalance123DistinctTargets(n),extra=w.evolved?2:1,amount=bsBalance123Damage(w,3)*.52;
 for(const first of starts){let seen=new Set(),from={x:player.x,y:player.y},cur=first;for(let hop=0;cur&&hop<=extra;hop++){seen.add(cur);damage(cur,amount,C.cyan,false,'spark');bsBalance123Arc(from.x,from.y,cur.x,cur.y,hop?'#68d8ff':'#fff59a',.20,hop?1.6:2.3,Math.random()*100);from=cur;cur=bsBalance123TargetNear(from.x,from.y,135,seen)}}weaponBlip(w)
}
function bsBalance123Fork(w){
 let t=bsBalance123DistinctTargets(1)[0];if(!t)return;let amount=bsBalance123Damage(w,3)*.52,seen=new Set(),x0=player.x,y0=player.y,x1=t.x,y1=t.y;bsBalance123DamageSegment(x0,y0,x1,y1,amount,'fork',5.5,seen);bsBalance123Arc(x0,y0,x1,y1,'#fff176',.24,2.8,Math.random()*90);
 let branches=w.evolved?3:2;for(let i=0;i<branches;i++){let target=bsBalance123TargetNear(x1,y1,150,seen),a=target?Math.atan2(target.y-y1,target.x-x1):Math.atan2(y1-y0,x1-x0)+(i-(branches-1)/2)*.72,ex=target?target.x:x1+Math.cos(a)*95,ey=target?target.y:y1+Math.sin(a)*95;bsBalance123DamageSegment(x1,y1,ex,ey,amount*.68,'fork',4.3,seen);bsBalance123Arc(x1,y1,ex,ey,i&1?'#5ceaff':'#d96cff',.22,2.0,Math.random()*90)}weaponBlip(w)
}
function bsBalance123Holy(w){
 const count=bsReviewCount212(w),radius=(18+(w.level-1)*3.2)*(w.evolved?1.20:1)*player.radius*.5,damage=bsBalance123Damage(w,3)*(w.evolved?.70:.62)*.5,cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols);for(let i=0;i<count;i++){const px=camX+(i%cols+.25+Math.random()*.5)*W/cols,py=camY+(Math.floor(i/cols)+.25+Math.random()*.5)*H/rows;bsHolyStorms.push({x:px,y:py,radius,damage,key:'holy',life:1.55,maxLife:1.55,telegraph:.24,tick:.24,seed:Math.random()*99,evolved:!!w.evolved})}weaponBlip(w)
}
function bsBalance123Bass(w){
 let count=Math.min(3,1+Math.floor((w.level-1)/3))+(w.evolved?1:0),baseR=(45+(w.level-1)*4)*player.radius;for(let i=0;i<count;i++)bsBassPulses.push({x:player.x,y:player.y,maxR:baseR*(.72+i*.13),life:.72+i*.11,maxLife:.72+i*.11,delay:i*.10,damage:bsBalance123Damage(w,3)*(.34+(w.evolved?.05:0)),hit:new Set(),seed:Math.random()*99,evolved:!!w.evolved});weaponBlip(w)
}
function bsBalance123Slime(w){
 const targets=bsBalance123AliveTargets();if(!targets.length)return;let n=Math.min(4,1+Math.floor((w.level-1)/3)+(w.evolved?1:0));for(let i=0;i<n;i++){const t=targets[Math.floor(Math.random()*targets.length)],angle=Math.atan2(t.y-player.y,t.x-player.x);let b=bsPatternBullet(w,t,angle,{speed:.72,life:2.65,r:4.2,brakeAt:.62+i*.05,puddle:true,grow:7,maxR:(11+(w.level-1)*.35+(w.evolved?3:0)),damage:.58,trail:0,skipArt:true});if(b)b.bsSlimeWave=true}weaponBlip(w)
}
function bsBalance123Bubble(w){
 let t=bsBalance123DistinctTargets(1)[0];if(!t)return;let n=Math.min(8,1+(w.level-1)+(w.evolved?1:0)),base=Math.atan2(t.y-player.y,t.x-player.x);for(let i=0;i<n;i++){let b=bsPatternBullet(w,t,base+(i-(n-1)/2)*.11,{speed:.34,life:(w.evolved?3.1:2.65),r:4.4,wave:(i&1?.14:-.14),waveFreq:2.1,grow:2.3,maxR:(w.evolved?10.5:9),damage:.58,trail:0,skipArt:true});if(b){b.bsBubble123=true;b.bsBuoyPhase=Math.random()*6.28}}weaponBlip(w)
}
function bsBalance123Bone(w){
 let t=bsBalance123DistinctTargets(1)[0];if(!t)return;let n=Math.min(4,1+Math.floor((w.shots-1)/2)+(w.evolved?1:0)),base=Math.atan2(t.y-player.y,t.x-player.x);for(let i=0;i<n;i++){let side=((bsWeaponPatternSerial+i)&1)?1:-1,b=bsPatternBullet(w,t,base+side*Math.PI/6+(i-(n-1)/2)*.055,{type:'axe',speed:1.02,life:2.0,pierce:player.pierce+(w.evolved?2:0)+4,damage:1.08,trail:1,trailCol:C.white});if(b){b.bsImpactBounce='bone';b.bsImpactBounceLeft=w.evolved?4:3;b.bsImpactBounceDir=-side;b.bsImpactSeen=0}}weaponBlip(w)
}
function bsBalance123Cross(w){
 let arms=w.evolved?8:4,phase=bsWeaponPatternSerial*.29;for(let i=0;i<arms;i++){let b=bsPatternBullet(w,null,phase+i*Math.PI*2/arms,{speed:1.04,life:1.7,freeTarget:true,pierce:player.pierce+3,turn:(bsWeaponPatternSerial&1?1:-1)*.10,damage:1.0,trail:1,trailCol:C.white});if(b){b.bsImpactBounce='cross';b.bsImpactBounceLeft=1;b.bsImpactSeen=0}}weaponBlip(w)
}
function bsBalance123Mirror(w){
 let count=Math.min(4,1+Math.floor((w.level-1)*3/7)),range=(28+(w.level-1)*1.7+(w.evolved?7:0))*player.radius;bsBalance123OrbitEnsure(w,count,{radius:range,speed:.95+(w.evolved?.10:0),r:6.2,life:3.0,damage:.30,reflector:true})
}
function bsBalance123Orb(w){
 let baseN=Math.min(6,1+Math.ceil(w.level*.625)),n=Math.min(8,baseN+(w.evolved?2:0)),scale=1+(w.level-1)/7,baseInner=25*scale,baseOuter=39*scale;bsBalance123OrbitEnsure(w,n,{radius:i=>(i&1?baseOuter:baseInner)+(w.evolved?5:0),speed:i=>(i&1?-1:1)*(1.875+(w.evolved?.40:0)),r:5.5,life:3.0,damage:.50})
}
function bsBalance123Saw(w){
 let n=Math.min(7,3+Math.floor((w.level-1)*4/7)),range=48*(1+(w.level-1)/7)*(w.evolved?1.10:1),dir=(bsWeaponPatternSerial&1)?-1:1;bsBalance123OrbitEnsure(w,n,{radius:range,speed:dir*(5.4+(w.evolved?1.2:0)),r:6.2,life:3.0,damage:.28})
}
function bsBalance123Shield(w){
 let n=Math.min(6,3+Math.floor((w.level-1)*3/7)),range=21*(1+.50*(w.level-1)/7)+(w.evolved?3:0);bsBalance123OrbitEnsure(w,n,{radius:range,speed:1.13+(w.evolved?.15:0),r:7,life:3.0,damage:.18,shield:true})
}
function bsBalance123Flame(w){
 let desired=Math.min(8,Math.max(1,w.level+(w.evolved?1:0))),active=rings.filter(r=>r?.ringKind==='firepool'&&r.life>0);if(active.length>=desired){weaponBlip(w);return}let radius=(35+w.level*8)*(w.evolved?1.35:1)*player.radius,baseDamage=bsBalance123Damage(w,3)+3;for(let i=active.length;i<desired;i++){let a=Math.random()*Math.PI*2,d=rand(radius*.30,radius*.92),r=bsPushRing(player.x+Math.cos(a)*d,player.y+Math.sin(a)*d,Math.max(13,radius*.30),1.35,1.35,C.orange,'flame');r.ringKind='firepool';r.damage=baseDamage*.62;r.tick=.05+Math.random()*.15;r.hitCd.clear();r.seed=Math.random()*30;r.evolved=!!w.evolved}weaponBlip(w)
}
function bsBalance123Aura(w){
 let radius=(35+w.level*8)*(w.evolved?1.55:1)*player.radius,baseDamage=(BS_BALANCE123_BASE_DAMAGE.aura+w.level*3+(+saved.power||0)*2)*(1+(items.power.level||0)*.05);/* evolved aura keeps non-evolved damage; current x2 evo spike is removed */let r=bsPushRing(player.x,player.y,radius,1.35,1.35,'#ff4fd8','aura');r.ringKind='phase';r.dir=((w._phaseDir=(w._phaseDir||1)*-1)>0)?1:-1;r.damage=baseDamage;r.edge=5;r.hitList.length=0;weaponBlip(w)
}
function bsBalance123Fireball(w){
 let t=bsBalance123DistinctTargets(1)[0];if(!t)return;let base=Math.atan2(t.y-player.y,t.x-player.x),normal=Math.min(4,Math.max(1,w.shots)),n=w.evolved?Math.max(1,Math.ceil(normal/2)):normal;for(let i=0;i<n;i++){let side=i&1?1:-1,b=bsPatternBullet(w,t,base+side*.11,{speed:.88,life:1.55,wave:side*(.72+(w.evolved?.12:0)),waveFreq:8.2,accel:.28,damage:1.08,r:4.2,trail:1,trailCol:C.orange});if(b&&w.evolved)b.bsBlastRadiusMult=2}weaponBlip(w)
}
function bsBalance123Mace(w){
 let t=bsBalance123DistinctTargets(1)[0];if(!t)return;let base=Math.atan2(t.y-player.y,t.x-player.x),n=Math.min(4,1+Math.ceil(w.shots/2)+(w.evolved?1:0)),sizeScale=1+.50*(w.level-1)/7;for(let i=0;i<n;i++)bsPatternBullet(w,t,base,{speed:0,life:2.25,type:'axe',r:6.2*sizeScale,damage:.61,tether:(34+i*9)*sizeScale,tetherBase:base,tetherAmp:.85,tetherFreq:3.1+i*.22,tetherPhase:i*Math.PI*.7,freeTarget:true,trail:1,trailCol:C.pink});weaponBlip(w)
}
function bsBalance123Shuriken(w){
 let n=Math.min(8,Math.max(1,w.level)),phase=bsWeaponPatternSerial*.41;for(let i=0;i<n;i++)bsPatternBullet(w,null,phase+i*Math.PI*2/n,{speed:.98,life:1.62,turn:(bsWeaponPatternSerial&1?1:-1)*.38,freeTarget:true,damage:.9,trail:1,trailCol:C.green});weaponBlip(w)
}
function bsBalance123Needle(w){
 let t=bsBalance123DistinctTargets(1)[0];if(!t)return;let base=Math.atan2(t.y-player.y,t.x-player.x),n=Math.min(8,3+Math.max(1,w.shots)+(w.evolved?2:0));for(let i=0;i<n;i++)bsQueue('needle',i*.035,{key:w.key,target:t,base,index:i,bsDamageScale123:.5});weaponBlip(w)
}
function bsBalance123Boomer(w){
 let t=bsBalance123DistinctTargets(1)[0];if(!t)return;let base=Math.atan2(t.y-player.y,t.x-player.x),n=Math.min(5,1+w.shots+(w.evolved?1:0)),dir=bsWeaponPatternSerial&1?1:-1;for(let i=0;i<n;i++){let b=bsPatternBullet(w,t,base+dir*(.30+i*.12),{type:'axe',speed:1.08,life:w.evolved?3.2:2.2,turn:-dir*.22,returnAt:.68+i*.035,freeTarget:true,r:5.2,damage:1.06,trail:1,trailCol:C.yellow});if(b&&w.evolved){b.bsRecursiveReturn=true;b.bsRecursiveReturnLeft=1}}weaponBlip(w)
}
function bsBalance123Mushroom(w){
 // Core spore mechanic is already good; evolution now supplies the missing identity.
 let radius=(35+w.level*8)*(w.evolved?1.75:1)*player.radius,qty=Math.min(4,1+Math.floor((w.level-1)/2)+(w.evolved?1:0)),baseDamage=(BS_BALANCE123_BASE_DAMAGE.mushroom+w.level*3+(+saved.power||0)*2)*(1+(items.power.level||0)*.05);for(let i=0;i<qty;i++){let a=Math.random()*Math.PI*2,d=rand(radius*.28,radius*.80),r=bsPushRing(player.x,player.y,Math.max(15,radius*.36),w.evolved?2.35:1.7,w.evolved?2.35:1.7,'#b7d94b','mushroom');r.ringKind='spore';r.tx=player.x+Math.cos(a)*d;r.ty=player.y+Math.sin(a)*d;r.damage=baseDamage*(w.evolved?.62:.55);r.hitCd.clear();r.seed=Math.random()*30}weaponBlip(w)
}

const BS_BALANCE123_CUSTOM_SHOOT=new Set(['aura','orb','fireball','spark','needle','shuriken','flame','holy','laser','fork','saw','shield','mace','slime','bone','bubble','cross','boombox','mirror','rainbow','boomer','mushroom']);
const _bsShoot123=shoot;
shoot=(w)=>{
 if(!w||!BS_BALANCE123_CUSTOM_SHOOT.has(w.key))return _bsShoot123(w);bsWeaponPatternSerial++;
 switch(w.key){
  case'aura':return bsBalance123Aura(w);case'orb':return bsBalance123Orb(w);case'fireball':return bsBalance123Fireball(w);case'spark':return bsBalance123Spark(w);case'needle':return bsBalance123Needle(w);case'shuriken':return bsBalance123Shuriken(w);case'flame':return bsBalance123Flame(w);case'holy':return bsBalance123Holy(w);case'laser':return bsBalance123Laser(w);case'fork':return bsBalance123Fork(w);case'saw':return bsBalance123Saw(w);case'shield':return bsBalance123Shield(w);case'mace':return bsBalance123Mace(w);case'slime':return bsBalance123Slime(w);case'bone':return bsBalance123Bone(w);case'bubble':return bsBalance123Bubble(w);case'cross':return bsBalance123Cross(w);case'boombox':return bsBalance123Bass(w);case'mirror':return bsBalance123Mirror(w);case'rainbow':return bsBalance123Rainbow(w);case'boomer':return bsBalance123Boomer(w);case'mushroom':return bsBalance123Mushroom(w)
 }
};

// Queue fix for the intentionally one-third-damage Needle Gun.
const _bsQueueTick123=bsQueueTick;
bsQueueTick=(dt)=>{
 // Existing queue objects have no custom hook, so apply a temporary multiplier marker by
 // reducing weapon base damage only while this specific queued needle is emitted.
 for(const q of bsWeaponPatternQueue)if(q.kind==='needle'&&q.bsDamageScale123==null&&q.key==='needle')q.bsDamageScale123=1/3;
 let before=bullets.length,r=_bsQueueTick123(dt);for(let i=before;i<bullets.length;i++){let b=bullets[i];if(b?.asset==='needle'&&b.bsAge===0)b.damage*=1/3}return r
};

function bsBalance123ReflectShot(node,s){
 if(!(s?.life>0))return;let w=weapons.mirror;if(typeof bsCanSpawnWeaponProjectile==='function'&&!bsCanSpawnWeaponProjectile(w?.key))return;let b=bsPoolTake('bullet'),sp=Math.max(90,Math.hypot(s.vx||0,s.vy||0));b.x=s.x;b.y=s.y;b.vx=-(s.vx||0)/Math.max(1,Math.hypot(s.vx||0,s.vy||0))*sp;b.vy=-(s.vy||0)/Math.max(1,Math.hypot(s.vx||0,s.vy||0))*sp;b.r=Math.max(2.2,s.r||3);b.life=1.35;b.damage=bsBalance123Damage(w,4)*(w.evolved?.55:.40);b.type='wand';b.asset='mirror';b.col=C.cyan;b.angle=Math.atan2(b.vy,b.vx);b.spin=0;b.heal=false;b.targetBoss=null;b.evo=!!w.evolved;b.pierce=player.pierce+1;b.exploded=false;b.bsTrail=1;b.bsTrailCol=C.cyan;bullets.push(b);s.life=0;bsPushParticle(node.x,node.y,0,0,.24,C.cyan)
}

function bsBalance123TickCustomFx(dt){
 for(let i=bsBalanceArcs.length-1;i>=0;i--){let a=bsBalanceArcs[i];a.life-=dt;if(a.life<=0)bsBalanceArcs.splice(i,1)}
 for(let i=bsHolyStorms.length-1;i>=0;i--){let q=bsHolyStorms[i];q.life-=dt;q.telegraph-=dt;if(q.life<=0){bsHolyStorms.splice(i,1);continue}if(q.telegraph<=0){q.tick-=dt;if(q.tick<=0){q.tick=.30;for(const e of bsWeaponCandidates245(q.x,q.y,q.radius+24))if(e?.hp>0&&Math.hypot(e.x-q.x,e.y-q.y)<=q.radius+(e.r||0))damage(e,q.damage,q.evolved?'#fff2a6':C.cyan,false,'holy')}}}
 for(let i=bsBassPulses.length-1;i>=0;i--){let q=bsBassPulses[i];q.delay-=dt;if(q.delay>0)continue;q.life-=dt;if(q.life<=0){bsBassPulses.splice(i,1);continue}let p=1-q.life/q.maxLife,r=q.maxR*(.08+.92*p),edge=7;for(const e of bsWeaponCandidates245(q.x,q.y,r+28))if(e?.hp>0&&!q.hit.has(e)){let d=Math.hypot(e.x-q.x,e.y-q.y);if(Math.abs(d-r)<=edge+(e.r||0)){q.hit.add(e);damage(e,q.damage,C.pink,false,'boombox')}}}
}

const _bsUpdate123=update;
update=(dt)=>{
 if(scene==='play'){
  bsBalance123TickCustomFx(dt);
  // Mirror nodes reflect before the base enemy-shot/player collision pass.
  for(const b of bullets)if(b?.bsReflector&&b.life>0)for(const s of enemyShots){if(!(s?.life>0))continue;let nx=s.x+(s.vx||0)*dt,ny=s.y+(s.vy||0)*dt,rr=(b.r||5)+(s.r||3)+2;if((nx-b.x)**2+(ny-b.y)**2<=rr*rr)bsBalance123ReflectShot(b,s)}
  for(const b of bullets)if(b?.bsImpactBounce&&b.life>0)b.bsImpactSeen=b.hits?.length||0;
  for(const b of bullets)if(b?.bsLaserSegment&&b.life>0&&b.bsLanceTarget?.hp>0){let t=b.bsLanceTarget,a=Math.atan2(t.y-player.y,t.x-player.x),range=b.bsLanceRange;b.bsRayAngle=a;b.x=player.x+Math.cos(a)*range*b.bsLanceFrac;b.y=player.y+Math.sin(a)*range*b.bsLanceFrac;if(b.bsHitRefresh){b.bsHitRefreshT-=dt;if(b.bsHitRefreshT<=0){b.bsHitRefreshT=b.bsHitRefresh;if(Array.isArray(b.hits))b.hits.length=0}}}
  for(const b of bullets)if(b?.bsBubble123&&b.life>0){b.y+=Math.sin((b.bsAge||0)*2.4+b.bsBuoyPhase)*2.4*dt}
 }
 let r=_bsUpdate123(dt);
 if(scene==='play')for(const b of bullets){
  if(b?.bsImpactBounce&&b.life>0){let now=b.hits?.length||0;if(now>(b.bsImpactSeen||0)&&b.bsImpactBounceLeft>0){let a=b.bsImpactBounce==='bone'?(Math.PI/3*(b.bsImpactBounceDir||1)):rand(-Math.PI*.85,Math.PI*.85),cs=Math.cos(a),sn=Math.sin(a),vx=b.vx||0,vy=b.vy||0;b.vx=vx*cs-vy*sn;b.vy=vx*sn+vy*cs;b.angle=Math.atan2(b.vy,b.vx);if(b.bsImpactBounce==='bone')b.bsImpactBounceDir*=-1;b.bsImpactBounceLeft--}b.bsImpactSeen=now}
  if(b?.bsRecursiveReturn&&b.bsReturned&&b.bsRecursiveReturnLeft>0&&Math.hypot(b.x-player.x,b.y-player.y)<18){b.bsRecursiveReturnLeft--;b.bsReturned=false;b.bsReturnAt=(b.bsAge||0)+.62;let a=Math.random()*Math.PI*2,sp=Math.max(95,Math.hypot(b.vx||0,b.vy||0));b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;b.angle=a}
 }
 return r
};

// ---------- CODED ART FOR THE REWORKED PLACEHOLDERS ----------
function bsBalance123DrawArc(a){
 let fade=Math.max(0,Math.min(1,a.life/a.maxLife)),x0=a.x0-camX,y0=a.y0-camY,x1=a.x1-camX,y1=a.y1-camY,dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,steps=Math.max(4,Math.ceil(len/14));x.save();x.globalCompositeOperation='lighter';x.lineCap='round';x.lineJoin='round';
 for(const pass of [{c:a.col,w:a.width+3,alpha:.20,blur:8},{c:'#ffffff',w:Math.max(.7,a.width*.48),alpha:.92,blur:3}]){x.globalAlpha=pass.alpha*fade;x.strokeStyle=pass.c;x.lineWidth=pass.w;x.shadowColor=a.col;x.shadowBlur=pass.blur;x.beginPath();for(let i=0;i<=steps;i++){let t=i/steps,j=(i===0||i===steps)?0:Math.sin(a.seed+i*2.19+(time||0)*31)*3.5,px=x0+dx*t+nx*j,py=y0+dy*t+ny*j;if(i)x.lineTo(px,py);else x.moveTo(px,py)}x.stroke()}x.restore()
}
function bsBalance123DrawHoly(q){
 let sx=q.x-camX,sy=q.y-camY,p=1-q.life/q.maxLife;x.save();x.globalCompositeOperation='lighter';let col=q.evolved?'#ffd35c':'#8ffcff';x.strokeStyle=col;x.shadowColor=col;x.shadowBlur=10;x.globalAlpha=q.telegraph>0?.75:.28;x.lineWidth=q.telegraph>0?2:1;x.beginPath();x.arc(sx,sy,q.radius,0,Math.PI*2);x.stroke();
 if(q.telegraph<=0){for(let i=0;i<8;i++){let phase=((p*2.1+i*.173+q.seed*.01)%1),px=sx+Math.sin(i*5.13+q.seed)*q.radius*.72,py=sy-q.radius*.95+phase*q.radius*1.9,sz=6+(i%3);if(weaponArtReady){let sp=weaponSprites.holy;x.globalAlpha=.35+.35*(1-phase);x.drawImage(weaponArt[sp[0]],sp[1]%3*512,Math.floor(sp[1]/3)*512,512,512,px-sz/2,py-sz/2,sz,sz)}else{pixel(px,py,2,col)}}}x.restore()
}
function bsBalance123DrawBass(q){
 if(q.delay>0)return;let p=1-q.life/q.maxLife,r=q.maxR*(.08+.92*p),sx=q.x-camX,sy=q.y-camY,fade=Math.sin(Math.PI*Math.min(1,p));x.save();x.translate(sx,sy);x.globalCompositeOperation='lighter';for(let band=0;band<3;band++){let col=band===0?'#ff4fd8':band===1?'#66e7ff':'#9a6cff';x.strokeStyle=col;x.shadowColor=col;x.shadowBlur=8;x.globalAlpha=(.16+band*.12)*fade;x.lineWidth=1.5+band*.6;x.beginPath();let steps=48;for(let i=0;i<=steps;i++){let a=i*Math.PI*2/steps,warp=1+Math.sin(a*6+(time||0)*8+q.seed)*(.035+.012*band),rr=r*warp,px=Math.cos(a)*rr,py=Math.sin(a)*rr;(i?x.lineTo(px,py):x.moveTo(px,py))}x.closePath();x.stroke()}x.restore()
}
const _bsDrawGame123=drawGame;
drawGame=()=>{_bsDrawGame123();for(const a of bsBalanceArcs)bsBalance123DrawArc(a);for(const q of bsHolyStorms)bsBalance123DrawHoly(q);for(const q of bsBassPulses)bsBalance123DrawBass(q)};

const _bsDrawShot123=drawShot;
// Gameplay-only sprite: menu/evolution art and damage geometry stay unchanged.
const bsSlimeSplashArt=new Image();
function bsDrawSlimeSplash(b){
 bsRequire(bsImageReady(bsSlimeSplashArt),'Slime Splash sheet not ready','slime-splash-art');
 const speedSq=(b.vx||0)**2+(b.vy||0)**2,rest=speedSq<81,age=b.bsAge||0;
 const frame=rest?4+((age*7|0)&1):speedSq<625?3:((age*9|0)%3);
 const size=rest?Math.max(20,b.r*3.2):Math.max(28,b.r*2.8);
 x.save();x.translate(b.x,b.y);
 x.globalCompositeOperation='source-over';x.shadowBlur=0;x.globalAlpha*=Math.min(1,Math.max(0,b.life)/.2);
 x.drawImage(bsSlimeSplashArt,(frame%3)*128,Math.floor(frame/3)*128,128,128,-size/2,-size/2,size,size);
 x.restore()
}
function bsBalance123BubbleCircle(px,py,r,segments=24){
 x.beginPath();for(let i=0;i<=segments;i++){let a=i*Math.PI*2/segments,qx=px+Math.cos(a)*r,qy=py+Math.sin(a)*r;i?x.lineTo(qx,qy):x.moveTo(qx,qy)}x.closePath()
}
drawShot=(b)=>{
 if(b?.bsLaserSegment){let a=b.bsRayAngle||0,w=Math.max(1.5,b.bsBeamWidth||2);x.save();x.translate(b.x,b.y);x.rotate(a);x.globalCompositeOperation='lighter';x.shadowColor='#55eaff';x.shadowBlur=7;x.globalAlpha=.82;x.fillStyle='#5deaff';x.fillRect(-6,-w*.50,12,w);x.globalAlpha=.94;x.fillStyle='#ffffff';x.fillRect(-5,-Math.max(.5,w*.13),10,Math.max(1,w*.26));x.restore();return}
 if(b?.bsRainbowSegment){let a=b.bsRayAngle||0,w=Math.max(5,b.bsBeamWidth||6),cols=['#ff3f66','#ff8a3d','#ffe45e','#70ff82','#58e7ff','#8d70ff'];x.save();x.translate(b.x,b.y);x.rotate(a);x.globalCompositeOperation='lighter';x.shadowColor='#d96cff';x.shadowBlur=8;let stripe=w/cols.length;for(let i=0;i<cols.length;i++){x.globalAlpha=.80+.15*Math.sin((time||0)*9+b.bsSpectrumPhase+i*.8);x.fillStyle=cols[i];x.fillRect(-6,-w/2+i*stripe,12,Math.max(1,stripe+.2))}x.globalAlpha=.22;x.fillStyle='#fff';x.fillRect(-5,-w*.45,10,w*.9);x.restore();return}
 if(b?.bsPrismNode){x.save();x.translate(b.x,b.y);x.rotate((time||0)*2.2);x.globalCompositeOperation='lighter';x.shadowColor='#fff';x.shadowBlur=10;for(let i=0;i<6;i++){x.rotate(Math.PI/3);x.fillStyle=['#ff4f70','#ffb34f','#fff05f','#6cff91','#62dfff','#9d6cff'][i];x.fillRect(2,-1,7,2)}x.fillStyle='#fff';x.beginPath();x.moveTo(0,-5);x.lineTo(5,3);x.lineTo(-5,3);x.closePath();x.fill();x.restore();return}
 if(b?.bsSlimeWave){bsDrawSlimeSplash(b);return}
 if(b?.bsBubble123){x.save();x.translate(b.x,b.y);x.globalCompositeOperation='lighter';x.globalAlpha=.28;x.fillStyle='#75eaff';x.shadowColor='#73ddff';x.shadowBlur=7;bsBalance123BubbleCircle(0,0,b.r);x.fill();x.globalAlpha=.88;x.strokeStyle='#c5f8ff';x.lineWidth=1;bsBalance123BubbleCircle(0,0,b.r);x.stroke();x.globalAlpha=.9;x.fillStyle='#fff';bsBalance123BubbleCircle(-b.r*.3,-b.r*.35,Math.max(.75,b.r*.14),16);x.fill();x.restore();return}
 return _bsDrawShot123(b)
};

// Missing evolution icons are code-drawn, so the completed six recipes do not require a new
// external atlas and cannot race asset loading. Existing 28 authored evolution cells stay untouched.
const _bsDrawEvolutionIcon123=drawEvolutionIcon;
drawEvolutionIcon=(key,px,py,size=18)=>{
 if(!BS_BALANCE123_CUSTOM_EVO_KEYS.has(key))return _bsDrawEvolutionIcon123(key,px,py,size);let s=size/18;x.save();x.translate(px,py);x.scale(s,s);x.globalCompositeOperation='lighter';x.lineCap='round';x.lineJoin='round';
 if(key==='laser'){x.strokeStyle='#76f5ff';x.shadowColor='#76f5ff';x.shadowBlur=5;for(let i=-1;i<=1;i++){x.lineWidth=2;x.beginPath();x.moveTo(-8,i*4);x.lineTo(8,i*4);x.stroke()}x.fillStyle='#fff';x.fillRect(-2,-2,4,4)}
 else if(key==='saw'){x.strokeStyle='#ffb65c';x.lineWidth=2;x.beginPath();for(let i=0;i<12;i++){let a=i*Math.PI/6,r=i%2?6:9,xx=Math.cos(a)*r,yy=Math.sin(a)*r;(i?x.lineTo(xx,yy):x.moveTo(xx,yy))}x.closePath();x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(0,0,2,0,Math.PI*2);x.fill()}
 else if(key==='bone'){x.strokeStyle='#f7f4e8';x.lineWidth=3;x.beginPath();x.moveTo(-7,6);x.lineTo(6,-7);x.stroke();for(const [xx,yy] of [[-7,6],[6,-7]]){x.beginPath();x.arc(xx,yy,2.5,0,Math.PI*2);x.stroke()}x.strokeStyle='#69d7ff';x.lineWidth=1;x.beginPath();x.arc(0,0,8,-.3,1.6);x.stroke()}
 else if(key==='boomer'){x.strokeStyle='#ffe45e';x.lineWidth=3;x.beginPath();x.arc(0,0,8,.45,5.2);x.stroke();x.fillStyle='#fff';x.beginPath();x.moveTo(6,-6);x.lineTo(9,-2);x.lineTo(4,-2);x.closePath();x.fill()}
 else if(key==='mushroom'){x.fillStyle='#a9e65b';x.shadowColor='#a9e65b';x.shadowBlur=5;x.beginPath();x.arc(0,-2,7,Math.PI,Math.PI*2);x.fill();x.fillRect(-2,-2,4,8);x.strokeStyle='#d8ff7b';x.lineWidth=1;x.beginPath();x.arc(0,0,9,0,Math.PI*2);x.stroke()}
 else if(key==='boombox'){for(let i=0;i<3;i++){x.strokeStyle=['#ff4fd8','#69d7ff','#a96cff'][i];x.lineWidth=1.5;x.beginPath();x.arc(0,0,3+i*3,0,Math.PI*2);x.stroke()}x.fillStyle='#fff';x.fillRect(-1,-1,2,2)}
 x.restore()
};

// Evolution-card descriptions are weapon-specific now instead of legacy pattern tags.
const _bsWeaponChoiceDescription123=bsWeaponChoiceDescription;
bsWeaponChoiceDescription=(u)=>u?.[0]==='evolve'?(BS_BALANCE123_EVO_DESC[u[1]]||_bsWeaponChoiceDescription123(u)):u?.[0]==='weapon'?(BS_BALANCE123_WEAPON_DESC[u[1]]||_bsWeaponChoiceDescription123(u)):_bsWeaponChoiceDescription123(u);

// Evolution reference supports the now-canonical third partner without hiding recipes.
drawEvolutionReference=()=>{
 bsDrawMenuPcgBackdrop(.24);text('EVOLUTIONS',W/2,29,16,C.cyan,'center');const groups=Object.keys(items).map(ik=>({item:ik,weapons:Object.keys(evo).filter(wk=>evo[wk][0]===ik)})).filter(g=>g.weapons.length),visibleRows=4,rowH=48,startY=48,totalRows=groups.length,maxScroll=Math.max(0,totalRows-visibleRows);evoScrollRow=Math.max(0,Math.min(maxScroll,evoScrollRow));
 for(let vr=0;vr<visibleRows;vr++){let gi=evoScrollRow+vr;if(gi>=groups.length)continue;let g=groups[gi],y=startY+vr*rowH;bsUiGlassBox(34,y,412,40,{accent:vr%2?BS_MECHGLASS.pink:BS_MECHGLASS.cyan,secondary:vr%2?BS_MECHGLASS.cyan:BS_MECHGLASS.pink,fill:BS_UI_GLASS_FILL_SOFT,trace:false});drawItemIcon(g.item,51,y+20,17);let slots=Math.min(2,g.weapons.length),left=76,span=116;for(let j=0;j<slots;j++){let wk=g.weapons[j],cx=left+j*span,known=!!saved.evoDiscovered?.[`${wk}:${g.item}`];if(known){drawWeaponIcon(wk,cx,y+13,13);text('+',cx+14,y+13,6,C.white,'center');drawItemIcon(g.item,cx+28,y+13,13);text('=',cx+42,y+13,6,C.white,'center');drawEvolutionIcon(wk,cx+58,y+13,13);text(evo[wk][1],cx+29,y+30,4.5,C.cyan,'center')}else{text('?',cx,y+13,9,C.muted,'center');text('+',cx+14,y+13,6,C.muted,'center');text('?',cx+28,y+13,9,C.muted,'center');text('=',cx+42,y+13,6,C.muted,'center');text('?',cx+58,y+13,9,C.muted,'center')}}}
 drawBigButton(54,232,116,28,'▲ UP');drawBigButton(182,232,116,28,'← BACK');drawBigButton(310,232,116,28,'DOWN ▼')
};

window.ByteSwarmBalance123={
 armorCap:BS_BALANCE123_ARMOR_CAP,metaCooldown:bsBalance123MetaCdMult,systemGlitchChance:bsSystemGlitchSpawnChance,
 missingEvolutionKeys:[...BS_BALANCE123_CUSTOM_EVO_KEYS],descriptions:BS_BALANCE123_WEAPON_DESC,evolutionDescriptions:BS_BALANCE123_EVO_DESC,
 tierCooldown:bsBalance123TierCdMult,byteRunnerOpeningCooldown:bsBalance123ByteRunnerOpeningCdMult,recomputeCooldowns:bsBalance123RecomputeCooldowns,normalizePlayer:bsBalance123NormalizePlayer,evolutionCount:()=>Object.keys(evo).length,
 snapshot:()=>({armor:player?.armor,corruption:saved?.corruption,metaHaste:saved?.haste,items:Object.fromEntries(Object.entries(items).map(([k,v])=>[k,v.level])),weapons:Object.fromEntries(Object.entries(weapons).map(([k,w])=>[k,{level:w.level,cd:w.cd,damage:w.damage,evolved:w.evolved}]))})
};

// ============================================================================
// MERGED FROM: src/modules/53-effects-material-pass.js
// ============================================================================
// v0.9.124 EFFECTS / MATERIAL PASS
// One master EFFECTS toggle owns all optional shader/material flair. OFF is a real
// performance path: scenery overlays, extra material draws and expensive post-FX are skipped.
// The base native WebGL2 renderer, gameplay telegraphs and crisp 4X composition remain intact.

const BS_EFFECTS124_VERSION='0.9.124';
const BS_METAL_PROP_TYPES=new Set(['server','relay','dish','terminal','vent','cooler','fan','tower','monolith','panel','building','scanner','kiosk','arcade','generator','pump','pipe','pylon','sign','panelbank','scrap','crates']);
const BS_ELECTRIC_PROP_TYPES=new Set(['server','relay','terminal','reactor','building','beacon','scanner','generator','pylon','sign','panelbank']);
const BS_HOLO_PROP_TYPES=new Set(['server','terminal','holo','reactor','tower','monolith','panel','building','beacon','scanner','kiosk','arcade','pylon','sign','panelbank']);
const BS_NEON_HOLO_TYPES=new Set(['dataSpindle','scanArch','plasmaTube','orbitNode','holoArch']);

let bsMobileEffectsCached=null;
// Rendering preferences belong to this device, not the cross-device save vault.
const BS_SHADOWS_KEY184='byteSwarmShadowsV1';
let bsShadowsPreference184=(()=>{try{const value=JSON.parse(localStorage.getItem(BS_SHADOWS_KEY184));return typeof value==='boolean'?value:null}catch(_){return null}})();
function bsMobileEffectsDisabled(){
 if(bsMobileEffectsCached!==null)return bsMobileEffectsCached;
 const nav=typeof navigator==='object'?navigator:{},vw=typeof innerWidth==='number'?innerWidth:1920,vh=typeof innerHeight==='number'?innerHeight:1080,sc=typeof screen==='object'?screen:{width:vw,height:vh},
  ua=nav.userAgent||'',uaMobile=!!nav.userAgentData?.mobile,coarse=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches,shortSide=Math.min(sc.width||vw,sc.height||vh);
 return bsMobileEffectsCached=uaMobile||/iPhone|iPad|iPod|Android|Mobile/i.test(ua)||(/Mac/i.test(nav.platform||ua)&&nav.maxTouchPoints>1)||(coarse&&shortSide<=900)
}
if(typeof addEventListener==='function')addEventListener('resize',()=>{bsMobileEffectsCached=null});
if(typeof matchMedia==='function')matchMedia('(pointer:coarse)').addEventListener?.('change',()=>{bsMobileEffectsCached=null});
// Mobile devices always bypass optional effects. Desktop choices stay device-local.
const BS_EFFECTS_PREFERENCE_KEY='byteSwarmEffectsV1';
function bsApplyEffectsPreference(){
 let value=null;try{value=JSON.parse(localStorage.getItem(BS_EFFECTS_PREFERENCE_KEY))}catch(_){}
 if(bsMobileEffectsDisabled())saved.effects=false;else if(typeof value==='boolean')saved.effects=value;
 // Phone/tablet rendering is capped at 4X; importing a desktop save cannot exceed it.
 if(bsMobileEffectsDisabled()&&![0,2,3,4].includes(+saved.pixelSharpenScale))saved.pixelSharpenScale=+saved.pixelSharpenScale===8?4:2;
}
function bsSetEffectsEnabled(enabled){
 saved.effects=!bsMobileEffectsDisabled()&&!!enabled;try{localStorage.setItem(BS_EFFECTS_PREFERENCE_KEY,JSON.stringify(saved.effects))}catch(_){}
}
const _loadEffectsPreference=load;
load=(...args)=>{const result=_loadEffectsPreference(...args);bsApplyEffectsPreference();return result};
bsApplyEffectsPreference();
function bsEffectsEnabled(){return !bsMobileEffectsDisabled()&&saved?.effects!==false}
function bsShadowsEnabled(){
 return bsShadowsPreference184??!bsMobileEffectsDisabled();
}
function bsSetShadowsEnabled(enabled){
 bsShadowsPreference184=!!enabled;
 try{localStorage.setItem(BS_SHADOWS_KEY184,JSON.stringify(bsShadowsPreference184))}catch(_){}
}
function bsFxHash(a,b,c=0){return bgHash((a|0)+c*17,(b|0)-c*29,29411+c*101)}
function bsFxAccent(cfg,p,offset=0){return cfg.accents[(p.variant+offset+cfg.accents.length)%cfg.accents.length]}
function bsFxPropTop(p){
 const s=p.scale||1;
 if(p.type==='building')return-42*s;
 if(p.type==='tower'||p.type==='monolith')return-46*s;
 if(p.type==='pylon')return-39*s;
 if(p.type==='beacon')return-31*s;
 if(p.type==='server')return-32*s;
 if(p.type==='terminal'||p.type==='kiosk'||p.type==='arcade')return-27*s;
 if(p.type==='sign'||p.type==='holo')return-29*s;
 if(p.type==='reactor')return-18*s;
 return-20*s
}
function bsFxPlayerPush(p,amount=8){
 let dx=p.wx-(player?.x??p.wx),dy=p.wy-(player?.y??p.wy),d=Math.hypot(dx,dy)||1;
 return{x:dx/d*amount,y:dy/d*amount,nx:dx/d,ny:dy/d}
}
function bsDrawMaterialSparkle(sx,sy,seed,col,scale=1){
 let t=time||0,phase=(t*.72+seed*9.71)%1;if(phase<.84)return;
 let p=(phase-.84)/.16,a=Math.sin(p*Math.PI),r=(2.2+3.4*a)*scale;
 x.save();x.globalCompositeOperation='screen';x.globalAlpha=.28+.62*a;x.strokeStyle='#ffffff';x.lineWidth=Math.max(.6,.8*scale);
 x.beginPath();x.moveTo(sx-r,sy);x.lineTo(sx+r,sy);x.moveTo(sx,sy-r);x.lineTo(sx,sy+r);x.stroke();
 x.globalAlpha=.42*a;x.strokeStyle=col;x.beginPath();x.moveTo(sx-r*.62,sy-r*.62);x.lineTo(sx+r*.62,sy+r*.62);x.moveTo(sx+r*.62,sy-r*.62);x.lineTo(sx-r*.62,sy+r*.62);x.stroke();x.restore()
}
function bsDrawMetalGlint(p,cfg){
 if(!BS_METAL_PROP_TYPES.has(p.type))return;
 const s=p.scale||1,seed=bsFxHash(p.gx,p.gy,stage+3),t=time||0,cycle=(t*.24+p.phase*.11+seed)%1;if(cycle<.72)return;
 let q=(cycle-.72)/.28,a=Math.sin(q*Math.PI),sx=Math.round(p.wx-camX),sy=Math.round(p.wy-camY)+bsFxPropTop(p)*.48,w=(10+18*s)*a;
 x.save();x.globalCompositeOperation='screen';x.globalAlpha=.12+.36*a;x.strokeStyle='#ffffff';x.lineWidth=Math.max(.7,1.15*s);x.beginPath();x.moveTo(sx-w*.55,sy+w*.28);x.lineTo(sx+w*.55,sy-w*.28);x.stroke();x.restore();
 bsDrawMaterialSparkle(sx+w*.22,sy-w*.11,seed,bsFxAccent(cfg,p),Math.max(.65,s*.75))
}
function bsDrawElectricCrawl(p,cfg){
 if(!BS_ELECTRIC_PROP_TYPES.has(p.type))return;
 let seed=bsFxHash(p.gx,p.gy,stage+11);if(seed>.58)return;
 const s=p.scale||1,t=time||0,sx=Math.round(p.wx-camX),sy=Math.round(p.wy-camY),top=bsFxPropTop(p),col=bsFxAccent(cfg,p),col2=bsFxAccent(cfg,p,1),phase=t*(2.1+seed*1.7)+p.phase;
 let y=sy+top*.72+Math.sin(phase)*Math.abs(top)*.18,x0=sx-(8+8*s),x1=sx+(8+8*s),m1=x0+(x1-x0)*(.32+.08*Math.sin(phase*1.7)),m2=x0+(x1-x0)*(.67+.07*Math.cos(phase*1.3));
 x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.24+.20*(.5+.5*Math.sin(phase*2.4));x.strokeStyle=col;x.lineWidth=Math.max(.65,.8*s);x.beginPath();x.moveTo(x0,y);x.lineTo(m1,y-3*s);x.lineTo(m2,y+2*s);x.lineTo(x1,y-2*s);x.stroke();x.globalAlpha=.55;x.fillStyle=col2;x.fillRect(Math.round(m2)-1,Math.round(y+2*s)-1,2,2);x.restore()
}
function bsDrawHoloGlyph(cx,cy,w,h,glyph,col,col2,phase,skew){
 x.save();x.translate(cx,cy);x.transform(1,skew*.09,skew*.16,1,0,0);x.globalCompositeOperation='screen';
 x.globalAlpha=.10;x.fillStyle=col;x.fillRect(-w/2,-h/2,w,h);
 x.globalAlpha=.45;x.strokeStyle=col;x.lineWidth=1;x.strokeRect(-w/2,-h/2,w,h);
 let scan=-h/2+((phase*15)%Math.max(2,h));x.globalAlpha=.34;x.fillStyle='#ffffff';x.fillRect(-w/2+2,scan,w-4,1);
 x.globalAlpha=.68;x.strokeStyle=col2;
 if(glyph===0){x.beginPath();x.moveTo(0,-h*.28);x.lineTo(w*.24,h*.20);x.lineTo(-w*.24,h*.20);x.closePath();x.stroke()}
 else if(glyph===1){x.beginPath();x.arc(0,0,Math.min(w,h)*.24,0,Math.PI*2);x.stroke();x.beginPath();x.arc(0,0,Math.min(w,h)*.12,phase,phase+Math.PI*1.35);x.stroke()}
 else if(glyph===2){for(let i=-1;i<=1;i++)x.strokeRect(i*w*.18-2,-h*.22,4,h*.44)}
 else if(glyph===3){x.beginPath();x.moveTo(-w*.28,0);x.lineTo(-w*.08,-h*.20);x.lineTo(w*.10,h*.18);x.lineTo(w*.30,-h*.05);x.stroke()}
 else if(glyph===4){for(let i=0;i<3;i++){let a=phase*.35+i*Math.PI*2/3;x.beginPath();x.arc(Math.cos(a)*w*.14,Math.sin(a)*h*.14,2.2,0,Math.PI*2);x.stroke()}}
 else{x.beginPath();x.moveTo(-w*.28,-h*.20);x.lineTo(w*.28,h*.20);x.moveTo(w*.28,-h*.20);x.lineTo(-w*.28,h*.20);x.stroke()}
 x.restore()
}
function bsDrawHoloReflection(p,cfg,push,w,h,glyph,col,col2,phase,pulse){
 // Cheap pseudo-reflection: a squashed, dim echo below the prop plus two emissive floor streaks.
 // It reads as neon reflecting off wet/metallic scenery without another framebuffer pass.
 const s=p.scale||1,baseX=p.wx-camX+push.x*.28,baseY=p.wy-camY+3*s;
 x.save();x.translate(Math.round(baseX),Math.round(baseY));x.scale(1,-.30);x.globalAlpha=.075*pulse;
 bsDrawHoloGlyph(0,Math.max(8,h*.52),w*.92,h*.72,glyph,col2,col,phase+.57,push.nx);x.restore();
 x.save();x.globalCompositeOperation='screen';x.globalAlpha=.075*pulse;x.strokeStyle=col;x.lineWidth=Math.max(.55,.72*s);
 x.beginPath();x.moveTo(baseX-w*.42,baseY+1);x.lineTo(baseX+w*.28,baseY+1+push.ny*2);x.stroke();
 x.globalAlpha=.035*pulse;x.strokeStyle=col2;x.beginPath();x.moveTo(baseX-w*.24,baseY+3);x.lineTo(baseX+w*.46,baseY+3+push.ny*2.5);x.stroke();x.restore()
}
function bsDrawViewReactiveHologram(p,cfg,neon=false){
 if(typeof bsWorldBaking211!=='undefined'&&bsWorldBaking211)return;
 if(!BS_HOLO_PROP_TYPES.has(p.type)&&!BS_NEON_HOLO_TYPES.has(p.type))return;
 const seed=bsFxHash(p.gx,p.gy,stage+(neon?31:19));if(seed>(neon?.72:.48))return;
 let t=time||0,s=p.scale||1,push=bsFxPlayerPush(p,(neon?5:8)*(0.75+s*.25)),sx=p.wx-camX+push.x,sy=p.wy-camY+bsFxPropTop(p)-8*s+push.y,w=(neon?18:22)*(0.75+s*.25),h=(neon?14:18)*(0.8+s*.22),pulse=.78+.22*Math.sin(t*1.35+p.phase),col=bsFxAccent(cfg,p),col2=bsFxAccent(cfg,p,1),glyph=Math.floor(seed*6)%6;
 x.save();x.globalAlpha=.55*pulse;bsDrawHoloGlyph(Math.round(sx),Math.round(sy),w,h,glyph,col,col2,t+p.phase,push.nx);x.restore();
 // A faint parallax echo farther from the player makes the projection appear view-reactive.
 x.save();x.globalAlpha=.13*pulse;bsDrawHoloGlyph(Math.round(sx+push.x*.45),Math.round(sy+push.y*.35),w*1.04,h*1.04,glyph,col2,col,t+p.phase+.31,push.nx);x.restore();
 bsDrawHoloReflection(p,cfg,push,w,h,glyph,col,col2,t+p.phase,pulse);
 bsDrawMaterialSparkle(sx+w*.32,sy-h*.30,seed+.17,col2,.72)
}
function bsDrawPcgMaterialFx(p,cfg){
 if(!bsEffectsEnabled()||scene!=='play')return;
 let q=typeof bsVisualScale==='function'?bsVisualScale():1;if(q<.58&&bsFxHash(p.gx,p.gy,stage+47)>.44)return;
 bsDrawMetalGlint(p,cfg);bsDrawElectricCrawl(p,cfg);bsDrawViewReactiveHologram(p,cfg,false)
}
function bsDrawNeonMaterialFx(p,cfg){
 if(!bsEffectsEnabled()||scene!=='play')return;
 bsDrawViewReactiveHologram(p,cfg,true);
 let sx=p.wx-camX,sy=p.wy-camY-10*(p.scale||1),seed=bsFxHash(p.gx,p.gy,stage+67),col=bsFxAccent(cfg,p);bsDrawMaterialSparkle(sx,sy,seed,col,.8)
}

const _bsDrawPcgProp124=bsDrawPcgProp;
bsDrawPcgProp=(p,cfg,scatterOnly=false)=>{_bsDrawPcgProp124(p,cfg,scatterOnly);if(!scatterOnly)bsDrawPcgMaterialFx(p,cfg)};
const _bsDrawNeonProp124=bsDrawNeonProp;
bsDrawNeonProp=(p,cfg)=>{_bsDrawNeonProp124(p,cfg);bsDrawNeonMaterialFx(p,cfg)};

// Small death-pixel dissolve: only cosmetic and only while EFFECTS is ON. It deliberately
// reuses the pooled particle path rather than keeping dead enemy sprites alive for another pass.
const _bsSpawnEnemyDeathFx124=bsSpawnEnemyDeathFx;
bsSpawnEnemyDeathFx=(e)=>{
 const result=_bsSpawnEnemyDeathFx124(e);if(!bsEffectsEnabled()||!e)return result;
 const col=result?.col||(e.boss?C.yellow:e.elite?C.orange:'#8feaff'),n=bsPerfCount(e.boss?26:e.elite?13:7,3),rr=Math.max(4,e.r||6);
 for(let i=0;i<n;i++){let a=(i*.61803398875+bsFxHash((e.x||0)*7,(e.y||0)*7,i))*Math.PI*2,d=rr*(.12+.72*((i*37%11)/10));bsPushParticle((e.x||0)+Math.cos(a)*d,(e.y||0)+Math.sin(a)*d,Math.cos(a)*rand(10,34),-rand(12,46)+Math.sin(a)*8,rand(.18,.42),col)}
 return result
};

function bsDrawProjectileMaterialFx(b){
 if(!bsEffectsEnabled()||!b||!b.asset)return;
 const family=typeof bsWeaponDamageFamily==='function'?bsWeaponDamageFamily(b.asset):'ARCANE',seed=(b._bsSpawnId||0)*.61803398875+(b.spin||0),t=time||0,r=b.evo?6.5:4.2;
 x.save();x.globalCompositeOperation='lighter';
 if(family==='SHOCK'){
  x.globalAlpha=.42;x.strokeStyle='#dffcff';x.lineWidth=.8;x.beginPath();x.moveTo(b.x-r,b.y);x.lineTo(b.x-r*.2,b.y+Math.sin(t*19+seed)*2);x.lineTo(b.x+r*.35,b.y-2);x.lineTo(b.x+r,b.y+1);x.stroke()
 }else if(family==='FIRE'){
  x.globalAlpha=.16;x.fillStyle='#ff9a52';x.beginPath();x.arc(b.x,b.y,r*1.2,0,Math.PI*2);x.fill()
 }else if(family==='FROST'){
  x.globalAlpha=.30;x.strokeStyle='#c8fbff';x.beginPath();x.arc(b.x,b.y,r*.9,0,Math.PI*2);x.stroke()
 }else if(family==='TOXIN'){
  x.globalAlpha=.18;x.fillStyle='#8cff76';x.beginPath();x.arc(b.x,b.y,r,0,Math.PI*2);x.fill()
 }else if(family==='KINETIC'){
  let g=.5+.5*Math.sin(t*5.5+seed*9);x.globalAlpha=.22*g;x.strokeStyle='#ffffff';x.beginPath();x.moveTo(b.x-r,b.y+r*.4);x.lineTo(b.x+r,b.y-r*.4);x.stroke()
 }else{
  let q=.5+.5*Math.sin(t*3.7+seed*11),rr=r*(.8+.25*q);x.globalAlpha=.16+.14*q;x.strokeStyle=b.col||'#aeeeff';x.beginPath();x.arc(b.x,b.y,rr,0,Math.PI*2);x.stroke()
 }
 if(b.evo){x.globalAlpha=.28;x.strokeStyle='#ffffff';x.beginPath();x.arc(b.x,b.y,r*1.35,0,Math.PI*2);x.stroke()}x.restore()
}
const _drawArtShot124=drawArtShot;
drawArtShot=(b)=>{_drawArtShot124(b);bsDrawProjectileMaterialFx(b)};

const _drawElementStatus124=drawElementStatus;
drawElementStatus=(e,type)=>{
 _drawElementStatus124(e,type);if(!bsEffectsEnabled()||!e)return;
 const col=type==='fire'?'#ff7c42':type==='ice'?'#8feaff':'#a7ff63',t=time||0,r=(e.r||5)+5+Math.sin(t*3+(e.x||0)*.02)*1.2;
 x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.08;x.fillStyle=col;x.beginPath();x.arc(e.x,e.y,r,0,Math.PI*2);x.fill();x.globalAlpha=.22;x.strokeStyle=col;x.lineWidth=.7;x.beginPath();x.arc(e.x,e.y,r*.78,t*.7,t*.7+Math.PI*1.45);x.stroke();x.restore()
};

// EFFECTS is the master cosmetic-performance gate. Keep the dedicated Motion Trails
// amount as a sub-control while EFFECTS is ON, but skip the trail draw entirely when OFF.
// Motion trails have their own length/off setting; do not gate them with post-FX.

// World-weather particles/accumulation are also optional flair. Day/night tint and the HUD
// remain, so weather/time identity survives the low-FX path without the extra draw work.
if(typeof bsDrawWeatherGroundAccumulation==='function'){const _f=bsDrawWeatherGroundAccumulation;bsDrawWeatherGroundAccumulation=(...a)=>bsWeatherEffectsEnabled212()?_f(...a):undefined}
if(typeof bsWeatherGroundShadow==='function'){const _f=bsWeatherGroundShadow;bsWeatherGroundShadow=(...a)=>bsWeatherEffectsEnabled212()?_f(...a):undefined}

window.ByteSwarmEffectsPass={version:BS_EFFECTS124_VERSION,enabled:bsEffectsEnabled,materials:['sparkle','emissive-pulse','metal-glint','hologram','neon-reflection','dissolve','electric-crawl','iridescent','glitch','rainbow-phase','ghost','toxic','fire','frost']};

// ============================================================================
// MERGED FROM: src/modules/54-projectile-material-identities.js
// ============================================================================
// v0.9.125 PROJECTILE MATERIAL IDENTITIES
// Replaces the generic full-circle projectile overlays from 0.9.124 with cheap,
// silhouette-conscious accents. Custom beams/zones already own their art and stay untouched.

const BS_PROJECTILE_MATERIAL125_VERSION='0.9.125';
const BS_PROJECTILE_MATERIAL_IDENTITIES=Object.freeze({
 wand:'guided-tracer',axe:'crescent-glint',aura:'native-phase-ring',orb:'disk-edge-scan',
 fireball:'corkscrew-embers',ice:'frost-rail',spark:'chain-arc',needle:'needle-tracer',
 shuriken:'blade-tip-glint',flame:'native-fire-pools',holy:'native-holy-storm',bomb:'fuse-spark',
 laser:'native-hard-light',fork:'native-palpatine',saw:'saw-tooth-spark',shield:'shield-chevrons',
 mace:'mace-metal-glint',comet:'comet-tail',slime:'native-slime-wave',bone:'bone-edge-glint',
 rose:'native-thorn-vine',void:'native-void-edge',boomer:'return-data-echo',drill:'drill-hot-tip',
 star:'star-cross-glint',bubble:'native-bubble',tooth:'blood-fang-echo',mushroom:'native-spore-cloud',
 cross:'cardinal-edge-glint',cannon:'cannon-heat-tail',boombox:'native-bass-wave',mirror:'mirror-reflection-slice',
 phoenix:'phoenix-embers',rainbow:'native-spectrum-beam'
});

function bsMat125Seed(b,salt=0){return (+b?._bsSpawnId||0)*.754877666+(+b?.spin||0)*.37+salt}
function bsMat125Angle(b){let vx=+b?.vx||0,vy=+b?.vy||0;return vx*vx+vy*vy>.01?Math.atan2(vy,vx):(+b?.angle||0)}
function bsMat125Y(b){return (+b?.y||0)-(b?.asset==='bomb'?(+b.arcY||0):0)}

function bsMat125Trail(b,col,len=8,width=1,alpha=.36,offset=0){
 let a=bsMat125Angle(b),e=b.evo?1.24:1,p=.78+.22*Math.sin((time||0)*8+bsMat125Seed(b,1));
 x.save();x.translate(b.x,bsMat125Y(b));x.rotate(a);x.globalCompositeOperation='lighter';x.lineCap='round';
 x.globalAlpha=alpha*p;x.strokeStyle=col;x.lineWidth=width*e;x.beginPath();x.moveTo(-len*e,offset);x.lineTo(-2,offset);x.stroke();
 x.globalAlpha=Math.min(1,alpha*2);x.fillStyle='#ffffff';x.fillRect(2,-.5+offset,1.5,1);x.restore()
}

function bsMat125Glint(b,col,span=5,offset=.55){
 let pulse=Math.max(0,Math.sin((time||0)*5.4+bsMat125Seed(b,2)*9)),e=b.evo?1.22:1;if(pulse<.18)return;
 x.save();x.translate(b.x,bsMat125Y(b));x.rotate((+b.angle||0)+(+b.spin||0)+offset);x.globalCompositeOperation='lighter';x.lineCap='round';
 x.globalAlpha=(.16+.48*pulse)*(b.evo?1:.82);x.strokeStyle=col;x.lineWidth=b.evo?1.25:.8;x.beginPath();x.moveTo(-span*e,1);x.lineTo(span*e,-1);x.stroke();
 x.globalAlpha=.65*pulse;x.fillStyle='#ffffff';x.fillRect(span*e-1,-1.5,1.5,1.5);x.restore()
}

function bsMat125BrokenSpark(b,col='#e8ffff'){
 let a=bsMat125Angle(b),e=b.evo?1.25:1,s=Math.sin((time||0)*19+bsMat125Seed(b,3)*11);
 x.save();x.translate(b.x,bsMat125Y(b));x.rotate(a);x.globalCompositeOperation='lighter';x.globalAlpha=b.evo?.72:.48;x.strokeStyle=col;x.lineWidth=b.evo?1.05:.7;
 x.beginPath();x.moveTo(-5*e,0);x.lineTo(-1.5*e,s*2);x.lineTo(1.5*e,-s*1.4);x.lineTo(5*e,.5);x.stroke();x.restore()
}

function bsMat125Embers(b,col='#ff8a42',long=false){
 let a=bsMat125Angle(b),e=b.evo?1.25:1,q=(time||0)*13+bsMat125Seed(b,4)*17,len=long?13:8;
 x.save();x.translate(b.x,bsMat125Y(b));x.rotate(a);x.globalCompositeOperation='lighter';
 x.globalAlpha=b.evo?.48:.30;x.strokeStyle=col;x.lineWidth=long?1.5:1;x.beginPath();x.moveTo(-len*e,0);x.lineTo(-2,0);x.stroke();
 x.fillStyle='#ffd36a';x.globalAlpha=.62;x.fillRect(-len*.72,Math.sin(q)*2,1.5,1.5);x.fillStyle='#ff5b35';x.globalAlpha=.46;x.fillRect(-len*.44,-Math.cos(q*.73)*2.4,1,1);x.restore()
}

function bsMat125ShieldChevrons(b){
 let e=b.evo?1.18:1,p=.55+.25*Math.sin((time||0)*4+bsMat125Seed(b,5)*7);
 x.save();x.translate(b.x,bsMat125Y(b));x.rotate(+b.spin||0);x.globalCompositeOperation='lighter';x.globalAlpha=p;x.strokeStyle='#7ff8ff';x.lineWidth=b.evo?1.2:.8;
 x.beginPath();x.moveTo(-6*e,-4);x.lineTo(-8*e,0);x.lineTo(-6*e,4);x.moveTo(6*e,-4);x.lineTo(8*e,0);x.lineTo(6*e,4);x.stroke();x.restore()
}

function bsMat125Echo(b,col='#75efff'){
 let a=bsMat125Angle(b),e=b.evo?1.25:1;
 x.save();x.translate(b.x,bsMat125Y(b));x.rotate(a);x.globalCompositeOperation='lighter';x.lineCap='round';x.strokeStyle=col;x.lineWidth=.8;
 x.globalAlpha=b.evo?.42:.26;x.beginPath();x.moveTo(-9*e,-2);x.lineTo(-3, -2);x.moveTo(-7*e,2);x.lineTo(-1,2);x.stroke();
 x.globalAlpha=.72;x.fillStyle='#ffffff';x.fillRect(3,-1,1,2);x.restore()
}

function bsMat125CrossGlint(b,col='#ffffff'){
 let pulse=.28+.52*Math.max(0,Math.sin((time||0)*6.2+bsMat125Seed(b,6)*5)),e=b.evo?1.22:1;
 x.save();x.translate(b.x,bsMat125Y(b));x.rotate((+b.spin||0)+(+b.angle||0));x.globalCompositeOperation='lighter';x.globalAlpha=pulse;x.strokeStyle=col;x.lineWidth=b.evo?1.15:.75;
 x.beginPath();x.moveTo(-4*e,0);x.lineTo(4*e,0);x.moveTo(0,-4*e);x.lineTo(0,4*e);x.stroke();x.restore()
}

function bsMat125Fuse(b){
 let q=(time||0)*22+bsMat125Seed(b,7)*13,y=bsMat125Y(b),e=b.evo?1.2:1;
 x.save();x.translate(b.x,y);x.globalCompositeOperation='lighter';x.globalAlpha=.72;x.strokeStyle='#ffd45f';x.lineWidth=.8;x.beginPath();x.moveTo(1,-5*e);x.lineTo(3+Math.sin(q)*1.4,-7*e);x.lineTo(4+Math.cos(q*.7),-9*e);x.stroke();
 x.fillStyle='#ffffff';x.globalAlpha=.9;x.fillRect(3+Math.sin(q)*1.4,-9*e,1.5,1.5);x.fillStyle='#ff6a35';x.globalAlpha=.55;x.fillRect(1+Math.cos(q),-7*e,1,1);x.restore()
}

// CLOCK CHIP now removes a literal ten percentage points of base cooldown per tier.
items.haste.desc='Reduces weapon cooldown 10%';

// ORBITAL DISK descriptions in both roster-copy layers promise interception. The 0.9.123
// persistent-orbit refresh accidentally omitted the shield flag; restore the authored contract.
bsBalance123Orb=(w)=>{
 let baseN=Math.min(6,1+Math.ceil(w.level*.625)),n=Math.min(8,baseN+(w.evolved?2:0)),scale=1+(w.level-1)/7,baseInner=25*scale,baseOuter=39*scale;
 bsBalance123OrbitEnsure(w,n,{radius:i=>(i&1?baseOuter:baseInner)+(w.evolved?5:0),speed:i=>(i&1?-1:1)*(1.875+(w.evolved?.40:0)),r:5.5,life:3.0,damage:.50,shield:true})
};

// This binding is called by the module-53 drawArtShot wrapper. Reassigning it here replaces
// the old family-circle fallback without adding another projectile draw wrapper.
bsDrawProjectileMaterialFx=(b)=>{
 if(!bsEffectsEnabled()||!b?.asset)return;
 switch(b.asset){
  case'wand':bsMat125Trail(b,'#79f7ff',9,.9,.38);bsMat125BrokenSpark(b,'#dfffff');break;
  case'axe':bsMat125Glint(b,'#fff3cf',6,.72);break;
  case'orb':bsMat125Glint(b,'#8ff7ff',4.5,.35);break;
  case'fireball':bsMat125Embers(b,'#ff8b3d');break;
  case'ice':bsMat125Trail(b,'#9ff6ff',10,1,.42);bsMat125CrossGlint(b,'#eaffff');break;
  case'spark':case'fork':bsMat125BrokenSpark(b,'#edffff');break;
  case'needle':bsMat125Trail(b,'#ffffff',6,.65,.44);break;
  case'shuriken':bsMat125Glint(b,'#d9ffb2',4.5,.78);break;
  case'bomb':bsMat125Fuse(b);break;
  case'saw':bsMat125Glint(b,'#fff0bd',5.5,.45);break;
  case'shield':bsMat125ShieldChevrons(b);break;
  case'mace':bsMat125Glint(b,'#ffe3f8',6,.60);break;
  case'comet':bsMat125Embers(b,'#fff2c2',true);break;
  case'bone':bsMat125Glint(b,'#ffffff',5,.25);break;
  case'boomer':bsMat125Echo(b,'#ffe36a');break;
  case'drill':bsMat125Trail(b,'#ff9d43',12,1.35,.48);break;
  case'star':bsMat125CrossGlint(b,'#fff7a8');break;
  case'tooth':bsMat125Trail(b,'#ff5570',8,1,.42);bsMat125Glint(b,'#ffffff',3,.25);break;
  case'cross':bsMat125CrossGlint(b,'#ffffff');break;
  case'cannon':bsMat125Embers(b,'#ffad58',true);break;
  case'mirror':bsMat125Echo(b,'#8ff8ff');bsMat125Glint(b,'#ffffff',4,.45);break;
  case'phoenix':bsMat125Embers(b,'#ff6552');break;
  // Aura, Flame, Holy, Laser, Slime, Rose, Void, Bubble, Mushroom, Bass and Rainbow
  // already own bespoke ring/zone/beam art. Adding a generic sprite accent would muddy it.
  default:break
 }
};

window.ByteSwarmProjectileMaterialPass={
 version:BS_PROJECTILE_MATERIAL125_VERSION,
 identities:BS_PROJECTILE_MATERIAL_IDENTITIES,
 clockChipDescription:items.haste.desc,
 genericRings:false,
 orbitalDiskInterception:true
};

// ============================================================================
// MERGED FROM: src/modules/55-apple-elemental-status-identities.js
// ============================================================================
// v0.9.126 APPLE + ELEMENTAL STATUS IDENTITIES
// Replaces the WebGL-polygonized canvas apple and the universal enemy-sized
// elemental halo with authored pickup art and status-specific silhouettes.

const BS_APPLE_STATUS126_VERSION='0.9.126';
const BS_APPLE_PICKUP_PATH='assets/apple-pickup.png';
const bsApplePickupArt126=new Image();
let bsApplePickupArt126Ready=false;

const _bsGameplayCommonAssetEntries126=bsGameplayCommonAssetEntries;
bsGameplayCommonAssetEntries=()=>{
 const entries=_bsGameplayCommonAssetEntries126();
 entries.push(bsEntry(bsApplePickupArt126,BS_APPLE_PICKUP_PATH,()=>bsApplePickupArt126Ready=true));
 return entries
};

// Both world food and exhausted-reward cards already share this binding.
// The real sprite therefore replaces the old circle in every apple presentation.
bsDrawModernApple=(cx,cy,scale=.32)=>{
 bsRequire(bsApplePickupArt126Ready&&bsImageReady(bsApplePickupArt126),'Apple pickup art is unavailable','render');
 const size=22*scale;
 x.save();x.imageSmoothingEnabled=false;
 if(scale<=.4)bsDrawPickup217(bsApplePickupArt126,0,0,bsApplePickupArt126.width,bsApplePickupArt126.height,cx-size/2,cy-size/2,size,size);else x.drawImage(bsApplePickupArt126,cx-size/2,cy-size/2,size,size);
 x.restore()
};

function bsStatus126Phase(e,salt=0){
 return (time||0)*(5.1+salt*.37)+((e?._bsSpawnId||0)*.61803398875)+(e?.wiggle||0)*.19+salt*1.73
}

function bsStatus126Icon(e,type){
 if(type==='poison'){
  bsRequire(poisonDotArtReady,'Poison status art is unavailable','render');
  const size=14;x.drawImage(poisonDotArt,e.x-size/2,e.y-e.r-18,size,size);return
 }
 bsRequire(type==='fire'||type==='ice',`Unknown elemental status art type: ${type}`,'render');
 bsRequire(elementalEffectsArtReady,'Elemental effects atlas is unavailable','render');
 const cols=13,rows=6,cw=elementalEffectsArt.width/cols,ch=elementalEffectsArt.height/rows,row=type==='fire'?0:1,col=type==='fire'?4:5,size=12;
 x.drawImage(elementalEffectsArt,col*cw,row*ch,cw,ch,e.x-size/2,e.y-e.r-17,size,size)
}

function bsStatus126Fire(e,b){
 const cols=13,rows=6,cw=elementalEffectsArt.width/cols,ch=elementalEffectsArt.height/rows,
       width=Math.max(10,b.width*.66),bottom=Math.min(e.y+e.r+4,b.bottom),phase=bsStatus126Phase(e,1),count=bsPerfCount(4,2);
 x.save();x.globalCompositeOperation='lighter';
 for(let i=0;i<count;i++){
  const side=count===1?0:(i/(count-1)-.5),flicker=.5+.5*Math.sin(phase*2.1+i*2.37),px=e.x+side*width+Math.sin(phase+i)*1.2,
        h=5.5+flicker*4.5,py=bottom-h*.62,col=10+(i&1);
  x.globalAlpha=.24+.28*flicker;
  x.drawImage(elementalEffectsArt,col*cw,0,cw,ch,px-h*.34,py-h*.52,h*.68,h);
  x.globalAlpha=.42+.30*flicker;x.fillStyle=i&1?'#ffd45c':'#ff6a32';
  x.fillRect(Math.round(px+Math.sin(phase*1.7+i)*2),Math.round(py-3-flicker*5),i&1?1:1.5,i&1?1:1.5)
 }
 x.restore()
}

// Flame Ring reuses the authored clinging-fire frames instead of stamping the old
// status icon around a glowing coded circle. Damage/tick geometry remains untouched.
function bsStatus126FirePool(ring,p,fade){
 bsRequire(elementalEffectsArtReady,'Elemental effects atlas is unavailable for Flame Ring','render');
 const cols=13,rows=6,cw=elementalEffectsArt.width/cols,ch=elementalEffectsArt.height/rows,
       phase=(time||0)*7.2+(+ring.seed||(+ring._bsSpawnId||0)*.618),radius=Math.max(8,+ring.radius||8),
       count=bsPerfCount(Math.max(10,Math.min(24,Math.round(radius*.72))),8),lifeFade=Math.min(1,p*6)*Math.min(1,(1-p)*7);
 x.save();x.globalCompositeOperation='lighter';
 for(let i=0;i<count;i++){
  const a=i*Math.PI*2/count+Math.sin(phase*.19+i)*.035,flicker=.5+.5*Math.sin(phase+i*2.37),
        rr=radius*(.88+.07*Math.sin(phase*.53+i*1.71)),px=ring.x+Math.cos(a)*rr,py=ring.y+Math.sin(a)*rr,
        h=6.5+flicker*4+(ring.evolved?1.5:0),col=10+(i&1);
  x.globalAlpha=lifeFade*(.30+.38*flicker)*Math.max(.35,fade);
  x.drawImage(elementalEffectsArt,col*cw,0,cw,ch,px-h*.34,py-h*.76,h*.68,h);
  if((i+Math.floor(phase))%3===0){x.globalAlpha=lifeFade*(.38+.22*flicker);x.fillStyle=i&1?'#ffd45c':'#ff6a32';x.fillRect(Math.round(px+Math.sin(phase+i)*2),Math.round(py-h*.85-flicker*3),1.5,1.5)}
 }
 x.restore()
}

function bsStatus126FrostShard(px,py,size,phase){
 const arm=size*(.72+.16*Math.sin(phase));
 x.beginPath();x.moveTo(px,py-arm);x.lineTo(px,py+arm);x.moveTo(px-arm,py);x.lineTo(px+arm,py);
 x.moveTo(px-arm*.58,py-arm*.58);x.lineTo(px+arm*.58,py+arm*.58);x.moveTo(px+arm*.58,py-arm*.58);x.lineTo(px-arm*.58,py+arm*.58);x.stroke()
}

function bsStatus126Ice(e,b){
 const phase=bsStatus126Phase(e,2),bottom=Math.min(e.y+e.r+3,b.bottom),width=Math.max(9,b.width*.58),count=bsPerfCount(3,2);
 x.save();x.globalCompositeOperation='lighter';x.lineCap='square';x.strokeStyle='#bff9ff';x.fillStyle='#74ddff';x.lineWidth=.75;
 for(let i=0;i<count;i++){
  const side=count===1?0:(i/(count-1)-.5),px=e.x+side*width,py=bottom-2-Math.abs(side)*2,size=2.7+(i&1)*1.2;
  x.globalAlpha=.42+.22*Math.sin(phase+i*1.9);bsStatus126FrostShard(px,py,size,phase+i);
  x.globalAlpha=.52;x.fillRect(Math.round(px-1),Math.round(py+size),2,1)
 }
 x.globalAlpha=.28;x.strokeStyle='#e8ffff';x.beginPath();x.moveTo(e.x-width*.62,bottom+1);x.lineTo(e.x-width*.24,bottom-1);x.moveTo(e.x+width*.18,bottom);x.lineTo(e.x+width*.57,bottom-2);x.stroke();x.restore()
}

function bsStatus126Poison(e,b){
 const phase=bsStatus126Phase(e,3),width=Math.max(8,b.width*.54),top=Math.max(e.y-e.r-5,b.top),bottom=Math.min(e.y+e.r+4,b.bottom),count=bsPerfCount(5,3);
 x.save();x.globalCompositeOperation='lighter';
 for(let i=0;i<count;i++){
  const lane=(i/(Math.max(1,count-1))-.5),rise=(phase*.12+i*.23)%1,px=e.x+lane*width+Math.sin(phase+i*2.2)*1.5,py=bottom-(bottom-top)*rise;
  x.translate(Math.round(px),Math.round(py));x.rotate(Math.PI/4);x.globalAlpha=.24+.28*(1-rise);x.fillStyle=i&1?'#b8ff63':'#63d93f';
  const size=i%3===0?2.2:1.4;x.fillRect(-size/2,-size/2,size,size);x.rotate(-Math.PI/4);x.translate(-Math.round(px),-Math.round(py))
 }
 x.globalAlpha=.24;x.fillStyle='#79d83e';
 x.fillRect(Math.round(e.x-width*.42),Math.round(bottom-1),Math.max(2,width*.23),2);
 x.fillRect(Math.round(e.x+width*.15),Math.round(bottom),Math.max(2,width*.18),1);
 x.restore()
}

function bsStatus126Shock(e){
 if(!bsEffectsEnabled()||!e?.stun)return;
 const b=enemyVisualBounds(e),phase=bsStatus126Phase(e,4),frame=Math.floor(phase*3),count=bsPerfCount(3,2),width=Math.max(8,b.width*.55),height=Math.max(10,b.height*.44);
 x.save();x.globalCompositeOperation='lighter';x.strokeStyle=frame&1?'#fff59a':'#9ff8ff';x.lineWidth=1;x.globalAlpha=.58;
 for(let i=0;i<count;i++){
  const side=i&1?1:-1,startX=e.x+side*width*(.52+.12*((frame+i)%3)),startY=e.y-height*.55+i*height*.38,
        dir=side*(4+((frame+i*5)%3));
  x.beginPath();x.moveTo(startX,startY);x.lineTo(startX+dir*.45,startY+2);x.lineTo(startX-dir*.18,startY+4);x.lineTo(startX+dir,startY+6);x.stroke()
 }
 x.globalAlpha=.78;x.fillStyle='#ffffff';x.fillRect(Math.round(e.x+Math.sin(phase)*width*.42),Math.round(e.y-height*.62),1.5,1.5);x.restore()
}

// Module 53's wrapper added the same filled disc + partial ring for every element.
// Replacing this binding skips that fallback while retaining the original status icons.
drawElementStatus=(e,type)=>{
 bsStatus126Icon(e,type);if(!bsEffectsEnabled()||!e)return;
 const b=enemyVisualBounds(e);
 if(type==='fire')bsStatus126Fire(e,b);
 else if(type==='ice')bsStatus126Ice(e,b);
 else if(type==='poison')bsStatus126Poison(e,b)
};

// Shock is rendered after the enemy sprite so its narrow lightning branches stay readable.
const _bsDrawArtBug126=drawArtBug;
drawArtBug=(e)=>{_bsDrawArtBug126(e);bsStatus126Shock(e)};

window.ByteSwarmAppleStatusPass={
 version:BS_APPLE_STATUS126_VERSION,
 applePath:BS_APPLE_PICKUP_PATH,
 universalStatusRings:false,
 statusIdentities:Object.freeze({fire:'clinging-flames-and-embers',ice:'foot-frost-and-crystals',poison:'rising-toxic-diamonds',shock:'jagged-electric-snaps'})
};

// ============================================================================
// MERGED FROM: src/modules/56-contextual-effects-world-snow.js
// ============================================================================
// v0.9.127 CONTEXTUAL EFFECTS + WORLD-SPACE SNOW
// Adds event-driven accents where gameplay meaning exists, retires the last large
// forced-elite oval, and leaves every optional flourish behind the EFFECTS gate.

const BS_CONTEXTUAL_EFFECTS127_VERSION='0.9.127';
const BS_CONTEXTUAL_EFFECT_COLORS=Object.freeze({
 deathRay:'#ff6fd8',magnet:'#75f5ff',firewall:'#ff793f',overclock:'#ffe66d',byteBomb:'#ff9a45',ghost:'#b9a2ff',
 crit:'#fff28a',resist:'#8fdcff',hurt:'#ff5678'
});
const bsContextBursts127=[];

function bsContext127Color(kind){return BS_CONTEXTUAL_EFFECT_COLORS[kind]||'#ffffff'}
function bsContext127Burst(kind,cx,cy,life=.34){
 if(!bsEffectsEnabled())return;
 bsContextBursts127.push({kind,x:cx,y:cy,life,maxLife:life,seed:Math.random()*9});
 if(bsContextBursts127.length>12)bsContextBursts127.shift()
}
function bsContext127Particles(kind,cx,cy,count=8,speed=48){
 if(!bsEffectsEnabled())return;
 const col=bsContext127Color(kind),n=bsPerfCount(count,Math.max(2,Math.floor(count*.45))),phase=Math.random()*Math.PI*2;
 for(let i=0;i<n;i++){let a=phase+i*Math.PI*2/n,v=speed*(.55+.45*((i*37%11)/10));bsPushParticle(cx,cy,Math.cos(a)*v,Math.sin(a)*v,rand(.18,.38),i%3===0?'#ffffff':col)}
}

// Called from the final damage convergence point. Ordinary hits stay clean; crits and
// resistance deflections get short pixel events that explain why the number changed.
function bsCombatImpactFx(e,hit){
 if(!bsEffectsEnabled()||!e||!hit)return;
 const now=time||0;
 if(hit.crit&&now-(e._bsCritFxAt127||-99)>.055){e._bsCritFxAt127=now;bsContext127Particles('crit',e.x,e.y,6,58);bsContext127Burst('crit',e.x,e.y,.26)}
 else if(hit.resisted&&now-(e._bsResistFxAt127||-99)>.12){e._bsResistFxAt127=now;bsContext127Particles('resist',e.x,e.y,4,34)}
}

function bsContext127DrawBurst(b){
 const p=1-b.life/b.maxLife,fade=Math.max(0,1-p),r0=2+p*7,r1=5+p*15,col=bsContext127Color(b.kind),count=b.kind==='crit'?8:6;
 x.save();x.translate(Math.round(b.x-camX),Math.round(b.y-camY));x.rotate(b.seed+p*.35);x.globalCompositeOperation='lighter';x.strokeStyle=col;x.lineWidth=1;x.globalAlpha=.72*fade;x.beginPath();
 for(let i=0;i<count;i++){let a=i*Math.PI*2/count,ca=Math.cos(a),sa=Math.sin(a);x.moveTo(ca*r0,sa*r0);x.lineTo(ca*r1,sa*r1)}x.stroke();
 x.globalAlpha=.82*fade;x.fillStyle='#ffffff';x.fillRect(-1,-1,2,2);x.restore()
}

function bsContext127SpecialDrop(d){
 if(!bsEffectsEnabled()||!d||!d.kind)return;
 const dx=d.x-camX,dy=d.y-camY,size=22;
 if(d.kind==='deathRay'){bsContext127Particles('firewall',d.x,d.y,4,34);return;}
 if(d.kind==='magnet'){bsContext127Particles('magnet',d.x,d.y,4,34);return;}
 if(d.kind==='firewall'){bsContext127Particles('firewall',d.x,d.y,4,34);return;}
 if(d.kind==='overclock'){bsContext127Particles('overclock',d.x,d.y,4,34);return;}
 if(d.kind==='byteBomb'){bsContext127Particles('byteBomb',d.x,d.y,4,34);return;}
 if(d.kind==='ghost'){bsContext127Particles('ghost',d.x,d.y,4,34);return;}
 // Keep older drop glint utility alive when this module loads before drop-pass.
 const fallback = typeof bsPickupGlint217==='function' ? bsPickupGlint217 : bsDrawMaterialSparkle;
 if(typeof bsPickupGlint217==='function')return bsPickupGlint217(dx,dy,size);
 bsDrawMaterialSparkle(dx+size*.15,dy-size*.2,(dx+dy)*.003,'#e9ffbf',.42);
}
function bsContext127DamagedInteractable(o){
 if(o.hp!==1)return;
 let sx=o.x-camX,sy=o.y-camY,phase=(time||0)*19+o.artId*2.3,col=bsInteractableLightInfo.get(o.artId)?.color||'#8feaff';
 x.save();x.translate(Math.round(sx),Math.round(sy-5));x.globalCompositeOperation='lighter';x.strokeStyle=col;x.lineWidth=1;x.globalAlpha=.45+.25*Math.sin(phase);x.beginPath();x.moveTo(-6,-7);x.lineTo(-2,-2);x.lineTo(-5,2);x.lineTo(1,6);x.moveTo(3,-8);x.lineTo(1,-3);x.lineTo(6,0);x.stroke();x.fillStyle='#ffffff';x.fillRect(Math.round(Math.sin(phase)*7),-10,1,1);x.restore()
}

const _bsDrawObjects127=bsDrawObjects;
bsDrawObjects=()=>{
 _bsDrawObjects127();if(!bsPcgElementsEnabled193()||!bsEffectsEnabled()||scene!=='play')return;
 for(const o of interactables){if(!bsWorldPointVisible(o.x,o.y,42))continue;bsContext127DamagedInteractable(o);let info=bsInteractableLightInfo.get(o.artId);if(info)bsDrawMaterialSparkle(o.x-camX-8+info.nx*16,o.y-camY-14+info.ny*16,o.artId*.071+(o.x+o.y)*.001,info.color,.58)}
 for(const d of specialDrops)if(bsWorldPointVisible(d.x,d.y,36))bsContext127SpecialDrop(d);
 for(const b of bsContextBursts127)if(bsWorldPointVisible(b.x,b.y,38))bsContext127DrawBurst(b)
};

const _bsTriggerPowerup127=bsTriggerPowerup;
bsTriggerPowerup=(kind)=>{let result=_bsTriggerPowerup127(kind);if(bsEffectsEnabled()){bsContext127Particles(kind,player.x,player.y-4,12,68);bsContext127Burst(kind,player.x,player.y-4,.42)}return result};

const _bsUpdateContext127=update;
update=(dt)=>{let result=_bsUpdateContext127(dt);for(const b of bsContextBursts127)b.life-=dt;bsCompactInPlace(bsContextBursts127,b=>b.life>0);return result};

const _bsHurtContext127=hurt;
hurt=(n,...args)=>{let hp=player?.hp,was=scene,result=_bsHurtContext127(n,...args);if(bsEffectsEnabled()&&was==='play'&&player&&player.hp<hp){bsContext127Particles('hurt',player.x,player.y-7,7,52);bsContext127Burst('hurt',player.x,player.y-7,.24)}return result};

// The authored apple keeps its full menu-card size, while world food uses the .32 default.
const _bsDrawModernApple127=bsDrawModernApple;
bsDrawModernApple=(cx,cy,scale=.32)=>{_bsDrawModernApple127(cx,cy,scale);if(bsEffectsEnabled()&&scene==='play'&&scale<=.4)bsDrawMaterialSparkle(cx+2.5,cy-3,(cx+cy)*.003,C.green,.42)};

function bsContext127LeaderGlint(e){
 if(!bsEffectsEnabled()||!e||(e.boss!==true&&e.elite!==true))return;
 let b=enemyVisualBounds(e),phase=(time||0)*23+(e._bsSpawnId||0),right=b.right-2,top=b.top+2;
 x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.28+.28*Math.max(0,Math.sin(phase));x.fillStyle=e.boss?C.pink:C.orange;x.fillRect(Math.round(right-6),Math.round(top),6,1);x.fillRect(Math.round(right),Math.round(top),1,5);x.fillStyle='#ffffff';x.fillRect(Math.round(right-1),Math.round(top),1,1);x.restore()
}
const _drawArtBugContext127=drawArtBug;
drawArtBug=(e)=>{_drawArtBugContext127(e);bsContext127LeaderGlint(e)};
const _drawMinuteEliteContext127=drawMinuteElite;
drawMinuteElite=(e,...args)=>{let result=_drawMinuteEliteContext127(e,...args);bsContext127LeaderGlint(e);return result};

function bsContext127PriorityMarker(e){
 let b=enemyVisualBounds(e),pad=3,top=b.top-camY-pad,bottom=b.bottom-camY+pad,left=b.left-camX-pad,right=b.right-camX+pad,arm=Math.max(4,Math.min(9,b.width*.20)),pulse=.72+.28*Math.sin((time||0)*5.4+(e.wiggle||0));
 if(right<0||left>W||bottom<48||top>H)return;
 x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.62+.20*pulse;x.strokeStyle=C.yellow;x.lineWidth=1.25;x.lineCap='square';x.beginPath();
 x.moveTo(left+arm,top);x.lineTo(left,top);x.lineTo(left,top+arm);x.moveTo(right-arm,top);x.lineTo(right,top);x.lineTo(right,top+arm);
 x.moveTo(left,bottom-arm);x.lineTo(left,bottom);x.lineTo(left+arm,bottom);x.moveTo(right,bottom-arm);x.lineTo(right,bottom);x.lineTo(right-arm,bottom);x.stroke();
 if(bsEffectsEnabled()){let scan=left+((time||0)*28%Math.max(1,right-left));x.globalAlpha=.38*pulse;x.fillStyle=C.orange;x.fillRect(Math.round(scan),Math.round(top-2),2,1)}x.restore()
}

// Suppress the old renderer's enemy-sized ellipse, then restore the data flag and draw
// compact corner brackets after the world pass. The marker remains readable with EFFECTS OFF.
const _drawGameContext127=drawGame;
drawGame=()=>{
 const priority=[];for(const e of enemies)if(e?.outline&&e.hp>0){priority.push(e);e.outline=false}
 let result;try{result=_drawGameContext127()}finally{for(const e of priority)e.outline=true}
 if(scene==='play')for(const e of priority)bsContext127PriorityMarker(e);return result
};

window.ByteSwarmContextualEffectsPass={
 version:BS_CONTEXTUAL_EFFECTS127_VERSION,appleWorldScale:.32,snowSpace:'world-wrapped',genericPriorityEllipse:false,
 effects:Object.freeze(['critical-slashes','resistance-deflection','powerup-bursts','drop-signals','interactable-crackle','rare-gem-glint','elite-corner-glint'])
};

// ============================================================================
// MERGED FROM: src/modules/57-dash-meta-end-screen-parity.js
// ============================================================================
// v0.9.129 CONFIRM DASH + META ECONOMY + SMOOTH CAMERA + END-SCREEN INPUT PARITY
// Confirm is a gameplay action now: a short collision-aware dash in the current movement
// direction. Dash cooldown reduction has one shared hard cap, regardless of whether the
// source is permanent meta progression or a future in-run skill.

const BS_DASH128_VERSION='0.9.129';
const BS_DASH128_BASE_COOLDOWN=10;
const BS_DASH128_MAX_REDUCTION=.05;
const BS_DASH128_META_REDUCTION_PER_LEVEL=.0025;
const BS_DASH128_BODY_WIDTHS=5;
const BS_DASH128_META_COST_FACTOR=10;
const BS_DASH128_CAMERA_LERP_SECONDS=1;

let bsEndRunSelection128=0,bsEndRunScene128='',bsDashCamera128=null;
window.ByteSwarmEndRunActions128=true;

function bsNormalizeDashSave128(){
 saved.dashCooldown=Math.max(0,Math.min(20,Math.floor(+saved.dashCooldown||0)));
 saved.tutorialSeen=Object.assign({dash:false},saved.tutorialSeen||{});
 return saved
}
bsNormalizeDashSave128();save();
const _bsLoad128=load;
load=()=>{let result=_bsLoad128();bsNormalizeDashSave128();save();return result};

if(!metaOptions.some(v=>v[1]==='dashCooldown')){
 metaOptions.splice(Math.max(0,metaOptions.length-1),0,['DASH COOLDOWN -0.25%','dashCooldown'])
}

// Corruption and Dash Cooldown raised the ordinary 20-level tree count from 10 to 12.
// 10 trees * 12 cost factor === 12 trees * 10 cost factor, so full-meta completion keeps
// the exact original 344,400-coin ordinary-tree spend. Rerolls retain their bespoke curve.
const _bsMetaCost128=metaCost;
metaCost=(key)=>key==='rerolls'?_bsMetaCost128(key):Math.floor(BS_DASH128_META_COST_FACTOR*Math.pow((+saved[key]||0)+1,2));

function bsDashCooldownReduction128(){
 const meta=Math.max(0,+saved.dashCooldown||0)*BS_DASH128_META_REDUCTION_PER_LEVEL;
 const runSkill=Math.max(0,+player?.dashCooldownReduction||0);
 return Math.min(BS_DASH128_MAX_REDUCTION,meta+runSkill)
}
function bsDashCooldownDuration128(){return BS_DASH128_BASE_COOLDOWN*(1-bsDashCooldownReduction128())}
function bsNormalizeDashPlayer128(){
 if(!player)return;
 player.dashCooldown=Math.max(0,Number.isFinite(+player.dashCooldown)?+player.dashCooldown:0);
 player.dashCooldownReduction=Math.max(0,Number.isFinite(+player.dashCooldownReduction)?+player.dashCooldownReduction:0);
 let lx=+player.dashLastX||0,ly=+player.dashLastY||0,q=Math.hypot(lx,ly);
 if(q>.001){player.dashLastX=lx/q;player.dashLastY=ly/q}
 else{player.dashLastX=player.face<0?-1:1;player.dashLastY=0}
}
for(const key of ['dashCooldown','dashCooldownReduction','dashLastX','dashLastY'])if(!CHECKPOINT_PLAYER_FIELDS.includes(key))CHECKPOINT_PLAYER_FIELDS.push(key);

const _bsReset128=reset;
reset=()=>{bsDashCamera128=null;let result=_bsReset128();bsNormalizeDashPlayer128();return result};
const _bsResume128=resume;
resume=(...args)=>{
 bsDashCamera128=null;
 const result=_bsResume128(...args),finish=value=>{if(scene==='play')bsNormalizeDashPlayer128();return value};
 return result&&typeof result.then==='function'?result.then(finish):finish(result)
};

function bsDashResetGhost128(g){
 if(typeof bsResetTrailGhost==='function')return bsResetTrailGhost(g);
 delete g.bsDashAnchor;delete g.bsDashFromX;delete g.bsDashFromY;delete g.bsDashCollapseX;delete g.bsDashCollapseY;
 return g
}
function bsDashReleaseTrail128(){
 if(typeof bsReleaseOldestTrail==='function')return bsReleaseOldestTrail();
 if(playerGhosts.length)bsPoolRelease('ghost',playerGhosts.shift())
}
function bsDashFx128(fromX,fromY,toX,toY,dir){
 const trailAmount=typeof bsMotionTrailAmount==='function'?bsMotionTrailAmount():1,trailCount=trailAmount<=0?0:Math.max(1,Math.ceil(5*trailAmount)),trailLife=typeof bsMotionTrailLife==='function'?bsMotionTrailLife():(typeof BS_PLAYER_TRAIL_LIFE==='number'?BS_PLAYER_TRAIL_LIFE:.72),trailMax=typeof bsMotionTrailMax==='function'?bsMotionTrailMax():(typeof BS_PLAYER_TRAIL_MAX==='number'?BS_PLAYER_TRAIL_MAX:18);
 if(trailCount){
  const g=bsDashResetGhost128(bsPoolTake('ghost'));
  g.x=g.bsDashFromX=fromX;g.y=g.bsDashFromY=fromY;g.bsDashAnchor=true;g.t=g.maxT=1.5;g.face=Math.abs(dir.x)>.05?(dir.x<0?-1:1):(player.face||1);playerGhosts.push(g)
 }
 for(let i=1;i<=trailCount;i++){
  const t=i/(trailCount+1),g=bsDashResetGhost128(bsPoolTake('ghost'));g.x=fromX+(toX-fromX)*t;g.y=fromY+(toY-fromY)*t;g.t=g.maxT=Math.max(.12,trailLife-i*.025);g.face=Math.abs(dir.x)>.05?(dir.x<0?-1:1):(player.face||1);playerGhosts.push(g)
 }
 while(playerGhosts.length>trailMax)bsDashReleaseTrail128();
 if(typeof bsEffectsEnabled==='function'&&!bsEffectsEnabled())return;
 const actual=Math.hypot(toX-fromX,toY-fromY),steps=Math.max(3,Math.min(9,Math.ceil(actual/10)));
 for(let i=0;i<steps;i++){
  const t=(i+.5)/steps,px=fromX+(toX-fromX)*t,py=fromY+(toY-fromY)*t,side=(i&1?1:-1)*(3+(i%3));
  bsPushParticle(px-dir.y*side,py+dir.x*side,-dir.x*rand(20,52)-dir.y*side*2,-dir.y*rand(20,52)+dir.x*side*2,rand(.18,.34),i&1?C.cyan:C.white)
 }
}
function bsTryDash128(){
 if(scene!=='play'||!player||player.dashCooldown>0||bsStatusActive('stun'))return false;
 const dir=bsDashInputVector128(),fromX=player.x,fromY=player.y,cameraFromX=camX,cameraFromY=camY,distance=Math.max(8,(+player.r||7)*2)*BS_DASH128_BODY_WIDTHS,steps=10,step=distance/steps,stageSeed=(((stage%20)+20)%20)+1;
 player.dashLastX=dir.x;player.dashLastY=dir.y;
 for(let i=0;i<steps;i++){
  player.x+=dir.x*step;player.y+=dir.y*step;
  resolvePlayerDecorCollision(stageSeed)
 }
 // Preserve the pre-dash view as an offset from the new player-centered camera target.
 // Normal tracking continues underneath while this offset linearly decays, so continued
 // movement cannot create a second snap when the one-second catch-up completes.
 bsDashCamera128={x:cameraFromX-(player.x-W/2),y:cameraFromY-(player.y-H/2),elapsed:0};
 player.dashCooldown=bsDashCooldownDuration128();player.move=1;if(Math.abs(dir.x)>.05)player.face=dir.x<0?-1:1;
 bsDashFx128(fromX,fromY,player.x,player.y,dir);shake=Math.max(shake,1.2);beep(185,.075,'sawtooth',.085);
 if(typeof tutorialOnce==='function')tutorialOnce('dash','DASH RECHARGES AUTOMATICALLY · LEAVE YOURSELF A LANDING ROUTE');
 return true
}

function bsSyncEndRunScene128(){
 const end=scene==='dead'||scene==='victory'?scene:'';
 if(end!==bsEndRunScene128){bsEndRunScene128=end;bsEndRunSelection128=0}
}
function bsReturnToTitle128(){scene='title';selected=0;titleSaveOpen=false;bsEndRunScene128='';bsEndRunSelection128=0;bsDashCamera128=null;uiBlip()}
function bsClearEndRunInput128(){
 for(const key of ['Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','p'])pressed[key]=false
}

const _bsUpdate128=update;
update=(dt)=>{
 bsSyncEndRunScene128();
 // The result screen is a real menu now, not a four-second interstitial.
 if(scene==='victory')return _bsUpdate128(0);
 if(scene==='play'&&player){
  const dir=bsDashInputVector128();if(Math.hypot(dir.x,dir.y)>.08){player.dashLastX=dir.x;player.dashLastY=dir.y}
  player.dashCooldown=Math.max(0,(+player.dashCooldown||0)-dt)
 }
 const result=_bsUpdate128(dt);
 if(scene==='play'&&bsDashCamera128){
  bsDashCamera128.elapsed=Math.min(BS_DASH128_CAMERA_LERP_SECONDS,bsDashCamera128.elapsed+Math.max(0,dt));
  const t=bsDashCamera128.elapsed/BS_DASH128_CAMERA_LERP_SECONDS;
  camX+=bsDashCamera128.x*(1-t);camY+=bsDashCamera128.y*(1-t);
  if(t>=1)bsDashCamera128=null
 }else if(scene!=='play')bsDashCamera128=null;
 bsSyncEndRunScene128();return result
};

function bsDrawDashHud128(){
 if(scene!=='play'||!player)return;
 const cooldown=Math.max(0,+player.dashCooldown||0),duration=bsDashCooldownDuration128(),ready=cooldown<=.001,px=8,py=H-16,pw=84,ph=10,fill=ready?1:Math.max(0,1-cooldown/duration);
 x.save();rect(px,py,pw,ph,C.ink);x.strokeStyle=ready?C.cyan:C.muted;x.lineWidth=1;x.strokeRect(px+.5,py+.5,pw-1,ph-1);rect(px+2,py+ph-3,(pw-4)*fill,1,ready?C.cyan:C.blue);text(ready?'DASH READY':`DASH ${cooldown.toFixed(1)}s`,px+pw/2,py+ph/2,5,ready?C.cyan:C.white,'center');x.restore()
}
const _bsDrawGame128=drawGame;
drawGame=()=>{_bsDrawGame128();bsDrawDashHud128()};

const _bsDrawRunSummary128=drawRunSummary;
drawRunSummary=(result)=>{
 bsSyncEndRunScene128();_bsDrawRunSummary128(result);
 if(result==='victory')drawBigButton(120,212,240,20,'TITLE',true,C.yellow);
 else{
  drawBigButton(120,207,240,18,'TRY AGAIN',bsEndRunSelection128===0,bsEndRunSelection128===0?C.yellow:C.muted);
  drawBigButton(120,230,240,18,'TITLE',bsEndRunSelection128===1,bsEndRunSelection128===1?C.yellow:C.muted)
 }
 const hint=activeInput==='controller'?'D-PAD / STICK: SELECT · A: CONFIRM · B: TITLE':activeInput==='touch'?'TAP A BUTTON':'ARROWS: SELECT · ENTER: CONFIRM · P: TITLE';
 text(hint,W/2,260,5,C.muted,'center')
};

window.ByteSwarmDashPass={
 version:BS_DASH128_VERSION,baseCooldown:BS_DASH128_BASE_COOLDOWN,maxReduction:BS_DASH128_MAX_REDUCTION,bodyWidths:BS_DASH128_BODY_WIDTHS,
 cooldownReduction:bsDashCooldownReduction128,cooldownDuration:bsDashCooldownDuration128,tryDash:bsTryDash128,
 cameraLerpSeconds:BS_DASH128_CAMERA_LERP_SECONDS,metaCostFactor:BS_DASH128_META_COST_FACTOR,ordinaryTreeSpend:12*BS_DASH128_META_COST_FACTOR*2870,endSelection:()=>bsEndRunSelection128
};
