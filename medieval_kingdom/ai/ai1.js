/* هوش مصنوعی قلعهٔ سرخ — شخصیت: مهاجم بی‌رحمانه */
(function(){
  if(typeof BattleEngine==='undefined')return;
  const S=BattleEngine.SmartAI;
  const ai=new S('ai1',{
    aggr:.9, greed:.25, caution:.15, center:.75, defKeep:.22,
    scoutEvery:110, safety:1.12, attackGap:40
  });
  ai.label='مهاجم سرخ'; ai.waveEvery=28; ai.autoRecruit=true;
  BattleEngine.registerAI('ai1',ai);
})();