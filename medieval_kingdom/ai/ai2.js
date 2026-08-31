/* هوش مصنوعی قلعهٔ زرین — شخصیت: استراتژیست محافظه‌کار */
(function(){
  if(typeof BattleEngine==='undefined')return;
  const S=BattleEngine.SmartAI;
  const ai=new S('ai2',{
    aggr:.25, greed:.4, caution:.75, center:.35, defKeep:.62,
    scoutEvery:55, safety:1.65, attackGap:110
  });
  ai.label='مدافع زرین'; ai.waveEvery=36; ai.autoRecruit=true;
  BattleEngine.registerAI('ai2',ai);
})();