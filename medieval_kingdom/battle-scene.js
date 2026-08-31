'use strict';
/* ══════════════════════════════════════════════════════════════
   battle-scene.js v5 — فایل کامل
   دژ پنتاگون با دیوار پیوسته · قهرمان کاروان + خط مسیر ·
   روز/شب · FPS تطبیقی · غول · معادن کریستال · سپر صلح · WASD
   ══════════════════════════════════════════════════════════════ */
const BattleScene=(function(){
const E=BattleEngine,CFG=E.CFG,POS=E.POS,FACS=E.FACS;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let renderer,scene,camera,W=null;
let hemiL=null,dirL=null,starsPts=null,moonMesh=null;
const MATS={},flags=[],castleMeshes=[],castleFlags={};
const animClock=new THREE.Clock();let animTime=0;
const _dummy=new THREE.Object3D();
const API={onPick:null,onCampSpawn:null};

/* ── لودر مدل قهرمان (assets/hero.glb — اختیاری) ── */
let heroModelTemplate=null,heroLoadTried=false;
function tryLoadHero(){
  if(heroLoadTried||typeof THREE.GLTFLoader==='undefined')return;
  heroLoadTried=true;
  try{
    const loader=new THREE.GLTFLoader();
    loader.load('assets/hero.glb',(gltf)=>{
      heroModelTemplate=gltf.scene;
      heroModelTemplate.traverse(o=>{if(o.isMesh)o.castShadow=true});
      console.log('✅ مدل قهرمان بارگذاری شد: assets/hero.glb');
            const box=new THREE.Box3().setFromObject(heroModelTemplate);
      const sz=box.getSize(new THREE.Vector3());
      console.log('📏 ابعاد مدل:',sz.x.toFixed(1),'×',sz.y.toFixed(1),'×',sz.z.toFixed(1),
        '— مرکز:',box.getCenter(new THREE.Vector3()).toArray().map(v=>v.toFixed(1)).join(','));
    },undefined,()=>{console.log('ℹ مدل قهرمان پیدا نشد — قهرمان پیش‌فرض فعال است')});
  }catch(e){console.log('ℹ GLTFLoader در دسترس نیست')}
}
function makeHero(colorHex){
  if(heroModelTemplate){
    const m=heroModelTemplate.clone(true);
    /* ═══ نرمال‌ساز اندازه و جایگاه ═══ */
    const box=new THREE.Box3().setFromObject(m);
    const size=box.getSize(new THREE.Vector3());
    const h=size.y||1;
    m.scale.setScalar(3.5/h);
    const box2=new THREE.Box3().setFromObject(m);
    const center=box2.getCenter(new THREE.Vector3());
    m.position.y-=box2.min.y;
    m.position.x-=center.x;
    m.position.z-=center.z;
    /* ═══ فیکس تکسچر و UV ═══ */
    m.traverse(o=>{
      if(!o.isMesh||!o.geometry)return;
      const g=o.geometry;
      /* فیکس ۱: تکسچر روی UV دوم است و UV اصلی خالی → کپی کن */
      if(g.attributes.uv1&&!g.attributes.uv){
        g.setAttribute('uv',g.attributes.uv1.clone());
      }
      const mats=Array.isArray(o.material)?o.material:[o.material];
      for(const mat of mats){
        if(!mat)continue;
        /* فیکس ۲: حذف مپ‌های مشکل‌دار (خودِ هشدار کنسول) */
        if(mat.normalMap){mat.normalMap=null;mat.needsUpdate=true}
        if(mat.roughnessMap){mat.roughnessMap=null}
        /* فیکس ۳: تکسچر اصلی — رنگ درست + حذف تینت تیره */
        if(mat.map){
          mat.map.encoding=THREE.LinearEncoding;
          mat.map.needsUpdate=true;
          if(mat.color)mat.color.set(0xffffff);   /* تینت تبدیل را پاک کن */
        }
        /* فیکس ۴: شفافیت خراب */
        if(mat.transparent===true&&mat.opacity===0)mat.opacity=1;
        mat.needsUpdate=true;
      }
    });
    return m;
  }
  /* ═══ قهرمان پیش‌فرض (بدون GLB) ═══ */
  const hero=new THREE.Group();
  const P=[];
  const B=(w,h,d,x,y,z,c,rx,ry,rz)=>P.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c,rx,ry,rz});
  const CO=(r,h,x,y,z,c)=>P.push({g:new THREE.ConeGeometry(r,h,6),x,y,z,c});
  const steel='#525a6b',plate='#c9d2dd',gold='#e3c063',skin='#d7dde8';
  B(.5,.42,.3,0,.24,0,steel);
  B(2.0,1.0,1.1,0,1.0,0,plate);
  B(1.0,1.0,.2,0,1.05,.55,gold);
  B(1.4,1.2,.8,0,1.9,0,plate);
  B(.35,.35,.35,0,2.5,0,skin);
  CO(.12,.35,0,2.95,0,gold);
  B(.12,1.4,.12,.85,1.8,.1,steel,0,0,.2);
  B(.3,.08,.5,.85,2.55,.1,gold);
  B(.12,1.2,.12,-.85,1.5,.1,steel,0,0,-.15);
  const body=new THREE.Mesh(mergeGeoms(P),
    new THREE.MeshPhongMaterial({color:colorHex,shininess:70,vertexColors:true}));
  body.castShadow=true;body.scale.setScalar(1.3);
  hero.add(body);
  const cape=new THREE.Mesh(new THREE.PlaneGeometry(1.2,2.0),
    new THREE.MeshLambertMaterial({color:0x6d2b33,side:THREE.DoubleSide}));
  cape.position.set(0,1.3,-.45);hero.add(cape);
  return hero;
}

function init(canvas){
  renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x1a2438);
  scene.fog=new THREE.Fog(0x1a2438,110,270);
  camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.5,600);
  hemiL=new THREE.HemisphereLight(0x5a6f9e,0x1a2230,.8);
  scene.add(hemiL);
  dirL=new THREE.DirectionalLight(0xffd9a3,.95);
  dirL.position.set(80,95,45);dirL.castShadow=true;
  dirL.shadow.mapSize.set(2048,2048);
  const sc=dirL.shadow.camera;sc.left=-125;sc.right=125;sc.top=125;sc.bottom=-125;sc.near=20;sc.far=340;
  dirL.shadow.bias=-.0006;scene.add(dirL);
  MATS.stone=new THREE.MeshLambertMaterial({vertexColors:true});
  MATS.glow=new THREE.MeshBasicMaterial({color:0x9c6b1e});
  MATS.rock=new THREE.MeshLambertMaterial({color:0x5c6472});
  MATS.wood=new THREE.MeshLambertMaterial({color:0x4a3a2a});
  MATS.hit=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  tryLoadHero();
  buildEnvironment();
  for(const f of['player','ai1','ai2','ai3'])buildOuterCastle(f);
  buildCenterCastle();
  buildRing();
  buildGiant();
  buildGoldenFortress();
  bindCamera(canvas);
  bindKeys();
  animate();
}
function mergeGeoms(parts){
  const pos=[],nor=[],col=[];
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),en=new THREE.Euler(),
        p=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1),c=new THREE.Color();
  for(const pt of parts){
    const g=pt.g.toNonIndexed();
    en.set(pt.rx||0,pt.ry||0,pt.rz||0);q.setFromEuler(en);
    p.set(pt.x||0,pt.y||0,pt.z||0);m.compose(p,q,sc);g.applyMatrix4(m);
    c.set(pt.c||'#ffffff');
    const pa=g.attributes.position,na=g.attributes.normal;
    for(let i=0;i<pa.count;i++){pos.push(pa.getX(i),pa.getY(i),pa.getZ(i));
      nor.push(na.getX(i),na.getY(i),na.getZ(i));col.push(c.r,c.g,c.b)}
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return geo;
}
const _geoCache={};
function unitGeo(t){return _geoCache[t]||(_geoCache[t]=buildUnitGeo(t))}
function buildUnitGeo(type){
  const P=[];
  const B=(w,h,d,x,y,z,c,rx,ry,rz)=>P.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c,rx,ry,rz});
  const CO=(r,h,x,y,z,c)=>P.push({g:new THREE.ConeGeometry(r,h,6),x,y,z,c});
  const steel='#454c5c',wood='#6b5537',skin='#d7dde8',plate='#b9c2d0';
  if(type==='swordsman'){B(.46,.4,.28,0,.22,0,plate);B(.6,.55,.36,0,.72,0,'#ffffff');
    B(.3,.3,.3,0,1.2,0,skin);B(.08,.7,.08,.4,1,.12,steel,0,0,.35);B(.07,.5,.4,-.36,.78,.05,'#f2f5fa')}
  else if(type==='spearman'){B(.46,.4,.28,0,.22,0,plate);B(.58,.6,.34,0,.75,0,'#f2f5fa');
    B(.3,.3,.3,0,1.26,0,skin);B(.06,2.1,.06,.38,1.15,.1,wood,.15,0,.12);
    B(.09,.22,.09,.5,2.18,.05,steel);B(.08,.72,.5,-.36,.85,.02,'#ffffff')}
  else if(type==='archer'){B(.42,.38,.26,0,.21,0,plate);B(.5,.55,.3,0,.7,0,'#eef2f8');
    CO(.26,.42,0,1.32,0,'#dbe3ee');B(.06,.85,.06,.3,.85,.18,wood,.25,0,0);B(.12,.4,.12,-.26,.95,-.15,'#8a6d4a',.35,0,0)}
  else if(type==='cavalry'){B(.6,.55,1.5,0,.85,0,'#cdbba0');B(.3,.45,.34,0,1.3,.85,'#cdbba0',-.4,0,0);
    for(const sx of[-.22,.22])for(const sz of[-.55,.55])B(.14,.6,.14,sx,.3,sz,'#8a7970');
    B(.1,.4,.1,0,1,-.8,'#7a6a55',.4,0,0);B(.5,.5,.34,0,1.5,0,'#ffffff');
    B(.28,.28,.28,0,1.92,0,skin);B(.05,.05,1.7,.3,1.45,.55,wood)}
  else if(type==='knight'){B(.5,.42,.3,0,.24,0,plate);B(.78,.62,.44,0,.8,0,'#ffffff');
    B(.24,.2,.4,.5,1.06,0,'#e8edf5');B(.24,.2,.4,-.5,1.06,0,'#e8edf5');
    B(.32,.32,.32,0,1.34,0,skin);CO(.1,.3,0,1.62,0,'#ffffff');B(.1,.95,.1,.5,1.05,.1,steel,0,0,.3)}
  else{B(.54,.46,.32,0,.26,0,plate);B(.85,.75,.5,0,.95,0,'#ffffff');B(.9,.12,.55,0,.62,0,'#3a4252');
    B(.34,.34,.34,0,1.55,0,skin);B(.3,.14,.3,0,1.78,0,'#d9b04f');
    B(.06,2.3,.06,.52,1.35,0,wood);B(.05,.55,.45,.52,2.1,.26,'#ffffff')}
  return mergeGeoms(P);
}
function makeGroundTexture(){
  const c=document.createElement('canvas');c.width=c.height=256;
  const g=c.getContext('2d');g.fillStyle='#2c3f2c';g.fillRect(0,0,256,256);
  const tones=['#33492f','#293a28','#3a5233','#2f4530','#3f5a38','#31462e'];
  for(let i=0;i<800;i++){g.fillStyle=tones[Math.floor(Math.random()*tones.length)];
    g.globalAlpha=.22+Math.random()*.3;g.beginPath();
    g.arc(Math.random()*256,Math.random()*256,2+Math.random()*7,0,6.28);g.fill()}
  g.globalAlpha=1;
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(30,30);return t;
}
function distToSeg(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1;
  const t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/L2));
  return Math.hypot(px-(ax+dx*t),pz-(az+dz*t))}
function buildEnvironment(){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(460,460),new THREE.MeshLambertMaterial({map:makeGroundTexture()}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const roadMat=new THREE.MeshLambertMaterial({color:0x4a4136}),segs=[];
  for(const fid of['player','ai1','ai2','ai3']){
    const p=POS[fid],d=Math.hypot(p.x,p.z),inner=16.5,outer=d-8,mid=(inner+outer)/2;
    const geo=new THREE.PlaneGeometry(4.6,outer-inner);geo.rotateX(-Math.PI/2);
    const road=new THREE.Mesh(geo,roadMat);
    road.rotation.y=Math.atan2(p.x,p.z);road.position.set(p.x/d*mid,.03,p.z/d*mid);
    road.receiveShadow=true;scene.add(road);
    segs.push([p.x/d*8,p.z/d*8,p.x/d*(d-6),p.z/d*(d-6)]);
  }
  const cd=new THREE.Mesh(new THREE.CircleGeometry(16.5,40),new THREE.MeshLambertMaterial({color:0x453c31}));
  cd.rotation.x=-Math.PI/2;cd.position.y=.02;cd.receiveShadow=true;scene.add(cd);
  const treeG=mergeGeoms([
    {g:new THREE.CylinderGeometry(.16,.24,1.2,6),x:0,y:.6,z:0,c:'#5a4632'},
    {g:new THREE.ConeGeometry(1.1,1.8,7),x:0,y:1.9,z:0,c:'#2c4a33'},
    {g:new THREE.ConeGeometry(.85,1.5,7),x:0,y:2.9,z:0,c:'#35573c'}]);
  const trees=new THREE.InstancedMesh(treeG,MATS.stone,110);
  let n=0,gd=0;
  while(n<110&&gd++<3500){
    const a=Math.random()*6.28,r=18+Math.random()*110,x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(Math.hypot(x-CFG.GIANT.x,z-CFG.GIANT.z)<18)continue;
    if(Math.hypot(x-CFG.GOLDEN.x,z-CFG.GOLDEN.z)<28)continue;
    let ok=true;
    for(const cid in POS){if(cid==='center')continue;if(Math.hypot(x-POS[cid].x,z-POS[cid].z)<15){ok=false;break}}
    if(ok)for(const s of segs)if(distToSeg(x,z,s[0],s[1],s[2],s[3])<4.5){ok=false;break}
    if(!ok)continue;
    _dummy.position.set(x,0,z);_dummy.rotation.set(0,Math.random()*6.28,0);
    _dummy.scale.setScalar(.8+Math.random()*.9);_dummy.updateMatrix();trees.setMatrixAt(n++,_dummy.matrix);
  }
  trees.count=n;trees.castShadow=true;trees.frustumCulled=false;scene.add(trees);
  const rocks=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.9,0),MATS.rock,40);
  n=0;gd=0;
  while(n<40&&gd++<2000){
    const a=Math.random()*6.28,r=14+Math.random()*110,x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(Math.hypot(x,z)<20||Math.hypot(x-CFG.GIANT.x,z-CFG.GIANT.z)<16)continue;
    if(Math.hypot(x-CFG.GOLDEN.x,z-CFG.GOLDEN.z)<26)continue;
    let ok=true;for(const cid in POS){if(cid==='center')continue;if(Math.hypot(x-POS[cid].x,z-POS[cid].z)<12){ok=false;break}}
    if(!ok)continue;
    const s=.5+Math.random()*1.1;_dummy.position.set(x,s*.35,z);
    _dummy.rotation.set(Math.random(),Math.random()*6.28,Math.random());
    _dummy.scale.setScalar(s);_dummy.updateMatrix();rocks.setMatrixAt(n++,_dummy.matrix);
  }
  rocks.count=n;rocks.castShadow=true;rocks.frustumCulled=false;scene.add(rocks);
  const sp=[];
  for(let i=0;i<220;i++){const v=new THREE.Vector3(Math.random()*2-1,Math.random()*.7+.2,Math.random()*2-1).normalize().multiplyScalar(230);sp.push(v.x,v.y,v.z)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  starsPts=new THREE.Points(sg,new THREE.PointsMaterial({color:0xaebfdd,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.85}));
  scene.add(starsPts);
  moonMesh=new THREE.Mesh(new THREE.CircleGeometry(8,24),new THREE.MeshBasicMaterial({color:0xe8eef8,fog:false,transparent:true}));
  moonMesh.position.set(-150,120,-180);moonMesh.lookAt(0,30,0);scene.add(moonMesh);
}
function makeFlag(colorHex,h){
  const g=new THREE.Group();
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,h,6),MATS.wood);
  pole.position.y=h/2;pole.castShadow=true;g.add(pole);
  const cg=new THREE.PlaneGeometry(1.5,.9);cg.translate(.78,0,0);
  const cloth=new THREE.Mesh(cg,new THREE.MeshLambertMaterial({color:colorHex,side:THREE.DoubleSide}));
  cloth.position.y=h-.5;g.add(cloth);
  flags.push({cloth,base:Math.random()*6.28});
  return{g,cloth};
}
function buildOuterCastle(fid){
  const pos=POS[fid],ry=Math.atan2(-pos.x,-pos.z);
  const stone='#69707e',stoneL='#7b8492',roof='#3b4557',plat='#4c5464',woodD='#38301f';
  const P=[],G=[];
  const B=(w,h,d,x,y,z,c,r2)=>P.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c,ry:r2||0});
  const CY=(r1,r2,h,s,x,y,z,c)=>P.push({g:new THREE.CylinderGeometry(r1,r2,h,s),x,y,z,c});
  const CO=(r,h,s,x,y,z,c)=>P.push({g:new THREE.ConeGeometry(r,h,s),x,y,z,c});
  CY(6.4,7.4,1,10,0,.5,0,plat);B(4.4,5.6,4.4,0,3.8,-.6,stoneL);
  for(let i=-2;i<=2;i++){B(.66,.6,.66,i*.95,6.85,1.65,stone);B(.66,.6,.66,i*.95,6.85,-2.85,stone)}
  for(let i=0;i<3;i++){B(.66,.6,.66,2.15,6.85,-1.7+i*1.1,stone);B(.66,.6,.66,-2.15,6.85,-1.7+i*1.1,stone)}
  B(3,2.1,3,0,7.6,-.6,stoneL);
  CY(1.02,1.18,7.2,8,2.9,4.5,2.7,stone);CO(1.3,1.7,8,2.9,8.9,2.7,roof);
  CY(1.02,1.18,7.2,8,-2.9,4.5,2.7,stone);CO(1.3,1.7,8,-2.9,8.9,2.7,roof);
  B(1,3.4,6.2,3.9,2.6,-.5,stone);B(1,3.4,6.2,-3.9,2.6,-.5,stone);
  for(let i=0;i<5;i++){B(.8,.55,.8,3.9,4.5,-3.3+i*1.4,stone);B(.8,.55,.8,-3.9,4.5,-3.3+i*1.4,stone)}
  B(2.4,2.9,.7,0,2.4,2.45,woodD);B(3.1,.7,1.1,0,4.2,2.55,stone);
  G.push({g:new THREE.BoxGeometry(.5,.75,.18),x:0,y:5,z:1.68});
  G.push({g:new THREE.BoxGeometry(.18,.65,.5),x:2.25,y:4.4,z:-.6});
  G.push({g:new THREE.BoxGeometry(.18,.65,.5),x:-2.25,y:4.4,z:-.6});
  const mesh=new THREE.Mesh(mergeGeoms(P),MATS.stone);
  mesh.position.set(pos.x,0,pos.z);mesh.rotation.y=ry;
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.cid=fid;
  scene.add(mesh);castleMeshes.push(mesh);
  const glow=new THREE.Mesh(mergeGeoms(G),MATS.glow);
  glow.position.copy(mesh.position);glow.rotation.y=ry;scene.add(glow);
  const fl=makeFlag(FACS[fid].color,3.2);
  fl.g.position.set(pos.x,8.6,pos.z);scene.add(fl.g);
  castleFlags[fid]=[fl.cloth];
}
function buildCenterCastle(){
  const stone='#6a7284',stoneL='#7d8598',roof='#39445a',plat='#4e5664',woodD='#38301f';
  const P=[],G=[];
  const B=(w,h,d,x,y,z,c,r2)=>P.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c,ry:r2||0});
  const CY=(r1,r2,h,s,x,y,z,c)=>P.push({g:new THREE.CylinderGeometry(r1,r2,h,s),x,y,z,c});
  const CO=(r,h,s,x,y,z,c)=>P.push({g:new THREE.ConeGeometry(r,h,s),x,y,z,c});
  CY(11.4,12.4,1.1,12,0,.55,0,plat);
  const gates=[8,100,185,281].map(d=>d*Math.PI/180);
  for(let i=0;i<4;i++){
    let a1=gates[i],a2=gates[(i+1)%4],d=a2-a1;if(d<0)d+=6.283;
    const mid=a1+d/2;
    for(const off of[-d*.30,d*.30]){const a=mid+off;
      B(7.4,4,1.2,Math.sin(a)*9.5,3.15,Math.cos(a)*9.5,stone,a);
      for(const k of[-2.4,0,2.4])B(.8,.7,.8,Math.sin(a)*9.5+Math.cos(a)*k,5.5,Math.cos(a)*9.5-Math.sin(a)*k,stone,a)}
    const ga=gates[i];
    for(const s of[-1,1]){const aa=ga+s*.14;B(1.1,4.2,1.1,Math.sin(aa)*9.5,3.15,Math.cos(aa)*9.5,stoneL,aa)}
    B(2.6,.9,1.6,Math.sin(ga)*9.5,5.6,Math.cos(ga)*9.5,stoneL,ga);
    B(1.8,2.6,.8,Math.sin(ga)*9.5,2.4,Math.cos(ga)*9.5,woodD,ga);
    CY(1.5,1.7,8.5,8,Math.sin(mid)*9.5,5.35,Math.cos(mid)*9.5,stoneL);
    CO(1.9,2.2,8,Math.sin(mid)*9.5,10.7,Math.cos(mid)*9.5,roof);
  }
  B(7,8,7,0,5.1,0,stoneL);
  for(let i=-2;i<=2;i++){B(.8,.7,.8,i*1.5,9.45,3.5,stone);B(.8,.7,.8,i*1.5,9.45,-3.5,stone)}
  for(let i=-1;i<=1;i++){B(.8,.7,.8,3.5,9.45,i*1.6,stone);B(.8,.7,.8,-3.5,9.45,i*1.6,stone)}
  B(4.6,4.4,4.6,0,11.3,0,stoneL);
  for(let i=-1;i<=1;i++){B(.7,.6,.7,i*1.5,13.8,2.3,stone);B(.7,.6,.7,i*1.5,13.8,-2.3,stone)}
  for(const sx of[-3.2,3.2])for(const sz of[-3.2,3.2]){CY(.72,.82,5.5,8,sx,8.6,sz,stoneL);CO(1,1.4,8,sx,12.05,sz,roof)}
  const WG=(w,h,d,x,y,z)=>G.push({g:new THREE.BoxGeometry(w,h,d),x,y,z});
  WG(.55,.9,.2,0,5.4,3.55);WG(.55,.9,.2,2,6.8,3.55);WG(.55,.9,.2,-2,6.8,3.55);
  WG(.55,.9,.2,0,6.8,-3.55);WG(.2,.9,.55,3.55,5.4,0);WG(.2,.9,.55,-3.55,6.8,1);
  WG(.5,.8,.2,0,11.5,2.35);WG(.5,.8,.2,1.4,11.5,2.35);WG(.5,.8,.2,-1.4,11.5,2.35);
  const mesh=new THREE.Mesh(mergeGeoms(P),MATS.stone);
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.cid='center';
  scene.add(mesh);castleMeshes.push(mesh);
  scene.add(new THREE.Mesh(mergeGeoms(G),MATS.glow));
  const cloths=[];
  for(const[h,x,z,y]of[[3.6,0,0,13.3],[2.6,Math.sin(.9)*9.5,Math.cos(.9)*9.5,11.6],[2.6,Math.sin(3.7)*9.5,Math.cos(3.7)*9.5,11.6]]){
    const fl=makeFlag(FACS.neutral.color,h);
    fl.g.position.set(x,y,z);scene.add(fl.g);cloths.push(fl.cloth);
  }
  castleFlags.center=cloths;
}
function recolorAll(){
  if(!W)return;
  for(const cid in W.castles)
    if(castleFlags[cid])for(const cl of castleFlags[cid])cl.material.color.set(FACS[W.castles[cid].owner].color);
  updateRing();
}
let ring=null,ringSeg=null;const segBase=[];
function buildRing(){
  ring=new THREE.Mesh(new THREE.CylinderGeometry(15,15,7,48,1,true),
    new THREE.MeshBasicMaterial({color:0x94a3b8,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false}));
  ring.position.y=3.5;scene.add(ring);
  ringSeg=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,.22,.6),new THREE.MeshBasicMaterial({color:0xffffff}),48);
  ringSeg.frustumCulled=false;
  for(let i=0;i<48;i++){const a=i/48*6.283;segBase.push({x:Math.sin(a)*16.3,z:Math.cos(a)*16.3,a})}
  scene.add(ringSeg);
}
const _white=new THREE.Color(0xffffff);
const _initCenterPow=E.power(CFG.CENTER_GARRISON);
function updateRing(){
  if(!ringSeg||!W)return;
  const c=W.castles.center;
  const frac=Math.min(1,E.power(c.garrison)/_initCenterPow);
  const col=new THREE.Color(FACS[c.owner].color);
  const n=Math.floor(frac*48);
  for(let i=0;i<48;i++){const s=segBase[i];
    _dummy.position.set(s.x,.14,s.z);_dummy.rotation.set(0,s.a,0);
    _dummy.scale.setScalar(i<n?1:.0001);_dummy.updateMatrix();
    ringSeg.setMatrixAt(i,_dummy.matrix);ringSeg.setColorAt(i,i<n?col:_white);
  }
  ringSeg.instanceMatrix.needsUpdate=true;
  if(ringSeg.instanceColor)ringSeg.instanceColor.needsUpdate=true;
  ring.material.color.set(FACS[c.owner].color);
}
/* ── کمپ راهزنان ── */
const campViews=new Map(),campHitMeshes=[];
const campGeo={
  tent:new THREE.ConeGeometry(1.5,2.1,6),pole:new THREE.CylinderGeometry(.06,.08,2.7,5),
  flame:new THREE.ConeGeometry(.42,1.35,6),stone:new THREE.BoxGeometry(.5,.32,.5),
  crate:new THREE.BoxGeometry(.85,.85,.85),spike:new THREE.ConeGeometry(.2,1.7,5),
  skull:new THREE.BoxGeometry(.5,.55,.45),patch:new THREE.CircleGeometry(4.6,20)
};
const campMat={
  tentA:new THREE.MeshLambertMaterial({color:0x7a4335}),tentB:new THREE.MeshLambertMaterial({color:0x6b5537}),
  wood:MATS.wood,stone:new THREE.MeshLambertMaterial({color:0x555b66}),
  crate:new THREE.MeshLambertMaterial({color:0x8a6d4a}),bone:new THREE.MeshLambertMaterial({color:0xd8d3c2}),
  cloth:new THREE.MeshLambertMaterial({color:0x3f3f46,side:THREE.DoubleSide}),
  patch:new THREE.MeshLambertMaterial({color:0x3a352c})
};
function buildRobberCamp(rb){
  const g=new THREE.Group();g.position.set(rb.x,0,rb.z);g.rotation.y=Math.random()*6.28;
  const flames=[];
  const B=(geo,x,y,z,mat,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);
    m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;if(rz)m.rotation.z=rz;
    m.castShadow=true;g.add(m);return m};
  B(campGeo.patch,0,.02,0,campMat.patch).rotation.x=-Math.PI/2;
  const tentCount=rb.tier==='small'?1:rb.tier==='medium'?2:3;
  for(let i=0;i<tentCount;i++){
    const a=(i/tentCount)*6.28+0.7,r=2.4;
    B(campGeo.tent,Math.sin(a)*r,1.05,Math.cos(a)*r,i%2?campMat.tentA:campMat.tentB,0,a);
    B(campGeo.pole,Math.sin(a)*r,1.35,Math.cos(a)*r,campMat.wood);
  }
  for(let i=0;i<7;i++){const a=i/7*6.28;
    B(campGeo.stone,Math.sin(a)*.85,.16,Math.cos(a)*.85,campMat.stone)}
  const flame=new THREE.Mesh(campGeo.flame,new THREE.MeshBasicMaterial({color:0xff8c2e,transparent:true,opacity:.92}));
  flame.position.y=.9;g.add(flame);flames.push(flame);
  const flame2=new THREE.Mesh(campGeo.flame,new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.85}));
  flame2.scale.setScalar(.55);flame2.position.y=.75;g.add(flame2);flames.push(flame2);
  if(rb.tier!=='small'){
    const sp=B(campGeo.pole,-2.6,1.3,-1.4,campMat.wood);sp.rotation.z=.4;
    B(campGeo.skull,-2.45,2.6,-1.4,campMat.bone);
    B(campGeo.stone,-2.2,2.15,-1.4,campMat.bone,0,0,1.57).scale.setScalar(.7);
  }
  B(campGeo.crate,1.9,.43,-1.9,campMat.crate,0,.5);
  if(rb.tier==='large')B(campGeo.crate,2.5,.43,-1.2,campMat.crate,0,-.3);
  B(campGeo.pole,2.7,1.35,1.5,campMat.wood);
  const cg=new THREE.PlaneGeometry(1.5,.7);cg.translate(.75,0,0);
  const cloth=new THREE.Mesh(cg,campMat.cloth);cloth.position.set(2.7,2.35,1.5);g.add(cloth);
  flags.push({cloth,base:Math.random()*6.28});
  if(rb.tier==='large')
    for(let i=0;i<8;i++){const a=i/8*6.28+0.35;
      B(campGeo.spike,Math.sin(a)*4.1,.8,Math.cos(a)*4.1,campMat.wood,Math.sin(a)*.5,0,-Math.cos(a)*.5)}
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(4.4,4.4,7,8),MATS.hit);
  hit.userData.rid=rb.id;g.add(hit);
  scene.add(g);campHitMeshes.push(hit);
  return{group:g,hit,flames,phase:Math.random()*6.28,tier:rb.tier};
}
const knownCamps=new Set();let campsInit=false;
function reconcileCamps(){
  if(!W)return;
  const live=new Set();
  for(const rb of (W.robbers||[])){
    live.add(rb.id);
    let v=campViews.get(rb.id);
    if(!v||v.tier!==rb.tier){
      if(v){scene.remove(v.group);
        const hi=campHitMeshes.indexOf(v.hit);if(hi>=0)campHitMeshes.splice(hi,1)}
      v=buildRobberCamp(rb);campViews.set(rb.id,v);
    }
    if(!knownCamps.has(rb.id)){
      if(campsInit&&API.onCampSpawn)API.onCampSpawn(rb);
      knownCamps.add(rb.id);
    }
  }
  for(const[id,v]of campViews)if(!live.has(id)){
    scene.remove(v.group);
    const hi=campHitMeshes.indexOf(v.hit);if(hi>=0)campHitMeshes.splice(hi,1);
    campViews.delete(id);knownCamps.delete(id);
  }
  campsInit=true;
}
/* ── اردوگاه‌ها ── */
const outpostViews=new Map(),outpostHits=[];
function buildOutpost(op){
  const g=new THREE.Group();g.position.set(op.x,0,op.z);g.rotation.y=Math.random()*6.28;
  const flames=[];
  const patch=new THREE.Mesh(new THREE.CircleGeometry(3.6,18),new THREE.MeshLambertMaterial({color:0x2f3a2c}));
  patch.rotation.x=-Math.PI/2;patch.position.y=.02;g.add(patch);
  const tent=new THREE.Mesh(new THREE.ConeGeometry(1.4,1.9,6),new THREE.MeshLambertMaterial({color:0x0e7490}));
  tent.position.set(-.8,.95,0);tent.castShadow=true;g.add(tent);
  for(let i=0;i<6;i++){const a=i/6*6.28;
    const st=new THREE.Mesh(new THREE.BoxGeometry(.4,.26,.4),MATS.rock);
    st.position.set(Math.sin(a)*.7,.13,Math.cos(a)*.7+1.4);g.add(st)}
  const fl=new THREE.Mesh(new THREE.ConeGeometry(.36,1.1,6),new THREE.MeshBasicMaterial({color:0xff8c2e,transparent:true,opacity:.92}));
  fl.position.set(0,.75,1.4);g.add(fl);flames.push(fl);
  const fl2=new THREE.Mesh(new THREE.ConeGeometry(.2,.65,6),new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.85}));
  fl2.position.set(0,.6,1.4);g.add(fl2);flames.push(fl2);
  const crate=new THREE.Mesh(new THREE.BoxGeometry(.8,.8,.8),new THREE.MeshLambertMaterial({color:0x8a6d4a}));
  crate.position.set(1.6,.4,-.9);crate.castShadow=true;g.add(crate);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,2.6,5),MATS.wood);
  pole.position.set(1.6,1.3,1.1);g.add(pole);
  const cg=new THREE.PlaneGeometry(1.2,.6);cg.translate(.6,0,0);
  const cloth=new THREE.Mesh(cg,new THREE.MeshLambertMaterial({color:FACS.player.color,side:THREE.DoubleSide}));
  cloth.position.set(1.6,2.2,1.1);g.add(cloth);flags.push({cloth,base:Math.random()*6.28});
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,6,8),MATS.hit);
  hit.userData.oid=op.id;g.add(hit);
  scene.add(g);outpostHits.push(hit);
  return{group:g,hit,flames,phase:Math.random()*6.28};
}
function reconcileOutposts(){
  if(!W)return;
  const live=new Set();
  for(const op of (W.outposts||[])){
    live.add(op.id);
    if(!outpostViews.has(op.id))outpostViews.set(op.id,buildOutpost(op));
  }
  for(const[id,v]of outpostViews)if(!live.has(id)){
    scene.remove(v.group);
    const hi=outpostHits.indexOf(v.hit);if(hi>=0)outpostHits.splice(hi,1);
    outpostViews.delete(id);
  }
}
function updateFires(){
  const fx=v=>{for(let i=0;i<v.flames.length;i++){const f=v.flames[i];
    f.scale.y=1+Math.sin(animTime*9+v.phase+i*2)*.22;f.rotation.y=animTime*2+v.phase}};
  for(const v of campViews.values())fx(v);
  for(const v of outpostViews.values())fx(v);
}
/* ── معادن کریستال آبی ── */
const mineViews=new Map(),mineHits=[];
function buildCrystalMine(m){
  const g=new THREE.Group();g.position.set(m.x,0,m.z);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.8,.7,8),new THREE.MeshLambertMaterial({color:0x334155}));
  base.position.y=.35;base.castShadow=true;base.receiveShadow=true;g.add(base);
  const crys=[];
  const sizes=[[1.4,3.2,0,0],[.9,2.2,1.5,1],[.9,2.1,-1.4,.8],[.6,1.4,.6,-1.6],[.6,1.3,-.8,-1.4]];
  for(const[s,h,ox,oz]of sizes){
    const c=new THREE.Mesh(new THREE.OctahedronGeometry(s,0),
      new THREE.MeshLambertMaterial({color:0x38bdf8,emissive:0x0369a1,transparent:true,opacity:.92}));
    c.scale.y=h/s;c.position.set(ox,h*.55,oz);c.castShadow=true;g.add(c);crys.push(c);
  }
  const core=new THREE.Mesh(new THREE.OctahedronGeometry(.55,0),new THREE.MeshBasicMaterial({color:0xbae6fd}));
  core.position.y=1.5;g.add(core);
  const mring=new THREE.Mesh(new THREE.RingGeometry(4.4,4.9,32),
    new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}));
  mring.rotation.x=-Math.PI/2;mring.position.y=.12;g.add(mring);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,3,5),MATS.wood);
  pole.position.set(3.6,1.5,0);pole.castShadow=true;g.add(pole);
  const cg=new THREE.PlaneGeometry(1.2,.6);cg.translate(.6,0,0);
  const cloth=new THREE.Mesh(cg,new THREE.MeshLambertMaterial({color:0x38bdf8,side:THREE.DoubleSide}));
  cloth.position.set(3.6,2.6,0);g.add(cloth);flags.push({cloth,base:Math.random()*6.28});
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(4.6,4.6,7,8),MATS.hit);
  hit.userData.mid=m.id;g.add(hit);
  scene.add(g);mineHits.push(hit);
  return{group:g,ring:mring,crys,core,cloth,phase:Math.random()*6.28};
}
function reconcileMines(){
  if(!W||!W.crystal)return;
  const live=new Set();
  for(const m of (W.crystal.mines||[])){
    live.add(m.id);
    let v=mineViews.get(m.id);
    if(!v){v=buildCrystalMine(m);mineViews.set(m.id,v)}
    const col=m.owner?FACS[m.owner].color:0x38bdf8;
    v.ring.material.color.set(col);
    v.cloth.material.color.set(col);
  }
  for(const[id,v]of mineViews)if(!live.has(id)){
    scene.remove(v.group);
    const hi=mineHits.indexOf(v.hit);if(hi>=0)mineHits.splice(hi,1);
    mineViews.delete(id);
  }
}
function updateCrystalFX(dt){
  for(const v of mineViews.values()){
    for(let i=0;i<v.crys.length;i++)v.crys[i].rotation.y+=dt*(.4+i*.15);
    v.core.rotation.y-=dt*1.2;
    v.core.position.y=1.5+Math.sin(animTime*2+v.phase)*.25;
    v.ring.material.opacity=.4+Math.sin(animTime*3+v.phase)*.15;
  }
}
/* ── سپر صلح (گنبد سفید روی قلعه‌ها) ── */
const shieldDomes=new Map();
function updateShields(){
  if(!W)return;
  const now=Date.now();
  const peace=E.peaceActive&&E.peaceActive(W,now);
  const pShielded=(W.shieldUntil||0)>now;
  const targets=[];
  if(peace||pShielded)targets.push({cid:'player',strong:pShielded});
  if(peace)for(const cid of ['ai1','ai2','ai3','center'])
    if(W.castles[cid]&&W.castles[cid].owner==='player')targets.push({cid,strong:false});
  const live=new Set();
  for(const t of targets){
    live.add(t.cid);
    let d=shieldDomes.get(t.cid);
    if(!d){
      const dome=new THREE.Mesh(new THREE.SphereGeometry(9.5,24,16),
        new THREE.MeshBasicMaterial({color:0xe0f2fe,transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false}));
      dome.position.set(POS[t.cid].x,2,POS[t.cid].z);
      scene.add(dome);d={mesh:dome,strong:t.strong};
      shieldDomes.set(t.cid,d);
    }
    d.strong=t.strong;
  }
  for(const[cid,d]of shieldDomes)if(!live.has(cid)){scene.remove(d.mesh);shieldDomes.delete(cid)}
  for(const d of shieldDomes.values()){
    d.mesh.material.opacity=(d.strong?.17:.11)+Math.sin(animTime*2.2)*.05;
    const s=1+Math.sin(animTime*1.4)*.02;d.mesh.scale.set(s,1,s);
  }
}
/* ── غول شوالیهٔ کهن ── */
const Giant={root:null,knight:null,upper:null,head:null,visor:null,cape:null,
  runes:null,light:null,flames:[],embers:null,hit:null,
  state:'rest',t:0,nextGlance:4,glanceYaw:0,glanceHold:2,eyeMix:0};
const _eyeDim=new THREE.Color(0x0e7490),_eyeHot=new THREE.Color(0xa5f3fc);
function limb(parent,fx,fy,fz,tx,ty,tz,w,d,color){
  const from=new THREE.Vector3(fx,fy,fz),to=new THREE.Vector3(tx,ty,tz);
  const dir=new THREE.Vector3().subVectors(to,from),len=dir.length();
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,len,d),new THREE.MeshLambertMaterial({color}));
  m.position.copy(from).add(to).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  m.castShadow=true;parent.add(m);
  return m;
}
function buildGiant(){
  const G=CFG.GIANT;
  const root=new THREE.Group();root.position.set(G.x,0,G.z);scene.add(root);
  Giant.root=root;
  const P=[];
  const CY=(r1,r2,h,y,c)=>P.push({g:new THREE.CylinderGeometry(r1,r2,h,16),x:0,y,z:0,c});
  CY(9.3,9.9,1.0,.5,'#49505f');CY(7.6,8.1,1.0,1.5,'#525969');CY(6.0,6.4,1.0,2.5,'#5b6272');
  P.push({g:new THREE.CylinderGeometry(6.12,6.12,.2,16),x:0,y:3.08,z:0,c:'#8a6a2f'});
  const ped=new THREE.Mesh(mergeGeoms(P),MATS.stone);
  ped.castShadow=true;ped.receiveShadow=true;root.add(ped);
  const runes=new THREE.Mesh(new THREE.RingGeometry(6.8,7.5,48),
    new THREE.MeshBasicMaterial({color:0x22d3ee,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false}));
  runes.rotation.x=-Math.PI/2;runes.position.y=3.14;root.add(runes);Giant.runes=runes;
  for(let k=0;k<4;k++){
    const a=Math.PI/4+k*Math.PI/2,fx=Math.sin(a)*5.1,fz=Math.cos(a)*5.1;
    const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.5,.28,.55,8),new THREE.MeshLambertMaterial({color:0x3a3f4a}));
    bowl.position.set(fx,3.6,fz);bowl.castShadow=true;root.add(bowl);
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.42,1.5,6),
      new THREE.MeshBasicMaterial({color:0xff9a3c,transparent:true,opacity:.95}));
    flame.position.set(fx,4.35,fz);root.add(flame);
    Giant.flames.push({mesh:flame,phase:Math.random()*6.28});
  }
  const K=new THREE.Group();K.position.y=3.15;root.add(K);Giant.knight=K;
  const armor='#8e97a8',armorD='#6f7889',gold='#c9a24a',dark='#565d6b';
  const LP=[];
  const LB=(w,h,d,x,y,z,c)=>LP.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c});
  for(const sx of[-0.66,0.66]){
    LB(.95,2.9,.95,sx,1.45,0,armorD);LB(1.05,.5,.5,sx,2.95,.25,armor);LB(1.05,.6,1.5,sx,.3,.2,dark);
  }
  LB(2.1,.9,1.25,0,3.35,0,armorD);LB(2.25,.42,1.35,0,3.85,0,gold);
  const legs=new THREE.Mesh(mergeGeoms(LP),MATS.stone);
  legs.castShadow=true;root.add(legs);
  const UG=new THREE.Group();UG.position.y=3.95;UG.rotation.x=.13;K.add(UG);Giant.upper=UG;
  const TP=[];
  const TB=(w,h,d,x,y,z,c)=>TP.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c});
  TB(2.5,2.5,1.5,0,1.25,0,armor);
  TB(1.0,1.15,.16,0,1.3,.8,gold);
  TB(1.7,.5,1.2,0,2.6,0,armorD);
  TB(1.25,1.1,1.45,1.85,2.35,0,armor);TB(1.25,1.1,1.45,-1.85,2.35,0,armor);
  const torso=new THREE.Mesh(mergeGeoms(TP),MATS.stone);
  torso.castShadow=true;UG.add(torso);
  const HG=new THREE.Group();HG.position.y=3.35;UG.add(HG);Giant.head=HG;
  const HP=[];
  const HB=(w,h,d,x,y,z,c)=>HP.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c});
  HB(.95,1.05,.95,0,0,0,armorD);
  HB(.26,1.15,.55,0,.9,-.05,'#9a3438');
  HB(1.0,.3,.3,0,.25,.4,dark);
  const head=new THREE.Mesh(mergeGeoms(HP),MATS.stone);
  head.castShadow=true;HG.add(head);
  const visor=new THREE.Mesh(new THREE.BoxGeometry(.6,.16,.12),new THREE.MeshBasicMaterial({color:0x0e7490}));
  visor.position.set(0,.03,.52);HG.add(visor);Giant.visor=visor;
  const cape=new THREE.Mesh(new THREE.PlaneGeometry(2.6,4.4),new THREE.MeshLambertMaterial({color:0x6d2b33,side:THREE.DoubleSide}));
  cape.position.set(0,1.2,-1.0);UG.add(cape);Giant.cape=cape;
  const SG=new THREE.Group();SG.position.set(0,0,2.15);UG.add(SG);
  const SP=[];
  const SB=(w,h,d,x,y,z,c)=>SP.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c});
  SB(.6,5.2,.34,0,-2.5,0,'#d7dee9');
  SB(.14,4.6,.4,0,-2.4,.02,'#9fd8e8');
  SB(2.6,.42,.55,0,.28,0,gold);
  SB(.32,.85,.32,0,.95,0,'#4a3a2a');
  SB(.62,.44,.62,0,1.5,0,gold);
  const sword=new THREE.Mesh(mergeGeoms(SP),MATS.stone);
  sword.castShadow=true;SG.add(sword);
  for(const s of[-1,1]){
    limb(UG, s*1.9,2.3,0.35,  s*1.15,1.75,1.5, .6,.6,armorD);
    limb(UG, s*1.15,1.75,1.5, s*0.44,1.95,2.05, .52,.52,armor);
  }
  const HPm=[];
  const HB2=(w,h,d,x,y,z,c)=>HPm.push({g:new THREE.BoxGeometry(w,h,d),x,y,z,c});
  HB2(.7,.58,.7,0.44,2.0,2.12,dark);
  HB2(.7,.58,.7,-0.44,2.0,2.12,dark);
  const hands=new THREE.Mesh(mergeGeoms(HPm),MATS.stone);
  hands.castShadow=true;UG.add(hands);
  const light=new THREE.PointLight(0xff9a3c,.8,44);
  light.position.set(0,15,0);root.add(light);Giant.light=light;
  const n=70,ea=new Float32Array(n*3);
  for(let i=0;i<n;i++){const a=Math.random()*6.28,r=6+Math.random()*5;
    ea[i*3]=Math.sin(a)*r;ea[i*3+1]=Math.random()*12;ea[i*3+2]=Math.cos(a)*r}
  const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(ea,3));
  const embers=new THREE.Points(eg,new THREE.PointsMaterial({color:0xffb066,size:.35,transparent:true,opacity:.6}));
  root.add(embers);Giant.embers=embers;
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(10.5,10.5,17,10),MATS.hit);
  hit.userData.giant=true;hit.position.y=8;root.add(hit);Giant.hit=hit;
}
function updateGiant(dt){
  const G=Giant;if(!G.root)return;
  G.t+=dt;const t=animTime;
  const awake=(G.state==='glance');
  G.eyeMix+=((awake?1:0)-G.eyeMix)*Math.min(1,dt*2.2);
  G.runes.material.opacity=.13+Math.sin(t*1.1)*.035+G.eyeMix*.22;
  G.light.intensity=.7+Math.sin(t*9)*.08+G.eyeMix*.5;
  for(const f of G.flames){
    f.mesh.scale.y=1+Math.sin(t*8+f.phase)*.22;
    f.mesh.scale.x=f.mesh.scale.z=1+Math.sin(t*12+f.phase)*.1;
  }
  G.cape.rotation.x=-.08+Math.sin(t*.9)*.05;
  G.knight.rotation.y=Math.sin(t*.15)*.015;
  G.upper.scale.y=1+Math.sin(t*.8)*.012;
  G.upper.position.y=3.95+Math.sin(t*.8)*.05;
  const ep=G.embers.geometry.attributes.position.array;
  for(let i=0;i<ep.length/3;i++){
    ep[i*3+1]+=dt*(0.55+((i*37)%10)/16);
    if(ep[i*3+1]>13){const a=Math.random()*6.28,r=6+Math.random()*5;
      ep[i*3]=Math.sin(a)*r;ep[i*3+1]=.3;ep[i*3+2]=Math.cos(a)*r}
  }
  G.embers.geometry.attributes.position.needsUpdate=true;
  G.visor.material.color.copy(_eyeDim).lerp(_eyeHot,.25+G.eyeMix*.75);
  if(G.state==='rest'){
    G.head.rotation.y+=(0-G.head.rotation.y)*Math.min(1,dt*2);
    if(G.t>G.nextGlance){G.state='glance';G.phase=0;G.t=0;
      G.glanceYaw=(Math.random()<.5?-1:1)*(.25+Math.random()*.32);G.glanceHold=1.5+Math.random()*1.8}
  }else if(G.state==='glance'){
    if(G.phase===0){
      G.head.rotation.y+=(G.glanceYaw-G.head.rotation.y)*Math.min(1,dt*3);
      if(G.t>1){G.phase=1;G.t=0}
    }else if(G.phase===1){
      if(G.t>G.glanceHold){G.phase=2;G.t=0}
    }else{
      G.head.rotation.y+=(0-G.head.rotation.y)*Math.min(1,dt*2.5);
      if(G.t>1){G.state='rest';G.t=0;G.nextGlance=5+Math.random()*9}
    }
  }
}
/* ═══════════════════════════════════════════════════
   دژ امپراتوری طلایی — پنتاگون با دیوار پیوسته
   ═══════════════════════════════════════════════════ */
const Golden={root:null,hit:null,pulse:null,ring:null,particles:null,phase:0};
function buildGoldenFortress(){
  const G=CFG.GOLDEN;
  /* جادهٔ امپراتوری + ستون‌های نورانی */
  const d=Math.hypot(G.x,G.z),inner=18,outer=d-26,mid=(inner+outer)/2,len=outer-inner;
  const rg=new THREE.PlaneGeometry(7,len);rg.rotateX(-Math.PI/2);
  const road=new THREE.Mesh(rg,new THREE.MeshLambertMaterial({color:0x6b5a33}));
  road.rotation.y=Math.atan2(G.x,G.z);
  road.position.set(G.x/d*mid,.05,G.z/d*mid);
  road.receiveShadow=true;scene.add(road);
  const plaza=new THREE.Mesh(new THREE.CircleGeometry(32,10),new THREE.MeshPhongMaterial({color:0x4a4436,shininess:10}));
  plaza.rotation.x=-Math.PI/2;plaza.position.set(G.x,.06,G.z);plaza.receiveShadow=true;scene.add(plaza);
  for(let k=1;k<=6;k++){
    const t=inner+len*k/7,bx=G.x/d*t,bz=G.z/d*t,px=-G.z/d,pz=G.x/d;
    for(const s of[-1,1]){
      const base=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.2,1.4,6),new THREE.MeshPhongMaterial({color:0x8a8f9e,shininess:30}));
      base.position.set(bx+px*s*5.5,.7,bz+pz*s*5.5);base.castShadow=true;scene.add(base);
      const col=new THREE.Mesh(new THREE.CylinderGeometry(.55,.65,4.5,6),new THREE.MeshPhongMaterial({color:0xb9962f,shininess:80}));
      col.position.set(bx+px*s*5.5,3.6,bz+pz*s*5.5);col.castShadow=true;scene.add(col);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.8,8,6),new THREE.MeshPhongMaterial({color:0xc9a24a,shininess:100}));
      cap.position.set(bx+px*s*5.5,6.2,bz+pz*s*5.5);scene.add(cap);
      const fl=new THREE.Mesh(new THREE.SphereGeometry(.35,6,5),new THREE.MeshBasicMaterial({color:0xffb347}));
      fl.position.set(bx+px*s*5.5,7.0,bz+pz*s*5.5);scene.add(fl);
    }
  }
  const root=new THREE.Group();
  root.position.set(G.x,0,G.z);
  root.rotation.y=Math.atan2(-G.x,-G.z);
  scene.add(root);Golden.root=root;
  const goldMat=new THREE.MeshPhongMaterial({color:0xc9a24a,shininess:90,specular:0xffeeaa});
  const goldLMat=new THREE.MeshPhongMaterial({color:0xe3c063,shininess:120,specular:0xffffff});
  const stoneMat=new THREE.MeshPhongMaterial({color:0x6a6f7d,shininess:20});
  const stoneLMat=new THREE.MeshPhongMaterial({color:0x838a99,shininess:35});
  const darkMat=new THREE.MeshPhongMaterial({color:0x4a4f5c,shininess:15});
  const glowMat=new THREE.MeshBasicMaterial({color:0xffd98a});
  /* ═══ ۵ برج رأس ═══ */
  const R1=24;
  const ang1=[0,1,2,3,4].map(i=>i*(Math.PI*2/5)+Math.PI/5);
  const vx1=i=>Math.sin(ang1[i])*R1,vz1=i=>Math.cos(ang1[i])*R1;
  for(let i=0;i<5;i++){
    const x=vx1(i),z=vz1(i);
    const tw=new THREE.Mesh(new THREE.CylinderGeometry(2.8,3.2,13,10),stoneLMat);
    tw.position.set(x,7,z);tw.castShadow=true;root.add(tw);
    const sp=new THREE.Mesh(new THREE.ConeGeometry(3.3,4.2,10),goldMat);
    sp.position.set(x,15.6,z);sp.castShadow=true;root.add(sp);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.45,6,5),goldLMat);
    tip.position.set(x,18.2,z);root.add(tip);
    const win=new THREE.Mesh(new THREE.BoxGeometry(.7,1.4,.3),glowMat);
    win.position.set(x*.92,8.5,z*.92);win.lookAt(0,8.5,0);root.add(win);
  }
  /* ═══ دیوار پیوستهٔ پنج‌گوشه — دور تا دور بین برج‌ها ═══ */
  for(let i=0;i<5;i++){
    const x1=vx1(i),z1=vz1(i);
    const x2=vx1((i+1)%5),z2=vz1((i+1)%5);
    const mx=(x1+x2)/2,mz=(z1+z2)/2;
    const wl=Math.hypot(x2-x1,z2-z1),wa=Math.atan2(x2-x1,z2-z1);
    /* بدنهٔ دیوار — ضخیم */
    const wall=new THREE.Mesh(new THREE.BoxGeometry(wl-3.5,10,3.2),stoneMat);
    wall.position.set(mx,5.5,mz);wall.rotation.y=wa;
    wall.castShadow=true;wall.receiveShadow=true;root.add(wall);
    /* نوار طلایی بالای دیوار */
    const trim=new THREE.Mesh(new THREE.BoxGeometry(wl-3.5,.6,3.5),goldMat);
    trim.position.set(mx,10.8,mz);trim.rotation.y=wa;root.add(trim);
    /* کنگره‌ها */
    const nMer=Math.max(3,Math.floor(wl/2.4));
    for(let k=0;k<nMer;k++){
      const t=-wl/2+1.2+k*(wl-2.4)/Math.max(1,nMer-1);
      const mer=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.0,3.4),stoneLMat);
      mer.position.set(mx+Math.cos(wa)*t,11.5,mz-Math.sin(wa)*t);
      mer.rotation.y=wa;root.add(mer);
    }
    /* مجسمهٔ محافظ روی وسط دیوار */
    const gm=new THREE.Mesh(unitGeo('swordsman'),
      new THREE.MeshPhongMaterial({color:0xd4af37,shininess:100,vertexColors:true}));
    gm.position.set(mx,11.8,mz);gm.rotation.y=wa+Math.PI;gm.castShadow=true;root.add(gm);
  }
  /* ═══ لایهٔ دوم: ۵ برج کوچک‌تر ═══ */
  const R2=14;
  const ang2=[0,1,2,3,4].map(i=>i*(Math.PI*2/5)+Math.PI/5+Math.PI/5);
  for(let i=0;i<5;i++){
    const a=ang2[i],x=Math.sin(a)*R2,z=Math.cos(a)*R2;
    const tw=new THREE.Mesh(new THREE.CylinderGeometry(1.8,2.1,9,8),stoneLMat);
    tw.position.set(x,5.5,z);tw.castShadow=true;root.add(tw);
    const sp=new THREE.Mesh(new THREE.ConeGeometry(2.2,3.0,8),goldMat);
    sp.position.set(x,11.4,z);sp.castShadow=true;root.add(sp);
  }
  /* دیوار داخلی پیوسته */
  for(let i=0;i<5;i++){
    const a1=ang2[i],a2=ang2[(i+1)%5];
    const x1=Math.sin(a1)*R2,z1=Math.cos(a1)*R2;
    const x2=Math.sin(a2)*R2,z2=Math.cos(a2)*R2;
    const mx=(x1+x2)/2,mz=(z1+z2)/2;
    const wl=Math.hypot(x2-x1,z2-z1),wa=Math.atan2(x2-x1,z2-z1);
    const wall=new THREE.Mesh(new THREE.BoxGeometry(wl-2.5,7,2.4),stoneMat);
    wall.position.set(mx,4,mz);wall.rotation.y=wa;wall.castShadow=true;root.add(wall);
    const trim2=new THREE.Mesh(new THREE.BoxGeometry(wl-2.5,.4,2.6),goldMat);
    trim2.position.set(mx,7.6,mz);trim2.rotation.y=wa;root.add(trim2);
  }
  /* ═══ کپ مرکزی + گنبد طلایی ═══ */
  const keep=new THREE.Mesh(new THREE.CylinderGeometry(8,9,1.4,12),darkMat);
  keep.position.y=.7;keep.castShadow=true;root.add(keep);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(6,7,10,12),stoneLMat);
  body.position.y=6.4;body.castShadow=true;root.add(body);
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2;
    const win=new THREE.Mesh(new THREE.BoxGeometry(.8,1.6,.3),glowMat);
    win.position.set(Math.sin(a)*6.5,7.5,Math.cos(a)*6.5);
    win.lookAt(0,7.5,0);root.add(win);
  }
  const band=new THREE.Mesh(new THREE.CylinderGeometry(7.1,7.1,.5,12),goldMat);
  band.position.y=11.6;root.add(band);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(4.5,16,12,0,Math.PI*2,0,Math.PI/2),goldMat);
  dome.position.y=11.8;dome.castShadow=true;root.add(dome);
  const domeTip=new THREE.Mesh(new THREE.ConeGeometry(.8,2.5,8),goldLMat);
  domeTip.position.y=16.8;root.add(domeTip);
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.6,8,6),new THREE.MeshBasicMaterial({color:0xfff3cc}));
  orb.position.y=18.5;root.add(orb);
  /* ═══ دروازه ═══ */
  const gate=new THREE.Mesh(new THREE.BoxGeometry(5.5,7,1.5),goldMat);
  gate.position.set(0,4.2,21.5);gate.castShadow=true;root.add(gate);
  const arch=new THREE.Mesh(new THREE.CylinderGeometry(2.8,2.8,1.6,12,1,false,0,Math.PI),goldLMat);
  arch.position.set(0,7.7,21.5);arch.rotation.z=Math.PI/2;root.add(arch);
  const door=new THREE.Mesh(new THREE.BoxGeometry(3.5,5.2,.8),darkMat);
  door.position.set(0,3.0,22.3);root.add(door);
  for(const s of[-1,1]){
    const col=new THREE.Mesh(new THREE.CylinderGeometry(.7,.8,8,8),goldLMat);
    col.position.set(s*3.5,4.5,21.5);col.castShadow=true;root.add(col);
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.9,8,6),goldMat);
    cap.position.set(s*3.5,8.8,21.5);root.add(cap);
  }
  for(let i=0;i<3;i++){
    const step=new THREE.Mesh(new THREE.BoxGeometry(8-i*1.5,.5,2+i),stoneLMat);
    step.position.set(0,.5+i*.4,23+i*1.5);step.receiveShadow=true;root.add(step);
  }
  /* ═══ پرچم‌ها ═══ */
  for(let i=0;i<5;i++){
    const fl=makeFlag(0xfbbf24,4.0);
    fl.g.position.set(vx1(i),17.5,vz1(i));root.add(fl.g);
  }
  const flC=makeFlag(0xfbbf24,4.8);
  flC.g.position.set(0,19.0,0);root.add(flC.g);
  /* ═══ حلقهٔ نورانی چرخان ═══ */
  const gring=new THREE.Mesh(new THREE.TorusGeometry(3.5,.15,8,40),
    new THREE.MeshBasicMaterial({color:0xffd98a,transparent:true,opacity:.7}));
  gring.position.y=20;gring.rotation.x=Math.PI/2;root.add(gring);
  Golden.ring=gring;
  /* ═══ ذرات طلایی معلق ═══ */
  const n=100,pa=new Float32Array(n*3),pv=new Float32Array(n);
  for(let i=0;i<n;i++){
    const a=Math.random()*6.28,r=8+Math.random()*20;
    pa[i*3]=Math.sin(a)*r;pa[i*3+1]=Math.random()*22;pa[i*3+2]=Math.cos(a)*r;
    pv[i]=.3+Math.random()*.8;
  }
  const pg=new THREE.BufferGeometry();
  pg.setAttribute('position',new THREE.BufferAttribute(pa,3));
  const particles=new THREE.Points(pg,new THREE.PointsMaterial({
    color:0xfcd34d,size:.45,transparent:true,opacity:.8}));
  root.add(particles);
  Golden.particles={mesh:particles,vel:pv};
  /* ═══ نور مرکزی ═══ */
  const pt=new THREE.PointLight(0xffd98a,.9,60);
  pt.position.set(0,12,0);root.add(pt);
  Golden.pulse=pt;
  /* ═══ مشعل‌های پلازا ═══ */
  for(let k=0;k<12;k++){
    const a=k/12*Math.PI*2,tx=Math.sin(a)*28,tz=Math.cos(a)*28;
    const ob=new THREE.Mesh(new THREE.CylinderGeometry(.5,.65,3.0,6),new THREE.MeshPhongMaterial({color:0x8a6a2f,shininess:20}));
    ob.position.set(tx,1.5,tz);ob.castShadow=true;root.add(ob);
    const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.7,.45,.4,8),goldMat);
    bowl.position.set(tx,3.2,tz);root.add(bowl);
    const fl=new THREE.Mesh(new THREE.SphereGeometry(.45,6,5),new THREE.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.95}));
    fl.position.set(tx,3.8,tz);root.add(fl);
  }
  /* ═══ هیت‌باکس ═══ */
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(28,28,28,10),MATS.hit);
  hit.userData.golden=true;hit.position.y=13;root.add(hit);Golden.hit=hit;
}
function updateGoldenFX(dt){
  const G=Golden;if(!G.root)return;
  G.phase+=dt;
  if(G.ring){G.ring.rotation.z+=dt*.5;
    G.ring.material.opacity=.5+Math.sin(G.phase*2)*.2}
  if(G.particles){
    const pa=G.particles.mesh.geometry.attributes.position.array;
    const vel=G.particles.vel;
    for(let i=0;i<pa.length/3;i++){
      pa[i*3+1]+=vel[i]*dt;
      if(pa[i*3+1]>23){pa[i*3+1]=.5}
    }
    G.particles.mesh.geometry.attributes.position.needsUpdate=true;
  }
  if(G.pulse)G.pulse.intensity=.8+Math.sin(G.phase*1.5)*.3;
}
/* ═══ کاروان‌ها + قهرمان + خط مسیر ═══ */
const squads=new Map(),scoutMarks=new Map();
const factionMats={};
function matFor(f){
  if(!factionMats[f])factionMats[f]=new THREE.MeshLambertMaterial({color:FACS[f].color,vertexColors:true});
  return factionMats[f];
}
function formation(n){const p=[];let r=0;
  while(p.length<n){for(const x of[-1.1,0,1.1]){if(p.length>=n)break;p.push([x,-r*1.5])}r++}
  return p}
function makeCountSprite(){
  const cv=document.createElement('canvas');cv.width=128;cv.height=64;
  const tex=new THREE.CanvasTexture(cv);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(6.5,3.2,1);sp.position.y=4.6;
  return{sp,cv,tex};
}
function setCountText(s,text,color){
  const g=s.cv.getContext('2d');g.clearRect(0,0,128,64);
  g.fillStyle='rgba(8,13,26,.88)';
  g.beginPath();if(g.roundRect)g.roundRect(6,10,116,44,12);else g.rect(6,10,116,44);g.fill();
  g.strokeStyle=color;g.lineWidth=3;
  g.beginPath();if(g.roundRect)g.roundRect(6,10,116,44,12);else g.rect(6,10,116,44);g.stroke();
  g.fillStyle='#fff';g.font='bold 30px Tahoma';g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,64,33);s.tex.needsUpdate=true;
}
function makeSquad(m){
  const g=new THREE.Group();
  const total=E.count(m.troops);
  const vN=Math.max(3,Math.min(10,Math.ceil(total/20)));
  const mat=matFor(m.faction);
  const pool=[];for(const k in m.troops)for(let i=0;i<(m.troops[k]||0);i++)pool.push(k);
  const slots=formation(vN);
  for(let i=0;i<vN;i++){
    const type=pool[Math.floor(Math.random()*pool.length)]||'swordsman';
    const u=new THREE.Mesh(unitGeo(type),mat);
    u.castShadow=true;u.position.set(slots[i][0],0,slots[i][1]);g.add(u);
  }
  /* ⭐ قهرمان کارavan — مدل GLB یا پیش‌فرض */
  const hero=makeHero(FACS[m.faction].color);
  hero.position.set(0,0,2.4);
  g.add(hero);
  g.userData._hero=hero;
  /* پرچم */
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,3.6,5),MATS.wood);
  pole.position.y=1.8;pole.castShadow=true;g.add(pole);
  const cg=new THREE.PlaneGeometry(1.4,.8);cg.translate(.7,0,0);
  const cloth=new THREE.Mesh(cg,new THREE.MeshLambertMaterial({color:FACS[m.faction].color,side:THREE.DoubleSide}));
  cloth.position.y=3.1;g.add(cloth);
  const cs=makeCountSprite();g.add(cs.sp);scene.add(g);
  /* ⭐ خط مسیر نقطه‌چین روی زمین */
  const from=POS[m.from],to=m.toPos||POS[m.to];
  if(from&&to){
    const pts=[],N=24;
    for(let i=0;i<=N;i++){
      const t=i/N;
      pts.push(new THREE.Vector3(from.x+(to.x-from.x)*t,.25,from.z+(to.z-from.z)*t));
    }
    const lineGeo=new THREE.BufferGeometry().setFromPoints(pts);
    const line=new THREE.Line(lineGeo,new THREE.LineDashedMaterial({
      color:FACS[m.faction].color,dashSize:1.5,gapSize:1,transparent:true,opacity:.55}));
    line.computeLineDistances();
    scene.add(line);
    g.userData._routeLine=line;
  }
  const s={group:g,cloth,sprite:cs,m,lastTotal:-1};
  setCountText(cs,E.fa(total),FACS[m.faction].color);
  return s;
}
function makeScoutMark(){
  const g=new THREE.Group();
  const rider=new THREE.Mesh(unitGeo('cavalry'),matFor('player'));
  rider.scale.setScalar(.8);rider.castShadow=true;g.add(rider);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,2.6,5),MATS.wood);
  pole.position.set(0,1.3,.4);g.add(pole);
  const cg=new THREE.PlaneGeometry(1,.55);cg.translate(.5,0,0);
  const cloth=new THREE.Mesh(cg,new THREE.MeshLambertMaterial({color:0x22d3ee,side:THREE.DoubleSide}));
  cloth.position.set(0,2.2,.4);g.add(cloth);
  const cs=makeCountSprite();cs.sp.scale.set(4.5,2.2,1);cs.sp.position.y=3.6;
  g.add(cs.sp);setCountText(cs,'🕵','#22d3ee');scene.add(g);
  return g;
}
function reconcileSquads(){
  if(!W)return;
  const live=new Set();
  for(const m of W.marches){
    const incoming=(m.faction!=='player'&&m.phase==='out'&&m.to==='player');
    if(m.faction!=='player'&&!incoming)continue;
    live.add(m.id);
    let s=squads.get(m.id);
    if(!s){s=makeSquad(m);squads.set(m.id,s)}
    s.m=m;
    const total=E.count(m.troops);
    if(total!==s.lastTotal){s.lastTotal=total;setCountText(s.sprite,E.fa(total),FACS[m.faction].color)}
  }
  for(const[id,s]of squads)if(!live.has(id)){
    scene.remove(s.group);
    if(s.group.userData&&s.group.userData._routeLine){
      scene.remove(s.group.userData._routeLine);
      s.group.userData._routeLine.geometry.dispose();
    }
    squads.delete(id);
  }
  const slive=new Set();
  for(const m of (W.scoutMissions||[])){
    slive.add(m.id);
    if(!scoutMarks.has(m.id))scoutMarks.set(m.id,makeScoutMark());
  }
  for(const[id,g]of scoutMarks)if(!slive.has(id)){scene.remove(g);scoutMarks.delete(id)}
}
function updateSquadsFrame(){
  const now=Date.now();
  for(const s of squads.values()){
    const p=E.marchPos(s.m,now);
    s.group.position.set(p.x,0,p.z);s.group.rotation.y=p.dir;
    const t=animTime*8;
    s.group.children.forEach((ch,i)=>{
      if(ch.isMesh&&ch.geometry.type!=='PlaneGeometry'&&ch.geometry.type!=='CylinderGeometry')
        ch.position.y=Math.abs(Math.sin(t+i*1.3))*.09;
    });
    /* قهرمان جلوی کاروان راه می‌رود */
    const hero=s.group.userData&&s.group.userData._hero;
    if(hero)hero.position.y=Math.abs(Math.sin(t*1.2))*.12;
  }
  if(W)for(const m of (W.scoutMissions||[])){
    const mk=scoutMarks.get(m.id);if(!mk)continue;
    const p=E.scoutPos(m,now);
    mk.position.set(p.x,Math.abs(Math.sin(animTime*14))*.1,p.z);
    mk.rotation.y=p.dir;
  }
}
/* ── دوربین ── */
const Cam={yaw:-.12,pitch:.86,dist:95,tx:0,tz:8,cy:0,cp:0,cd:0,cx:0,cz:0,init:false,
  reset(){this.yaw=-.12;this.pitch=.86;this.dist=95;this.tx=0;this.tz=8},
  apply(dt){
    if(!this.init){this.cy=this.yaw;this.cp=this.pitch;this.cd=this.dist;this.cx=this.tx;this.cz=this.tz;this.init=true}
    const k=Math.min(1,dt*7);
    this.cy+=(this.yaw-this.cy)*k;this.cp+=(this.pitch-this.cp)*k;
    this.cd+=(this.dist-this.cd)*k;this.cx+=(this.tx-this.cx)*k;this.cz+=(this.tz-this.cz)*k;
    const cp=Math.cos(this.cp);
    camera.position.set(this.cx+Math.sin(this.cy)*cp*this.cd,2+Math.sin(this.cp)*this.cd,this.cz+Math.cos(this.cy)*cp*this.cd);
    camera.lookAt(this.cx,1,this.cz);
  }};
function focus(x,z,dist){
  Cam.tx=x;Cam.tz=z;
  if(dist)Cam.dist=Math.min(Cam.dist,dist);
}
function pan(dx,dy){
  const s=Cam.cd*.0012,cy=Cam.cy;
  Cam.tx+=(-Math.cos(cy)*dx-Math.sin(cy)*dy)*s;
  Cam.tz+=(Math.sin(cy)*dx-Math.cos(cy)*dy)*s;
  const r=Math.hypot(Cam.tx,Cam.tz);
  if(r>150){Cam.tx*=150/r;Cam.tz*=150/r}
}
/* ── کیبورد دو-مسیره ── */
const keys=Object.create(null);
function bindKeys(){
  addEventListener('keydown',e=>{
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
    keys[e.code]=true;
  });
  addEventListener('keyup',e=>{keys[e.code]=false});
  addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
  if(window.parent!==window){
    addEventListener('message',e=>{
      if(e.source!==window.parent)return;
      const d=e.data;
      if(d&&d.type==='KEY'&&d.code)keys[d.code]=!!d.down;
    });
  }
}
function updateKeys(dt){
  const mv=Cam.cd*.5*dt;
  const s=Math.sin(Cam.cyaw),c=Math.cos(Cam.cyaw);
  let dx=0,dz=0;
  const up=keys.KeyW||keys.ArrowUp,down=keys.KeyS||keys.ArrowDown,
        left=keys.KeyA||keys.ArrowLeft,right=keys.KeyD||keys.ArrowRight;
  if(up){dx-=s;dz-=c}
  if(down){dx+=s;dz+=c}
  if(left){dx-=c;dz+=s}
  if(right){dx+=c;dz-=s}
  if(dx||dz){Cam.tx+=dx*mv;Cam.tz+=dz*mv;
    const r=Math.hypot(Cam.tx,Cam.tz);if(r>150){Cam.tx*=150/r;Cam.tz*=150/r}}
  if(keys.KeyQ)Cam.yaw+=1.5*dt;
  if(keys.KeyE)Cam.yaw-=1.5*dt;
  if(keys.Equal||keys.NumpadAdd)Cam.dist=Math.max(22,Cam.dist*(1-1.3*dt));
  if(keys.Minus||keys.NumpadSubtract)Cam.dist=Math.min(220,Cam.dist*(1+1.3*dt));
}
/* ── روز و شب + کارایی ── */
const DN={t:0.30,len:200};
const PERF={fps:60,low:0,step:0};
const _skyN=new THREE.Color(0x0a1322),_skyD=new THREE.Color(0x2a3c55),_skyDu=new THREE.Color(0x4a3a42);
const _sunN=new THREE.Color(0x8ea3cc),_sunD=new THREE.Color(0xffe0ad),_sunDu=new THREE.Color(0xff9a5c);
const _glowDim=new THREE.Color(0x5a4a2e),_glowHot=new THREE.Color(0xffc46b);
const _sky=new THREE.Color(),_glowC=new THREE.Color();
function updateDayNight(dt){
  DN.t=(DN.t+dt/DN.len)%1;
  const el=-Math.cos(DN.t*Math.PI*2);
  const day=clamp((el+0.2)/0.5,0,1);
  const hor=Math.max(0,1-Math.abs(el)/0.3);
  _sky.copy(_skyN).lerp(_skyD,day).lerp(_skyDu,hor*.5);
  scene.background.copy(_sky);scene.fog.color.copy(_sky);
  if(hemiL)hemiL.intensity=.36+.55*day;
  if(dirL){
    dirL.intensity=.1+.88*day;
    dirL.color.copy(_sunN).lerp(_sunD,day).lerp(_sunDu,hor*.55);
    const a=DN.t*Math.PI*2-Math.PI/2;
    dirL.position.set(Math.cos(a)*85,Math.max(12,Math.sin(a)*88+14),45);
  }
  if(starsPts)starsPts.material.opacity=.9*(1-day)+.08;
  if(moonMesh)moonMesh.material.opacity=Math.max(0,1-day*1.5);
  _glowC.copy(_glowDim).lerp(_glowHot,1-day);
  if(MATS.glow)MATS.glow.color.copy(_glowC);
}
function getDayInfo(){
  const el=-Math.cos(DN.t*Math.PI*2);
  const day=clamp((el+0.2)/0.5,0,1);
  return{phase:day>.75?'روز':day<.25?'شب':'گرگ‌ومیش',day};
}
function updatePerf(dt){
  if(dt>0)PERF.fps=PERF.fps*.93+(1/dt)*.07;
  PERF.low=(PERF.fps<30)?PERF.low+dt:0;
  if(PERF.low>4&&PERF.step<2){
    PERF.step++;PERF.low=0;
    if(PERF.step===1)renderer.setPixelRatio(1);
    else{renderer.shadowMap.enabled=false;
      scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}
  }
}
function getPerf(){return{fps:Math.round(PERF.fps),step:PERF.step}}
function toggleFS(){
  const el=document.documentElement;
  if(!document.fullscreenElement)(el.requestFullscreen||el.webkitRequestFullscreen||function(){}).call(el);
  else(document.exitFullscreen||document.webkitExitFullscreen||function(){}).call(document);
}
/* ── کلیک ── */
const _ray=new THREE.Raycaster(),_ndc=new THREE.Vector2();
function pick(cx,cy){
  if(!API.onPick)return;
  _ndc.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1);
  _ray.setFromCamera(_ndc,camera);
  const hits=_ray.intersectObjects(
    castleMeshes.concat(campHitMeshes,outpostHits,mineHits,
      Giant.hit?[Giant.hit]:[],Golden.hit?[Golden.hit]:[]),false);
  if(!hits.length)return;
  const u=hits[0].object.userData;
  if(u.giant){focus(CFG.GIANT.x,CFG.GIANT.z,72);API.onPick({type:'giant'})}
  else if(u.golden){focus(CFG.GOLDEN.x,CFG.GOLDEN.z,105);API.onPick({type:'golden'})}
  else if(u.rid){
    const rb=W&&W.robbers&&W.robbers.find(r=>r.id===u.rid);
    if(rb){focus(rb.x,rb.z,58);API.onPick({type:'robber',rid:u.rid})}
  }else if(u.mid){
    const mn=W&&W.crystal&&W.crystal.mines.find(x=>x.id===u.mid);
    if(mn){focus(mn.x,mn.z,50);API.onPick({type:'mine',mid:u.mid})}
  }else if(u.oid){
    const op=W&&W.outposts&&W.outposts.find(o=>o.id===u.oid);
    if(op){focus(op.x,op.z,48);API.onPick({type:'outpost',oid:u.oid})}
  }else if(u.cid){
    focus(POS[u.cid].x,POS[u.cid].z,62);
    API.onPick({type:'castle',cid:u.cid});
  }
}
/* ── ماوس/لمس ── */
function bindCamera(cv){
  const ptr=new Map();let pinch=0,dx0=0,dy0=0;
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);
    ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});
    if(ptr.size===1){dx0=e.clientX;dy0=e.clientY}
    if(ptr.size===2){const[a,b]=[...ptr.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
  cv.addEventListener('pointermove',e=>{
    const p=ptr.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(ptr.size===1){
      if(p.b===2||p.b===1||e.shiftKey||e.pointerType==='touch')pan(dx,dy);
    }else if(ptr.size===2){
      const[a,b]=[...ptr.values()];const nd=Math.hypot(a.x-b.x,a.y-b.y);
      if(pinch>0)Cam.dist=Math.max(22,Math.min(220,Cam.dist*pinch/nd));
      pinch=nd;pan(dx*.5,dy*.5);
    }});
  const end=e=>{
    ptr.delete(e.pointerId);pinch=0;
    if(ptr.size===0&&Math.hypot(e.clientX-dx0,e.clientY-dy0)<8)pick(e.clientX,e.clientY)};
  cv.addEventListener('pointerup',end);
  cv.addEventListener('pointercancel',e=>ptr.delete(e.pointerId));
  cv.addEventListener('wheel',e=>{e.preventDefault();
    Cam.dist=Math.max(22,Math.min(220,Cam.dist*(1+e.deltaY*.0012)))},{passive:false});
  addEventListener('blur',()=>ptr.clear());
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
}
/* ── حلقه ── */
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(.1,animClock.getDelta());
  animTime+=dt;
  updateKeys(dt);
  updateDayNight(dt);
  updatePerf(dt);
  Cam.apply(dt);
  updateGiant(dt);
  updateCrystalFX(dt);
  updateShields();
  updateGoldenFX(dt);
  updateFires();
  updateSquadsFrame();
  for(const f of flags)f.cloth.rotation.y=f.base+Math.sin(animTime*1.5+f.base)*.32;
  renderer.render(scene,camera);
}
function syncWorld(w){
  W=w;
  recolorAll();reconcileCamps();reconcileOutposts();reconcileSquads();reconcileMines();
}
return{init,syncWorld,focus,resetCam:()=>Cam.reset(),toggleFS,
  setKey:(code,down)=>{keys[code]=!!down},
  getDayInfo,getPerf,
  get onPick(){return API.onPick},set onPick(v){API.onPick=v},
  get onCampSpawn(){return API.onCampSpawn},set onCampSpawn(v){API.onCampSpawn=v}};
})();