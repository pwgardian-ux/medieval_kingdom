'use strict';
/* battle-ui.js v3.1 — پنل‌ها و UI میدان نبرد
   جدید: تنظیمات کامل (راهنمای کلید + هشدار قرمز + دوربین) */
const BattleUI=(function(){
  /* ═══ Commander System ═══ */
const CMD_KEY='medievalKingdom_commanders';
const COMMANDERS=[
  {id:'kaveh',name:'General Kaveh',faName:'کاوه آهنگر',icon:'⚔️',cls:'Infantry Commander',faCls:'فرماندهٔ پیاده‌نظام',
   stars:5,atk:15,def:10,spd:5,skills:['🗡️','🛡️','🔥','⚡','👑']},
  {id:'parin',name:'Queen Parin',faName:'ملکه پارین',icon:'👑',cls:'Guardian of Pars',faCls:'نگهبان پارس',
   stars:5,atk:12,def:18,spd:4,skills:['🗡️','🛡️','💫','🔥','⚜️']},
  {id:'rostam',name:'Rostam the Brave',faName:'رستم دلیر',icon:'🦁',cls:'Cavalry Commander',faCls:'فرماندهٔ سواره',
   stars:4,atk:18,def:8,spd:12,skills:['🐎','🗡️','🔥','⚡','👑']},
  {id:'sohrab',name:'Prince Sohrab',faName:'سهراب شاهزاده',icon:'🏹',cls:'Archer Commander',faCls:'فرماندهٔ کماندار',
   stars:4,atk:14,def:6,spd:8,skills:['🏹','🔥','⚡','💫','👑']},
  {id:'arslan',name:'Arslan the Lion',faName:'ارسلان شیردل',icon:'🦅',cls:'Siege Master',faCls:'استاد محاصره',
   stars:3,atk:10,def:14,spd:6,skills:['🏰','🔥','🛡️','⚡','👑']},
];
const SHARDS_TO_SUMMON={3:10,4:20,5:40};
let cmdData=null;
function loadCmd(){
  try{cmdData=JSON.parse(localStorage.getItem(CMD_KEY))||null}catch(e){cmdData=null}
  if(!cmdData||!cmdData.heroes){
    cmdData={heroes:{},selected:'kaveh',shards:{}};
    cmdData.heroes.kaveh={unlocked:true,level:1,xp:0};
  }
}
function saveCmd(){try{localStorage.setItem(CMD_KEY,JSON.stringify(cmdData))}catch(e){}}
loadCmd();
function getCmd(id){return COMMANDERS.find(c=>c.id===id)}
function cmdPower(id){
  const c=getCmd(id),h=cmdData.heroes[id];
  if(!c||!h||!h.unlocked)return 0;
  return Math.round((c.atk+c.def+c.spd)*100+h.level*200+Object.values(h.skills||{}).reduce((a,b)=>a+b,0)*150);
}
function addShards(id,n){
  if(!cmdData.shards)cmdData.shards={};
  cmdData.shards[id]=(cmdData.shards[id]||0)+n;
  saveCmd();
}
function addCmdXP(id,n){
  const h=cmdData.heroes[id];
  if(!h||!h.unlocked)return;
  h.xp+=n;
  const need=h.level*120;
  while(h.xp>=need&&h.level<10){
    h.xp-=need;h.level++;
  }
  saveCmd();
}
function summonHero(id){
  const c=getCmd(id);
  if(!c||cmdData.heroes[id]&&cmdData.heroes[id].unlocked)return false;
  const need=SHARDS_TO_SUMMON[c.stars]||20;
  if((cmdData.shards[id]||0)<need)return false;
  cmdData.shards[id]-=need;
  if(cmdData.shards[id]<=0)delete cmdData.shards[id];
  cmdData.heroes[id]={unlocked:true,level:1,xp:0};
  saveCmd();
  return true;
}

/* ═══ Mini 3D Commander Preview ═══ */
let _previewRAF=null,_previewRenderer=null,_previewScene=null,_previewCam=null,_previewModel=null;
function renderCmdPreview(canvas,cmdId){
  if(!canvas)return;
  if(_previewRAF)cancelAnimationFrame(_previewRAF);
  if(_previewRenderer){_previewRenderer.dispose();_previewRenderer=null}
  _previewScene=new THREE.Scene();
  _previewScene.background=new THREE.Color(0x0d0a04);
  _previewCam=new THREE.PerspectiveCamera(40,canvas.clientWidth/canvas.clientHeight,.1,100);
  _previewCam.position.set(0,3.2,8);
  _previewCam.lookAt(0,2.5,0);
  _previewRenderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  _previewRenderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  _previewScene.add(new THREE.HemisphereLight(0x8a7a5a,0x1a0e04,1.2));
  const key=new THREE.DirectionalLight(0xffd9a3,1.2);
  key.position.set(3,6,4);_previewScene.add(key);
  const rim=new THREE.DirectionalLight(0x4488cc,.5);
  rim.position.set(-3,4,-4);_previewScene.add(rim);
  const c=getCmd(cmdId);
  /* Build simple 3D commander or use hero GLB */
  if(typeof BattleScene!=='undefined'&&BattleScene._heroTemplate){
    _previewModel=BattleScene._heroTemplate.clone(true);
  }else{
    /* Fallback: stylized figure */
    const g=new THREE.Group();
    const mat=new THREE.MeshPhongMaterial({color:0xc9a24a,shininess:80});
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.8,1.2,3,8),mat);
    body.position.y=1.5;g.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.5,10,8),new THREE.MeshPhongMaterial({color:0xd7c4a0}));
    head.position.y=3.3;g.add(head);
    const cape=new THREE.Mesh(new THREE.PlaneGeometry(1.5,2.5),new THREE.MeshLambertMaterial({color:0x8b1a1a,side:THREE.DoubleSide}));
    cape.position.set(0,1.8,-.7);g.add(cape);
    const sword=new THREE.Mesh(new THREE.BoxGeometry(.15,3,.15),new THREE.MeshPhongMaterial({color:0xccccdd,shininess:100}));
    sword.position.set(1,2.5,0);g.add(sword);
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.7,.3,12),new THREE.MeshPhongMaterial({color:0x4a3818}));
    ped.position.y=-.15;g.add(ped);
    _previewModel=g;
  }
  /* Scale to fit */
  const box=new THREE.Box3().setFromObject(_previewModel);
  const h=box.getSize(new THREE.Vector3()).y||1;
  _previewModel.scale.setScalar(5.5/h);
  const box2=new THREE.Box3().setFromObject(_previewModel);
  _previewModel.position.y-=box2.min.y;
  _previewScene.add(_previewModel);
  let rotY=0;
  function loop(){
    if(!_previewRenderer||!canvas.isConnected){if(_previewRAF)cancelAnimationFrame(_previewRAF);return}
    rotY+=0.012;
    if(_previewModel)_previewModel.rotation.y=rotY;
    _previewRenderer.render(_previewScene,_previewCam);
    _previewRAF=requestAnimationFrame(loop);
  }
  loop();
}
function stopCmdPreview(){
  if(_previewRAF){cancelAnimationFrame(_previewRAF);_previewRAF=null}
  if(_previewRenderer){_previewRenderer.dispose();_previewRenderer=null}
}
const E=BattleEngine,CFG=E.CFG,FACS=E.FACS,POS=E.POS,UNITS=E.UNITS,S=BattleScene;
let CTX=null,W=null;
const $=id=>document.getElementById(id);
const fa=E.fa;
function fmtN(n){n=Math.floor(n);return fa(n>=10000?(n/1000).toFixed(1)+'K':n.toLocaleString('en-US'))}
function fmtT(s){s=Math.max(0,Math.ceil(s));const m=Math.floor(s/60);return fa(m>0?m+':'+String(s%60).padStart(2,'0'):s)+' ثانیه'}
function toast(msg){const t=document.createElement('div');t.className='btoast';t.textContent=msg;
  document.body.appendChild(t);setTimeout(()=>t.classList.add('out'),2200);setTimeout(()=>t.remove(),2700)}
const repById={},seenReports=new Set();let firstSync=true;
const knownOPs=new Set();

/* ═══ تنظیمات محلی + هشدار لشکرکشی (لبهٔ قرمز) ═══ */
let prefs={alertEdge:true};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('medievalKingdom_battlePrefs')||'{}'))}catch(e){}
function savePrefs(){try{localStorage.setItem('medievalKingdom_battlePrefs',JSON.stringify(prefs))}catch(e){}}
function initAlert(){
  if(document.getElementById('alertEdge'))return;
  const edge=document.createElement('div');edge.id='alertEdge';document.body.appendChild(edge);
  const bn=document.createElement('div');bn.id='alertBanner';document.body.appendChild(bn);
}
function alertLoop(){
  if(!W)return;
  const edge=document.getElementById('alertEdge'),bn=document.getElementById('alertBanner');
  if(!edge||!bn)return;
  const inc=W.marches.filter(m=>m.faction!=='player'&&m.phase==='out'&&m.to==='player');
  if(prefs.alertEdge&&inc.length){
    edge.classList.add('on');
    const next=Math.min(...inc.map(m=>m.arriveAt));
    const eta=Math.max(0,Math.ceil((next-Date.now())/1000));
    const mm=Math.floor(eta/60),ss=String(eta%60).padStart(2,'0');
    bn.textContent='⚠️ '+fa(inc.length)+' لشکرکشی دشمن به سوی قلعهٔ شما — نزدیک‌ترین رسیدن: '+fa(mm)+':'+fa(ss);
    bn.style.display='block';
  }else{edge.classList.remove('on');bn.style.display='none'}
}

function init(ctx){CTX=ctx;initAlert();setInterval(alertLoop,500)}

/* ═══ مودال پایه ═══ */
function openModal(html){$('modalBox').innerHTML=html;$('modalOv').classList.remove('hidden')}
function closeModal(){$('modalOv').classList.add('hidden');stopCmdPreview()}
function titleHTML(t){return `<div class="m-title">${t}<button class="x-btn" onclick="closeModal()">✕</button></div>`}
window.closeModal=closeModal;

/* ═══ انتخاب نیرو ═══ */
const GROUPS={all:['swordsman','spearman','archer','cavalry','knight','royalGuard'],
  infantry:['swordsman','spearman'],archer:['archer'],cavalry:['cavalry'],heavy:['knight','royalGuard']};
function groupButtons(){return `<button data-g="all">✅ همه</button><button data-g="infantry">🛡️ پیاده‌نظام</button>
  <button data-g="archer">🏹 کمانداران</button><button data-g="cavalry">🐎 سواره</button>
  <button data-g="heavy">⚔️ سنگین</button><button data-g="clear">🧹 پاک</button>`}
function renderTroopSelect(box,o){
  const A=CTX.army();
  const GROUPS_RK=[
    {id:'infantry',label:'پیاده‌نظام',icon:'🛡️',units:['swordsman','spearman']},
    {id:'cavalry',label:'سواره‌نظام',icon:'🐎',units:['cavalry']},
    {id:'archery',label:'کماندار',icon:'🏹',units:['archer']},
    {id:'heavy',label:'نیروی ویژه',icon:'⚔️',units:['knight','royalGuard']},
  ];
  /* Calculate available per group */
  const groups=GROUPS_RK.map(g=>{
    let total=0;
    for(const u of g.units)total+=A[u]||0;
    return{...g,total,sel:0};
  });
  const totalAvail=groups.reduce((s,g)=>s+g.total,0);
  /* Selected commander */
  const selCmd=getCmd(cmdData.selected);
  const hero=cmdData.heroes[cmdData.selected];
  let html=`
  <div class="rk-panel">
    <div class="rk-title-bar">
      <span class="rk-icon">📜</span>
      <span class="rk-text">${o.confirm||'اعزام نیرو'}</span>
      <button class="rk-close" onclick="closeModal()">✕</button>
    </div>
    <div class="rk-body">
      <div class="rk-cmd-list" id="rkCmdList"></div>
      <div class="rk-cmd-display">
        <div class="rk-cmd-stage" id="rkStage">
          <div class="stage-base"></div>
          <div class="stage-glow"></div>
          <canvas id="rkPreview" style="position:absolute;inset:0;width:100%;height:100%"></canvas>
        </div>
        <div class="rk-cmd-name">
          <div class="nm">${selCmd?selCmd.faName:'—'}</div>
          <div class="cls">${selCmd?selCmd.faCls:''}</div>
        </div>
        <div class="rk-cmd-stats">
          ${selCmd?`<span class="rk-badge atk">ATK +${selCmd.atk}%</span>
          <span class="rk-badge def">DEF +${selCmd.def}%</span>
          <span class="rk-badge spd">SPD +${selCmd.spd}%</span>`:''}
        </div>
        <div class="rk-skills">
          ${(selCmd?selCmd.skills:[]).map((s,i)=>`<div class="rk-skill ${hero&&hero.level>=i*2?'':'locked'}">${s}<span class="sk-lvl">${i===0?'1':hero&&hero.level>=i*2?Math.floor(hero.level/2):'0'}</span></div>`).join('')}
        </div>
      </div>
      <div class="rk-troops">
        ${groups.map((g,gi)=>`
        <div class="rk-troop-row" data-g="${gi}">
          <div class="tr-head">
            <span class="tr-ic">${g.icon}</span>
            <span class="tr-name">${g.label}</span>
            <span class="tr-count" id="trC${gi}">0 / ${g.total}</span>
          </div>
          <div class="tr-slider">
            <input type="range" min="0" max="${g.total}" value="0" data-sl="${gi}" ${g.total?'':'disabled'}>
            <input type="number" min="0" max="${g.total}" value="0" data-nm="${gi}" ${g.total?'':'disabled'}>
            <button class="tr-max" data-mx="${gi}" ${g.total?'':'disabled'}>Max</button>
          </div>
        </div>`).join('')}
      </div>
    </div>
    <div class="rk-footer">
      <div class="info">
        <div><div class="lbl">Units</div><div class="val" id="rkTotal">0 / ${totalAvail}</div></div>
        <div><div class="lbl">Power</div><div class="val" id="rkPow">0</div></div>
        <div><div class="lbl">ETA</div><div class="val" id="rkETA">—</div></div>
      </div>
      <button class="rk-btn-cancel" id="rkCancel">لغو اعزام</button>
      <button class="rk-btn-march" id="rkGo" disabled>
        ${o.confirm||'حمله و اعزام'}
        <span class="timer" id="rkTimer">${o.etaDist?Math.round(o.etaDist/(CFG.MARCH_SPEED*(1+CFG.LOG_PER_LVL*((W.levels&&W.levels.logistics)||0))))+'s':'—'}</span>
      </button>
    </div>
  </div>`;
  box.innerHTML=html;

  /* Commander list render */
  function renderCmdList(){
    const list=document.getElementById('rkCmdList');
    if(!list)return;
    list.innerHTML=COMMANDERS.map(c=>{
      const h=cmdData.heroes[c.id];
      const unlocked=h&&h.unlocked;
      const shards=cmdData.shards[c.id]||0;
      const need=SHARDS_TO_SUMMON[c.stars]||20;
      return`<div class="rk-cmd-item ${cmdData.selected===c.id?'sel':''} ${unlocked?'':'locked'}" data-cmd="${c.id}">
        <div class="c-ic">${c.icon}</div>
        <div class="c-info">
          <div class="c-name">${c.faName}</div>
          <div class="c-stars">${'★'.repeat(c.stars)}</div>
          <div class="c-lvl">${unlocked?'Lv.'+h.level:'Locked'}</div>
          ${!unlocked&&shards>0?`<div class="c-shards">${shards}/${need} 💠</div>`:''}
        </div>
      </div>`;
    }).join('');
    list.querySelectorAll('.rk-cmd-item').forEach(el=>{
      el.onclick=()=>{
        const id=el.dataset.cmd;
        const h=cmdData.heroes[id];
        if(h&&h.unlocked){
          cmdData.selected=id;saveCmd();
          renderCmdList();
          /* Update center display */
          const c=getCmd(id);
          const nm=document.querySelector('.rk-cmd-name .nm');
          const cls=document.querySelector('.rk-cmd-name .cls');
          if(nm&&c){nm.textContent=c.faName;cls.textContent=c.faCls}
          /* Re-render stats and skills */
          const stats=document.querySelector('.rk-cmd-stats');
          if(stats&&c)stats.innerHTML=`<span class="rk-badge atk">ATK +${c.atk}%</span><span class="rk-badge def">DEF +${c.def}%</span><span class="rk-badge spd">SPD +${c.spd}%</span>`;
          const sk=document.querySelector('.rk-skills');
          if(sk&&c)sk.innerHTML=c.skills.map((s,i)=>`<div class="rk-skill ${h.level>=i*2?'':'locked'}">${s}<span class="sk-lvl">${i===0?'1':h.level>=i*2?Math.floor(h.level/2):'0'}</span></div>`).join('');
          renderCmdPreview(document.getElementById('rkPreview'),id);
        }else{
          toast('قهرمان قفل است — shards جمع کن و در تالار قهرمان summon کن');
        }
      };
    });
  }
  renderCmdList();
  renderCmdPreview(document.getElementById('rkPreview'),cmdData.selected);

  /* Group-based selection state */
  const groupSel={};
  function updateGroupUI(gi){
    const g=groups[gi];
    document.getElementById('trC'+gi).textContent=`${groupSel[gi]||0} / ${g.total}`;
    const sl=box.querySelector(`[data-sl="${gi}"]`),nm=box.querySelector(`[data-nm="${gi}"]`);
    if(sl)sl.value=groupSel[gi]||0;
    if(nm)nm.value=groupSel[gi]||0;
    /* Totals */
    let tot=0,pow=0;
    const allTroops={};
    for(const k in groupSel){
      const gg=groups[k];
      let remaining=groupSel[k]||0;
      for(const u of gg.units){
        const take=Math.min(remaining,A[u]||0);
        if(take>0){allTroops[u]=take;remaining-=take;tot+=take;pow+=E.power({[u]:take})}
      }
    }
    document.getElementById('rkTotal').textContent=`${tot} / ${totalAvail}`;
    document.getElementById('rkPow').textContent=Math.round(pow);
    const etaEl=document.getElementById('rkETA');
    if(tot>0&&o.etaDist){
      let minSpd=10;
      for(const u in allTroops)if(UNITS[u])minSpd=Math.min(minSpd,UNITS[u].spd);
      const spd=CFG.MARCH_SPEED*(1+CFG.LOG_PER_LVL*((W.levels&&W.levels.logistics)||0))*Math.min(minSpd,1);
      etaEl.textContent=Math.round(o.etaDist/spd)+'s';
    }else etaEl.textContent='—';
    document.getElementById('rkGo').disabled=tot<1;
    return allTroops;
  }
  function setGroup(gi,v){
    const g=groups[gi];
    v=Math.max(0,Math.min(g.total,v|0));
    groupSel[gi]=v;
    updateGroupUI(gi);
  }
  /* Max = distribute within group proportionally */
  function maxGroup(gi){
    const g=groups[gi];
    setGroup(gi,g.total);
  }
  box.querySelectorAll('.rk-troop-row').forEach(row=>{
    const gi=+row.dataset.g;
    const sl=row.querySelector('[data-sl]'),nm=row.querySelector('[data-nm]');
    if(sl)sl.oninput=()=>setGroup(gi,+sl.value);
    if(nm)nm.oninput=()=>setGroup(gi,+nm.value||0);
    const mx=row.querySelector('[data-mx]');
    if(mx)mx.onclick=()=>maxGroup(gi);
  });
  document.getElementById('rkCancel').onclick=()=>closeModal();
  document.getElementById('rkGo').onclick=()=>{
    const allT=updateGroupUI(0);
    if(Object.keys(allT).length<1)return;
    closeModal();stopCmdPreview();
    o.onConfirm(allT);
  };
  updateGroupUI(0);
}
function deployTo(targetId){
  return troops=>{
    if(CTX.mode()==='host'){
      const A=CTX.army();
      for(const t in troops)if((A[t]||0)<troops[t]){toast('نیروی کافی نیست');return}
      for(const t in troops)A[t]-=troops[t];
      const r=E.createMarch(W,'player',troops,targetId,Date.now());
      if(!r.ok){for(const t in troops)A[t]+=troops[t];toast('امکان اعزام نیست');return}
      E.save(W);S.syncWorld(W);onSync(W);toast('اعزام شد');
    }else CTX.send({type:'DEPLOY_MARCH',target:targetId,troops});
  };
}

/* ═══ دیالوگ قلعه‌ها ═══ */
function openCastleDialog(cid){
  if(!W||!W.castles[cid])return;
  const c=W.castles[cid];
  if(cid==='player'){openHomeInfo();return}
  const own=c.owner==='player';
  openModal(titleHTML('🏰 '+E.label(W,cid))+
    `<div class="tabbar">
      <button id="tbA" class="on">${own?'🏰 اطلاعات':'🚩 اعزام نیرو'}</button>
      <button id="tbB">${own?'🚩 گارنیسون':'🕵️ جاسوسی'}</button></div><div id="tabBody"></div>`);
  const body=$('tabBody'),A=$('tbA'),B=$('tbB');
  function show(a){A.classList.toggle('on',a===0);B.classList.toggle('on',a===1);
    if(own)a===0?renderOwnInfo(cid,body):renderGarrisonTab(cid,body);
    else a===0?renderAttackTab(cid,body):renderSpyTab(cid,body)}
  A.onclick=()=>show(0);B.onclick=()=>show(1);
  show(0);
}
function renderAttackTab(cid,box){
  const c=W.castles[cid],it=W.intel&&W.intel[cid];
  const tPos=E.targetPos(W,cid);
  let info;
  if(it){const age=Math.floor((Date.now()-it.t)/60000);
    info=`گارنیسون (جاسوسی ${age<1?'همین حالا':fa(age)+' دقیقه پیش'}): <b>${fa(E.count(it.garrison))}</b> نفر`}
  else info='گارنیسون ناشناخته — از تب 🕵️ جاسوسی کن';
  renderTroopSelect(box,{sub:`مالک: <b style="color:${FACS[c.owner].color}">${FACS[c.owner].name}</b> · ${info}`+
      (cid==='center'?'<br>💎 غارت‌نشدنی — تصرفش = +۱۰۰ الماس در دقیقه برای صاحبش.':'<br>⚔️ پیروزی = <b>غارت یک‌بارهٔ انبار</b> — قلعه دست صاحبش می‌ماند و دوباره پر می‌شود'),
    confirm:'🚩 اعزام کاروان',etaDist:Math.hypot(POS.player.x-tPos.x,POS.player.z-tPos.z),
    note:'همین حالا از ارتش پادشاهی کم می‌شوند و بازماندگان برمی‌گردند.',
    onConfirm:deployTo(cid)});
}
function renderGarrisonTab(cid,box){
  renderTroopSelect(box,{sub:`گارنیسون فعلی: <b>${fa(E.count(W.castles[cid].garrison))}</b> نفر — سربازان اعزامی پس از رسیدن مستقر می‌شوند.`,
    confirm:'🏰 اعزام گارنیسون',
    etaDist:Math.hypot(POS.player.x-POS[cid].x,POS.player.z-POS[cid].z),
    onConfirm:deployTo(cid)});
}
function renderOwnInfo(cid,box){
  const c=W.castles[cid];
  let h=`<div class="wrow"><span>گارنیسون</span><b>${fa(E.count(c.garrison))} نفر</b></div>
    <div class="wrow"><span>قدرت دفاعی</span><b>${fa(Math.round(E.power(c.garrison)*CFG.DEF_BONUS))}</b></div>`;
  if(cid==='center'&&c.owner==='player')
    h+=`<div class="wrow"><span>درآمد</span><b style="color:var(--cyan)">💎 +۱۰۰ در دقیقه</b></div>`;
  if(c.vault){
    const R={wood:'🪵 چوب',stone:'🪨 سنگ',iron:'⛓️ آهن',food:'🌾 غذا',gold:'🪙 طلا'};
    let has=false;for(const k in c.vault)if(c.vault[k]>=1)has=true;
    h+=`<div class="m-sub" style="margin-top:6px">💰 انبار (مدام پر می‌شود):</div>`;
    for(const k in c.vault)h+=`<div class="wrow"><span>${R[k]}</span><b>${fmtN(c.vault[k])}</b></div>`;
    if(has)h+=`<div class="row"><button class="btn btn-gold" onclick="BUI.doCollect('${cid}')">💰 جمع‌آوری انبار</button></div>`;
  }
  if(E.count(c.garrison)>0)
    h+=`<div class="row"><button class="btn btn-danger" onclick="BUI.doRecallG('${cid}')">↩️ فراخوان گارنیسون</button></div>`;
  box.innerHTML=h;
}
function openHomeInfo(){
  const a=CTX.army();
  const smax=E.scoutMax(W),free=W.spies|0,inMis=(W.scoutMissions||[]).length;
  const spd=Math.round(E.scoutSpeed(W)/CFG.SCOUT_BASE_SPEED*100);
  let opT=0;for(const o of (W.outposts||[]))opT+=E.count(o.garrison);
  openModal(titleHTML('🏰 قلعهٔ شما (خانه)')+
    `<div class="wrow"><span>دفاع خانه (ارتش پادشاهی)</span><b>${fa(E.count(a))} نفر</b></div>
     <div class="wrow"><span>قدرت دفاعی با دیوار</span><b>${fa(Math.round(E.power(a)*CFG.DEF_BONUS))}</b></div>
     <div class="wrow"><span>نیروهای در راه</span><b>${fa(awayTroops())}</b></div>
     <div class="wrow"><span>⛺ سربازان در اردوگاه‌ها</span><b>${fa(opT)} نفر (در امان از غارت)</b></div>
     <div class="wrow"><span>🏥 مجروحان در درمان</span><b>${fa(woundedCount())}</b></div>
     <div class="wrow"><span>🕵️ اسکات آزاد</span><b>${fa(free)} / ${fa(smax)}</b></div>
     <div class="wrow"><span>سرعت اسکات</span><b>${fa(spd)}٪ (${fa(inMis)} در مأموریت)</b></div>
     <div class="m-sub" style="margin-top:8px">⚠️ هر وقت ارتش خانه خالی شود، دشمن‌ها منابع واقعی پادشاهی را غارت می‌کنند. با کلید <b>M</b> نقشهٔ بزرگ را باز کن و در زمین‌های آزاد اردوگاه بزن.</div>
     <div class="row"><button class="btn btn-ghost" onclick="closeModal()">بستن</button></div>`);
}
/* ═══ راهزنان ═══ */
function openRobberDialog(rid){
  if(!W)return;
  const rb=W.robbers.find(r=>r.id===rid);
  if(!rb){toast('این کمپ دیگر وجود ندارد');return}
  openModal(titleHTML('🏴 '+E.label(W,rid))+
    `<div class="tabbar"><button id="tbA" class="on">⚔️ حمله به کمپ</button><button id="tbB">🕵️ جاسوسی</button></div><div id="tabBody"></div>`);
  const body=$('tabBody'),A=$('tbA'),B=$('tbB');
  function show(a){A.classList.toggle('on',a===0);B.classList.toggle('on',a===1);
    a===0?renderRobberAttack(rid,body):renderSpyTab(rid,body)}
  A.onclick=()=>show(0);B.onclick=()=>show(1);
  show(0);
}
function renderRobberAttack(rid,box){
  const rb=W.robbers.find(r=>r.id===rid);
  if(!rb){box.innerHTML='<div class="m-sub">این کمپ دیگر وجود ندارد.</div>';return}
  const it=W.intel&&W.intel[rid];
  const left=Math.max(0,(rb.expireAt-Date.now())/1000);
  let line;
  if(it)line=`راهزنان: <b>${fa(E.count(it.garrison))}</b> نفر · غنیمت: <b>${fa(Object.values(it.vault).reduce((a,b)=>a+b,0))}</b> منابع`;
  else line='نیروی راهزنان ناشناخته — از تب 🕵️ جاسوسی کن';
  renderTroopSelect(box,{sub:`${line}<br>⏳ تا برچیدن کمپ: <b>${fmtT(left)}</b> — زودتر نابودش نکنی غنیمت می‌برد و می‌رود!`,
    confirm:'⚔️ حمله به راهزنان',
    etaDist:Math.hypot(POS.player.x-rb.x,POS.player.z-rb.z),
    onConfirm:deployTo(rid)});
}
/* ═══ جاسوسی ═══ */
function intelHTML(cid){
  const it=W&&W.intel&&W.intel[cid];
  const isRobber=cid&&cid.indexOf('robber_')===0;
  if(!it)return '<div class="m-sub">هنوز اطلاعاتی ثبت نشده — یک اسکات بفرست.</div>';
  const age=Math.floor((Date.now()-it.t)/60000);
  const depth=(it.depth!=null)?it.depth:99;
  let h=`<div class="m-sub">قدمت اطلاعات: ${age<1?'همین حالا':fa(age)+' دقیقه پیش'} · <b style="color:${FACS[it.owner].color}">${FACS[it.owner].name}</b></div>`;
  h+=`<div class="wrow"><span>🛡️ مجموع گارنیسون</span><b>${fa(E.count(it.garrison||{}))} نفر</b></div>`;
  if(depth>=1){
    h+='<table class="rt"><tr><th>یگان</th><th>تعداد</th></tr>';
    let any=false;
    for(const t of E.ORDER)if((it.garrison[t]||0)>0){any=true;h+=`<tr><td>${UNITS[t].icon} ${UNITS[t].name}</td><td>${fa(it.garrison[t])}</td></tr>`}
    if(!any)h+='<tr><td colspan="2" style="color:var(--muted)">بی‌دفاع!</td></tr>';
    h+='</table>';
  }else h+='<div class="m-sub">🔒 ترکیب یگان‌ها — نیازمند تحقیق «اسکات» سطح ۱</div>';
  if(it.vault&&depth>=2){
    h+=`<table class="rt"><tr><th>${isRobber?'💰 غنیمت کمپ':'💰 منابع انبار'}</th><th>مقدار</th></tr>`;
    const R={wood:'🪵 چوب',stone:'🪨 سنگ',iron:'⛓️ آهن',food:'🌾 غذا',gold:'🪙 طلا'};
    for(const k in it.vault)h+=`<tr><td>${R[k]}</td><td>${fmtN(it.vault[k])}</td></tr>`;
    h+='</table>';
  }else if(!isRobber)h+=depth<2?'<div class="m-sub">🔒 منابع انبار — نیازمند تحقیق «اسکات» سطح ۲</div>':'<div class="m-sub">این قلعه انبار غارت‌شدنی ندارد.</div>';
  if(!isRobber){
    if(depth>=3&&it.lvl!=null){
      h+=`<div class="wrow"><span>🏰 سطح قلعهٔ دشمن</span><b>${fa(it.lvl)}</b></div>`;
      if(it.defPower)h+=`<div class="wrow"><span>⚔️ قدرت دفاعی (با دیوار)</span><b>${fa(it.defPower)}</b></div>`;
    }else h+='<div class="m-sub">🔒 سطح قلعه و قدرت دفاعی — نیازمند تحقیق «اسکات» سطح ۳</div>';
    if(depth>=4&&it.tech!=null){
      h+=`<div class="wrow"><span>🔬 فناوری نظامی دشمن</span><b>سطح ${fa(it.tech)}</b></div>`;
      h+=`<div class="m-sub">نرخ تولید: 🪵${fa(CFG.AI_PROD.wood)} 🪨${fa(CFG.AI_PROD.stone)} ⛓️${fa(CFG.AI_PROD.iron)} 🌾${fa(CFG.AI_PROD.food)} 🪙${fa(CFG.AI_PROD.gold)} در دقیقه</div>`;
    }else h+='<div class="m-sub">🔒 فناوری و تولید دشمن — نیازمند تحقیق «اسکات» سطح ۴</div>';
    if(depth>=5)h+='<div class="m-sub" style="color:#a7f3d0">✅ اطلاعات کامل — این قلعه برای شما شفاف است</div>';
  }
  return h;
}
function renderSpyTab(cid,box){
  const smax=E.scoutMax(W),free=W.spies|0;
  const mis=(W.scoutMissions||[]).filter(m=>m.target===cid);
  const eta=Math.round(E.spyETA(W,cid));
  const spd=Math.round(E.scoutSpeed(W)/CFG.SCOUT_BASE_SPEED*100);
  const isRobber=cid&&cid.indexOf('robber_')===0;
  let h=`<div class="m-sub">🕵️ اسکات آزاد: <b>${fa(free)}</b> از <b>${fa(smax)}</b> · سرعت: <b>${fa(spd)}٪</b> (پژوهش اسکات: سطح ${fa((W.levels&&W.levels.scout)||0)})</div>`;
  if(mis.length){h+='<div class="m-sub">مأموریت‌های فعال:</div>';
    for(const m of mis)h+=`<div class="wrow"><span>${m.phase==='out'?'🕵️ در رفت':'🏠 در بازگشت'}</span><b>${fmtT((m.arriveAt-Date.now())/1000)}</b></div>`}
  h+='<div class="m-title" style="font-size:13px;margin-top:6px">📋 آخرین اطلاعات</div>'+intelHTML(cid);
  if(!isRobber&&W.castles[cid]&&cid!=='center'&&cid!=='player'){
    const P=CFG.AI_PROD,R={wood:'🪵',stone:'🪨',iron:'⛓️',food:'🌾',gold:'🪙'};
    h+=`<div class="m-sub">نرخ تولید قلعه: ${Object.entries(P).map(([k,v])=>R[k]+fa(v)).join(' · ')} در دقیقه</div>`;
  }
  h+=`<div class="row"><button class="btn btn-cyan" id="spyGo" ${free<1?'disabled':''}>🕵️ ارسال اسکات (≈${fa(eta)} ثانیه)</button></div>`;
  if(free<1)h+='<div class="m-sub" style="color:var(--red)">اسکات آزاد نداری — صبر کن برگردند یا پژوهش «اسکات» را بالا ببر.</div>';
  box.innerHTML=h;
  const b=box.querySelector('#spyGo');if(b)b.onclick=()=>doSpy(cid);
}
function doSpy(cid){
  if(CTX.mode()==='host'){
    const r=E.spyOn(W,cid,Date.now());
    if(!r.ok)toast(r.why==='spies'?'اسکات آزاد نداری':'امکان جاسوسی نیست');
    else{E.save(W);S.syncWorld(W);onSync(W);toast('اسکات اعزام شد ('+fa(r.eta)+' ثانیه)')}
  }else CTX.send({type:'SPY_ON',target:cid});
  closeModal();
}
function openIntel(cid){
  if(!W)return;
  openModal(titleHTML('🕵️ اطلاعات جاسوسی — '+E.label(W,cid))+intelHTML(cid)+
    `<div class="row"><button class="btn btn-ghost" onclick="closeModal()">بستن</button></div>`);
}
/* ═══ اردوگاه‌ها ═══ */
function openOutpostDialog(oid){
  if(!W)return;
  const op=(W.outposts||[]).find(o=>o.id===oid);
  if(!op){toast('این اردوگاه دیگر وجود ندارد');return}
  openModal(titleHTML('⛺ اردوگاه شما')+
    `<div class="wrow"><span>گارنیسون</span><b>${fa(E.count(op.garrison))} نفر</b></div>
     <div class="wrow"><span>قدرت</span><b>${fa(Math.round(E.power(op.garrison)))}</b></div>
     <div class="wrow"><span>موقعیت</span><b>(${fa(Math.round(op.x))}, ${fa(Math.round(op.z))})</b></div>
     <div class="m-sub">⛺ سربازان اردوگاه از غارت قلعهٔ شما در امان‌اند و هر زمان می‌توانی فراخوانشان کنی.</div>
     <div class="row">
       <button class="btn btn-cyan" onclick="BUI.reinforceOP('${oid}')">➕ تقویت</button>
       <button class="btn btn-danger" onclick="BUI.recallOP('${oid}')">↩️ فراخوان کامل</button>
     </div>
     <div class="row"><button class="btn btn-ghost" onclick="closeModal()">بستن</button></div>`);
}
function reinforceOP(oid){
  const op=(W.outposts||[]).find(o=>o.id===oid);
  if(!op){toast('این اردوگاه دیگر وجود ندارد');return}
  openModal(titleHTML('➕ تقویت اردوگاه')+'<div id="tsBody"></div>');
  renderTroopSelect($('tsBody'),{sub:`گارنیسون فعلی: <b>${fa(E.count(op.garrison))}</b> نفر`,
    confirm:'➕ اعزام تقویت',
    etaDist:Math.hypot(POS.player.x-op.x,POS.player.z-op.z),
    onConfirm:troops=>{
      if(CTX.mode()==='host'){
        const A=CTX.army();
        for(const t in troops)if((A[t]||0)<troops[t]){toast('نیروی کافی نیست');return}
        for(const t in troops)A[t]-=troops[t];
        E.reinforceOutpost(W,oid,troops,Date.now());
        E.save(W);S.syncWorld(W);onSync(W);toast('تقویت اعزام شد');
      }else CTX.send({type:'REINFORCE_OUTPOST',id:oid,troops});
    }});
}
function recallOP(oid){
  if(CTX.mode()==='host'){
    if(E.recallOutpost(W,oid,Date.now())){E.save(W);S.syncWorld(W);onSync(W);toast('اردوگاه برچیده شد — سربازان برمی‌گردند')}
  }else CTX.send({type:'RECALL_OUTPOST',id:oid});
  closeModal();
}
function placeOutpost(x,z){
  const v=E.canPlaceOutpost(W,x,z);
  if(!v.ok){toast(PLACE_MSG[v.why]||'اینجا نمی‌توان اردوگاه زد');return}
  openModal(titleHTML(`⛺ برپایی اردوگاه در (${fa(Math.round(x))}, ${fa(Math.round(z))})`)+'<div id="tsBody"></div>');
  renderTroopSelect($('tsBody'),{
    sub:'سربازان در این زمین مستقر می‌شوند و <b>از غارت قلعهٔ شما در امان‌اند</b> — استراتژی حفظ نیرو برای حمله‌های بزرگ.',
    confirm:'⛺ برپایی اردوگاه',
    etaDist:Math.hypot(POS.player.x-x,POS.player.z-z),
    onConfirm:troops=>{
      if(CTX.mode()==='host'){
        const A=CTX.army();
        for(const t in troops)if((A[t]||0)<troops[t]){toast('نیروی کافی نیست');return}
        for(const t in troops)A[t]-=troops[t];
        const r=E.createOutpostMarch(W,troops,x,z,Date.now());
        if(!r.ok){for(const t in troops)A[t]+=troops[t];toast(PLACE_MSG[r.why]||'امکان برپایی نیست');return}
        E.save(W);S.syncWorld(W);onSync(W);toast('کاروان اردوگاه‌ساز حرکت کرد');
      }else CTX.send({type:'DEPLOY_OUTPOST',x,z,troops});
    }});
}
const PLACE_MSG={range:'خارج از سرزمین‌های شناخته‌شده است',castle:'خیلی نزدیک به قلعه است',
  center:'خیلی نزدیک به قلعهٔ مرکزی است',robber:'خیلی نزدیک به کمپ راهزنان است',
  outpost:'خیلی نزدیک به اردوگاه دیگر است',giant:'زمین‌های سکوی غول مقدس است',
  golden:'زمین‌های امپراتوری طلایی مقدس است',

  max:'سقف اردوگاه‌ها پر است (۵)',empty:'نیرویی انتخاب نشده'};
/* ═══ معادن کریستال ═══ */
function openMineDialog(mid){
  if(!W||!W.crystal)return;
  const m=W.crystal.mines.find(x=>x.id===mid);
  if(!m){toast('این معدن دیگر وجود ندارد');return}
  const own=m.owner?(m.owner==='player'?'شما':FACS[m.owner].name):'بی‌صاحب';
  const ownCol=m.owner?FACS[m.owner].color:'#38bdf8';
  let h=titleHTML('💠 معدن کریستال آبی')+
    `<div class="wrow"><span>وضعیت</span><b style="color:${ownCol}">${own}</b></div>
     <div class="wrow"><span>گارنیسون</span><b>${fa(E.count(m.garrison))} نفر</b></div>
     <div class="m-sub">💠 هر ۶۰ ثانیه نگهداری = <b>۱ کریستال آبی</b> (به کیف پادشاهی می‌رود) — دیگران می‌توانند برای تصرف حمله کنند!</div>`;
  if(m.owner==='player'){
    h+=`<div class="row">
      <button class="btn btn-cyan" onclick="BUI.reinforceMine('${mid}')">➕ تقویت</button>
      <button class="btn btn-danger" onclick="BUI.recallMine('${mid}')">↩️ فراخوان</button></div>
      <div class="row"><button class="btn btn-ghost" onclick="closeModal()">بستن</button></div>`;
    openModal(h);
  }else{
    openModal(h+'<div id="tsBody"></div>');
    renderTroopSelect($('tsBody'),{
      sub:m.owner?`برای تصرف باید گارنیسون فعلی (${fa(E.count(m.garrison))} نفر) را شکست بدهی`:'معدن آزاد است — نیرو بفرست و تصرفش کن',
      confirm:m.owner?'⚔️ حمله و تصرف':'💠 اعزام و تصرف',
      etaDist:Math.hypot(POS.player.x-m.x,POS.player.z-m.z),
      onConfirm:troops=>{
        if(CTX.mode()==='host'){
          const A=CTX.army();
          for(const t in troops)if((A[t]||0)<troops[t]){toast('نیروی کافی نیست');return}
          for(const t in troops)A[t]-=troops[t];
          const r=E.createMineMarch(W,troops,mid,Date.now());
          if(!r.ok){for(const t in troops)A[t]+=troops[t];toast('امکان اعزام نیست');return}
          E.save(W);S.syncWorld(W);onSync(W);toast('کاروان به معدن راهی شد');
        }else CTX.send({type:'DEPLOY_MINE',mid,troops});
      }});
  }
}
function reinforceMine(mid){
  const m=W.crystal&&W.crystal.mines.find(x=>x.id===mid);
  if(!m)return;
  openModal(titleHTML('➕ تقویت معدن')+'<div id="tsBody"></div>');
  renderTroopSelect($('tsBody'),{sub:`گارنیسون فعلی معدن: <b>${fa(E.count(m.garrison))}</b> نفر`,
    confirm:'➕ اعزام تقویت',
    etaDist:Math.hypot(POS.player.x-m.x,POS.player.z-m.z),
    onConfirm:troops=>{
      if(CTX.mode()==='host'){
        const A=CTX.army();
        for(const t in troops)if((A[t]||0)<troops[t]){toast('نیروی کافی نیست');return}
        for(const t in troops)A[t]-=troops[t];
        E.createMineMarch(W,troops,mid,Date.now());
        E.save(W);S.syncWorld(W);onSync(W);toast('تقویت اعزام شد');
      }else CTX.send({type:'DEPLOY_MINE',mid,troops});
    }});
}
function recallMine(mid){
  if(CTX.mode()==='host'){if(E.recallMine(W,mid,Date.now())){E.save(W);S.syncWorld(W);onSync(W)}}
  else CTX.send({type:'RECALL_MINE',mid});
  closeModal();toast('گارنیسون معدن فراخوانده شد');
}
/* ═══ غول ═══ */
function openGiantDialog(){
  openModal(titleHTML('⚔️ غول شوالیهٔ کهن')+
   `<div class="m-sub" style="font-size:12px">
    بر سکوی سنگیِ دور از قلعه‌ها، غولی زره‌پوش از زمانهٔ فراموش‌شده ایستاده است.
    شمشیر غول‌آسایش را در زمین فروکرده، هر دو دستش را روی دستهٔ آن گذاشته و به آن تکیه داده؛
    آرام نفس می‌کشد و هرچند دقیقه، سرزمین را زیر نظر می‌گیرد…<br><br>
    🗡️ شمشیرش به بلندیِ ده سرباز است<br>
    👁️ چشم‌هایش هنگام هوشیاری شعله می‌گیرند<br>
    💀 هنوز هیچ ارتشی جرأت نزدیک‌شدن به سکوی او را نداشته است</div>
    <div class="row"><button class="btn btn-ghost" onclick="closeModal()">عقب‌نشینی هوشمندانه</button></div>`);
}/* ═══ دژ امپراتوری طلایی ═══ */
function openGoldenDialog(){
  openModal(titleHTML('👑 دژ امپراتوری طلایی')+
   `<div class="m-sub" style="font-size:12px">
    در جنوب‌غربی سرزمین، دورتر از همهٔ قلعه‌ها، پنج‌گوشهٔ طلاییِ امپراتوری کهن خودنمایی می‌کند.
    امپراتوری طلایی — بزرگ‌ترین قدرت این سرزمین — و <b>۵۰۰ محافظ امپراتوری</b> از آن نگهبانی می‌دهند.<br><br>
    🛡️ پادگان: <b>۵۰۰ محافظ امپراتوری</b> (پیاده‌نظام ویژه — غیرقابل آموزش)<br>
    ⚖️ پاداش تصرف: <b>۲۵ امتیاز عدالت</b> (حداکثر ۱۰۰) — بدون هیچ منبعی<br>
    🧠 اداره: هوش مصنوعی درجه‌یک امپراتوری طلایی<br>
    ⛔ حمله فعلاً <b>غیرفعال</b> است — دروازه‌های دژ گشوده نخواهند شد (به‌زودی)</div>
    <div class="row"><button class="btn btn-ghost" onclick="closeModal()">عقب‌نشینی هوشمندانه</button></div>`);
}
function openReport(rep){
  const A=FACS[rep.attacker]||FACS.robber;
  const D=FACS[rep.defender]||FACS.robber;
  const lbl=E.label(W,rep.target);
  const mine=rep.attacker==='player'||rep.defender==='player';
  const win=rep.winner==='player';
  const timeStr=new Date(rep.t).toLocaleTimeString('fa-IR');
  let hClass='neutral',hIcon='⚔️',hTitle='نبرد',hSub='';
  if(win){hClass='win';hIcon='🏆';hTitle='پیروزی';hSub='شما پیروز شدید'}
  else if(mine){hClass='lose';hIcon='☠️';hTitle='شکست';hSub='ارتش شما عقب رانده شد'}
  else{hIcon='🛡️';hTitle='نبرد';hSub=(FACS[rep.winner]?FACS[rep.winner].name:'')+' پیروز شد'}
  if(rep.kind==='mine'){hIcon='💠';hTitle+=' — '+(rep.capture?'تصرف معدن':'دفاع معدن')}
  else if(rep.kind==='robber'){hIcon='🏴';hTitle+=' — '+(rep.capture?'نابودی کمپ':'شکست')}
  else hTitle+=' — '+lbl;
  const sent=rep.atkSent!=null?rep.atkSent:count(rep.atkDead)+count(rep.atkWounded);
  const atkDeadN=count(rep.atkDead),atkWndN=count(rep.atkWounded);
  const defSentN=rep.defSent||0;
  const defDeadN=count(rep.defDead),defWndN=count(rep.defWounded);
  const facCard=(name,role,sentN,deadN,wndN,color)=>{
    const survN=Math.max(0,sentN-deadN-wndN);
    return`<div class="br-fac" style="border-color:${color}44">
      <div class="br-fac-name" style="color:${color}"><span style="width:8px;height:8px;border-radius:50%;background:${color};display:inline-block"></span>${name}<span class="br-fac-role">(${role})</span></div>
      <div class="br-stat"><span>👥 اعزام</span><b>${fa(sentN)}</b></div>
      <div class="br-stat"><span>💀 کشته</span><b style="color:#fca5a5">${fa(deadN)}</b></div>
      <div class="br-stat"><span>🩹 مجروح</span><b style="color:#fcd34d">${fa(wndN)}</b></div>
      <div class="br-stat"><span>🛡️ بازمانده</span><b style="color:#a7f3d0">${fa(survN)}</b></div>
    </div>`};
  /* ردیف هر یگان + مجموع — برای هر جناح جدا */
  const unitTable=(deadObj,wndObj,sentN,who)=>{
    let rows='',any=false;
    for(const t of E.ORDER){
      const d=deadObj[t]||0,w=wndObj[t]||0;
      if(d===0&&w===0)continue;
      any=true;
      rows+=`<div class="br-unit-row">
        <span class="br-uic">${UNITS[t].icon}</span>
        <span class="br-un">${UNITS[t].name}</span>
        <span class="br-uv dead">${d>0?fa(d):'—'}</span>
        <span class="br-uv wnd">${w>0?fa(w):'—'}</span>
        <span class="br-uv surv">${fa(Math.max(0,(d+w>0?d+w:0)))}</span>
      </div>`;
    }
    if(!any)return'';
    return`<div class="br-units">
      <div class="br-units-title">${who}</div>
      <div class="br-unit-row" style="background:rgba(245,158,11,.08);font-weight:800">
        <span class="br-uic">Σ</span><span class="br-un" style="color:var(--gold)">مجموع</span>
        <span class="br-uv dead" style="color:#fca5a5">${fa(count(deadObj))}</span>
        <span class="br-uv wnd" style="color:#fcd34d">${fa(count(wndObj))}</span>
        <span class="br-uv surv" style="color:#a7f3d0">${fa(Math.max(0,sentN-count(deadObj)-count(wndObj)))}</span>
      </div>
      ${rows}
    </div>`;
  };
  let lootHTML='';
  if(rep.loot){const R={wood:'🪵',stone:'🪨',iron:'⛓️',food:'🌾',gold:'🪙'};
    const parts=Object.entries(rep.loot).filter(([,v])=>v>0).map(([k,v])=>`${R[k]} ${fa(v)}`);
    if(parts.length)lootHTML+=parts.map(p=>`<span class="br-loot-card">${p}</span>`).join('')}
  if(rep.stole){const R={wood:'🪵',stone:'🪨',iron:'⛓️',food:'🌾',gold:'🪙'};
    const parts=Object.entries(rep.stole).filter(([,v])=>v>0).map(([k,v])=>`${R[k]} ${fa(v)}`);
    if(parts.length)lootHTML+=parts.map(p=>`<span class="br-loot-card stolen">${p}</span>`).join('')}
  if(lootHTML)lootHTML=`<div class="br-units-title">💰 غنیمت و خسارت</div><div class="br-loot">${lootHTML}</div>`;
  let resultHTML='';
  if(rep.capture)resultHTML+=`<div class="br-result-badge capture">👑 ${rep.kind==='robber'?'کمپ نابود شد':'تصرف '+lbl}</div>`;
  if(rep.looted)resultHTML+=`<div class="br-result-badge loot">💰 انبار غارت شد — قلعه دست صاحبش ماند</div>`;
  if(rep.retreat&&!rep.capture&&!rep.looted)resultHTML+=`<div class="br-result-badge defend">↩️ عقب‌نشینی مهاجم</div>`;
  openModal(titleHTML('⚔️ گزارش نبرد')+
`<div class="br-wrap">
  <div class="br-head ${hClass}">
    <span class="br-icon">${hIcon}</span>
    <div class="br-info">
      <div class="br-title">${hTitle}</div>
      <div class="br-sub">${hSub}</div>
    </div>
    <div class="br-time">${timeStr}</div>
  </div>
  <div class="br-factions">
    ${facCard(A.name,'مهاجم',sent,atkDeadN,atkWndN,A.color)}
    ${facCard(D.name,'مدافع',defSentN,defDeadN,defWndN,D.color)}
  </div>
  ${unitTable(rep.atkDead,rep.atkWounded,sent,'🗡️ تلفات مهاجم — '+A.name)}
  ${unitTable(rep.defDead,rep.defWounded,defSentN,'🛡️ تلفات مدافع — '+D.name)}
  ${lootHTML}
  ${resultHTML}
  <div class="br-note">${rep.kind==='mine'?'💠 هر ۶۰ ثانیه نگهداری معدن = ۱ کریستال':'💰 قلعه‌های عادی فقط غارت می‌شوند — تصرف فقط قلعهٔ مرکزی'}</div>
</div>
<div class="row"><button class="btn btn-ghost" onclick="closeModal()">بستن</button></div>`);
}
/* ═══ نقشهٔ بزرگ ═══ */
const MAP={open:false,ov:null,cv:null,timer:null};
function openBigMap(){
  if(!W){toast('هنوز داده‌ای دریافت نشده');return}
  if(MAP.open){closeBigMap();return}
  if(!MAP.ov){
    MAP.ov=document.createElement('div');
    MAP.ov.className='overlay';
    MAP.ov.innerHTML=`<div class="modal" style="max-width:640px">
      <div class="m-title">🗺️ نقشهٔ پادشاهی <button class="x-btn" id="bmClose">✕</button></div>
      <div class="m-sub">سرزمین‌های شناخته‌شده — برای <b>برپایی اردوگاه</b> روی زمین خالی کلیک کن. مناطق ابری، سرزمین‌های ناشناخته برای فازهای آیندهٔ بازی‌اند.</div>
      <canvas id="mapCanvas" width="560" height="560"></canvas>
      <div class="maplegend">
        <span>🏰 قلعه</span><span>👑 مرکزی</span><span>🏴 کمپ راهزنان</span>
        <span>⛺ اردوگاه شما</span><span>🚩 کاروان</span><span>🕵️ اسکات</span><span>⚔️ غول</span>
      </div></div>`;
    document.body.appendChild(MAP.ov);
    MAP.cv=MAP.ov.querySelector('#mapCanvas');
    MAP.ov.querySelector('#bmClose').onclick=closeBigMap;
    MAP.cv.addEventListener('click',mapClick);
  }
  MAP.ov.classList.remove('hidden');
  MAP.open=true;
  drawMap();
  MAP.timer=setInterval(drawMap,700);
}
function closeBigMap(){
  if(!MAP.open)return;
  MAP.open=false;
  if(MAP.ov)MAP.ov.classList.add('hidden');
  if(MAP.timer){clearInterval(MAP.timer);MAP.timer=null}
}
function mapPt(x,z,cx,cy,scale){return[cx+x*scale,cy+z*scale]}
function drawMap(){
  if(!W||!MAP.cv)return;
  const c=MAP.cv,g=c.getContext('2d'),S=c.width,cx=S/2,cy=S/2,K=S*0.44,scale=K/140;
  g.clearRect(0,0,S,S);
  g.fillStyle='#0b1220';g.fillRect(0,0,S,S);
  g.save();g.beginPath();g.arc(cx,cy,K,0,6.29);g.clip();
  g.fillStyle='#22321f';g.fillRect(0,0,S,S);
  for(let i=0;i<140;i++){g.fillStyle=Math.random()<.5?'#2a3d27':'#31462e';g.globalAlpha=.5;
    g.beginPath();g.arc(Math.random()*S,Math.random()*S,3+Math.random()*8,0,6.29);g.fill()}
  g.globalAlpha=1;
  g.strokeStyle='#4a4136';g.lineWidth=4;
  for(const f of['player','ai1','ai2','ai3']){
    const[ax,ay]=mapPt(0,0,cx,cy,scale),[bx,by]=mapPt(POS[f].x,POS[f].z,cx,cy,scale);
    g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();
  }
  g.restore();
  g.save();g.beginPath();g.rect(0,0,S,S);g.arc(cx,cy,K,0,6.29,true);g.clip();
  g.fillStyle='rgba(42,52,72,.92)';g.fillRect(0,0,S,S);
  for(let i=0;i<46;i++){
    const a=Math.random()*6.28,r=K+10+Math.random()*(S*.55);
    g.fillStyle=`rgba(${100+Math.random()*40|0},${110+Math.random()*40|0},${135+Math.random()*40|0},${.25+Math.random()*.3})`;
    g.beginPath();g.arc(cx+Math.sin(a)*r,cy+Math.cos(a)*r,18+Math.random()*30,0,6.29);g.fill();
  }
  g.fillStyle='#94a3b8';g.font='bold 17px Vazirmatn,Tahoma';g.textAlign='center';
  g.fillText('⛅ سرزمین‌های ناشناخته',cx,42);
  g.font='12px Vazirmatn,Tahoma';g.fillStyle='#64748b';
  g.fillText('گسترش نقشه در فازهای آینده',cx,62);
  g.restore();
  g.strokeStyle='rgba(6,182,212,.5)';g.lineWidth=2;g.setLineDash([8,6]);
  g.beginPath();g.arc(cx,cy,K,0,6.29);g.stroke();g.setLineDash([]);
  const now=Date.now();
  for(const m of W.marches){
    const orig=m.phase==='out'?POS[m.from]:m.toPos,dest=m.phase==='out'?m.toPos:POS[m.home];
    if(!orig||!dest)continue;
    const[ax,ay]=mapPt(orig.x,orig.z,cx,cy,scale),[bx,by]=mapPt(dest.x,dest.z,cx,cy,scale);
    g.strokeStyle=FACS[m.faction].color;g.globalAlpha=.65;g.lineWidth=2.5;
    g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();g.globalAlpha=1;
    const p=E.marchPos(m,now),[px,py]=mapPt(p.x,p.z,cx,cy,scale);
    g.fillStyle=FACS[m.faction].color;g.beginPath();g.arc(px,py,5,0,6.29);g.fill();
    g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();
  }
  g.font='13px serif';g.textAlign='center';
  for(const m of (W.scoutMissions||[])){
    const p=E.scoutPos(m,now),[px,py]=mapPt(p.x,p.z,cx,cy,scale);
    g.fillText('🕵️',px,py+5);
  }
  const drawCastle=(x,z,owner,icon,label)=>{
    const[px,py]=mapPt(x,z,cx,cy,scale);
    g.beginPath();g.arc(px,py,15,0,6.29);
    g.fillStyle=FACS[owner].color+'33';g.fill();
    g.strokeStyle=FACS[owner].color;g.lineWidth=2.5;g.stroke();
    g.font='19px serif';g.fillText(icon,px,py+7);
    g.font='bold 11px Vazirmatn,Tahoma';g.fillStyle='#e2e8f0';
    g.fillText(label,px,py+29);
  };
  drawCastle(0,0,W.castles.center.owner,'👑','مرکزی');
  drawCastle(POS.player.x,POS.player.z,W.castles.player.owner,'🏰','شما');
  drawCastle(POS.ai1.x,POS.ai1.z,W.castles.ai1.owner,'🏰','سرخ');
  drawCastle(POS.ai2.x,POS.ai2.z,W.castles.ai2.owner,'🏰','زرین');
  drawCastle(POS.ai3.x,POS.ai3.z,W.castles.ai3.owner,'🏰','زمرد');
  for(const rb of (W.robbers||[])){
    const[px,py]=mapPt(rb.x,rb.z,cx,cy,scale);
    g.font='16px serif';g.fillText('🏴',px,py+6);
    g.font='10px Vazirmatn,Tahoma';g.fillStyle='#d4d4d8';
    g.fillText('راهزنان',px,py+20);
  }
  for(const op of (W.outposts||[])){
    const[px,py]=mapPt(op.x,op.z,cx,cy,scale);
    g.beginPath();g.arc(px,py,12,0,6.29);
    g.fillStyle='rgba(6,182,212,.2)';g.fill();
    g.strokeStyle='#06b6d4';g.lineWidth=2;g.stroke();
    g.font='16px serif';g.fillText('⛺',px,py+6);
  }
  {const[px,py]=mapPt(CFG.GIANT.x,CFG.GIANT.z,cx,cy,scale);
    g.beginPath();g.arc(px,py,13,0,6.29);
    g.fillStyle='rgba(245,158,11,.15)';g.fill();
    g.strokeStyle='#f59e0b';g.lineWidth=2;g.stroke();
    g.font='17px serif';g.fillText('⚔️',px,py+6);
    g.font='10px Vazirmatn,Tahoma';g.fillStyle='#f59e0b';
    g.fillText('غول',px,py+24);}
      for(const mn of ((W.crystal&&W.crystal.mines)||[])){
    const[px,py]=mapPt(mn.x,mn.z,cx,cy,scale);
    const col=mn.owner?FACS[mn.owner].color:'#38bdf8';
    g.beginPath();g.arc(px,py,11,0,6.29);
    g.fillStyle=mn.owner?col+'33':'rgba(56,189,248,.15)';g.fill();
    g.strokeStyle=col;g.lineWidth=2;g.stroke();
    g.font='15px serif';g.fillText('💠',px,py+5);
    g.font='9px Vazirmatn,Tahoma';g.fillStyle=col;
    g.fillText(mn.owner?FACS[mn.owner].short:'آزاد',px,py+19);
  }
  {const[px,py]=mapPt(CFG.GOLDEN.x,CFG.GOLDEN.z,cx,cy,scale);
    g.beginPath();g.arc(px,py,20,0,6.29);
    g.fillStyle='rgba(251,191,36,.14)';g.fill();
    g.strokeStyle='#fbbf24';g.lineWidth=3;g.stroke();
    g.font='23px serif';g.fillText('👑',px,py+8);
    g.font='bold 11px Vazirmatn,Tahoma';g.fillStyle='#fbbf24';
    g.fillText('امپراتوری طلایی',px,py+34);}
}
function mapClick(e){
  if(!W)return;
  const c=MAP.cv,rect=c.getBoundingClientRect();
  const px=(e.clientX-rect.left)*(c.width/rect.width);
  const py=(e.clientY-rect.top)*(c.height/rect.height);
  const cx=c.width/2,cy=c.height/2,scale=(c.width*0.44)/140;
  const x=(px-cx)/scale,z=(py-cy)/scale;
  if(Math.hypot(x-CFG.GOLDEN.x,z-CFG.GOLDEN.z)<16){S.focus(CFG.GOLDEN.x,CFG.GOLDEN.z,105);closeBigMap();openGoldenDialog();return}
  if(Math.hypot(x-CFG.GIANT.x,z-CFG.GIANT.z)<12){S.focus(CFG.GIANT.x,CFG.GIANT.z,72);closeBigMap();openGiantDialog();return}
  for(const cid of['center','player','ai1','ai2','ai3'])
    if(Math.hypot(x-POS[cid].x,z-POS[cid].z)<11){S.focus(POS[cid].x,POS[cid].z,62);closeBigMap();openCastleDialog(cid);return}
  for(const rb of (W.robbers||[]))
    if(Math.hypot(x-rb.x,z-rb.z)<8){S.focus(rb.x,rb.z,58);closeBigMap();openRobberDialog(rb.id);return}
  for(const op of (W.outposts||[]))
    if(Math.hypot(x-op.x,z-op.z)<8){S.focus(op.x,op.z,48);closeBigMap();openOutpostDialog(op.id);return}
    for(const mn of ((W.crystal&&W.crystal.mines)||[]))
    if(Math.hypot(x-mn.x,z-mn.z)<9){S.focus(mn.x,mn.z,50);closeBigMap();openMineDialog(mn.id);return}
  placeOutpost(x,z);
}
/* ═══ تنظیمات (راهنمای کلیدها + هشدار قرمز + دوربین) ═══ */
function openSettings(){
  openModal(titleHTML('⚙️ تنظیمات میدان نبرد')+
    `<div class="wrow"><span>🚨 هشدار قرمز هنگام لشکرکشی دشمن</span>
      <button class="btn btn-cyan btn-sm" id="stAlert">${prefs.alertEdge?'روشن':'خاموش'}</button></div>
    <div class="row"><button class="btn btn-ghost" id="stCam">🎥 بازنشانی دوربین</button></div>
    <div class="m-title" style="font-size:13px;margin-top:14px">⌨️ راهنمای کنترل‌ها</div>
    <div class="hints">
    <b>W/A/S/D</b> یا جهت‌نما: حرکت دوربین روی نقشه<br>
    <b>Q / E</b>: چرخش دوربین · <b>+ / −</b>: زوم<br>
    <b>M</b>: نقشهٔ بزرگ · <b>R</b>: بازنشانی دوربین · <b>Esc</b>: بستن پنجره‌ها<br>
    🖱️ کشیدن ماوس: چرخش · اسکرول: زوم · راست‌کلیک یا Shift+کشیدن: جابه‌جایی<br>
    📱 یک انگشت: چرخش · دو انگشت: جابه‌جایی و زوم<br>
    🖱️ کلیک روی قلعه‌ها، کمپ راهزنان، اردوگاه‌ها و غول: پنل مربوط</div>
    <div class="m-title" style="font-size:13px;margin-top:14px">📖 قوانین میدان</div>
    <div class="hints">
    👑 قلعهٔ مرکزی: ۵۰۰ گارنیسون · +۱۰۰ الماس در دقیقه برای صاحبش<br>
    🏴 کمپ راهزنان (سقف ۵): با جاسوسی بشناس، حمله کن، غارت کن<br>
    ⛺ اردوگاه: از نقشهٔ بزرگ روی زمین خالی — سربازان از غارت در امان‌اند<br>
    🐎 پژوهش «لجستیک میدانی» سرعت کاروان‌ها را زیاد می‌کند (پایه: ~۶۰ ثانیه)<br>
    📬 گزارش‌ها به‌صورت نامه در بازی پادشاهی می‌رسند (داک بالای صفحه 📬)<br>
    💀 جنگ هرگز متوقف نمی‌شود</div>
    <div class="row"><button class="btn btn-ghost" onclick="closeModal()">بستن</button></div>`);
  document.getElementById('stAlert').onclick=()=>{
    prefs.alertEdge=!prefs.alertEdge;savePrefs();
    if(!prefs.alertEdge){const e=document.getElementById('alertEdge'),b=document.getElementById('alertBanner');
      if(e)e.classList.remove('on');if(b)b.style.display='none'}
    openSettings();
  };
  document.getElementById('stCam').onclick=()=>{S.resetCam();closeModal()};
}
/* ═══ HUD ═══ */
function awayTroops(){let n=0;if(W)for(const m of W.marches)if(m.faction==='player')n+=E.count(m.troops);return n}
function woundedCount(){let n=0;if(W)for(const x of W.wounded)n+=x.count;return n}
function marchLabel(m){
  if(m.kind==='outpost')return'⛺ برپایی اردوگاه';
  if(m.kind==='outpostReinforce')return'⛺ تقویت اردوگاه';
  if(m.phase==='return')return'🏠 بازگشت به قلعه';
  return E.label(W,m.to);
}
/* ═══ Hero Hall ═══ */
function openHeroHall(){
  let selId=cmdData.selected;
  function render(){
    const c=getCmd(selId);
    const h=cmdData.heroes[selId];
    const unlocked=h&&h.unlocked;
    const shards=cmdData.shards[selId]||0;
    const need=SHARDS_TO_SUMMON[c.stars]||20;
    const xpNeed=h?h.level*120:120;
    const xpPct=h?Math.min(100,h.xp/xpNeed*100):0;
    const fragPct=Math.min(100,shards/need*100);
    const canSummon=!unlocked&&shards>=need;
    const canLvl=unlocked&&h.level<10;
    openModal(`<div class="rk-panel" style="max-width:640px;margin:0 auto">
      <div class="rk-title-bar">
        <span class="rk-icon">⭐</span>
        <span class="rk-text">تالار قهرمان</span>
        <button class="rk-close" onclick="closeModal()">✕</button>
      </div>
      <div class="hh-grid">
        <div class="hh-roster" id="hhRoster">
          ${COMMANDERS.map(cmd=>{
            const hh=cmdData.heroes[cmd.id];
            const un=hh&&hh.unlocked;
            const sh=cmdData.shards[cmd.id]||0;
            const nd=SHARDS_TO_SUMMON[cmd.stars]||20;
            return`<div class="hh-card ${selId===cmd.id?'sel':''} ${un?'':'locked'}" data-hh="${cmd.id}">
              <div class="hh-ic">${cmd.icon}</div>
              <div class="hh-info">
                <div class="hh-nm">${cmd.faName}</div>
                <div class="hh-sub">${'★'.repeat(cmd.stars)} · ${un?'Lv.'+hh.level:cmd.faCls}</div>
                ${!un&&sh>0?`<div class="hh-shard">${sh}/${nd} Shards</div>`:''}
                ${!un&&sh===0?`<div class="hh-summon-tag">Summon</div>`:''}
              </div>
            </div>`;
          }).join('')}
        </div>
        <div class="rk-cmd-display">
          <div class="rk-cmd-stage">
            <div class="stage-base"></div>
            <div class="stage-glow"></div>
            <canvas id="hhPreview" style="position:absolute;inset:0;width:100%;height:100%"></canvas>
          </div>
          <div class="rk-cmd-name">
            <div class="nm">${c.faName}</div>
            <div class="cls">${c.faCls} · ${'★'.repeat(c.stars)}</div>
          </div>
          <div class="rk-cmd-stats">
            <span class="rk-badge atk">ATK +${c.atk}%</span>
            <span class="rk-badge def">DEF +${c.def}%</span>
            <span class="rk-badge spd">SPD +${c.spd}%</span>
          </div>
          <div class="rk-skills">
            ${c.skills.map((s,i)=>`<div class="rk-skill ${unlocked&&h.level>=i*2?'':'locked'}">${s}<span class="sk-lvl">${i===0?'1':unlocked&&h.level>=i*2?Math.floor(h.level/2):'0'}</span></div>`).join('')}
          </div>
        </div>
        <div class="hh-right">
          <div class="hh-lvl-bar">
            <div class="lbl"><span>Level</span><span>${unlocked?h.level+'/10':'—'}</span></div>
            <div class="bar"><i style="width:${unlocked?xpPct:0}%"></i></div>
            <div style="font-size:9px;color:#8fa3b8;margin-top:3px">XP: ${unlocked?h.xp+'/'+xpNeed:'Locked'}</div>
          </div>
          <div class="hh-frag-bar">
            <div class="lbl"><span>Shards</span><span>${shards}/${need}</span></div>
            <div class="bar"><i style="width:${fragPct}%;${canSummon?'background:linear-gradient(90deg,#22c55e,#86efac)':''}"></i></div>
          </div>
          ${!unlocked?
            `<button class="hh-btn-summon" id="hhSummon" ${canSummon?'':'disabled'}>SUMMON (${shards}/${need})</button>`
          :`
            <button class="hh-btn-lvl" id="hhUse" style="width:100%;padding:12px;font-size:13px">
              ${cmdData.selected===selId?'✓ فرماندهٔ فعال':'انتخاب به عنوان فرمانده'}
            </button>
          `}
          <div class="hh-power">
            <div class="lbl">Commander Power</div>
            <div class="val">${cmdPower(selId).toLocaleString('en-US')}</div>
          </div>
          <div style="font-size:10px;color:#8fa3b8;text-align:center;line-height:1.8;padding:4px">
            💠 Shards از رویداد کریستال آبی و صندوق‌ها می‌آیند<br>
            ⭐ XP از نبردها (به‌زودی)
          </div>
        </div>
      </div>
    </div>`);
    /* Preview */
    renderCmdPreview(document.getElementById('hhPreview'),selId);
    /* Roster click */
    document.querySelectorAll('[data-hh]').forEach(el=>{
      el.onclick=()=>{selId=el.dataset.hh;render()};
    });
    /* Summon */
    const btnS=document.getElementById('hhSummon');
    if(btnS)btnS.onclick=()=>{
      if(summonHero(selId)){
        toast('⭐ '+getCmd(selId).faName+' summon شد!','ok');
        render();
      }
    };
    /* Use as commander */
    const btnU=document.getElementById('hhUse');
    if(btnU)btnU.onclick=()=>{
      cmdData.selected=selId;saveCmd();
      toast('✓ '+getCmd(selId).faName+' فرماندهٔ فعال شد','ok');
      render();
    };
    /* Override close to stop preview */
    const origClose=closeModal;
    /* We handle in our own close */
  }
  render();
}
function refresh(){
  if(!W)return;
  const chips=[];
  chips.push('<div class="chip day" id="dayChip" style="display:none"></div>');
  chips.push('<div class="chip" id="fpsChip" style="display:none"></div>');
  chips.push(`<div class="chip gem">💎 ${fmtN(CTX.res().gems||0)}${W.castles.center.owner==='player'?' <small style="color:#67e8f9">+۱۰۰/دق</small>':''}</div>`);
  chips.push(`<div class="chip spy">🕵️ ${fa(W.spies|0)}/${fa(E.scoutMax(W))}</div>`);
  const nRob=(W.robbers||[]).length;
  if(nRob)chips.push(`<div class="chip rob">🏴 ${fa(nRob)}/${fa(CFG.ROBBER_MAX)}</div>`);
  const nOP=(W.outposts||[]).length;
  if(nOP)chips.push(`<div class="chip" style="border-color:rgba(6,182,212,.4);color:#a5f3fc">⛺ ${fa(nOP)}/${fa(CFG.OUTPOST.MAX)}</div>`);
  if(W.peaceUntil&&W.peaceUntil>Date.now())
    chips.push('<div class="chip" style="border-color:rgba(16,185,129,.45);color:#a7f3d0">🕊️ صلح جهانی</div>');
  if(W.crystal&&W.crystal.active){
    const mins=Math.max(0,Math.ceil((W.crystal.endsAt-Date.now())/60000));
    const mine=W.crystal.mines.filter(m=>m.owner==='player').length;
    chips.push(`<div class="chip" style="border-color:rgba(56,189,248,.45);color:#bae6fd">💠 ${fa(mins)}دق${mine?' · ⛏'+fa(mine):''}</div>`);
  }
  for(const f of['player','ai1','ai2','ai3']){
    let cs=0;for(const cid in W.castles)if(W.castles[cid].owner===f)cs++;
    chips.push(`<div class="chip ${f!=='player'&&cs===0?'off':''}"><span class="dot" style="background:${FACS[f].color}"></span>${FACS[f].name} 🏰${fa(cs)}</div>`);
  }
  $('chips').innerHTML=chips.join('');
  let mh='';
  let pm=0;for(const m of W.marches)if(m.faction==='player')pm++;
  $('slots').textContent=`${fa(pm)}/${fa(CFG.MAX_PLAYER_MARCHES)}`;
  for(const m of W.marches){
    if(m.faction!=='player')continue;
    const eta=Math.max(0,(m.arriveAt-Date.now())/1000);
    mh+=`<div class="mrow" style="border-right:2px solid ${FACS[m.faction].color}">
      <span>${m.phase==='return'?'↩️':(m.kind==='garrison'?'🏰':'')} ${marchLabel(m)}</span>
      <span style="color:var(--muted)">${fa(E.count(m.troops))}</span>
      <span class="eta">${fmtT(eta)}</span>
      ${m.faction==='player'&&m.phase==='out'?`<button class="rb" onclick="BUI.doRecall('${m.id}')">فراخوان</button>`:''}
    </div>`;
  }
  $('marchList').innerHTML=mh||'<div style="font-size:11px;color:var(--muted);padding:4px">کاروانی در راه نیست</div>';
  let opT=0;for(const o of (W.outposts||[]))opT+=E.count(o.garrison);
  const wTot=woundedCount();
  const next=wTot?Math.min(...W.wounded.map(x=>x.readyAt)):0;
  $('infBox').innerHTML=`🏠 خانه: <b>${fa(E.count(CTX.army()))}</b> · 🚩 در راه: <b>${fa(awayTroops())}</b> · ⛺ اردوگاه: <b>${fa(opT)}</b><br>
    🏥 مجروح: <b>${fa(wTot)}</b>${wTot?` · درمان بعدی: ${fmtT((next-Date.now())/1000)}`:''}<br>
    🕵️ اسکات: <b>${fa(W.spies|0)}</b> آزاد · <b>${fa((W.scoutMissions||[]).length)}</b> در مأموریت · 🗺️ کلید <b>M</b>: نقشهٔ بزرگ`;
  let rh='';
  for(let i=W.reports.length-1;i>=0&&i>=W.reports.length-10;i--){
    const r=W.reports[i];
    const mine=(r.attacker==='player'||r.defender==='player'||r.kind==='spy');
    const centerCap=(r.kind==='battle'&&r.capture&&r.target==='center');
    if(!mine&&!centerCap)continue;
    const time=new Date(r.t).toLocaleTimeString('fa-IR');
    if(r.kind==='spy')
      rh+=`<div class="rep" onclick="BUI.openIntel('${r.target}')"><span class="rt">${time}</span><br>🕵️ جاسوسی — ${E.label(W,r.target)}</div>`;
    else if(r.kind==='robber')
    
      rh+=`<div class="rep" onclick="BUI.openReportId('${r.id}')"><span class="rt">${time}</span><br>
        ${r.winner==='player'?'🏴✅':'🏴❌'} حمله به ${E.label(W,r.target)} · ${r.winner==='player'?'نابود شد':'شکست'}</div>`;
            else if(r.kind==='mine')
      rh+=`<div class="rep" onclick="BUI.openReportId('${r.id}')"><span class="rt">${time}</span><br>
        💠 نبرد معدن کریستال · ${r.winner==='player'?'تصرف شد':'شکست'}</div>`;
    else
      rh+=`<div class="rep" onclick="BUI.openReportId('${r.id}')"><span class="rt">${time}</span><br>
        ${r.winner===r.attacker?'⚔️':'🛡️'} ${FACS[r.attacker].name} → ${E.label(W,r.target)} · ${r.winner===r.attacker?'سقوط':'دفاع موفق'}</div>`;
  }
  $('repList').innerHTML=rh||'<div style="font-size:11px;color:var(--muted);padding:4px">هنوز گزارشی نیست</div>';
}
function processReports(){
  if(!W)return;
  /* موج‌های بصری گزارش‌ها حذف شدند — علت موج‌های fantom همان پالس گزارش‌های قدیمی در اولین لود بود */
  for(const r of W.reports){
    if(seenReports.has(r.id))continue;
    seenReports.add(r.id);
  }
  const opIds=new Set((W.outposts||[]).map(o=>o.id));
  for(const id of opIds)if(!knownOPs.has(id)){
    knownOPs.add(id);
    if(firstSync)toast('⛺ اردوگاه برپا شد');
  }
  for(const id of knownOPs)if(!opIds.has(id))knownOPs.delete(id);
  firstSync=true;
}
function onSync(w){
  W=w;
  for(const r of W.reports)repById[r.id]=r;
  processReports();
  refresh();
}
function handlePick(info){
  if(!W){toast('هنوز داده‌ای دریافت نشده');return}
  if(info.type==='giant')openGiantDialog();
  else if(info.type==='golden')openGoldenDialog();
  else if(info.type==='mine')openMineDialog(info.mid);
  else if(info.type==='robber')openRobberDialog(info.rid);
  else if(info.type==='outpost')openOutpostDialog(info.oid);
  else if(info.type==='castle')openCastleDialog(info.cid);
}
window.BUI={
  doCollect:cid=>{
    if(CTX.mode()==='host'){const l=E.collectVault(W,cid);if(l){const R=CTX.res();for(const k in l)R[k]+=l[k]}E.save(W)}
    else CTX.send({type:'COLLECT_VAULT',cid});
    closeModal();toast('انبار جمع‌آوری شد');
  },
  doRecallG:cid=>{
    if(CTX.mode()==='host'){const t=E.recallGarrison(W,cid);if(t){const A=CTX.army();for(const k in t)A[k]=(A[k]||0)+t[k]}E.save(W);S.syncWorld(W)}
    else CTX.send({type:'RECALL_GARRISON',cid});
    closeModal();toast('گارنیسون فراخوانده شد');
  },
  doRecall:id=>{
    if(CTX.mode()==='host'){E.recallMarch(W,id,Date.now());E.save(W);S.syncWorld(W)}
    else CTX.send({type:'RECALL_MARCH',id});
  },
  openIntel,recallOP,reinforceOP,reinforceMine,recallMine,
  openReportId:id=>{const r=repById[id];if(r)openReport(r)}
};
return{init,onSync,refresh,handlePick,toast,openBigMap,closeBigMap,openHeroHall};
})();