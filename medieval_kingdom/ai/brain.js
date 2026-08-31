/* ═══ ai/brain.js v2 — مغز تهاجمی: کمپ می‌زند، رویداد می‌رود،
   تحقیق می‌کند، ارتقا می‌دهد، دشمن ضعیف را له می‌کند ═══ */
(function(){
  if(typeof BattleEngine==='undefined')return;
  const E=BattleEngine,CFG=E.CFG;
  function makeBrain(fid){
    const st={mineCD:0,campCD:0,atkCD:0,spyCD:0};
    return{
      label:'فرماندهٔ '+E.FACS[fid].name,
      waveEvery:15,autoRecruit:true,
      decide(ctx){
        const w=ctx.world,now=ctx.now;
        const home=ctx.garrison(this.f);
        const hp=ctx.power(home);
        if(hp<150)return;
        /* ═══ ۱) رویداد کریستال — اولویت اول ═══ */
        if(ctx.crystalActive&&now-st.mineCD>12){
          const mines=ctx.mines||[];
          /* تقویت معدن خودم */
          for(const mn of mines){
            if(mn.owner!==this.f)continue;
            if(mn.pow<hp*0.35){
              const t=Math.ceil(hp*0.3);
              if(ctx.api.sendMarchAuto(mn.id,t).ok){st.mineCD=now;return}
            }
          }
          /* گرفتن معدن آزاد/دشمن */
          let best=null,bp=Infinity;
          for(const mn of mines){
            if(mn.owner===this.f)continue;
            const score=mn.pow+(mn.owner?600:0);
            if(score<bp){bp=score;best=mn}
          }
          if(best){
            const need=Math.ceil(best.pow*(best.owner?1.35:1.05));
            if(need<=hp*0.65){
              if(ctx.api.sendMarchAuto(best.id,need).ok){st.mineCD=now;return}
            }
          }
        }
        /* ═══ ۲) کمپ راهزنان — منابع و کشتار ═══ */
        if(now-st.campCD>30){
          for(const rb of ctx.robbers){
            const loot=rb.vault?Object.values(rb.vault).reduce((a,b)=>a+b,0):0;
            if(loot<500)continue;
            const mp=ctx.power(rb.garrison)*1.15;
            if(mp>hp*0.5)continue;
            if(ctx.api.sendMarchAuto(rb.id,Math.ceil(mp*1.1)).ok){
              st.campCD=now;return;
            }
          }
        }
        /* ═══ ۳) جاسوسی هدف بعدی ═══ */
        if(now-st.spyCD>40){
          st.spyCD=now;
          const targets=['center','player','ai1','ai2','ai3']
            .filter(c=>c!==this.f&&ctx.owner(c)!==this.f);
          if(targets.length&&ctx.api.spy)
            ctx.api.spy(targets[Math.floor(Math.random()*targets.length)]);
        }
        /* ═══ ۴) حمله اصلی — ضعیف‌ترین دشمن را پیدا کن ═══ */
        if(now-st.atkCD<45)return;
        const peace=(w.peaceUntil||0)>now;
        let best=null,bp=-Infinity;
        for(const cid of ['player','ai1','ai2','ai3','center']){
          if(cid===this.f)continue;
          if(peace&&cid!=='center')continue;
          if((w.shieldUntil||0)>now&&cid==='player')continue;
          const it=ctx.intelOf(cid);
          const fresh=it&&now-it.t<180000;
          const def=fresh?ctx.power(it.garrison)*CFG.DEF_BONUS:ctx.estimate(cid)*1.15;
          if(def>hp*0.85)continue;  /* قوی‌تر از من است — رد */
          let score=0;
          if(cid==='center')score+=800;
          if(cid==='player')score+=300;
          const v=ctx.vault(cid);
          if(v)score+=Math.min(500,Object.values(v).reduce((a,b)=>a+b,0)/35);
          score-=def/15;
          score-=ctx.distance(this.f,cid)/8;
          if(score>bp){bp=score;best={cid,def}}
        }
        if(best){
          const need=Math.ceil(best.def*1.3);
          if(need<=hp*0.8){
            if(ctx.api.sendMarchAuto(best.cid,need).ok)st.atkCD=now;
          }
        }
      }
    };
  }
  ['ai1','ai2','ai3'].forEach(f=>E.registerAI(f,makeBrain(f)));
})();