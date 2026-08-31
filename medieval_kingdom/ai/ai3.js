/* هوش مصنوعی قلعهٔ زمرد — شخصیت: غارتگر فرصت‌طلب */
(function(){
  if(typeof BattleEngine==='undefined')return;
  const S=BattleEngine.SmartAI;
  const ai=new S('ai3',{
    aggr:.6, greed:.9, caution:.5, center:.55, defKeep:.3,
    scoutEvery:45, safety:1.5, attackGap:65
  });
  ai.label='غارتگر زمرد'; ai.waveEvery=24; ai.autoRecruit=true;
  BattleEngine.registerAI('ai3',ai);
})();