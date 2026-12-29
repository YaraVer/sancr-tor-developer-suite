(()=>{
 window.seq=(window.seq||0)+1
 const idx=Math.floor((seq-1)/4),name=Object.keys(D.maps)[idx]
 if(!name)return 'DONE'
 if(seq%4===1){
  fresh()
  if(/^E\d+/.test(name)){S.flags.campaignStarted=true;S.currentEpisode=name}
  if(!['charles_room','celestina_room'].includes(name)){S.flags.prologue2Complete=true;S.flags.charlesRecovered=true;S.activeCharacter='charles'}
  S.objective=D.maps[name].title
  if(D.maps[name].allies)startBattle(name);else enter(name)
  redraw(true);return 'map '+name
 }
 if(seq%4===3)return 'snap-'+name+'.png'
 return 'wait'
})()
