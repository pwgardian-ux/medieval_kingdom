'use strict';
/* ══════════════════════════════════════════════════════════════
   battle-engine.js v3.5 — فایل کامل (جایگزین کل فایل)
   شامل: دژ طلایی · رویداد صلح/کریستال · معادن · جاسوسی عمیق ·
   پیشرفت AI · سپر صلح · SmartAI
   ══════════════════════════════════════════════════════════════ */
const BattleEngine = (function(){

const CFG = {
  WORLD_KEY:'medievalKingdom_warworld',
  GEM_RATE:100/60,
  MARCH_SPEED:1.5, LOG_PER_LVL:.08, DEF_BONUS:1.35, VAULT_CAP:12000,
  AI_PROD:{wood:22,stone:18,iron:9,food:26,gold:30},
  AI_RECRUIT_EVERY:40,
  RECRUIT_COST:{
    swordsman:{food:20,gold:15}, spearman:{food:25,wood:15,gold:20},
    archer:{wood:35,gold:30}, cavalry:{food:60,iron:25,gold:70},
    knight:{food:120,iron:90,gold:180}
  },
  AI_CAP:{swordsman:170,spearman:90,archer:90,cavalry:45,knight:15},
  AI_WAVE_MIN:80, AI_WAVE_MAX:150, AI_POWER_PCT:[.15,.35], AI_SPY_CD:45,
  STEAL_PCT:.08, STEAL_CAP:3500,
  WOUND_BASE:.35, WOUND_PER_MED:.05, WOUND_CAP:.60,
  HEAL_BASE:75, HEAL_MED:.12,
  CENTER_GARRISON:{swordsman:280,spearman:110,archer:80,knight:30},
  SCOUT_BASE_SPEED:16, SCOUT_LVL_SPEED:.5,
  SCOUT_BASE_MAX:3, SCOUT_PER_LVL:1, SCOUT_REGEN:20*60,
  ROBBER_INTERVAL:180, ROBBER_MAX:5, ROBBER_LIFETIME:600,
  ROBBER_R_MIN:26, ROBBER_R_MAX:84,
  ROBBER_MIN_DIST_CASTLE:26, ROBBER_MIN_DIST_CENTER:24, ROBBER_MIN_DIST_CAMP:16,
  ROBBER_GARRISON_CAP:260,
  ROBBER_LOOT:{
    small:{wood:[700,1400],stone:[600,1200],iron:[300,700],food:[700,1400],gold:[900,1700]},
    medium:{wood:[1800,3200],stone:[1500,2800],iron:[800,1600],food:[1800,3200],gold:[2100,3900]},
    large:{wood:[3800,6500],stone:[3200,5500],iron:[1800,3200],food:[3800,6500],gold:[4600,7600]}
  },
  OUTPOST:{MAX:5,RADIUS:120,MIN_CASTLE:15,MIN_CENTER:22,MIN_ROBBER:10,MIN_OUTPOST:9,MIN_GIANT:16,MIN_GOLDEN:26},
  GIANT:{x:70,z:64},
  GOLDEN:{x:-92,z:92},
  EVENT:{PERIOD:24*3600*1000, GEMS:500},
  EVENTS:{PEACE_DUR:600,CRYSTAL_DUR:900,CRYSTAL_RATE:60,CRYSTAL_MINES:4},
  MAX_ROUNDS:12, MAX_PLAYER_MARCHES:4
};
const UNITS = {
  swordsman:{name:'شمشیرزن',icon:'🗡️',atk:12,def:10,hp:110,spd:1.0},
  spearman:{name:'نیزه‌دار',icon:'🛡️',atk:10,def:18,hp:135,spd:.95},
  archer:{name:'کماندار',icon:'🏹',atk:14,def:5,hp:70,spd:1.0},
  cavalry:{name:'سواره‌نظام',icon:'🐎',atk:26,def:14,hp:190,spd:1.7},
  knight:{name:'شوالیه',icon:'⚔️',atk:45,def:34,hp:380,spd:1.15},
  royalGuard:{name:'محافظ سلطنتی',icon:'⚜️',atk:85,def:70,hp:750,spd:1.0},
  imperialGuard:{name:'محافظ امپراتوری',icon:'👑',atk:22,def:26,hp:260,spd:1.0}
};
const ORDER = ['spearman','knight','royalGuard','swordsman','cavalry','archer'];
const FACS = {
  player:{name:'شما',color:'#06b6d4'}, ai1:{name:'ارتش سرخ',color:'#ef4444'},
  ai2:{name:'ارتش زرین',color:'#f59e0b'}, ai3:{name:'ارتش زمرد',color:'#10b981'},
  neutral:{name:'گارنیسون بی‌طرف',color:'#94a3b8'},
  robber:{name:'راهزنان',color:'#a1a1aa'},
  golden:{name:'امپراتوری طلایی',color:'#fbbf24'}
};
const POS = {player:{x:8,z:60},ai1:{x:-6,z:-63},ai2:{x:-62,z:12},ai3:{x:63,z:-10},center:{x:0,z:0},golden:{x:-92,z:92}};
const NAMES = {player:'قلعهٔ شما',ai1:'قلعهٔ سرخ',ai2:'قلعهٔ زرین',ai3:'قلعهٔ زمرد',center:'قلعهٔ مرکزی',golden:'دژ امپراتوری طلایی'};
const TIER_FA = {small:'کوچک',medium:'متوسط',large:'خطرناک'};
const TRACKED = ['player','ai1','ai2','ai3'];

/* ── ابزار ── */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function num(v,d,min,max){v=Number(v);if(!isFinite(v))v=d;return Math.min(max,Math.max(min,v))}
function toFa(s){return String(s)}
const fa=toFa;
function count(t){let n=0;for(const k in t)n+=t[k]||0;return n}
function upow(t){const u=UNITS[t];return u.atk+u.def+u.hp/10}
function power(t){let p=0;for(const k in t)if(UNITS[k])p+=upow(k)*(t[k]||0);return p}
function addT(a,b){for(const k in b)a[k]=(a[k]||0)+b[k]}
function subT(a,b){const r={};for(const k in a)r[k]=Math.max(0,(a[k]||0)-(b[k]||0));return r}
function diffT(b,a){const r={};for(const k in b){const d=(b[k]||0)-(a[k]||0);if(d>0)r[k]=d}return r}
function dist(a,b){return Math.hypot(POS[a].x-POS[b].x,POS[a].z-POS[b].z)}
function marchSpeed(t,w){let m=10;
  for(const k in t)if((t[k]||0)>0&&UNITS[k])m=Math.min(m,UNITS[k].spd);
  return CFG.MARCH_SPEED*(1+CFG.LOG_PER_LVL*((w&&w.levels&&w.levels.logistics)||0))*(m<10?m:1)}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function weightedPick(arr){let s=0;for(const a of arr)s+=Math.max(0,a.w);if(s<=0)return arr[0];
  let r=Math.random()*s;for(const a of arr){r-=Math.max(0,a.w);if(r<=0)return a}return arr[arr.length-1]}
function weightedType(mix){const arr=[];for(const t in mix)arr.push({t,w:mix[t]});return weightedPick(arr).t}

/* ── هدف‌ها ── */
function resolveTarget(w,id){
  const mn=w.crystal&&w.crystal.mines&&w.crystal.mines.find(x=>x.id===id);
  if(mn)return{x:mn.x,z:mn.z,kind:'mine',obj:mn};
  const rb=w.robbers&&w.robbers.find(r=>r.id===id);
  if(rb)return{x:rb.x,z:rb.z,kind:'robber',obj:rb};
  const c=w.castles[id];
  if(c)return{x:POS[id].x,z:POS[id].z,kind:'castle',obj:c};
  return null;
}
function label(w,id){
  if(id&&id.indexOf('robber_')===0){
    const rb=w.robbers&&w.robbers.find(r=>r.id===id);
    return rb?('کمپ راهزنان '+TIER_FA[rb.tier]):'کمپ راهزنان';
  }
  if(id&&id.indexOf('mine_')===0)return'معدن کریستال آبی';
  return NAMES[id]||id;
}
function targetPos(w,id){const t=resolveTarget(w,id);return t?{x:t.x,z:t.z}:null}

/* ── اسکات ── */
function scoutSpeed(w){return CFG.SCOUT_BASE_SPEED*(1+((w.levels&&w.levels.scout)||0)*CFG.SCOUT_LVL_SPEED)}
function scoutMax(w){return CFG.SCOUT_BASE_MAX+((w.levels&&w.levels.scout)||0)*CFG.SCOUT_PER_LVL+(w.scoutBonus||0)}
function spyETA(w,target){const t=resolveTarget(w,target);if(!t)return 0;
  return Math.hypot(POS.player.x-t.x,POS.player.z-t.z)/scoutSpeed(w)}
function spyOn(w,target,now){
  if(target==='player')return{ok:false,why:'own'};
  const t=resolveTarget(w,target);
  if(!t)return{ok:false,why:'target'};
  if(t.kind==='castle'&&t.obj.owner==='player')return{ok:false,why:'own'};
  if((w.spies|0)<1)return{ok:false,why:'spies'};
  w.spies--;
  const eta=spyETA(w,target);
  w.scoutMissions.push({id:uid(),target,tx:t.x,tz:t.z,departAt:now,arriveAt:now+eta*1000,phase:'out'});
  addLog(w,null,'🕵️','اسکات به '+label(w,target)+' اعزام شد','player',true);
  return{ok:true,eta:Math.round(eta)};
}
function scoutPos(m,now){
  const p=clamp((now-m.departAt)/Math.max(1,m.arriveAt-m.departAt),0,1);
  const T={x:m.tx||0,z:m.tz||0};
  const A=m.phase==='out'?POS.player:T, B=m.phase==='out'?T:POS.player;
  return{x:A.x+(B.x-A.x)*p,z:A.z+(B.z-A.z)*p,p,dir:Math.atan2(B.x-A.x,B.z-A.z)};
}

/* ── جهان ── */
function newWorld(levels){
  const now=Date.now(),V=()=>({wood:1200,stone:1000,iron:500,food:1200,gold:1500});
  const mkAI=()=>({garrison:{swordsman:110,archer:45},vault:V(),nextRecruit:now+30000});
  const w={v:9,lastTick:now,
    levels:{medicine:(levels&&levels.medicine)||0,scout:(levels&&levels.scout)||0,
            logistics:(levels&&levels.logistics)||0},
    castles:{
      player:{owner:'player',garrison:{},vault:null},
      ai1:Object.assign({owner:'ai1'},mkAI()),
      ai2:Object.assign({owner:'ai2'},mkAI()),
      ai3:Object.assign({owner:'ai3'},mkAI()),
      center:{owner:'neutral',garrison:{...CFG.CENTER_GARRISON},vault:null},
      golden:{owner:'golden',garrison:{imperialGuard:500},vault:null}
    },
    playerHome:{},marches:[],wounded:[],gemAccrued:0,reports:[],log:[],
    spies:CFG.SCOUT_BASE_MAX,spyAcc:0,scoutMissions:[],intel:{},
    robbers:[],outposts:[],robberNextAt:now+CFG.ROBBER_INTERVAL*1000,
    scoutBonus:0,shield:0,rage:0,aiSpyCD:{ai1:0,ai2:0,ai3:0},
    justice:0,peaceUntil:0,shieldUntil:0,
    aiCrystals:{ai1:0,ai2:0,ai3:0},
    aiProg:{ai1:{lvl:1,tech:0,next:now+200000},ai2:{lvl:1,tech:0,next:now+260000},ai3:{lvl:1,tech:0,next:now+230000}},
    crystal:{active:false,endsAt:0,mines:[],nextId:1},
    eventStart:now,eventRound:1,eventKills:{player:0,ai1:0,ai2:0,ai3:0},
    nextWave:{ai1:now+70000,ai2:now+110000,ai3:now+150000},
    stats:{kills:0,dead:0,gems:0,loot:0,stolen:0}};
  spawnRobber(w,now);spawnRobber(w,now);
  return w;
}
function save(w){try{localStorage.setItem(CFG.WORLD_KEY,JSON.stringify(w))}catch(e){}}
function load(){
  try{
    const r=localStorage.getItem(CFG.WORLD_KEY);if(!r)return null;
    const w=JSON.parse(r);if(!w||!w.castles||!w.castles.center)return null;
    const now=Date.now();
    for(const cid in w.castles){const c=w.castles[cid];
      c.owner=FACS[c.owner]?c.owner:(cid==='center'?'neutral':cid);
      c.garrison=c.garrison||{};for(const t of ORDER)c.garrison[t]=Math.floor(num(c.garrison[t],0,0,1e6));
      if(cid!=='player'&&cid!=='center'&&cid!=='golden'&&!c.vault)c.vault={wood:0,stone:0,iron:0,food:0,gold:0};
      if(c.vault)for(const k in c.vault)c.vault[k]=num(c.vault[k],0,0,CFG.VAULT_CAP);
      c.nextRecruit=num(c.nextRecruit,now,0,now+6e5);
    }
    if(!w.castles.golden)w.castles.golden={owner:'golden',garrison:{imperialGuard:500},vault:null};
    w.playerHome=w.playerHome||{};for(const t of ORDER)w.playerHome[t]=Math.floor(num(w.playerHome[t],0,0,1e6));
    w.marches=(Array.isArray(w.marches)?w.marches:[]).filter(m=>m&&POS[m.from]&&m.troops);
    for(const m of w.marches){
      if(m.to&&m.to.indexOf('robber_')===0){const rb=(w.robbers||[]).find(r=>r.id===m.to);
        if(rb)m.toPos={x:rb.x,z:rb.z}}
      else if(m.to&&m.to.indexOf('mine_')===0){const mn=(w.crystal&&w.crystal.mines||[]).find(x=>x.id===m.to);
        if(mn)m.toPos={x:mn.x,z:mn.z}}
      else if(m.kind==='outpost'||m.kind==='outpostReinforce'){if(!m.toPos)m.toPos={x:0,z:60}}
      else if(POS[m.to])m.toPos={x:POS[m.to].x,z:POS[m.to].z};
    }
    w.wounded=(Array.isArray(w.wounded)?w.wounded:[]).filter(x=>x&&UNITS[x.type]&&x.count>0);
    w.levels=w.levels||{};
    w.levels.medicine=num(w.levels.medicine!=null?w.levels.medicine:w.medLvl,0,0,5);
    w.levels.scout=num(w.levels.scout,0,0,5);
    w.levels.logistics=num(w.levels.logistics,0,0,5);
    w.spies=num(w.spies,CFG.SCOUT_BASE_MAX,0,99);
    w.spyAcc=num(w.spyAcc,0,0,CFG.SCOUT_REGEN);
    w.scoutBonus=num(w.scoutBonus,0,0,50);
    w.shield=num(w.shield,0,0,1);w.rage=num(w.rage,0,0,1);
    w.aiSpyCD=w.aiSpyCD||{};for(const f of ['ai1','ai2','ai3'])w.aiSpyCD[f]=num(w.aiSpyCD[f],0,0,now+1e7);
    w.scoutMissions=(Array.isArray(w.scoutMissions)?w.scoutMissions:[])
      .filter(m=>m&&m.target&&isFinite(m.tx)&&isFinite(m.tz));
    w.robbers=(Array.isArray(w.robbers)?w.robbers:[])
      .filter(rb=>rb&&rb.id&&isFinite(rb.x)&&isFinite(rb.z)).slice(0,CFG.ROBBER_MAX);
    for(const rb of w.robbers){
      rb.tier=TIER_FA[rb.tier]?rb.tier:'small';
      rb.garrison=rb.garrison||{};for(const t of ORDER)rb.garrison[t]=Math.floor(num(rb.garrison[t],0,0,1e6));
      rb.vault=rb.vault||{};for(const k in CFG.ROBBER_LOOT.small)rb.vault[k]=num(rb.vault[k],0,0,1e6);
      rb.expireAt=num(rb.expireAt,now+60000,0,now+36e5);
    }
    w.outposts=(Array.isArray(w.outposts)?w.outposts:[])
      .filter(o=>o&&isFinite(o.x)&&isFinite(o.z)&&Math.abs(o.x)<=130&&Math.abs(o.z)<=130).slice(0,CFG.OUTPOST.MAX);
    for(const o of w.outposts){o.id=o.id||('out_'+uid());o.garrison=o.garrison||{};
      for(const t of ORDER)o.garrison[t]=Math.floor(num(o.garrison[t],0,0,1e6))}
    w.robberNextAt=num(w.robberNextAt,now,0,now+6e5);
    w.justice=num(w.justice,0,0,100);
    w.peaceUntil=num(w.peaceUntil,0,0,now+36e5);
    w.shieldUntil=num(w.shieldUntil,0,0,now+36e5);
    w.aiCrystals=w.aiCrystals||{};for(const f of ['ai1','ai2','ai3'])w.aiCrystals[f]=num(w.aiCrystals[f],0,0,1e6);
    w.aiProg=w.aiProg||{};for(const f of ['ai1','ai2','ai3']){
      const p=w.aiProg[f]||{lvl:1,tech:0,next:now+200000};
      p.lvl=num(p.lvl,1,1,20);p.tech=num(p.tech,0,0,10);p.next=num(p.next,now,0,now+36e5);
      w.aiProg[f]=p}
    w.crystal=w.crystal||{active:false,endsAt:0,mines:[],nextId:1};
    if(!Array.isArray(w.crystal.mines))w.crystal.mines=[];
    w.crystal.mines=w.crystal.mines.filter(m=>m&&isFinite(m.x)&&isFinite(m.z));
    for(const m of w.crystal.mines){
      m.owner=FACS[m.owner]?m.owner:null;
      m.garrison=m.garrison||{};for(const t of ORDER)m.garrison[t]=Math.floor(num(m.garrison[t],0,0,1e6));
      m.held=num(m.held,0,0,7200)}
    w.crystal.nextId=num(w.crystal.nextId,1,1,1e6);
    w.crystal.endsAt=num(w.crystal.endsAt,0,0,now+36e5);
    if(!w.crystal.active)w.crystal.mines=[];
    w.eventStart=num(w.eventStart,now,0,now+CFG.EVENT.PERIOD*400);
    w.eventRound=num(w.eventRound,1,1,1e6);
    w.eventKills=w.eventKills||{};for(const f of TRACKED)w.eventKills[f]=Math.floor(num(w.eventKills[f],0,0,1e9));
    w.intel=w.intel||{};
    for(const k in w.intel){if(k==='player')delete w.intel[k];
      else if(!w.castles[k]&&!(w.robbers||[]).some(r=>r.id===k)&&!((w.crystal&&w.crystal.mines)||[]).some(x=>x.id===k))delete w.intel[k]}
    w.gemAccrued=num(w.gemAccrued,0,0,1);
    w.reports=Array.isArray(w.reports)?w.reports.slice(-40):[];
    w.log=Array.isArray(w.log)?w.log.slice(-30):[];
    w.stats=w.stats||{kills:0,dead:0,gems:0,loot:0,stolen:0};
    w.nextWave=w.nextWave||{};for(const f of ['ai1','ai2','ai3'])w.nextWave[f]=num(w.nextWave[f],now,0,now+6e5);
    w.lastTick=num(w.lastTick,now,0,now);
    return w;
  }catch(e){return null}
}

/* ── نبرد ── */
function applyDamage(t,dmg){
  let pool=0;for(const k in t)if(UNITS[k])pool+=(t[k]||0)*(UNITS[k].hp+UNITS[k].def*2.5);
  if(pool<=0||dmg<=0)return;
  const frac=Math.min(1,dmg/pool);
  for(const k in t){const n=t[k]||0;if(n<=0)continue;
    const loss=n*frac,l=Math.floor(loss)+(Math.random()<loss%1?1:0);
    t[k]=Math.max(0,n-l)}
}
function simulate(atk,def,bonus,atkMul,defMul){
  atkMul=atkMul||1;defMul=defMul||1;
  const a={...atk},d={...def};
  for(let r=0;r<CFG.MAX_ROUNDS;r++){
    applyDamage(d,power(a)*atkMul*(.88+Math.random()*.24)*.30);
    applyDamage(a,power(d)*bonus*defMul*(.88+Math.random()*.24)*.30);
    if(count(d)===0)return{winner:'atk',atkLoss:diffT(atk,a),defLoss:def,atkSurv:a,defSurv:{},retreat:false};
    if(count(a)===0)return{winner:'def',atkLoss:atk,defLoss:diffT(def,d),atkSurv:{},defSurv:d,retreat:false};
  }
  return{winner:'def',atkLoss:diffT(atk,a),defLoss:diffT(def,d),atkSurv:a,defSurv:d,retreat:true};
}
function splitLosses(losses,w,isPlayer){
  const dead={...losses},wounded={};
  if(isPlayer){
    const frac=Math.min(CFG.WOUND_CAP,CFG.WOUND_BASE+CFG.WOUND_PER_MED*w.levels.medicine);
    for(const k in losses){const n=losses[k]||0,wc=Math.min(n,Math.round(n*frac));
      wounded[k]=wc;dead[k]=n-wc}
  }
  return{dead,wounded};
}
function pushWounded(w,wounded,now){
  if(!wounded)return;
  const dur=Math.max(25,CFG.HEAL_BASE*(1-CFG.HEAL_MED*w.levels.medicine))*1000;
  for(const k in wounded){const n=wounded[k]|0;if(n>0)w.wounded.push({type:k,count:n,readyAt:now+dur})}
}
function addLog(w,out,icon,text,faction,important){
  const e={icon,text,faction:faction||'',important:!!important,t:Date.now()};
  if(w){w.log.push(e);if(w.log.length>30)w.log.shift()}
  if(out)out.events.push(e);
}
function addKills(w,f,n){
  if(n>0&&TRACKED.indexOf(f)>=0)w.eventKills[f]=(w.eventKills[f]||0)+n;
}
function sendBack(w,m,troops,now){
  if(count(troops)<1){m.phase='done';return}
  m.phase='return';m.troops=troops;m.departAt=now;
  const H=POS[m.home],T=m.toPos||POS[m.to]||H;
  m.arriveAt=now+Math.hypot(H.x-T.x,H.z-T.z)/marchSpeed(troops,w)*1000;
}

/* ── راهزنان ── */
function robberGarrison(targetPow){
  const g={swordsman:0,archer:0,spearman:0,cavalry:0};
  const mix={swordsman:5,archer:3,spearman:2,cavalry:1};
  let p=0,guard=0;
  while(p<targetPow&&guard++<3000){
    if(count(g)>=CFG.ROBBER_GARRISON_CAP)break;
    const t=weightedType(mix);g[t]++;p+=upow(t);
  }
  return g;
}
function robberLoot(tier){
  const L=CFG.ROBBER_LOOT[tier]||CFG.ROBBER_LOOT.small,out={};
  for(const k in L)out[k]=Math.floor(L[k][0]+Math.random()*(L[k][1]-L[k][0]));
  return out;
}
function angDiff(a,b){let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return Math.abs(d)}
function spawnRobber(w,now){
  if(!w.robbers)w.robbers=[];
  if(w.robbers.length>=CFG.ROBBER_MAX)return null;
  const roadAngs=['player','ai1','ai2','ai3'].map(c=>Math.atan2(POS[c].x,POS[c].z));
  for(let tries=0;tries<40;tries++){
    const a=Math.random()*Math.PI*2;
    const r=CFG.ROBBER_R_MIN+Math.random()*(CFG.ROBBER_R_MAX-CFG.ROBBER_R_MIN);
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(Math.hypot(x,z)<CFG.ROBBER_MIN_DIST_CENTER)continue;
    if(r<60&&roadAngs.some(ra=>angDiff(a,ra)<0.14))continue;
    if(Math.hypot(x-CFG.GIANT.x,z-CFG.GIANT.z)<20)continue;
    if(Math.hypot(x-CFG.GOLDEN.x,z-CFG.GOLDEN.z)<26)continue;
    let ok=true;
    for(const cid of ['player','ai1','ai2','ai3'])
      if(Math.hypot(x-POS[cid].x,z-POS[cid].z)<CFG.ROBBER_MIN_DIST_CASTLE){ok=false;break}
    if(ok)for(const rb of w.robbers)
      if(Math.hypot(x-rb.x,z-rb.z)<CFG.ROBBER_MIN_DIST_CAMP){ok=false;break}
    if(ok)for(const op of (w.outposts||[]))
      if(Math.hypot(x-op.x,z-op.z)<12){ok=false;break}
    if(!ok)continue;
    const pp=Math.max(700,power(w.playerHome));
    const roll=Math.random();
    const tier=roll<0.45?'small':roll<0.8?'medium':'large';
    const factor=tier==='small'?0.22:tier==='medium'?0.42:0.68;
    const targetPow=pp*factor+(tier==='small'?150:tier==='medium'?600:1400);
    const rb={id:'robber_'+uid(),x:Math.round(x*10)/10,z:Math.round(z*10)/10,tier,
      garrison:robberGarrison(targetPow),vault:robberLoot(tier),
      bornAt:now,expireAt:now+CFG.ROBBER_LIFETIME*(0.8+Math.random()*0.4)*1000};
    w.robbers.push(rb);
    addLog(w,null,'🏴','کمپ راهزنان '+TIER_FA[tier]+' در میدان پدید آمد','robber',true);
    return rb;
  }
  return null;
}
function removeRobber(w,rb){const i=w.robbers.indexOf(rb);if(i>=0)w.robbers.splice(i,1);delete w.intel[rb.id]}
function resolveRobber(w,m,rb,now,hooks,out){
  const D=out.deltas;
  const defTroops={...rb.garrison};
  const sim=simulate(m.troops,defTroops,1.15);
  const atkP=(m.faction==='player');
  const atkS=splitLosses(sim.atkLoss,w,atkP);
  const rep={id:uid(),t:now,kind:'robber',attacker:m.faction,defender:'robber',target:rb.id,
    tier:rb.tier,tx:rb.x,tz:rb.z,
    winner:(sim.winner==='atk'?m.faction:'robber'),retreat:sim.retreat,
    atkSent:count(m.troops),defSent:count(defTroops),
    atkDead:atkS.dead,atkWounded:atkS.wounded,defDead:sim.defLoss,defWounded:{},
    loot:null,stole:null,capture:false};
  if(atkP){pushWounded(w,atkS.wounded,now);w.stats.dead+=count(atkS.dead)}
  addKills(w,m.faction,count(sim.defLoss));
  if(sim.winner==='atk'){
    const atkHome=w.castles[m.faction];
    if(atkP&&rb.vault){const loot={};
      for(const k in rb.vault){const v=Math.floor(rb.vault[k]);
        if(v>0){loot[k]=v;D.loot[k]=(D.loot[k]||0)+v;w.stats.loot+=v}}
      rep.loot=loot}
    else if(!atkP&&atkHome&&atkHome.owner===m.faction&&atkHome.vault&&rb.vault){
      for(const k in rb.vault)
        atkHome.vault[k]=Math.min(CFG.VAULT_CAP,(atkHome.vault[k]||0)+Math.floor(rb.vault[k]));
      addLog(w,out,'💰',`${FACS[m.faction].name} کمپ راهزنان را غارت کرد`,m.faction,false);
    }
    if(atkP)w.stats.kills+=count(sim.defLoss);
    removeRobber(w,rb);rep.capture=true;
    addLog(w,out,'🏴',`کمپ راهزنان نابود شد!${rep.loot?' غنیمت به پادشاهی رسید':''}`,m.faction,true);
    sendBack(w,m,sim.atkSurv,now);
  }else{
    rb.garrison=sim.defSurv;
    addLog(w,out,'🏴','حمله به کمپ راهزنان شکست خورد — راهزنان هنوز در میدان‌اند',m.faction,true);
    sendBack(w,m,sim.atkSurv,now);
  }
  w.reports.push(rep);if(w.reports.length>40)w.reports.shift();
  out.reports.push(rep);out.changed=true;
}

function resolveBattle(w,m,now,hooks,out){
  if(m.to&&m.to.indexOf('robber_')===0){
    const rb=w.robbers.find(r=>r.id===m.to);
    if(!rb){addLog(w,out,'🏴','کمپ راهزنان پیش از رسیدن کاروان برچیده شد',m.faction,false);
      sendBack(w,m,{...m.troops},now);return}
    resolveRobber(w,m,rb,now,hooks,out);return;
  }
  const D=out.deltas,castle=w.castles[m.to],defIsHome=(m.to==='player');
  if(!castle){sendBack(w,m,{...m.troops},now);return}
  /* سپر صلح بازیکن */
  if(defIsHome&&(w.shieldUntil||0)>now){
    addLog(w,out,'🕊️','سپر صلح لشکر دشمن را بازگرداند — قلعهٔ شما در امان است','player',true);
    sendBack(w,m,{...m.troops},now);
    return;
  }
  const defTroops=defIsHome?{...w.playerHome}:{...castle.garrison};
  const defOwner=defIsHome?'player':castle.owner;
  const atkP=(m.faction==='player'),defP=(defOwner==='player');
  let atkMul=1,defMul=1;
  if(w.rage>0&&(atkP||defP)){
    if(atkP)atkMul=1.25;else defMul=1.25;
    w.rage=0;
    addLog(w,out,'🔥','غضب جنگاور ارتش شما را دربر گرفت! (+۲۵٪ قدرت)','player',true);
  }
  const sim=simulate(m.troops,defTroops,CFG.DEF_BONUS,atkMul,defMul);
  const atkS=splitLosses(sim.atkLoss,w,atkP),defS=splitLosses(sim.defLoss,w,defP);
  const rep={id:uid(),t:now,kind:'battle',attacker:m.faction,defender:defOwner,target:m.to,
    tx:POS[m.to].x,tz:POS[m.to].z,
    winner:(sim.winner==='atk'?m.faction:defOwner),retreat:sim.retreat,
    atkSent:count(m.troops),defSent:count(defTroops),
    atkDead:atkS.dead,atkWounded:atkS.wounded,defDead:defS.dead,defWounded:defS.wounded,
    loot:null,stole:null,capture:false};
  addKills(w,m.faction,count(sim.defLoss));
  addKills(w,defOwner,count(sim.atkLoss));
  if(defIsHome){
    w.playerHome=subT(w.playerHome,sim.defLoss);
    addT(D.dead,sim.defLoss);
    pushWounded(w,defS.wounded,now);
    w.stats.dead+=count(defS.dead);
  }else{
    castle.garrison=sim.defSurv;
    if(defP)pushWounded(w,defS.wounded,now);
  }
  if(atkP){pushWounded(w,atkS.wounded,now);w.stats.dead+=count(atkS.dead)}
  if(atkP&&sim.winner==='atk')w.stats.kills+=count(sim.defLoss);
  if(defP&&sim.winner==='def')w.stats.kills+=count(sim.atkLoss);
  if(sim.winner==='atk'){
    if(defIsHome){
      if(w.shield>0){
        w.shield=0;
        addLog(w,out,'🛡️','سپر پادشاهی غارت را دفع کرد — هیچ منبعی به دست دشمن نیافت!','player',true);
      }else{
        const res=(hooks&&hooks.getResources)?(hooks.getResources()||{}):{};
        const stole={};let tot=0;
        for(const k of ['wood','stone','iron','food','gold']){
          const have=Math.floor(Number(res[k])||0);
          const amt=Math.min(have,Math.floor(have*CFG.STEAL_PCT),CFG.STEAL_CAP);
          if(amt>0){stole[k]=amt;D.stolen[k]=(D.stolen[k]||0)+amt;w.stats.stolen+=amt;tot+=amt}
        }
        rep.stole=stole;
        addLog(w,out,'💥',`${FACS[m.faction].name} قلعهٔ شما را غارت کرد! (${fa(tot)} منبع برداشته شد)`,m.faction,true);
      }
      sendBack(w,m,sim.atkSurv,now);
    }else if(m.to==='center'){
      if(castle.vault){
        if(atkP){const loot={};for(const k in castle.vault){const v=Math.floor(castle.vault[k]);
          if(v>0){loot[k]=v;D.loot[k]=(D.loot[k]||0)+v;w.stats.loot+=v}}rep.loot=loot}
        for(const k in castle.vault)castle.vault[k]=0;
      }
      const sf=atkP?0.30:0.45,stay={},back={};
      for(const k in sim.atkSurv){const s=sim.atkSurv[k]||0,st=Math.floor(s*sf);
        if(st>0)stay[k]=st;if(s-st>0)back[k]=s-st}
      castle.owner=m.faction;castle.garrison=stay;rep.capture=true;
      sendBack(w,m,back,now);
      addLog(w,out,'👑',`${FACS[m.faction].name} قلعهٔ مرکزی را تصرف کرد!`,m.faction,true);
      addLog(w,out,'💎',
        atkP?'قلعهٔ مرکزی در تصرف شماست: +۱۰۰ الماس در دقیقه'
            :`قلعهٔ مرکزی در تصرف ${FACS[m.faction].name} است (+۱۰۰ الماس/دقیقه)`,m.faction,true);
    }else{
      /* قلعه‌های عادی: غارت یک‌باره — قلعه دست صاحبش می‌ماند */
      if(castle.vault){
        if(atkP){const loot={};for(const k in castle.vault){const v=Math.floor(castle.vault[k]);
          if(v>0){loot[k]=v;D.loot[k]=(D.loot[k]||0)+v;w.stats.loot+=v}}rep.loot=loot}
        else{const home=w.castles[m.faction];
          if(home&&home.owner===m.faction&&home.vault)
            for(const k in castle.vault)
              home.vault[k]=Math.min(CFG.VAULT_CAP,(home.vault[k]||0)+Math.floor(castle.vault[k]));}
        for(const k in castle.vault)castle.vault[k]=0;
      }
      castle.garrison=sim.defSurv;
      rep.looted=true;
      sendBack(w,m,sim.atkSurv,now);
      addLog(w,out,'💰',`${FACS[m.faction].name} ${NAMES[m.to]} را غارت کرد! قلعه دست صاحبش ماند و دوباره نیرو می‌سازد`,m.faction,true);
    }
  }else{
    if(defIsHome){
      let back=sim.retreat?{}:sim.atkSurv;
      if(sim.retreat)addT(rep.atkDead,sim.atkSurv);
      addLog(w,out,'🛡️',`حملهٔ ${FACS[m.faction].name} به قلعهٔ شما دفع شد — ${fa(count(sim.atkLoss)+count(rep.atkDead||{}))} مهاجم نابود شد`,'player',true);
      sendBack(w,m,back,now);
    }else{
      addLog(w,out,'🛡️',`دفاع ${NAMES[m.to]} در برابر ${FACS[m.faction].name} پابرجا ماند`,defOwner,false);
      sendBack(w,m,sim.atkSurv,now);
    }
  }
  if((atkP||defP)&&m.to!=='player'){
    const _pr=(w.aiProg&&w.aiProg[castle.owner]);
    w.intel[m.to]={t:now,owner:castle.owner,garrison:{...castle.garrison},vault:castle.vault?{...castle.vault}:null,
      depth:5,lvl:_pr?_pr.lvl:1,tech:_pr?_pr.tech:0,
      defPower:Math.round(power(castle.garrison)*CFG.DEF_BONUS)};
  }
  w.reports.push(rep);if(w.reports.length>40)w.reports.shift();
  out.reports.push(rep);out.changed=true;
}

/* ── اردوگاه‌ها ── */
function outpostInFlight(w){let n=(w.outposts||[]).length;
  for(const m of w.marches)if(m.kind==='outpost')n++;return n}
function canPlaceOutpost(w,x,z){
  x=num(x,0,-200,200);z=num(z,0,-200,200);
  if(Math.hypot(x,z)>CFG.OUTPOST.RADIUS)return{ok:false,why:'range'};
  if(Math.hypot(x-CFG.GIANT.x,z-CFG.GIANT.z)<CFG.OUTPOST.MIN_GIANT)return{ok:false,why:'giant'};
  if(Math.hypot(x-CFG.GOLDEN.x,z-CFG.GOLDEN.z)<CFG.OUTPOST.MIN_GOLDEN)return{ok:false,why:'golden'};
  if(Math.hypot(x,z)<CFG.OUTPOST.MIN_CENTER)return{ok:false,why:'center'};
  for(const cid of ['player','ai1','ai2','ai3'])
    if(Math.hypot(x-POS[cid].x,z-POS[cid].z)<CFG.OUTPOST.MIN_CASTLE)return{ok:false,why:'castle'};
  for(const rb of (w.robbers||[]))
    if(Math.hypot(x-rb.x,z-rb.z)<CFG.OUTPOST.MIN_ROBBER)return{ok:false,why:'robber'};
  for(const op of (w.outposts||[]))
    if(Math.hypot(x-op.x,z-op.z)<CFG.OUTPOST.MIN_OUTPOST)return{ok:false,why:'outpost'};
  if(outpostInFlight(w)>=CFG.OUTPOST.MAX)return{ok:false,why:'max'};
  return{ok:true};
}
function createOutpostMarch(w,troops,x,z,now){
  const v=canPlaceOutpost(w,x,z);
  if(!v.ok)return v;
  const T={};for(const k in troops){const n=Math.floor(troops[k]||0);if(n>0&&UNITS[k])T[k]=n}
  if(count(T)<1)return{ok:false,why:'empty'};
  const sp=marchSpeed(T,w);
  w.marches.push({id:uid(),faction:'player',troops:T,from:'player',to:'outpost',home:'player',
    toPos:{x:num(x,0,-130,130),z:num(z,0,-130,130)},
    departAt:now,arriveAt:now+Math.hypot(POS.player.x-x,POS.player.z-z)/sp*1000,phase:'out',kind:'outpost'});
  addLog(w,null,'⛺','کاروان اردوگاه‌ساز به سرزمین‌های اطراف حرکت کرد','player',true);
  return{ok:true};
}
function reinforceOutpost(w,id,troops,now){
  const op=(w.outposts||[]).find(o=>o.id===id);
  if(!op)return{ok:false,why:'target'};
  const T={};for(const k in troops){const n=Math.floor(troops[k]||0);if(n>0&&UNITS[k])T[k]=n}
  if(count(T)<1)return{ok:false,why:'empty'};
  const sp=marchSpeed(T,w);
  w.marches.push({id:uid(),faction:'player',troops:T,from:'player',to:'outpost',home:'player',
    toPos:{x:op.x,z:op.z},opId:id,
    departAt:now,arriveAt:now+Math.hypot(POS.player.x-op.x,POS.player.z-op.z)/sp*1000,
    phase:'out',kind:'outpostReinforce'});
  return{ok:true};
}
function recallOutpost(w,id,now){
  const i=(w.outposts||[]).findIndex(o=>o.id===id);
  if(i<0)return false;
  const op=w.outposts[i];
  if(count(op.garrison)>0){
    const sp=marchSpeed(op.garrison,w);
    w.marches.push({id:uid(),faction:'player',troops:{...op.garrison},from:'player',to:'home',
      home:'player',toPos:{x:op.x,z:op.z},
      departAt:now,arriveAt:now+Math.hypot(POS.player.x-op.x,POS.player.z-op.z)/sp*1000,
      phase:'return',kind:'outpostReturn'});
  }
  w.outposts.splice(i,1);
  addLog(w,null,'⛺','اردوگاه برچیده شد و سربازان به قلعه بازمی‌گردند','player',true);
  return true;
}

/* ── SmartAI (پشتیبان — brain.js جایگزینش می‌شود) ── */
class SmartAI{
  constructor(fid,opts){
    this.f=fid;this.lastScout=0;this.lastRob=0;this.lastAttack=0;
    this.p=Object.assign({aggr:.5,greed:.5,caution:.4,center:.5,defKeep:.35,
      scoutEvery:80,safety:1.35,attackGap:60},opts||{});
  }
  decide(ctx){
    const P=this.p,now=ctx.now;
    const home=ctx.garrison(this.f);
    const homePow=ctx.power(home);
    if(homePow<200)return;
    const peace=(ctx.world.peaceUntil||0)>now;
    let threat=0;
    for(const m of ctx.inbound)threat+=m.pow;
    const keep=Math.max(homePow*P.defKeep,threat*(0.6+P.caution));
    const free=Math.max(0,homePow-keep);
    const foes=(peace?['center']:['center','player','ai1','ai2','ai3'])
      .filter(c=>c!==this.f&&ctx.owner(c)!==this.f);
    if(now-this.lastScout>P.scoutEvery&&foes.length&&ctx.api.spy){
      ctx.api.spy(foes[Math.floor(Math.random()*foes.length)]);
      this.lastScout=now;
    }
    if(now-this.lastRob>70){
      for(const rb of ctx.robbers){
        const loot=rb.vault?Object.values(rb.vault).reduce((a,b)=>a+b,0):0;
        const campPow=ctx.power(rb.garrison)*1.15;
        const d=ctx.distance(this.f,rb.id);
        if(loot>700&&d<85){
          const need=Math.ceil(campPow*1.18);
          if(need>0&&need<=free*0.9){
            if(ctx.api.sendMarchAuto(rb.id,need).ok){this.lastRob=now;return}
          }
        }
      }
    }
    if(now-this.lastAttack<P.attackGap)return;
    let best=null,bestScore=-Infinity;
    for(const cid of foes){
      const it=ctx.intelOf(cid);
      const fresh=it&&now-it.t<150000;
      const def=fresh?ctx.power(it.garrison)*CFG.DEF_BONUS:ctx.estimate(cid)*1.2;
      let score=0;
      if(cid==='center')score+=400+P.center*900;
      const v=ctx.vault(cid);
      if(v)score+=Math.min(500,Object.values(v).reduce((a,b)=>a+b,0)/45);
      if(cid==='player')score+=P.aggr*350;
      score-=def/22;
      score-=ctx.distance(this.f,cid)/5;
      if(score>bestScore){bestScore=score;best={cid,def}}
    }
    if(!best)return;
    const need=Math.ceil(best.def*P.safety*(1.2-P.aggr*0.3));
    if(need>0&&need<=free){
      if(ctx.api.sendMarchAuto(best.cid,need).ok)this.lastAttack=now;
    }
  }
}

/* ── رجیستری و زمینهٔ AI ── */
const REG={};
function registerAI(fid,ai){
  if(['ai1','ai2','ai3'].indexOf(fid)>=0&&ai&&typeof ai.decide==='function')REG[fid]=ai;
}
function aiSpy(w,f,cid,now){
  const c=w.castles[cid];
  if(!c||c.owner===f)return false;
  if(!w.aiSpyCD)w.aiSpyCD={};
  if(now-(w.aiSpyCD[f]||0)<CFG.AI_SPY_CD*1000)return false;
  w.aiSpyCD[f]=now;
  w.intel[cid]={t:now,owner:c.owner,garrison:{...c.garrison},vault:c.vault?{...c.vault}:null,
    depth:5,lvl:(w.aiProg&&w.aiProg[c.owner])?w.aiProg[c.owner].lvl:1,
    tech:(w.aiProg&&w.aiProg[c.owner])?w.aiProg[c.owner].tech:0};
  return true;
}
function buildCtx(w,f,now,out){
  const myCastles=[];for(const cid in w.castles)if(w.castles[cid].owner===f)myCastles.push(cid);
  const inbound=[];
  for(const m of w.marches){
    if(m.faction===f||m.phase!=='out')continue;
    if(m.to===f||(w.castles[m.to]&&w.castles[m.to].owner===f))
      inbound.push({from:m.from,to:m.to,pow:power(m.troops),count:count(m.troops),arriveAt:m.arriveAt});
  }
  const fp={};
  for(const fid of TRACKED){
    let p=0;
    if(fid==='player')p=power(w.playerHome);
    for(const cid in w.castles)if(w.castles[cid].owner===fid)p+=power(w.castles[cid].garrison);
    fp[fid]=Math.round(p);
  }
  return{
    faction:f,now,world:w,myCastles,inbound,
    robbers:(w.robbers||[]).map(r=>({id:r.id,x:r.x,z:r.z,tier:r.tier,
      garrison:{...r.garrison},vault:{...r.vault}})),
    outposts:(w.outposts||[]).map(o=>({id:o.id,x:o.x,z:o.z,garrison:{...o.garrison}})),
    mines:(w.crystal&&w.crystal.active?w.crystal.mines:[]).map(m=>({id:m.id,x:m.x,z:m.z,owner:m.owner,pow:Math.round(power(m.garrison))})),
    crystalActive:!!(w.crystal&&w.crystal.active),
    myCrystals:(w.aiCrystals&&w.aiCrystals[f])||0,
    reports:w.reports.slice(-12),
    marches:w.marches.filter(m=>m.faction===f).map(m=>({to:m.to,phase:m.phase,troops:{...m.troops},arriveAt:m.arriveAt})),
    garrison:cid=>{const c=w.castles[cid];return c?{...c.garrison}:{}},
    vault:cid=>{const c=w.castles[cid];if(!c||!c.vault)return null;
      if(c.owner===f)return{...c.vault};
      const it=w.intel[cid];return it&&now-it.t<300000?{...c.vault}:null},
    owner:cid=>w.castles[cid]?w.castles[cid].owner:null,
    intelOf:cid=>w.intel[cid]||null,
    estimate:cid=>{let p=0;const c=w.castles[cid];
      if(cid==='player')p=power(w.playerHome)*CFG.DEF_BONUS;
      else if(c)p=power(c.garrison)*CFG.DEF_BONUS;
      else{const rb=(w.robbers||[]).find(r=>r.id===cid);if(rb)p=power(rb.garrison)*1.15}
      return Math.round(p*(0.7+Math.random()*0.6))},
    power:power,count:count,
    distance:(a,b)=>{const A=resolveTarget(w,a),B=resolveTarget(w,b);
      return A&&B?Math.hypot(A.x-B.x,A.z-B.z):999},
    factionPower:fid=>fp[fid]||0,
    myPower:fp[f]||0,
    api:{
      sendMarch:(to,troops)=>aiSendMarch(w,f,to,troops,now,out),
      sendMarchAuto:(to,wantPow)=>{const home=w.castles[f];
        if(!home)return{ok:false,why:'nohome'};
        const t=pickTroops(home.garrison,wantPow||power(home.garrison)*0.6);
        return count(t)<1?{ok:false,why:'troops'}:aiSendMarch(w,f,to,t,now,out)},
      recruit:(cid,type,n)=>aiRecruit(w,f,cid,type,n),
      spy:cid=>aiSpy(w,f,cid,now),
      recallGarrison:(cid)=>{const c=w.castles[cid];
        if(!c||c.owner!==f)return null;
        const t={...c.garrison};c.garrison={};
        const h=w.castles[f];if(h&&h.owner===f)addT(h.garrison,t);
        return t}
    }
  };
}
function aiSendMarch(w,f,to,troops,now,out){
  const t=resolveTarget(w,to);if(!t)return{ok:false,why:'target'};
  if(t.kind==='castle'&&t.obj.owner===f)return{ok:false,why:'own'};
  if(to==='player'&&(w.shieldUntil||0)>now)return{ok:false,why:'shield'};
  if(peaceActive(w,now)&&to!=='center'&&to!=='golden'&&
     String(to).indexOf('robber_')!==0&&String(to).indexOf('mine_')!==0)
    return{ok:false,why:'peace'};
  const home=w.castles[f];
  if(!home||home.owner!==f)return{ok:false,why:'nohome'};
  const T={};
  for(const k in troops){const v=Math.min(Math.floor(troops[k]||0),home.garrison[k]||0);
    if(v>0&&UNITS[k])T[k]=v}
  if(count(T)<1)return{ok:false,why:'troops'};
  home.garrison=subT(home.garrison,T);
  const sp=marchSpeed(T,w);
  const eta=Math.hypot(POS[f].x-t.x,POS[f].z-t.z)/sp*1000;
  w.marches.push({id:uid(),faction:f,troops:T,from:f,to,home:f,toPos:{x:t.x,z:t.z},
    departAt:now,arriveAt:now+eta,phase:'out'});
  if(to==='player')
    addLog(w,out,'⚠️',`${FACS[f].name} لشکری ${fa(count(T))} نفری به سوی قلعهٔ شما کشید! (رسیدن: ${fa(Math.round(eta/1000))} ثانیه)`,f,true);
  else
    addLog(w,out,'⚔️',`${FACS[f].name} کارزانی ${fa(count(T))} نفری به ${label(w,to)} گسیل داشت`,f,false);
  return{ok:true};
}
function aiRecruit(w,f,cid,type,n){
  const c=w.castles[cid];
  if(!c||c.owner!==f||!c.vault||!UNITS[type])return 0;
  n=Math.floor(n||1);let made=0;
  while(made<n&&canPay(c.vault,CFG.RECRUIT_COST[type])&&(c.garrison[type]||0)<(CFG.AI_CAP[type]||0)){
    payV(c.vault,CFG.RECRUIT_COST[type]);c.garrison[type]=(c.garrison[type]||0)+1;made++;
  }
  return made;
}
function canPay(vault,cost){for(const k in cost)if((vault[k]||0)<cost[k])return false;return true}
function payV(vault,cost){for(const k in cost)vault[k]=Math.max(0,(vault[k]||0)-cost[k])}
function autoRecruit(w,cid,c){
  let made=0;
  for(const t of ['swordsman','archer','spearman','cavalry','knight']){
    const cap=CFG.AI_CAP[t]||0;
    while(made<6&&(c.garrison[t]||0)<cap&&c.vault&&canPay(c.vault,CFG.RECRUIT_COST[t])){
      payV(c.vault,CFG.RECRUIT_COST[t]);c.garrison[t]=(c.garrison[t]||0)+1;made++;
    }
    if(made>=6)break;
  }
}
function pickTroops(garrison,wantPow){
  const t={};let p=0;
  for(const u of ORDER)while((garrison[u]||0)>0&&p<wantPow){garrison[u]--;t[u]=(t[u]||0)+1;p+=upow(u)}
  return t;
}
function defaultAIWave(w,f,now,out){
  const home=w.castles[f];
  const r=Math.random();let to;
  if(r<.55)to='center';
  else if(r<.75)to='player';
  else{const o=['ai1','ai2','ai3'].filter(x=>x!==f&&w.castles[x].owner!==f);
    to=o.length?o[Math.floor(Math.random()*o.length)]:(Math.random()<.5?'center':'player')}
  if(w.castles[to].owner===f)return;
  const hp=power(w.playerHome);
  let want=Math.max(900,hp*(CFG.AI_POWER_PCT[0]+Math.random()*(CFG.AI_POWER_PCT[1]-CFG.AI_POWER_PCT[0])));
  want=Math.min(want,power(home.garrison)*.65);
  const troops=pickTroops(home.garrison,want);
  if(count(troops)<5)return;
  aiSendMarch(w,f,to,troops,now,out);
}

/* ═══ رویدادها: صلح جهانی + کریستال آبی ═══ */
function peaceActive(w,now){return (w.peaceUntil||0)>now}
function startPeaceEvent(w,now){
  if(peaceActive(w,now))return{ok:false,why:'active'};
  w.peaceUntil=now+CFG.EVENTS.PEACE_DUR*1000;
  addLog(w,null,'🕊️','رویداد صلح جهانی آغاز شد — حمله به قلعه‌های پادشاهی ممنوع؛ فقط قلعهٔ مرکزی، دژ طلایی و غول قابل حمله‌اند','player',true);
  return{ok:true};
}
function spawnMine(w){
  for(let t=0;t<60;t++){
    const a=Math.random()*6.28,r=30+Math.random()*80;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(Math.hypot(x,z)<26)continue;
    if(Math.hypot(x-CFG.GIANT.x,z-CFG.GIANT.z)<20)continue;
    if(Math.hypot(x-CFG.GOLDEN.x,z-CFG.GOLDEN.z)<30)continue;
    let ok=true;
    for(const cid of ['player','ai1','ai2','ai3'])
      if(Math.hypot(x-POS[cid].x,z-POS[cid].z)<18){ok=false;break}
    if(ok)for(const rb of (w.robbers||[]))if(Math.hypot(x-rb.x,z-rb.z)<12){ok=false;break}
    if(ok)for(const op of (w.outposts||[]))if(Math.hypot(x-op.x,z-op.z)<10){ok=false;break}
    if(ok)for(const mn of w.crystal.mines)if(Math.hypot(x-mn.x,z-mn.z)<22){ok=false;break}
    if(!ok)continue;
    w.crystal.mines.push({id:'mine_'+(w.crystal.nextId++),x:Math.round(x),z:Math.round(z),
      owner:null,garrison:{},held:0});
    return true;
  }
  return false;
}
function startCrystalEvent(w,now){
  if(w.crystal&&w.crystal.active)return{ok:false,why:'active'};
  if(!w.crystal)w.crystal={active:false,endsAt:0,mines:[],nextId:1};
  w.crystal.active=true;w.crystal.endsAt=now+CFG.EVENTS.CRYSTAL_DUR*1000;w.crystal.mines=[];
  let n=0;for(let i=0;i<CFG.EVENTS.CRYSTAL_MINES;i++)if(spawnMine(w))n++;
  addLog(w,null,'💠','رویداد کریستال آبی آغاز شد — ۴ معدن کریستال در سرزمین پدید آمد؛ تصرف کن و هر دقیقه ۱ کریستال بگیر!','player',true);
  return{ok:true,mines:n};
}
function createMineMarch(w,troops,mId,now){
  const m=w.crystal&&w.crystal.mines.find(x=>x.id===mId);
  if(!m)return{ok:false,why:'target'};
  if(!w.crystal.active)return{ok:false,why:'inactive'};
  let n=0;for(const q of w.marches)if(q.faction==='player')n++;
  if(n>=CFG.MAX_PLAYER_MARCHES)return{ok:false,why:'slots'};
  const T={};for(const k in troops){const v=Math.floor(troops[k]||0);if(v>0&&UNITS[k])T[k]=v}
  if(count(T)<1)return{ok:false,why:'empty'};
  const sp=marchSpeed(T,w);
  w.marches.push({id:uid(),faction:'player',troops:T,from:'player',to:mId,home:'player',
    toPos:{x:m.x,z:m.z},departAt:now,
    arriveAt:now+Math.hypot(POS.player.x-m.x,POS.player.z-m.z)/sp*1000,phase:'out',kind:'mine'});
  return{ok:true};
}
function recallMine(w,mId,now){
  const m=w.crystal&&w.crystal.mines.find(x=>x.id===mId);
  if(!m||m.owner!=='player')return false;
  if(count(m.garrison)>0){
    const sp=marchSpeed(m.garrison,w);
    w.marches.push({id:uid(),faction:'player',troops:{...m.garrison},from:'player',to:'home',
      home:'player',toPos:{x:m.x,z:m.z},departAt:now,
      arriveAt:now+Math.hypot(POS.player.x-m.x,POS.player.z-m.z)/sp*1000,phase:'return',kind:'mineReturn'});
  }
  m.garrison={};m.owner=null;m.held=0;
  return true;
}
function resolveMine(w,m,mr,now,hooks,out){
  if(m.owner===null||m.owner===mr.faction){
    const wasNull=(m.owner===null);
    addT(m.garrison,mr.troops);
    if(wasNull){m.owner=mr.faction;m.held=0;
      addLog(w,out,'💠',`${FACS[mr.faction].name} یک معدن کریستال را تصرف کرد!`,mr.faction,mr.faction==='player');
    }
    mr.phase='done';out.changed=true;
    return;
  }
  const defTroops={...m.garrison};
  const sim=simulate(mr.troops,defTroops,1.2);
  const atkP=(mr.faction==='player'),defP=(m.owner==='player');
  const atkS=splitLosses(sim.atkLoss,w,atkP),defS=splitLosses(sim.defLoss,w,defP);
  addKills(w,mr.faction,count(sim.defLoss));
  addKills(w,m.owner,count(sim.atkLoss));
  if(atkP){pushWounded(w,atkS.wounded,now);w.stats.dead+=count(atkS.dead)}
  if(defP){pushWounded(w,defS.wounded,now);w.stats.dead+=count(defS.dead)}
  const rep={id:uid(),t:now,kind:'mine',attacker:mr.faction,defender:m.owner,target:m.id,
    tx:m.x,tz:m.z,winner:(sim.winner==='atk'?mr.faction:m.owner),retreat:sim.retreat,
    atkSent:count(mr.troops),defSent:count(defTroops),
    atkDead:atkS.dead,atkWounded:atkS.wounded,defDead:defS.dead,defWounded:defS.wounded,
    loot:null,stole:null,capture:false};
  if(sim.winner==='atk'){
    m.owner=mr.faction;m.garrison={...sim.atkSurv};m.held=0;rep.capture=true;
    addLog(w,out,'💠',`${FACS[mr.faction].name} معدن کریستال را تصرف کرد!`,mr.faction,true);
    mr.phase='done';
  }else{
    m.garrison=sim.defSurv;
    addLog(w,out,'💠','دفاع معدن کریستال پابرجا ماند',m.owner,false);
    sendBack(w,mr,sim.atkSurv,now);
  }
  w.reports.push(rep);if(w.reports.length>40)w.reports.shift();
  out.reports.push(rep);out.changed=true;
}
function getActiveEvents(w,now){
  now=now||Date.now();
  return{
    peace:{active:peaceActive(w,now),until:w.peaceUntil||0},
    crystal:{active:!!(w.crystal&&w.crystal.active),until:(w.crystal&&w.crystal.endsAt)||0,
      mines:(w.crystal?w.crystal.mines:[]).map(m=>({id:m.id,x:m.x,z:m.z,owner:m.owner,garrison:count(m.garrison)}))}
  };
}
function eventStandings(w){
  return TRACKED.map(f=>({faction:f,kills:w.eventKills[f]||0}))
    .sort((a,b)=>b.kills-a.kills||a.faction.localeCompare(b.faction));
}
function getEventInfo(w){
  return{round:w.eventRound,endsAt:w.eventStart+CFG.EVENT.PERIOD,standings:eventStandings(w)};
}

/* ── تیک جهان ── */
function tick(w,now,hooks){
  const out={changed:false,deltas:{dead:{},returned:{},loot:{},stolen:{},gems:0,crystals:0},events:[],reports:[]};
  if(now<=w.lastTick)return out;
  const dt=(now-w.lastTick)/1000;w.lastTick=now;
  const D=out.deltas;
  for(const cid of ['ai1','ai2','ai3']){
    const c=w.castles[cid];
    if(c.vault)for(const k in CFG.AI_PROD)c.vault[k]=Math.min(CFG.VAULT_CAP,(c.vault[k]||0)+CFG.AI_PROD[k]*dt/60);
    const own=c.owner;
    if(own==='ai1'||own==='ai2'||own==='ai3'){
      if(now>=(c.nextRecruit||0)){
        c.nextRecruit=now+CFG.AI_RECRUIT_EVERY*1000*(0.8+Math.random()*0.4);
        const ai=REG[own];
        if(!ai||ai.autoRecruit!==false)autoRecruit(w,cid,c);
      }
    }
  }
  if(w.castles.center.owner==='player'){
    w.gemAccrued+=CFG.GEM_RATE*dt;const g=Math.floor(w.gemAccrued);
    if(g>=1){w.gemAccrued-=g;D.gems+=g;w.stats.gems+=g;out.changed=true}
  }
  for(let i=w.wounded.length-1;i>=0;i--){const x=w.wounded[i];
    if(now>=x.readyAt){w.wounded.splice(i,1);D.returned[x.type]=(D.returned[x.type]||0)+x.count;out.changed=true;
      addLog(w,out,'⚕️',`${fa(x.count)} مجروح درمان شد و به ارتش بازگشت`,'player',false)}}
  if(w.spies<scoutMax(w)){w.spyAcc=(w.spyAcc||0)+dt;
    if(w.spyAcc>=CFG.SCOUT_REGEN){w.spyAcc=0;w.spies++;out.changed=true}}
  else w.spyAcc=0;
  for(let i=w.scoutMissions.length-1;i>=0;i--){
    const m=w.scoutMissions[i];
    if(now<m.arriveAt)continue;
    if(m.phase==='out'){
      const rb=(w.robbers||[]).find(r=>r.id===m.target);
      let entry;
      if(rb)entry={t:now,owner:'robber',garrison:{...rb.garrison},vault:{...rb.vault}};
      else{const c=w.castles[m.target];
        if(!c){w.scoutMissions.splice(i,1);w.spies++;continue}
        entry={t:now,owner:c.owner,garrison:{...c.garrison},vault:c.vault?{...c.vault}:null}}
      entry.depth=(w.levels&&w.levels.scout)||0;
      if(entry.owner!=='robber'&&w.castles[m.target]){
        const own=entry.owner,pr=(w.aiProg&&w.aiProg[own]);
        entry.lvl=pr?pr.lvl:1;
        entry.tech=pr?pr.tech:0;
        entry.defPower=Math.round(power(w.castles[m.target].garrison)*CFG.DEF_BONUS);
      }
      w.intel[m.target]=entry;
      const rep={id:uid(),t:now,kind:'spy',target:m.target,tx:m.tx,tz:m.tz,
        owner:entry.owner,garrison:entry.garrison,vault:entry.vault};
      w.reports.push(rep);if(w.reports.length>40)w.reports.shift();
      out.reports.push(rep);out.changed=true;
      addLog(w,out,'🕵️',`گزارش جاسوسی از ${label(w,m.target)} آماده شد`,'player',true);
      const eta=spyETA(w,m.target);
      m.phase='back';m.departAt=now;m.arriveAt=now+eta*1000;
    }else{w.scoutMissions.splice(i,1);w.spies++;out.changed=true}
  }
  if(!w.robbers)w.robbers=[];
  if(now>=w.robberNextAt){
    w.robberNextAt=now+CFG.ROBBER_INTERVAL*1000;
    const rb=spawnRobber(w,now);
    if(rb)out.changed=true;
  }
  for(let i=w.robbers.length-1;i>=0;i--){const rb=w.robbers[i];
    if(now>=rb.expireAt){
      w.robbers.splice(i,1);delete w.intel[rb.id];out.changed=true;
      addLog(w,out,'🏴','کمپ راهزنان با غنیمتش برچید و در مه شب گم شد','robber',false);
    }}
  /* پایان صلح */
  if(w.peaceUntil&&now>=w.peaceUntil){w.peaceUntil=0;
    addLog(w,out,'🕊️','رویداد صلح جهانی پایان یافت — دروازه‌های جنگ گشوده شد','player',true)}
  /* رویداد کریستال: نگهداری + پایان */
  if(w.crystal&&w.crystal.active){
    for(const m of w.crystal.mines){
      if(m.owner==='player'){m.held=(m.held||0)+dt;
        while(m.held>=CFG.EVENTS.CRYSTAL_RATE){m.held-=CFG.EVENTS.CRYSTAL_RATE;D.crystals=(D.crystals||0)+1}}
      else if(m.owner){m.held=(m.held||0)+dt;
        while(m.held>=CFG.EVENTS.CRYSTAL_RATE){m.held-=CFG.EVENTS.CRYSTAL_RATE;
          w.aiCrystals[m.owner]=(w.aiCrystals[m.owner]||0)+1}}
    }
    if(now>=w.crystal.endsAt){
      for(const m of w.crystal.mines){
        if(m.owner==='player'&&count(m.garrison)>0){
          const sp=marchSpeed(m.garrison,w);
          w.marches.push({id:uid(),faction:'player',troops:{...m.garrison},from:'player',to:'home',
            home:'player',toPos:{x:m.x,z:m.z},departAt:now,
            arriveAt:now+Math.hypot(POS.player.x-m.x,POS.player.z-m.z)/sp*1000,phase:'return',kind:'mineReturn'});
        }
      }
      w.crystal={active:false,endsAt:0,mines:[],nextId:w.crystal.nextId||1};
      addLog(w,out,'💠','رویداد کریستال آبی پایان یافت — کریستال‌های شما در کیف ذخیره شدند (خرج در 🛒 فروشگاه)','player',true);
    }
  }
  /* ریست رویداد کشتار */
  while(now-w.eventStart>=CFG.EVENT.PERIOD){
    const standings=eventStandings(w);
    const playerRank=standings.findIndex(s=>s.faction==='player')+1;
    if(!out.eventResults)out.eventResults=[];
    out.eventResults.push({round:w.eventRound,standings,playerRank});
    const endedRound=w.eventRound;
    w.eventRound++;w.eventKills={player:0,ai1:0,ai2:0,ai3:0};
    w.eventStart+=CFG.EVENT.PERIOD;
    for(const f of ['ai1','ai2','ai3']){const h=w.castles[f];
      if(h&&h.owner===f&&h.vault){
        h.vault.gold=Math.min(CFG.VAULT_CAP,(h.vault.gold||0)+600);
        h.vault.food=Math.min(CFG.VAULT_CAP,(h.vault.food||0)+500)}}
    addLog(w,out,'🏆',`راند ${fa(endedRound)} رویداد کشتار پایان یافت — رتبهٔ شما: ${fa(playerRank)} — راند ${fa(w.eventRound)} آغاز شد`,'player',true);
  }
  /* پیشرفت AI: ارتقا + خرید سرباز با کریستال */
  for(const f of ['ai1','ai2','ai3']){
    const pr=w.aiProg&&w.aiProg[f];
    if(pr&&now>=pr.next){
      pr.next=now+(150+Math.random()*130)*1000;
      if(pr.lvl<20&&Math.random()<.5)pr.lvl++;
      else if(pr.tech<10)pr.tech++;
    }
    const cr=(w.aiCrystals&&w.aiCrystals[f])||0;
    if(cr>=25){
      w.aiCrystals[f]=cr-25;
      const h=w.castles[f];
      if(h&&h.owner===f){h.garrison.royalGuard=(h.garrison.royalGuard||0)+15;
        addLog(w,out,'💠',`${FACS[f].name} با کریستال‌هایش ۱۵ محافظ سلطنتی استخدام کرد`,f,false)}
    }
  }
  for(const f of ['ai1','ai2','ai3']){
    const home=w.castles[f];
    if(!home||home.owner!==f)continue;
    if(now>=w.nextWave[f]){
      const ai=REG[f];
      const everyS=(ai&&ai.waveEvery)||(CFG.AI_WAVE_MIN+Math.random()*(CFG.AI_WAVE_MAX-CFG.AI_WAVE_MIN));
      w.nextWave[f]=now+everyS*1000*(ai&&ai.waveEvery?0.9+Math.random()*0.2:1);
      if(ai){try{ai.decide(buildCtx(w,f,now,out))}catch(e){}}
      else defaultAIWave(w,f,now,out);
    }
  }
  for(let i=w.marches.length-1;i>=0;i--){
    const m=w.marches[i];
    if(now<m.arriveAt)continue;
    if(m.phase==='out'){
      if(m.kind==='mine'){
        const mn=w.crystal&&w.crystal.mines.find(x=>x.id===m.to);
        if(mn)resolveMine(w,mn,m,now,hooks,out);
        else sendBack(w,m,{...m.troops},now);
        if(m.phase==='done')w.marches.splice(i,1);
        continue;
      }
      if(m.kind==='outpost'||m.kind==='outpostReinforce'){
        let done=true;
        if(m.kind==='outpostReinforce'&&m.opId){
          const op=(w.outposts||[]).find(o=>o.id===m.opId);
          if(op){addT(op.garrison,m.troops);
            addLog(w,out,'⛺',`${fa(count(m.troops))} سرباز به اردوگاه پیوستند`,'player',false)}
          else if((w.outposts||[]).length<CFG.OUTPOST.MAX){
            w.outposts.push({id:'out_'+uid(),x:m.toPos.x,z:m.toPos.z,garrison:{...m.troops},establishedAt:now});
            addLog(w,out,'⛺','اردوگاه جدید برپا شد','player',true);
          }else done=false;
        }else{
          if((w.outposts||[]).length<CFG.OUTPOST.MAX){
            w.outposts.push({id:'out_'+uid(),x:m.toPos.x,z:m.toPos.z,garrison:{...m.troops},establishedAt:now});
            addLog(w,out,'⛺',`اردوگاه در (${fa(Math.round(m.toPos.x))}, ${fa(Math.round(m.toPos.z))}) برپا شد — سربازان در امان‌اند`,'player',true);
          }else done=false;
        }
        out.changed=true;
        if(done){w.marches.splice(i,1);continue}
        sendBack(w,m,{...m.troops},now);
        continue;
      }
      if(m.kind==='garrison'&&w.castles[m.to]&&w.castles[m.to].owner===m.faction){
        addT(w.castles[m.to].garrison,m.troops);
        w.marches.splice(i,1);
        addLog(w,out,'🏰',`${fa(count(m.troops))} سرباز به گارنیسون ${NAMES[m.to]} پیوستند`,'player',false);
        out.changed=true;continue;
      }
      resolveBattle(w,m,now,hooks,out);
      if(m.phase==='done')w.marches.splice(i,1);
      continue;
    }
    if(m.phase==='return'){
      w.marches.splice(i,1);
      if(m.faction==='player'){addT(D.returned,m.troops);out.changed=true;
        addLog(w,out,'🏠',`${fa(count(m.troops))} سرباز از کارزار بازگشتند`,'player',false)}
      else{const h=w.castles[m.home];if(h&&h.owner===m.faction)addT(h.garrison,m.troops)}
    }
  }
  return out;
}
function catchUp(w,now,hooks){
  const acc={dead:{},returned:{},loot:{},stolen:{},gems:0,crystals:0};
  let battles=0,steps=0;
  const reports=[],events=[],eventResults=[];
  while(w.lastTick<now&&steps++<900){
    let next=now;
    for(const m of w.marches)if(m.arriveAt<next)next=m.arriveAt;
    for(const f of ['ai1','ai2','ai3'])if(w.nextWave[f]<next)next=w.nextWave[f];
    for(const cid of ['ai1','ai2','ai3'])if(w.castles[cid].nextRecruit<next)next=w.castles[cid].nextRecruit;
    for(const x of w.wounded)if(x.readyAt<next)next=x.readyAt;
    for(const s of (w.scoutMissions||[]))if(s.arriveAt<next)next=s.arriveAt;
    if(w.robberNextAt<next)next=w.robberNextAt;
    for(const rb of (w.robbers||[]))if(rb.expireAt<next)next=rb.expireAt;
    if(w.eventStart+CFG.EVENT.PERIOD<next)next=w.eventStart+CFG.EVENT.PERIOD;
    if(w.peaceUntil&&w.peaceUntil<next)next=w.peaceUntil;
    if(w.crystal&&w.crystal.active&&w.crystal.endsAt<next)next=w.crystal.endsAt;
    next=Math.max(next,w.lastTick+1);
    const out=tick(w,next,hooks);
    battles+=out.reports.filter(r=>r.kind==='battle'||r.kind==='robber').length;
    for(const r of out.reports)reports.push(r);
    for(const e of out.events)events.push(e);
    if(out.eventResults)for(const er of out.eventResults)eventResults.push(er);
    addT(acc.dead,out.deltas.dead);addT(acc.returned,out.deltas.returned);
    for(const k in out.deltas.loot)acc.loot[k]=(acc.loot[k]||0)+out.deltas.loot[k];
    for(const k in out.deltas.stolen)acc.stolen[k]=(acc.stolen[k]||0)+out.deltas.stolen[k];
    acc.gems+=out.deltas.gems;
    acc.crystals+=out.deltas.crystals||0;
  }
  return{deltas:acc,battles,reports:reports.slice(-40),events:events.slice(-30),eventResults};
}

/* ── دستورهای بازیکن ── */
function createMarch(w,faction,troops,toId,now){
  if(toId==='golden')return{ok:false,why:'locked'};
  const t=resolveTarget(w,toId);
  if(!t)return{ok:false,why:'target'};
  const isRobber=(t.kind==='robber');
  if(!isRobber&&t.kind==='castle'){
    const target=t.obj;
    const ownTarget=target.owner===faction;
    if(ownTarget&&!(faction==='player'&&toId!=='player'))return{ok:false,why:'own'};
    if(peaceActive(w,now)){
      if(toId!=='center'&&target.owner!=='player')return{ok:false,why:'peace'};
    }
  }
  if(faction==='player'){
    let n=0;for(const m of w.marches)if(m.faction==='player')n++;
    if(n>=CFG.MAX_PLAYER_MARCHES)return{ok:false,why:'slots'};
  }
  const T={};for(const k in troops){const v=Math.floor(troops[k]||0);if(v>0&&UNITS[k])T[k]=v}
  if(count(T)<1)return{ok:false,why:'empty'};
  const kind=isRobber?'attack':(t.kind==='castle'&&t.obj.owner===faction?'garrison':'attack');
  const sp=marchSpeed(T,w);
  w.marches.push({id:uid(),faction,troops:T,from:faction,to:toId,home:faction,toPos:{x:t.x,z:t.z},
    departAt:now,arriveAt:now+Math.hypot(POS[faction].x-t.x,POS[faction].z-t.z)/sp*1000,phase:'out',kind});
  addLog(w,null,'🚩',`${kind==='garrison'?'گارنیسون':'کارزار'} ${fa(count(T))} نفری به ${label(w,toId)} اعزام شد`,'player',true);
  return{ok:true};
}
function recallMarch(w,id,now){
  const m=w.marches.find(x=>x.id===id);
  if(!m||m.faction!=='player'||m.phase!=='out')return false;
  sendBack(w,m,{...m.troops},now);
  addLog(w,null,'↩️','کاروان به سوی خانه فراخوانده شد','player',true);
  return true;
}
function collectVault(w,cid){
  const c=w.castles[cid];
  if(!c||c.owner!=='player'||!c.vault)return null;
  const loot={};let any=false;
  for(const k in c.vault){const v=Math.floor(c.vault[k]);if(v>0){loot[k]=v;any=true}c.vault[k]=0}
  return any?loot:null;
}
function recallGarrison(w,cid){
  const c=w.castles[cid];
  if(!c||c.owner!=='player'||cid==='player')return null;
  const t={...c.garrison};c.garrison={};
  return count(t)>0?t:null;
}
function syncPlayer(w,army,levels){
  const a={};for(const t of ORDER)a[t]=Math.max(0,Math.floor(Number(army&&army[t])||0));
  w.playerHome=a;
  if(levels!=null){
    if(typeof levels==='number')w.levels.medicine=clamp(levels,0,5);
    else{w.levels.medicine=clamp(num(levels.medicine,0,0,5),0,5);
         w.levels.scout=clamp(num(levels.scout,0,0,5),0,5);
         w.levels.logistics=clamp(num(levels.logistics,0,0,5),0,5)}
  }
}
function marchPos(m,now){
  const p=clamp((now-m.departAt)/Math.max(1,m.arriveAt-m.departAt),0,1);
  const T=m.toPos||POS[m.to],F=POS[m.from]||POS[m.home];
  let A,B;
  if(m.phase==='out'){A=F;B=T}else{A=T;B=POS[m.home]||F}
  return{x:A.x+(B.x-A.x)*p,z:A.z+(B.z-A.z)*p,p,dir:Math.atan2(B.x-A.x,B.z-A.z)};
}

return{CFG,UNITS,ORDER,FACS,POS,NAMES,SmartAI,
  newWorld,load,save,tick,catchUp,getEventInfo,
  createMarch,recallMarch,collectVault,recallGarrison,
  createOutpostMarch,reinforceOutpost,recallOutpost,canPlaceOutpost,
  startPeaceEvent,startCrystalEvent,createMineMarch,recallMine,getActiveEvents,peaceActive,
  syncPlayer,marchPos,power,count,fa,label,targetPos,
  registerAI,spyOn,scoutSpeed,scoutMax,spyETA,scoutPos};
})();