// Produce a battle replay from the live functions of the supplied game.
for(const entry of D.battles.maps) for(const variant of ['win','defeat']){
 fresh();S.flags.katarinaJoined=true;S.flags.kegsSwapped=true;give('beer_keg',2)
 startBattle(entry.id)
 const b=S.battle,frames=[]
 function record(command){
  frames.push({command,turn:b.turn,seed:b.seed,seq:b.seq,won:!!b.won,lost:S.phase==='defeat',secured:b.secured,units:b.units.map(u=>[u.id,u.x,u.y,u.dir,u.hp,u.ap,u.steps,u.reaction,u.guarding,growth(u.id)?.mana||0,Object.fromEntries(Object.entries(u.status).map(([k,s])=>[k,s.turns]))])})
 }
 record(['start'])
 function doTurn(a,mode,t){
   assert(performTurn(a,mode,t),mode)
   afterAction()
   record([a.id,mode,t?.id|| (t?[t.x,t.y]:null)])
 }
 for(let n=0;n<95&&!b.won&&S.phase==='battle';n++){
  const a=unit()
  if(!a||variant==='defeat'){endTurn();record(['end']);continue}
  if(objective().reach&&!b.secured&&!legal(a,'secure')){doTurn(a,'secure');continue}
  if(objective().reach&&!b.secured&&a.steps&&a.id==='celestina'){const q=pathTo(a,{x:5,y:4},true);if(q?.length){doTurn(a,'move',q[Math.min(q.length,a.steps)-1]);continue}}
  if(a.id==='pyrokar'){const t=foes().find(f=>!legal(a,'fire',f));if(t){doTurn(a,'fire',t);continue}}
  const p=foes().map(e=>[e,pathTo(a,e,true)]).filter(t=>t[1]).sort((l,r)=>l[1].length-r[1].length||l[0].hp-r[0].hp)[0]
  if(!p||p[1].length&&!a.steps){if(!a.guarding)doTurn(a,'guard');else{endTurn();record(['end'])}}
  else if(p[1].length)doTurn(a,'move',p[1][Math.min(a.steps,p[1].length)-1])
  else doTurn(a,'attack',p[0])
 }
 assert(variant==='win'?b.won:S.phase==='defeat',entry.id+' '+variant)
 console.log('TRACE',JSON.stringify({id:b.id,variant,frames}))
}

