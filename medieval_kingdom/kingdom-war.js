'use strict';
/* ══════════════════════════════════════════════════════════════
   kingdom-war.js v4.0 — فایل کامل و یکپارچهٔ پل پادشاهی↔میدان نبرد
   شامل: iframe + WASD · داک · نامه · کیف · فروشگاه · ادمین ·
   عدالت · رویدادها (صلح/کریستال/کشتار) · ریست کامل
   ══════════════════════════════════════════════════════════════ */
(function(){
let war=null;   /* ⬅ بالای همه تعریف شد — دیگر هیچ TDZ خطایی ممکن نیست */

/* ═══ استایل ═══ */
const css=document.createElement('style');
css.textContent=`
#battleEmbed{position:fixed;left:0;right:0;top:56px;bottom:64px;z-index:45;display:none;background:#0f172a}
#battleEmbed.active{display:block}
#battleFrame{width:100%;height:100%;border:0;display:block}
[data-action="openSettings"]{display:none!important}
.hdr-top{flex-wrap:wrap}
.wk-dock{display:flex;gap:5px;align-items:stretch}
.wk-dock button{width:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
  background:rgba(13,20,36,.92);border:1px solid rgba(245,158,11,.28);border-radius:12px;
  padding:4px 2px;cursor:pointer;color:#e2e8f0;position:relative;font-family:inherit}
.wk-dock button:hover{border-color:#f59e0b;background:rgba(245,158,11,.14)}
.wk-dock .di{font-size:19px;line-height:1.15}
.wk-dock .dl{font-size:9px;font-weight:800;color:#f59e0b;white-space:nowrap}
.wk-badge{position:absolute;top:-7px;inset-inline-start:-7px;background:#ef4444;color:#fff;
  font-size:9px;font-weight:800;min-width:17px;height:17px;border-radius:99px;
  display:flex;align-items:center;justify-content:center;padding:0 4px;border:1px solid #7f1d1d;z-index:5}
.wk-badge-i{background:#ef4444;color:#fff;font-size:9px;font-weight:800;border-radius:99px;padding:0 6px;margin-inline-start:4px}
.wk-tabs{display:flex;gap:6px;margin-bottom:10px}
.wk-tabs button{flex:1;padding:8px;border-radius:9px;border:1px solid rgba(148,163,184,.14);
  background:rgba(148,163,184,.08);color:#e2e8f0;font-weight:800;font-size:12px;cursor:pointer;font-family:inherit}
.wk-tabs button.on{background:rgba(245,158,11,.15);border-color:#f59e0b;color:#f59e0b}
.wk-llist{max-height:46vh;overflow-y:auto;display:flex;flex-direction:column;gap:5px;scrollbar-width:thin}
.wk-letter{background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.14);border-radius:10px;
  padding:7px 10px;cursor:pointer;line-height:1.8}
.wk-letter.unread{border-color:rgba(245,158,11,.4);background:rgba(245,158,11,.06)}
.wk-letter:hover{background:rgba(6,182,212,.08)}
.wk-lt{display:flex;align-items:center;gap:6px;font-size:12px}
.wk-lt b{flex:1}
.wk-lt small{color:#94a3b8;font-size:9.5px}
.wk-lic{font-size:15px}
.wk-lb{font-size:11px;color:#94a3b8;margin-top:2px}
.wk-dot{width:8px;height:8px;border-radius:50%;background:#ef4444;flex:none}
.wk-lactions{display:flex;gap:6px;margin-bottom:8px}
.wk-empty{text-align:center;color:#94a3b8;font-size:12px;padding:14px}
.wk-tbl{width:100%;font-size:12px;border-collapse:collapse;margin:8px 0}
.wk-tbl th{color:#94a3b8;font-size:10.5px;padding:4px;text-align:center;border-bottom:1px solid rgba(148,163,184,.14)}
.wk-tbl td{padding:6px;text-align:center;border-bottom:1px dashed rgba(148,163,184,.12)}
.wk-tbl tr.wk-me td{background:rgba(6,182,212,.08);color:#a5f3fc;font-weight:700}
.wk-dotf{display:inline-block;width:9px;height:9px;border-radius:50%;margin-inline-end:4px}
.wk-evhead{font-size:12px;color:#94a3b8;padding:4px 0}
.wk-evhead b{color:#f59e0b}
.wk-evinfo{font-size:11px;color:#94a3b8;line-height:2.1;background:rgba(15,23,42,.5);
  border:1px dashed rgba(148,163,184,.2);border-radius:10px;padding:8px 12px;margin-top:8px}
.wk-item{display:flex;align-items:center;gap:9px;background:rgba(15,23,42,.55);
  border:1px solid rgba(148,163,184,.14);border-radius:10px;padding:7px 10px;margin-bottom:6px}
.wk-iic{font-size:19px;width:28px;text-align:center;flex:none}
.wk-imid{flex:1;line-height:1.7}
.wk-imid b{font-size:12px}
.wk-imid small{display:block;color:#94a3b8;font-size:10px}
.wk-iright{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:800;color:#e2e8f0}
.wk-use{font-size:10px;font-weight:800;background:rgba(6,182,212,.12);border:1px solid rgba(6,182,212,.35);
  color:#a5f3fc;border-radius:7px;padding:4px 9px;cursor:pointer;font-family:inherit}
.wk-use:hover{background:rgba(6,182,212,.25)}
.wk-use[disabled]{opacity:.35;cursor:not-allowed}
.wk-rarhead{font-size:11.5px;font-weight:900;margin:10px 0 5px}
.wk-gemrow{text-align:center;color:#a5f3fc;font-weight:900;font-size:15px;margin-top:8px}
.wk-wrow{display:flex;justify-content:space-between;font-size:12px;padding:5px 2px;
  border-bottom:1px dashed rgba(148,163,184,.12)}
@media(max-width:430px){.wk-dock button{width:42px}.wk-dock .di{font-size:16px}.wk-dock .dl{font-size:8px}}
`;
document.head.appendChild(css);

/* ═══ ثابت‌ها ═══ */
const MAIL_KEY='medievalKingdom_mail',INV_KEY='medievalKingdom_inventory';
const RAR={c:{n:'معمولی',css:'#10b981'},r:{n:'کمیاب',css:'#60a5fa'},
  e:{n:'نایاب',css:'#c084fc'},l:{n:'افسانه‌ای',css:'#fbbf24'}};
const ITEMS={
  wood_pack:{icon:'🪵',name:'بستهٔ چوب',rar:'c',desc:'+۲٬۵۰۰ چوب'},
  stone_pack:{icon:'🪨',name:'بستهٔ سنگ',rar:'c',desc:'+۲٬۵۰۰ سنگ'},
  food_pack:{icon:'🌾',name:'خواربار میدانی',rar:'c',desc:'+۲٬۵۰۰ غذا'},
  gold_pouch:{icon:'🪙',name:'کیسهٔ سکه',rar:'c',desc:'+۳٬۰۰۰ طلا'},
  energy_vial:{icon:'⚡',name:'شربت انرژی',rar:'c',desc:'+۶۰ انرژی پادشاهی'},
  iron_load:{icon:'⛓️',name:'محمولهٔ آهن',rar:'r',desc:'+۱٬۵۰۰ آهن'},
  royal_chest:{icon:'💰',name:'صندوقچهٔ سلطنتی',rar:'r',desc:'+۸٬۰۰۰ طلا'},
  merc_swords:{icon:'🗡️',name:'قرارداد مزدوران',rar:'r',desc:'+۴۰ شمشیرزن به ارتش پادشاهی'},
  fresh_bows:{icon:'🏹',name:'کمان‌های تازه',rar:'r',desc:'+۲۵ کماندار به ارتش پادشاهی'},
  gem_pouch_s:{icon:'💎',name:'کیسهٔ جواهر کوچک',rar:'r',desc:'+۸۰ جواهر'},
  cavalry_gear:{icon:'🐎',name:'زین و شمشیر',rar:'e',desc:'+۱۵ سواره‌نظام به ارتش پادشاهی'},
  field_medkit:{icon:'🏥',name:'بستهٔ پزشکی',rar:'e',desc:'درمان فوری همهٔ مجروحان میدان نبرد'},
  spy_ring:{icon:'🕵️',name:'حلقهٔ جاسوسان',rar:'e',desc:'+۲ اسکات دائمی'},
  royal_shield:{icon:'🛡️',name:'سپر پادشاهی',rar:'e',desc:'دفع یک غارت از قلعهٔ شما'},
  gem_pouch_l:{icon:'💎',name:'کیسهٔ جواهر بزرگ',rar:'e',desc:'+۲۰۰ جواهر'},
  blue_crystal:{icon:'💠',name:'کریستال آبی',rar:'e',desc:'از معادن رویداد — خرج در 🛒 فروشگاه'},
  peace_shield:{icon:'🕊️',name:'سپر صلح',rar:'e',desc:'۴ ساعت مصونیت کامل قلعه از حمله و غارت'},
  knight_pact:{icon:'⚔️',name:'پیمان شوالیه‌ها',rar:'l',desc:'+۸ شوالیه به ارتش پادشاهی'},
  war_hourglass:{icon:'⏳',name:'شنی‌گاه جنگ',rar:'l',desc:'رسیدن فوری قدیمی‌ترین کاروان در راه'},
  war_rage:{icon:'🔥',name:'غضب جنگاور',rar:'l',desc:'+۲۵٪ قدرت در نبرد بعدی شما'},
  guard_crest:{icon:'⚜️',name:'نشان محافظان',rar:'l',desc:'+۳ محافظ سلطنتی به ارتش پادشاهی'},
  kings_crown:{icon:'👑',name:'تاج فرمانروایی',rar:'l',desc:'+۵۰۰ جواهر و +۱۰۰ انرژی'}
};
const CHESTS={
  common:{icon:'📦',name:'صندوق معمولی',css:'#10b981',gems:[20,60],w:{c:75,r:22,e:3,l:0}},
  rare:{icon:'🎁',name:'صندوق کمیاب',css:'#60a5fa',gems:[50,150],w:{c:45,r:40,e:13,l:2}},
  epic:{icon:'💎',name:'صندوق نایاب',css:'#c084fc',gems:[120,350],w:{c:20,r:40,e:30,l:10}},
  legendary:{icon:'🏆',name:'صندوق افسانه‌ای',css:'#fbbf24',gems:[300,800],w:{c:0,r:25,e:45,l:30}},
  mythic:{icon:'👑',name:'صندوق اسطوره‌ای',css:'#f87171',gems:[700,1500],w:{c:0,r:0,e:40,l:60},double:true}
};

/* ═══ ذخیره‌سازی ═══ */
let inv=(function(){try{const r=localStorage.getItem(INV_KEY),v=r?JSON.parse(r):null;
  if(v&&typeof v==='object'){v.items=v.items||{};v.chests=v.chests||{};return v}}catch(e){}
  return{items:{},chests:{}}})();
function saveInv(){try{localStorage.setItem(INV_KEY,JSON.stringify(inv))}catch(e){}}
function giveItem(id,n){inv.items[id]=(inv.items[id]||0)+(n||1);saveInv()}
function giveChest(t,n){inv.chests[t]=(inv.chests[t]||0)+(n||1);saveInv()}
let mail=(function(){try{const r=localStorage.getItem(MAIL_KEY),a=r?JSON.parse(r):null;
  return Array.isArray(a)?a.slice(0,60):[]}catch(e){return[]}})();
function saveMail(){try{localStorage.setItem(MAIL_KEY,JSON.stringify(mail.slice(0,60)))}catch(e){}}
function unreadCount(){return mail.filter(l=>!l.read).length}
function addLetter(icon,title,body,rep){
  mail.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    icon,title,body,t:Date.now(),read:false,rep:rep||null});
  mail=mail.slice(0,60);saveMail();updateMailBadge();
}
function updateMailBadge(){
  const b=document.getElementById('wkMailBadge');if(!b)return;
  const n=unreadCount();
  b.style.display=n?'flex':'none';
  b.textContent=n>99?'۹۹+':fa(n);
}
/* ═══ ابزار ═══ */
const has=n=>typeof n!=='undefined';
function fa(n){return String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d])}
function timeAgo(t){const s=(Date.now()-t)/1000;
  if(s<60)return'همین حالا';if(s<3600)return fa(Math.floor(s/60))+' دقیقه پیش';
  if(s<86400)return fa(Math.floor(s/3600))+' ساعت پیش';return fa(Math.floor(s/86400))+' روز پیش'}
function fmtLeft(ms){ms=Math.max(0,ms);
  const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);
  return fa(h)+':'+fa(String(m).padStart(2,'0'))+':'+fa(String(s).padStart(2,'0'))}
function countT(t){let n=0;for(const k in t)n+=t[k]||0;return n}
function rollRarity(w){let s=0;for(const k in w)s+=w[k];
  let r=Math.random()*s;
  for(const k of['l','e','r','c']){r-=w[k];if(r<=0&&w[k]>0)return k}
  return'c'}
function load(src){return new Promise(r=>{const s=document.createElement('script');
  s.src=src;s.onload=()=>r(1);s.onerror=()=>r(0);document.head.appendChild(s)})}

/* ═══ بارگذاری موتور → boot (با catch — دیگر هیچ خطای بی‌صدایی نیست) ═══ */
load('battle-engine.js').then(function(ok){
  if(!ok||typeof BattleEngine==='undefined'){console.warn('⚠ battle-engine.js پیدا نشد');return}
  return Promise.all(['ai/ai1.js','ai/ai2.js','ai/ai3.js','ai/brain.js'].map(load)).then(boot);
}).catch(e=>console.error('⚠ خطای kingdom-war:',e));

/* ═══════════════ BOOT ═══════════════ */
function boot(){
  const E=BattleEngine;
  const OPMSG={range:'خارج از سرزمین‌های شناخته‌شده است',castle:'خیلی نزدیک به قلعه است',
    center:'خیلی نزدیک به قلعهٔ مرکزی است',robber:'خیلی نزدیک به کمپ راهزنان است',
    outpost:'خیلی نزدیک به اردوگاه دیگر است',giant:'زمین‌های سکوی غول مقدس است',
    golden:'زمین‌های امپراتوری طلایی مقدس است',
    max:'سقف اردوگاه‌ها پر است (۵)',empty:'نیرویی انتخاب نشده'};

  /* ── پژوهش‌های نبرد ── */
  if(has(RESEARCH)&&!RESEARCH.medicine){
    RESEARCH.medicine={name:'پزشکی میدانی',icon:'⚕️',cat:'realm',max:5,cg:1.7,tg:1.5,
      time:80,academy:2,pre:null,
      effect:'+۷٪ شانس مجروح‌شدن به‌جای مرگ و درمان سریع‌تر سربازان در میدان نبرد',
      cost:{gold:900,food:600,wood:400}};
  }
  if(has(RESEARCH)&&!RESEARCH.scout){
    RESEARCH.scout={name:'اسکات',icon:'🕵️',cat:'realm',max:5,cg:1.6,tg:1.5,
      time:60,academy:1,pre:null,
      effect:'+۵۰٪ سرعت اسکات در هر سطح + عمق اطلاعات جاسوسی (سطح قلعه/فناوری/منابع)',
      cost:{gold:700,food:400}};
  }
  if(has(RESEARCH)&&!RESEARCH.logistics){
    RESEARCH.logistics={name:'لجستیک میدانی',icon:'🐎',cat:'realm',max:5,cg:1.65,tg:1.5,
      time:70,academy:2,pre:null,
      effect:'+۸٪ سرعت کاروان‌ها در میدان نبرد در هر سطح',
      cost:{gold:850,food:500,iron:200}};
  }
  try{
    const raw=localStorage.getItem('medievalKingdom_v1');
    if(raw&&has(state)&&has(RESEARCH)){
      const s=JSON.parse(raw);
      if(s&&s.research){
        for(const k in s.research)if(RESEARCH[k])
          state.research[k]=Math.max(0,Math.min(RESEARCH[k].max,Math.floor(Number(s.research[k])||0)));
        ['medicine','scout','logistics'].forEach(k=>{
          if(RESEARCH[k]&&state.research[k]===undefined)state.research[k]=0;
        });
      }
    }
  }catch(e){}

  /* ── ریست کامل ── */
  if(has(resetGame)&&!resetGame.__warHooked){
    resetGame=function(){
      ['medievalKingdom_v1','medievalKingdom_warworld','medievalKingdom_mail',
       'medievalKingdom_inventory','medievalKingdom_battleXP',
       'medievalKingdom_battlePrefs','medievalKingdom_battleResult']
        .forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
      location.reload();
    };
    resetGame.__warHooked=true;
  }

  /* ── جهان + غیبت ── */
  function lvls(){return{medicine:(state.research&&state.research.medicine)||0,
                         scout:(state.research&&state.research.scout)||0,
                         logistics:(state.research&&state.research.logistics)||0}}
  war=E.load();
  if(!war){war=E.newWorld(lvls());E.save(war)}
  E.syncPlayer(war,state.army,lvls());

  function applyDeltas(D){
    let touched=false;
    for(const t in D.dead){const n=Math.floor(D.dead[t])||0;
      if(n>0&&state.army[t]!==undefined){state.army[t]=Math.max(0,(state.army[t]||0)-n);touched=true}}
    for(const t in D.returned){const n=Math.floor(D.returned[t])||0;
      if(n>0&&state.army[t]!==undefined){state.army[t]=(state.army[t]||0)+n;touched=true}}
    const add=(k,v)=>{if(v>0){
      if(typeof grantRes==='function')grantRes(k,v);
      else state.resources[k]=(state.resources[k]||0)+v;touched=true}};
    for(const k in D.loot)add(k,Math.floor(D.loot[k]));
    for(const k in D.stolen){const v=Math.floor(D.stolen[k])||0;
      if(v>0){state.resources[k]=Math.max(0,(state.resources[k]||0)-v);touched=true}}
    if((D.crystals|0)>0){giveItem('blue_crystal',D.crystals|0);touched=true}
    if((D.gems|0)>0){state.resources.gems=(state.resources.gems||0)+(D.gems|0);touched=true}
    return touched;
  }

  /* ── نامه‌ها ── */
  function letterFromReport(w,r){
    const lbl=E.label(w,r.target);
    if(r.kind==='spy'){
      const g=E.count(r.garrison||{});
      const v=r.vault?Object.values(r.vault).reduce((a,b)=>a+b,0):0;
      addLetter('🕵️','گزارش جاسوسی — '+lbl,
        `گارنیسون: ${fa(g)} نفر`+(r.vault?` · منابع انبار: ${fa(v)}`:'')+' — برای جزئیات کلیک کن',r);
      return;
    }
    if(r.attacker!=='player'&&r.defender!=='player')return;
    if(r.kind==='robber'){
      const loot=r.loot?Object.values(r.loot).reduce((a,b)=>a+b,0):0;
      addLetter(r.winner==='player'?'🏴':'⚔️','حمله به کمپ راهزنان — '+(r.winner==='player'?'پیروزی':'شکست'),
        `کشته‌های شما: ${fa(countT(r.atkDead))} · مجروح: ${fa(countT(r.atkWounded))}`+
        (loot?` · 💰 غنیمت: ${fa(loot)} منابع`:'')+' — برای جزئیات کلیک کن',r);
      return;
    }
    if(r.kind==='mine'){
      const win=r.winner==='player';
      addLetter('💠','نبرد بر سر معدن کریستال — '+(win?'تصرف شد':'شکست'),
        `کشته‌های شما: ${fa(countT(r.attacker==='player'?r.atkDead:r.defDead))} · مجروح: ${fa(countT(r.attacker==='player'?r.atkWounded:r.defWounded))}`,r);
      return;
    }
    const win=r.winner==='player';
    const myDead=r.attacker==='player'?r.atkDead:r.defDead;
    const myWounded=r.attacker==='player'?r.atkWounded:r.defWounded;
    let body=`تلفات شما — کشته: ${fa(countT(myDead))} · مجروح: ${fa(countT(myWounded))}`;
    if(r.stole){const s=Object.values(r.stole).reduce((a,b)=>a+b,0);
      body=`💀 ${fa(s)} منبع از قلعهٔ شما به سرقت رفت!<br>`+body}
    if(r.loot){const l=Object.values(r.loot).reduce((a,b)=>a+b,0);
      body+=`<br>💰 غنیمت: ${fa(l)} منابع`}
    if(r.looted)body+=`<br>💰 انبار قلعه غارت شد — قلعه دست صاحبش ماند`;
    if(r.capture)body+=`<br>👑 ${lbl} تصرف شد`;
    addLetter(win?'🏆':'☠️',(r.attacker==='player'?'حمله به ':'دفاع از ')+lbl+' — '+(win?'پیروزی':'شکست'),body,r);
  }
  function openLetterReport(l){
    const r=l.rep;if(!r){return}
    const F=E.FACS,U=E.UNITS;
    if(r.kind==='spy'){
      let h='<table class="wk-tbl"><tr><th>نیروها</th><th>تعداد</th></tr>';
      let any=false;
      for(const t of E.ORDER)if((r.garrison[t]||0)>0){any=true;h+=`<tr><td>${U[t].icon} ${U[t].name}</td><td>${fa(r.garrison[t])}</td></tr>`}
      if(!any)h+='<tr><td colspan="2">بی‌دفاع!</td></tr>';
      h+='</table>';
      if(r.vault){const R={wood:'🪵 چوب',stone:'🪨 سنگ',iron:'⛓️ آهن',food:'🌾 غذا',gold:'🪙 طلا'};
        h+='<table class="wk-tbl"><tr><th>منابع انبار</th><th>مقدار</th></tr>';
        for(const k in r.vault)h+=`<tr><td>${R[k]}</td><td>${fa(Math.floor(r.vault[k]))}</td></tr>`;
        h+='</table>'}
      openModal(`<div class="modal-title">🕵️ گزارش جاسوسی — ${E.label(war,r.target)}<button class="x-btn" data-action="closeModal">✕</button></div>${h}
        <div class="row"><button class="btn btn-ghost" data-action="closeModal">بستن</button></div>`);
      return;
    }
    const A=F[r.attacker]||F.robber,D=F[r.defender]||F.robber;
    const line=(t,o)=>U[t]?`<tr><td>${U[t].icon} ${U[t].name}</td><td>${fa(o.sent||0)}</td><td>${fa(o.dead||0)}</td><td>${fa(o.wounded||0)}</td></tr>`:'';
    let atk='',def='';
    for(const t of E.ORDER)atk+=line(t,{sent:(r.atkSent!=null?r.atkSent:((r.atkDead[t]||0)+(r.atkWounded[t]||0))),dead:r.atkDead[t],wounded:r.atkWounded[t]});
    for(const t of E.ORDER)def+=line(t,{sent:r.defSent,dead:r.defDead[t],wounded:r.defWounded[t]});
    let extra='';
    if(r.loot){const R={wood:'🪵',stone:'🪨',iron:'⛓️',food:'🌾',gold:'🪙'};
      const parts=Object.entries(r.loot).filter(([,v])=>v>0).map(([k,v])=>R[k]+' '+fa(v));
      if(parts.length)extra+=`<div class="wk-wrow"><span>💰 غنیمت</span><b>${parts.join(' · ')}</b></div>`}
    if(r.stole){let s=0;for(const k in r.stole)s+=r.stole[k];
      if(s>0)extra+=`<div class="wk-wrow"><span>💀 منابع مسروقه از شما</span><b style="color:#ef4444">${fa(s)}</b></div>`}
    if(r.looted)extra+='<div class="wk-wrow"><span>💰 نتیجه</span><b>انبار غارت شد — قلعه دست صاحبش ماند</b></div>';
    if(r.capture)extra+=`<div class="wk-wrow"><span>👑 نتیجه</span><b>${r.kind==='robber'?'کمپ نابود شد':'تصرف '+E.label(war,r.target)}</b></div>`;
    const mine=r.attacker==='player'||r.defender==='player';
    const win=r.winner==='player';
    const banner=win?'#f59e0b':(mine?'#ef4444':'#10b981');
    const txt=win?'🏆 پیروزی شما!':r.winner==='robber'?'🏴 راهزنان پیروز شدند':(mine?'☠️ شکست':(F[r.winner]?F[r.winner].name:'')+' پیروز شد');
    openModal(`<div class="modal-title">⚔️ گزارش نبرد — ${E.label(war,r.target)}<button class="x-btn" data-action="closeModal">✕</button></div>
      <div style="text-align:center;font-size:16px;font-weight:900;color:${banner};padding:6px 0">${txt}</div>
      <table class="wk-tbl"><tr><th>${A.name} (مهاجم)</th><th>تعداد</th><th>کشته</th><th>مجروح</th></tr>${atk}</table>
      <table class="wk-tbl"><tr><th>${D.name} (مدافع)</th><th>تعداد</th><th>کشته</th><th>مجروح</th></tr>${def}</table>
      ${extra}
      <div class="row"><button class="btn btn-ghost" data-action="closeModal">بستن</button></div>`);
  }
  function letterFromEvent(ev){
    if(!ev.important)return;
    if(ev.text.includes('لشکری')&&ev.text.includes('قلعهٔ شما')){addLetter('⚠️','لشکرکشی دشمن!',ev.text);return}
    if(ev.text.includes('صلح جهانی')){addLetter('🕊️','رویداد صلح جهانی',ev.text);return}
    if(ev.text.includes('کریستال')){addLetter('💠','رویداد کریستال آبی',ev.text);return}
    if(ev.text.includes('پدید آمد')){addLetter('🏴','کمپ راهزنان جدید',ev.text);return}
    if(ev.text.includes('تصرف کرد')){addLetter('👑','تغییر مالکیت قلعه',ev.text);return}
    if(ev.text.includes('رویداد کشتار')){addLetter('🏆','رویداد کشتار',ev.text);return}
  }
  function processWarOutput(out,announce){
    for(const r of (out.reports||[]))letterFromReport(war,r);
    for(const ev of (out.events||[]))letterFromEvent(ev);
    if(out.eventResults&&out.eventResults.length){
      for(const er of out.eventResults){
        state.resources.gems+=E.CFG.EVENT.GEMS;
        const rank=er.playerRank;
        const chest=rank===1?'epic':rank===2?'rare':rank===3?'common':null;
        if(chest)giveChest(chest,1);
        const stTxt=er.standings.map((s,i)=>`${fa(i+1)}- ${E.FACS[s.faction].name}: ${fa(s.kills)}`).join(' · ');
        addLetter('🏆',`پایان راند ${fa(er.round)} رویداد کشتار`,
          `رتبهٔ شما: <b>${fa(rank)}</b> از ۴<br>${stTxt}<br>جوایز: 💎 ${fa(E.CFG.EVENT.GEMS)} الماس`+
          (chest?` + ${CHESTS[chest].icon} ${CHESTS[chest].name} (در کیف 🎒)`:''));
        if(announce)toast('🏆 رویداد کشتار — رتبهٔ شما: '+fa(rank)+' — جوایز در 📬 و 🎒','ok');
      }
      saveGame();updateHUD();
    }
  }

  /* ── iframe + WASD ── */
  let embed=null,frame=null;
  function createEmbed(){
    if(embed)return;
    embed=document.createElement('div');embed.id='battleEmbed';
    embed.innerHTML='<iframe id="battleFrame" src="battle.html" loading="eager"></iframe>';
    document.body.appendChild(embed);
    frame=document.getElementById('battleFrame');
  }
  function layout(){
    if(!embed)return;
    const tb=document.getElementById('topbar'),nv=document.getElementById('bottomnav');
    embed.style.top=(tb?tb.offsetHeight:56)+'px';
    embed.style.bottom=(nv?nv.offsetHeight:64)+'px';
  }
  function syncIframe(){
    if(!frame||!frame.contentWindow||!has(state))return;
    try{frame.contentWindow.postMessage({type:'WORLD_SYNC',world:war,
      kingdom:{army:{...state.army},resources:{...state.resources},levels:lvls()}},'*')}catch(e){}
  }
  function syncEmbed(){
    const active=has(currentTab)&&currentTab==='battle';
    if(active){
      createEmbed();layout();embed.classList.add('active');
      setTimeout(()=>{layout();try{frame.contentWindow.focus()}catch(e){}},200);
      setTimeout(layout,600);syncIframe();
    }else if(embed)embed.classList.remove('active');
  }
  if(has(renderTab)&&!renderTab.__warHooked){
    const _rt=renderTab;
    renderTab=function(){_rt();syncEmbed()};
    renderTab.__warHooked=true;
  }else{console.warn('⚠ renderTab قبلاً هوک شده — یک بلاک اتصال قدیمی در index.html مانده!')}
  setInterval(()=>{document.querySelectorAll('button[onclick*="battle.html"]').forEach(b=>b.remove())},1200);
  syncEmbed();
  addEventListener('resize',layout);

  const KEYFWD={KeyW:1,KeyA:1,KeyS:1,KeyD:1,KeyQ:1,KeyE:1,ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1,Equal:1,Minus:1,NumpadAdd:1,NumpadSubtract:1};
  function fwdKey(code,down){
    if(!frame||!frame.contentWindow)return;
    try{frame.contentWindow.postMessage({type:'KEY',code,down},'*')}catch(e){}
  }
  addEventListener('keydown',e=>{
    if(!KEYFWD[e.code])return;
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
    if(has(currentTab)&&currentTab==='battle'){e.preventDefault();fwdKey(e.code,true)}
  });
  addEventListener('keyup',e=>{if(KEYFWD[e.code])fwdKey(e.code,false)});
  addEventListener('blur',()=>{for(const c in KEYFWD)fwdKey(c,false)});
  addEventListener('keydown',e=>{
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
    if((e.key==='m'||e.key==='M')&&has(currentTab)&&currentTab==='battle'&&frame&&frame.contentWindow)
      try{frame.contentWindow.postMessage({type:'OPEN_MAP'},'*')}catch(err){}
  });

  /* ── غیبت ── */
  const off=E.catchUp(war,Date.now(),{getResources:()=>state.resources});
  if(applyDeltas(off.deltas)){saveGame();updateHUD()}
  if(off.battles>0||off.deltas.gems>0)
    addLetter('🌙','گزارش غیبت',
      `در نبود شما ${fa(off.battles)} نبرد رخ داد`+
      (off.deltas.gems?` و 💎 ${fa(off.deltas.gems)} الماس از قلعهٔ مرکزی جمع شد`:'')+
      '. جزئیات در تب نبرد.');
  processWarOutput(off,true);

  /* ── تیک دائمی ── */
  setInterval(function warTick(){
    const now=Date.now();
    E.syncPlayer(war,state.army,lvls());
    const out=E.tick(war,now,{getResources:()=>state.resources});
    let changed=applyDeltas(out.deltas);
    processWarOutput(out,true);
    if(out.changed||changed){E.save(war);saveGame();updateHUD()}
    updateJusticeUI();
    syncIframe();
  },1000);
  addEventListener('beforeunload',()=>{E.save(war);saveGame()});

  /* ── دستورهای میدان نبرد ── */
  function deduct(troops){
    for(const k in troops)if((Math.floor(troops[k])||0)>(state.army[k]||0))return false;
    for(const k in troops)state.army[k]=Math.max(0,(state.army[k]||0)-(Math.floor(troops[k])||0));
    return true;
  }
  function refund(troops){for(const k in troops)state.army[k]=(state.army[k]||0)+(Math.floor(troops[k])||0)}
  function frameToast(text){if(frame&&frame.contentWindow)
    try{frame.contentWindow.postMessage({type:'TOAST',text},'*')}catch(e){}}
  function afterCmd(){E.save(war);saveGame();updateHUD();syncIframe()}
  addEventListener('message',e=>{
    if(!frame||e.source!==frame.contentWindow)return;
    const d=e.data;if(!d||typeof d!=='object')return;
    if(d.type==='BATTLE_READY'||d.type==='NEED_SYNC'){syncIframe();return}
    if(d.type==='TOAST'){toast(d.text);return}
    if(d.type==='DEPLOY_MARCH'){
      const t=d.troops||{};
      if(!deduct(t)){frameToast('نیروی کافی نیست');return}
      const r=E.createMarch(war,'player',t,d.target,Date.now());
      if(!r.ok){refund(t);
        frameToast(r.why==='peace'?'🕊️ در رویداد صلح جهانی، حمله به قلعه‌های پادشاهی ممنوع است':
                  r.why==='locked'?'⛔ حمله به دژ طلایی فعلاً غیرفعال است':'امکان اعزام نیست');return}
      afterCmd();
    }
    else if(d.type==='DEPLOY_OUTPOST'){
      const t=d.troops||{};
      if(!deduct(t)){frameToast('نیروی کافی نیست');return}
      const r=E.createOutpostMarch(war,t,d.x,d.z,Date.now());
      if(!r.ok){refund(t);frameToast(OPMSG[r.why]||'امکان برپایی اردوگاه نیست');return}
      afterCmd();
    }
    else if(d.type==='REINFORCE_OUTPOST'){
      const t=d.troops||{};
      if(!deduct(t)){frameToast('نیروی کافی نیست');return}
      const r=E.reinforceOutpost(war,d.id,t,Date.now());
      if(!r.ok){refund(t);frameToast('اردوگاه پیدا نشد');return}
      afterCmd();
    }
    else if(d.type==='RECALL_OUTPOST'){if(E.recallOutpost(war,d.id,Date.now()))afterCmd()}
    else if(d.type==='DEPLOY_MINE'){
      const t=d.troops||{};
      if(!deduct(t)){frameToast('نیروی کافی نیست');return}
      const r=E.createMineMarch(war,t,d.mid,Date.now());
      if(!r.ok){refund(t);
        frameToast(r.why==='slots'?'ظرفیت کاروان‌ها پر است':'امکان اعزام نیست');return}
      afterCmd();
    }
    else if(d.type==='RECALL_MINE'){if(E.recallMine(war,d.mid,Date.now()))afterCmd()}
    else if(d.type==='SPY_ON'){
      const r=E.spyOn(war,d.target,Date.now());
      if(r.ok)afterCmd();
      else frameToast(r.why==='spies'?'اسکات آزاد نداری':'امکان جاسوسی نیست');
    }
    else if(d.type==='RECALL_MARCH'){if(E.recallMarch(war,d.id,Date.now()))afterCmd()}
    else if(d.type==='COLLECT_VAULT'){
      const loot=E.collectVault(war,d.cid);
      if(loot){applyDeltas({loot});afterCmd()}
    }
    else if(d.type==='RECALL_GARRISON'){
      const t=E.recallGarrison(war,d.cid);
      if(t){applyDeltas({returned:t});afterCmd()}
    }
  });

  /* ── داک ── */
  function injectDock(){
    if(document.getElementById('wkDock'))return;
    const host=document.querySelector('[data-action="openSettings"]');
    if(!host)return;
    const dock=document.createElement('div');
    dock.id='wkDock';dock.className='wk-dock';
    dock.innerHTML=
      `<button id="wkMailBtn" title="نامه‌ها و رویدادها">
        <span class="di">📬</span><span class="dl">نامه‌ها</span>
        <span class="wk-badge" id="wkMailBadge" style="display:none"></span></button>
      <button id="wkBagBtn" title="کیف پادشاهی">
        <span class="di">🎒</span><span class="dl">کیف</span></button>
      <button id="wkShopBtn" title="فروشگاه سلطنتی">
        <span class="di">🛒</span><span class="dl">فروشگاه</span></button>
      <button id="wkJusBtn" title="امتیاز عدالت">
        <span class="di">⚖️</span><span class="dl" id="wkJusLbl">عدالت ۰</span></button>
      <button id="wkAdminBtn" title="پنل ادمین">
        <span class="di">🛡️</span><span class="dl">ادمین</span></button>
      <button id="wkSetBtn" title="تنظیمات بازی">
        <span class="di">⚙️</span><span class="dl">تنظیمات</span></button>`;
    host.parentNode.insertBefore(dock,host);
    document.getElementById('wkMailBtn').onclick=()=>openMailPanel('letters');
    document.getElementById('wkBagBtn').onclick=()=>openBagPanel('items');
    document.getElementById('wkShopBtn').onclick=()=>openShopPanel();
    document.getElementById('wkJusBtn').onclick=()=>openJusticePanel();
    document.getElementById('wkAdminBtn').onclick=()=>openAdminPanel();
    document.getElementById('wkSetBtn').onclick=()=>{if(has(openSettings))openSettings()};
    updateJusticeUI();
    updateMailBadge();
    if(typeof adjustPadding==='function')adjustPadding();
    layout();
  }
  setInterval(injectDock,700);injectDock();

  /* ── عدالت ── */
  function updateJusticeUI(){
    const el=document.getElementById('wkJusLbl');
    if(el&&war)el.textContent='عدالت '+fa(war.justice||0);
  }
  function openJusticePanel(){
    const j=(war&&war.justice)||0;
    openModal(`<div class="modal-title">⚖️ امتیاز عدالت
      <button class="x-btn" data-action="closeModal">✕</button></div>
      <div class="wk-evinfo" style="margin-top:0">
      امتیاز عدالت نشانِ احترام سرزمین به فرمانروایی توست — از ۰ تا ۱۰۰.<br><br>
      👑 راه کسب: <b>تصرف دژ امپراتوری طلایی</b> (جنوب‌غربی میدان نبرد) = <b style="color:#fbbf24">+۲۵ امتیاز عدالت</b> — بدون هیچ منبعی<br>
      ⛔ دروازه‌های دژ فعلاً بسته است — به‌زودی گشوده می‌شود<br>
      🔮 کاربردهای عدالت: در فازهای آینده اعلام می‌شود</div>
      <div class="wk-wrow"><span>امتیاز فعلی شما</span><b style="color:#fbbf24">${fa(j)} / ۱۰۰</b></div>
      <div class="row"><button class="btn btn-ghost" data-action="closeModal">بستن</button></div>`);
  }

  /* ── نامه + رویدادها ── */
  let mailTab='letters',evTimer=null;
  function openMailPanel(tab){mailTab=tab||mailTab;renderMail()}
  function renderMail(){
    if(evTimer){clearInterval(evTimer);evTimer=null}
    let body='';
    if(mailTab==='letters'){
      let rows='';
      for(const l of mail){
        rows+=`<div class="wk-letter ${l.read?'':'unread'}" onclick="WKI.readLetter('${l.id}')">
          <div class="wk-lt"><span class="wk-lic">${l.icon}</span><b>${l.title}</b>
            ${l.read?'':'<span class="wk-dot"></span>'}<small>${timeAgo(l.t)}</small></div>
          <div class="wk-lb">${l.body}</div></div>`;
      }
      body=`<div class="wk-lactions">
          <button class="btn btn-ghost btn-sm" onclick="WKI.readAll()">خوانده‌شده: همه</button>
          <button class="btn btn-danger btn-sm" onclick="WKI.clearMail()">پاک‌کردن همه</button>
        </div>
        <div class="wk-llist">${rows||'<div class="wk-empty">نامه‌ای ندارید — گزارش‌های نبرد و رویدادها اینجا می‌رسند</div>'}</div>`;
    }else{
      const ev=E.getEventInfo(war);
      let table='<table class="wk-tbl"><tr><th>رتبه</th><th>جناح</th><th>کشتار</th></tr>';
      ev.standings.forEach((s,i)=>{
        const f=E.FACS[s.faction];
        table+=`<tr class="${s.faction==='player'?'wk-me':''}"><td>${fa(i+1)}</td>
          <td><span class="wk-dotf" style="background:${f.css}"></span>${f.name}</td><td>${fa(s.kills)}</td></tr>`;
      });
      table+='</table>';
      const evs=(typeof E.getActiveEvents==='function')?E.getActiveEvents(war):null;
      const pe=(evs&&evs.peace)||{active:false},ce=(evs&&evs.crystal)||{active:false};
      body=`<div class="wk-evhead">⚔️ رویداد کشتار — راند: <b>${fa(ev.round)}</b> · پایان: <b id="wkEvCount">${fmtLeft(ev.endsAt-Date.now())}</b></div>
        ${table}
        <div class="wk-evhead">🕊️ صلح جهانی — <span id="wkEvPeace">${pe.active?'<b style="color:#10b981">فعال — '+fmtLeft(pe.until-Date.now())+'</b>':'به‌زودی (از پنل 🛡️ ادمین)'}</span></div>
        <div class="wk-evhead">💠 کریستال آبی — <span id="wkEvCrys">${ce.active?'<b style="color:#38bdf8">فعال — '+fmtLeft(ce.until-Date.now())+' · '+fa(ce.mines.length)+' معدن</b>':'به‌زودی (از پنل 🛡️ ادمین)'}</span></div>
        <div class="wk-evinfo">
        🥇 رتبهٔ ۱: صندوق نایاب · 🥈 رتبهٔ ۲: صندوق کمیاب · 🥉 رتبهٔ ۳: صندوق معمولی<br>
        💎 همه: ۵۰۰ الماس در پایان هر راند ۲۴ ساعته</div>`;
    }
    openModal(`<div class="modal-title">📬 نامه‌ها و رویدادها
      <button class="x-btn" data-action="closeModal">✕</button></div>
      <div class="wk-tabs">
        <button class="${mailTab==='letters'?'on':''}" onclick="WKI.openMail('letters')">📬 نامه‌ها${unreadCount()?` <span class="wk-badge-i">${fa(unreadCount())}</span>`:''}</button>
        <button class="${mailTab==='event'?'on':''}" onclick="WKI.openMail('event')">⚔️ رویدادها</button>
      </div>${body}`);
    if(mailTab==='event'){
      evTimer=setInterval(()=>{
        const el=document.getElementById('wkEvCount');
        if(!el){clearInterval(evTimer);evTimer=null;return}
        el.textContent=fmtLeft(E.getEventInfo(war).endsAt-Date.now());
        const evs=(typeof E.getActiveEvents==='function')?E.getActiveEvents(war):null;
        const pe=(evs&&evs.peace)||{active:false},ce=(evs&&evs.crystal)||{active:false};
        const p2=document.getElementById('wkEvPeace'),c2=document.getElementById('wkEvCrys');
        if(p2)p2.innerHTML=pe.active?'<b style="color:#10b981">فعال — '+fmtLeft(pe.until-Date.now())+'</b>':'به‌زودی';
        if(c2)c2.innerHTML=ce.active?'<b style="color:#38bdf8">فعال — '+fmtLeft(ce.until-Date.now())+'</b>':'به‌زودی';
      },1000);
    }
  }

  /* ── کیف ── */
  let bagTab='items';
  function openBagPanel(tab){bagTab=tab||bagTab;renderBag()}
  function renderBag(){
    let body='';
    if(bagTab==='items'){
      let html='';
      for(const rk of['l','e','r','c']){
        const ids=Object.keys(ITEMS).filter(id=>ITEMS[id].rar===rk);
        let rows='';
        for(const id of ids){
          const n=inv.items[id]||0,it=ITEMS[id];
          rows+=`<div class="wk-item" style="border-color:${RAR[rk].css}44">
            <span class="wk-iic" style="color:${RAR[rk].css}">${it.icon}</span>
            <div class="wk-imid"><b style="color:${RAR[rk].css}">${it.name}</b>
              <small>${it.desc} · ${RAR[rk].n}</small></div>
            <div class="wk-iright">×${fa(n)}
              <button class="wk-use" ${n?'':'disabled'} onclick="WKI.useItem('${id}')">استفاده</button></div>
          </div>`;
        }
        if(rows)html+=`<div class="wk-rarhead" style="color:${RAR[rk].css}">◆ ${RAR[rk].n}</div>${rows}`;
      }
      body=html||'<div class="wk-empty">کیف خالی است — صندوق‌ها را از رویداد کشتار بگیر! 📬</div>';
    }else{
      let html='';
      for(const tier of['mythic','legendary','epic','rare','common']){
        const c=CHESTS[tier],n=inv.chests[tier]||0;
        html+=`<div class="wk-item" style="border-color:${c.css}44">
          <span class="wk-iic" style="color:${c.css}">${c.icon}</span>
          <div class="wk-imid"><b style="color:${c.css}">${c.name}</b>
            <small>جواهر قطعی: ${fa(c.gems[0])}–${fa(c.gems[1])}${c.double?' · دو آیتم!':''}</small></div>
          <div class="wk-iright">×${fa(n)}
            <button class="wk-use" onclick="WKI.chestInfo('${tier}')">اطلاعات</button>
            <button class="wk-use" ${n?'':'disabled'} onclick="WKI.openChest('${tier}')">باز کردن</button></div>
        </div>`;
      }
      body=html+`<div class="wk-evinfo">📦 صندوق‌ها فقط از <b>رویداد کشتار</b> (هر ۲۴ ساعت) به‌دست می‌آیند.</div>`;
    }
    openModal(`<div class="modal-title">🎒 کیف پادشاهی
      <button class="x-btn" data-action="closeModal">✕</button></div>
      <div class="wk-tabs">
        <button class="${bagTab==='items'?'on':''}" onclick="WKI.openBag('items')">🧰 آیتم‌ها</button>
        <button class="${bagTab==='chests'?'on':''}" onclick="WKI.openBag('chests')">📦 صندوق‌ها</button>
      </div>${body}`);
  }
  function chestInfo(tier){
    const c=CHESTS[tier];
    let rows='';
    for(const k of['l','e','r','c'])
      if(c.w[k]>0)rows+=`<div class="wk-wrow"><span style="color:${RAR[k].css}">${RAR[k].n}</span><b>${fa(c.w[k])}٪</b></div>`;
    openModal(`<div class="modal-title">${c.icon} ${c.name} — شانس افتادنی<button class="x-btn" data-action="closeModal">✕</button></div>
      ${rows}
      <div class="wk-wrow"><span style="color:#a5f3fc">💎 جواهر قطعی</span><b>${fa(c.gems[0])}–${fa(c.gems[1])}</b></div>
      ${c.double?'<div class="wk-wrow"><span>🎁 تعداد آیتم</span><b>۲ عدد</b></div>':''}
      <div class="row"><button class="btn btn-ghost" data-action="closeModal">بستن</button>
      <button class="btn btn-gold" ${(inv.chests[tier]||0)>0?'':'disabled'} onclick="WKI.openChest('${tier}')">باز کردن (${fa(inv.chests[tier]||0)})</button></div>`);
  }
  function openChest(tier){
    const c=CHESTS[tier];
    if((inv.chests[tier]||0)<1)return;
    inv.chests[tier]--;saveInv();
        /* Hero shards */
    if(Math.random()<.3){
      try{
        const ck='medievalKingdom_commanders';
        const cd=JSON.parse(localStorage.getItem(ck))||{heroes:{},selected:'kaveh',shards:{}};
        cd.shards=cd.shards||{};
        const locked=['parin','rostam','sohrab','arslan'].filter(id=>!(cd.heroes[id]&&cd.heroes[id].unlocked));
        const target=locked.length?locked[Math.floor(Math.random()*locked.length)]:'parin';
        cd.shards[target]=(cd.shards[target]||0)+Math.floor(Math.random()*3)+1;
        localStorage.setItem(ck,JSON.stringify(cd));
      }catch(e){}
    }
    const got=[];
    const n=c.double?2:1;
    for(let i=0;i<n;i++){
      const rar=rollRarity(c.w);
      const pool=Object.keys(ITEMS).filter(id=>ITEMS[id].rar===rar);
      const id=pool[Math.floor(Math.random()*pool.length)];
      giveItem(id,1);got.push(id);
            /* شانس shards قهرمان */
      if(Math.random()<.3){
        const locked=COMMANDERS.filter(c=>!(cmdData.heroes[c.id]&&cmdData.heroes[c.id].unlocked));
        const target=locked.length?locked[Math.floor(Math.random()*locked.length)]:COMMANDERS[Math.floor(Math.random()*COMMANDERS.length)];
        addShards(target.id,Math.floor(Math.random()*3)+1);
      }
            /* شانس shards قهرمان */
      if(Math.random()<.3){
        const locked=COMMANDERS.filter(c=>!(cmdData.heroes[c.id]&&cmdData.heroes[c.id].unlocked));
        const target=locked.length?locked[Math.floor(Math.random()*locked.length)]:COMMANDERS[Math.floor(Math.random()*COMMANDERS.length)];
        addShards(target.id,Math.floor(Math.random()*3)+1);
      }
    }
    const gems=Math.floor(c.gems[0]+Math.random()*(c.gems[1]-c.gems[0]+1));
    state.resources.gems+=gems;saveGame();updateHUD();
    const cards=got.map(id=>{const it=ITEMS[id];
      return `<div class="wk-item" style="border-color:${RAR[it.rar].css}66">
        <span class="wk-iic" style="color:${RAR[it.rar].css};font-size:24px">${it.icon}</span>
        <div class="wk-imid"><b style="color:${RAR[it.rar].css}">${it.name} (${RAR[it.rar].n})</b><small>${it.desc}</small></div>
      </div>`}).join('');
    openModal(`<div class="modal-title">🎉 ${c.name} باز شد!<button class="x-btn" data-action="closeModal">✕</button></div>
      ${cards}<div class="wk-gemrow">💎 +${fa(gems)} جواهر</div>
      <div class="row">
        <button class="btn btn-gold" ${(inv.chests[tier]||0)>0?'':'disabled'} onclick="WKI.openChest('${tier}')">بازکردن یکی دیگر (${fa(inv.chests[tier]||0)})</button>
        <button class="btn btn-ghost" data-action="closeModal">بستن</button>
      </div>`);
  }
  function addTroops(type,n){state.army[type]=(state.army[type]||0)+n}
  function useItem(id){
    const it=ITEMS[id];
    if((inv.items[id]||0)<1)return;
    if(id==='blue_crystal'){toast('💠 کریستال آبی را از پنل 🛒 فروشگاه خرج کن','info');return}
    let msg='';
    switch(id){
      case'wood_pack':grantRes('wood',2500);msg='۲٬۵۰۰ چوب دریافت شد';break;
      case'stone_pack':grantRes('stone',2500);msg='۲٬۵۰۰ سنگ دریافت شد';break;
      case'food_pack':grantRes('food',2500);msg='۲٬۵۰۰ غذا دریافت شد';break;
      case'gold_pouch':grantRes('gold',3000);msg='۳٬۰۰۰ طلا دریافت شد';break;
      case'energy_vial':{const mx=(typeof GAME_CONFIG!=='undefined')?GAME_CONFIG.energyMax:200;
        state.energy=Math.min(mx,state.energy+60);msg='۶۰ انرژی بازیابی شد';break}
      case'iron_load':grantRes('iron',1500);msg='۱٬۵۰۰ آهن دریافت شد';break;
      case'royal_chest':grantRes('gold',8000);msg='۸٬۰۰۰ طلا دریافت شد';break;
      case'merc_swords':addTroops('swordsman',40);msg='۴۰ شمشیرزن به ارتش پیوست';break;
      case'fresh_bows':addTroops('archer',25);msg='۲۵ کماندار به ارتش پیوست';break;
      case'gem_pouch_s':state.resources.gems+=80;msg='۸۰ جواهر دریافت شد';break;
      case'cavalry_gear':addTroops('cavalry',15);msg='۱۵ سواره‌نظام به ارتش پیوست';break;
      case'field_medkit':{let n=0;const c={};
        for(const x of war.wounded){n+=x.count;c[x.type]=(c[x.type]||0)+x.count}
        if(!n){toast('مجروحی برای درمان نیست','err');return}
        war.wounded=[];for(const t in c)addTroops(t,c[t]);
        msg=fa(n)+' مجروح درمان و به ارتش بازگشت';break}
      case'spy_ring':war.scoutBonus=(war.scoutBonus||0)+2;msg='۲ اسکات دائمی اضافه شد';break;
      case'royal_shield':war.shield=1;msg='سپر فعال شد — غارت بعدی دفع می‌شود';break;
      case'peace_shield':{war.shieldUntil=Date.now()+4*3600*1000;
        msg='سپر صلح ۴ ساعته فعال شد — دشمنان به قلعهٔ شما راه نمی‌یابند';break}
      case'gem_pouch_l':state.resources.gems+=200;msg='۲۰۰ جواهر دریافت شد';break;
      case'knight_pact':addTroops('knight',8);msg='۸ شوالیه به ارتش پیوست';break;
      case'war_hourglass':{const ms=war.marches.filter(m=>m.faction==='player');
        if(!ms.length){toast('کاروانی در راه نیست','err');return}
        ms.sort((a,b)=>a.arriveAt-b.arriveAt);ms[0].arriveAt=Date.now()-1;
        msg='قدیمی‌ترین کاروان همین حالا می‌رسد';break}
      case'war_rage':war.rage=1;msg='غضب جنگاور برای نبرد بعدی فعال شد';break;
      case'guard_crest':addTroops('royalGuard',3);msg='۳ محافظ سلطنتی به ارتش پیوست';break;
      case'kings_crown':{const mx=(typeof GAME_CONFIG!=='undefined')?GAME_CONFIG.energyMax:200;
        state.resources.gems+=500;state.energy=Math.min(mx,state.energy+100);
        msg='۵۰۰ جواهر و ۱۰۰ انرژی دریافت شد';break}
    }
    inv.items[id]--;if(inv.items[id]<=0)delete inv.items[id];
    saveInv();E.save(war);saveGame();updateHUD();
    toast('✅ '+it.name+': '+msg,'ok');
    renderBag();
  }

  /* ── فروشگاه ── */
  let shopTab='crystal';
  function openShopPanel(tab){shopTab=tab||shopTab;renderShop()}
  function renderShop(){
    let body='';
    if(shopTab==='crystal'){
      const bal=inv.items.blue_crystal||0;
      const PACKS=[{c:10,g:5},{c:25,g:15},{c:100,g:80}];
      const cards=PACKS.map((p,i)=>`<div class="wk-item" style="border-color:#38bdf866">
        <span class="wk-iic" style="color:#38bdf8">💠</span>
        <div class="wk-imid"><b style="color:#bae6fd">${fa(p.g)} محافظ سلطنتی</b>
          <small>⚜️ یگان ویژه — فقط از این راه به‌دست می‌آید</small></div>
        <div class="wk-iright">
          <button class="wk-use" ${bal>=p.c?'':'disabled'} onclick="WKI.buyGuards(${i})">خرید: 💠 ${fa(p.c)}</button>
        </div></div>`).join('');
      body=`<div class="wk-gemrow" style="color:#bae6fd">موجودی شما: 💠 ${fa(bal)} کریستال آبی</div>${cards}
        <div class="wk-evinfo">💠 کریستال آبی فقط از <b>رویداد کریستال آبی</b> (فعال‌سازی از 🛡️ ادمین) به‌دست می‌آید — هر ۶۰ ثانیه نگهداری معدن = ۱ کریستال</div>`;
    }else{
      body='<div class="wk-empty">🛒 فروشگاه جواهر و بسته‌های ویژه — به‌زودی (خرید درون‌برنامه‌ای)</div>';
    }
    openModal(`<div class="modal-title">🛒 فروشگاه سلطنتی<button class="x-btn" data-action="closeModal">✕</button></div>
      <div class="wk-tabs">
        <button class="${shopTab==='crystal'?'on':''}" onclick="WKI.openShop('crystal')">💠 کریستال آبی</button>
        <button class="${shopTab==='gem'?'on':''}" onclick="WKI.openShop('gem')">🛒 فروشگاه</button>
      </div>${body}`);
  }
  window.WKI_buyGuards=function(i){
    const PACKS=[{c:10,g:5},{c:25,g:15},{c:100,g:80}];
    const p=PACKS[i];
    if((inv.items.blue_crystal||0)<p.c){toast('کریستال آبی کافی نداری','err');return}
    inv.items.blue_crystal-=p.c;
    if(inv.items.blue_crystal<=0)delete inv.items.blue_crystal;
    state.army.royalGuard=(state.army.royalGuard||0)+p.g;
    saveInv();saveGame();updateHUD();
    toast('⚜️ '+fa(p.g)+' محافظ سلطنتی به ارتش پیوست','ok');
    renderShop();
  };

  /* ── ادمین ── */
  function openAdminPanel(){
    const p=prompt('🛡️ رمز پنل ادمین:','');
    if(p===null)return;
    if(p.trim()!=='1234'){toast('رمز نادرست است','err');return}
    renderAdmin();
  }
  function renderAdmin(){
    if(!war){toast('میدان نبرد هنوز آماده نیست');return}
    const evs=(typeof E.getActiveEvents==='function')?E.getActiveEvents(war):{peace:{active:false},crystal:{active:false}};
    const pe=evs.peace,ce=evs.crystal;
    openModal(`<div class="modal-title">🛡️ پنل ادمین<button class="x-btn" data-action="closeModal">✕</button></div>
      <div class="wk-evinfo" style="margin-top:0">
      🕊️ <b>رویداد صلح جهانی</b>: ${pe.active?'<b style="color:#10b981">فعال — '+fmtLeft(pe.until-Date.now())+' باقی‌مانده</b>':'غیرفعال'}<br>
      💠 <b>رویداد کریستال آبی</b>: ${ce.active?'<b style="color:#38bdf8">فعال — '+fmtLeft(ce.until-Date.now())+' · '+fa(ce.mines.length)+' معدن</b>':'غیرفعال'}
      </div>
      <div class="row">
        <button class="btn btn-cyan" id="adPeace" ${pe.active?'disabled':''}>🕊️ شروع صلح</button>
        <button class="btn btn-gold" id="adCrys" ${ce.active?'disabled':''}>💠 شروع کریستال</button>
      </div>
      <div class="row">
        <button class="btn btn-ghost" id="adPEnd" ${pe.active?'':'disabled'}>پایان صلح</button>
        <button class="btn btn-ghost" id="adCEnd" ${ce.active?'':'disabled'}>پایان کریستال</button>
      </div>
      <div class="row"><button class="btn btn-ghost" data-action="closeModal">بستن</button></div>`);
    const bp=document.getElementById('adPeace');
    if(bp)bp.onclick=()=>{if(E.startPeaceEvent(war,Date.now()).ok){E.save(war);syncIframe();toast('🕊️ صلح جهانی فعال شد','ok')}renderAdmin()};
    const bc=document.getElementById('adCrys');
    if(bc)bc.onclick=()=>{if(E.startCrystalEvent(war,Date.now()).ok){E.save(war);syncIframe();toast('💠 کریستال آبی فعال شد','ok')}renderAdmin()};
    const e1=document.getElementById('adPEnd');
    if(e1)e1.onclick=()=>{war.peaceUntil=0;E.save(war);syncIframe();renderAdmin()};
    const e2=document.getElementById('adCEnd');
    if(e2)e2.onclick=()=>{war.crystal.endsAt=Date.now()-1;E.save(war);syncIframe();renderAdmin()};
  }

  /* ── خروجی عمومی ── */
  window.WKI={
    openMail:openMailPanel,openBag:openBagPanel,openShop:openShopPanel,
    useItem,openChest,chestInfo,
    buyGuards:window.WKI_buyGuards,
    readLetter:id=>{const l=mail.find(x=>x.id===id);
      if(l){l.read=true;saveMail();updateMailBadge();renderMail();
        if(l.rep)openLetterReport(l)}},
    readAll:()=>{for(const l of mail)l.read=true;saveMail();updateMailBadge();renderMail()},
    clearMail:()=>{mail=[];saveMail();updateMailBadge();renderMail()}
  };
}
})();