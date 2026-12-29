{
 fresh();startBattle('cauldron_hall')
 const a=unit(),e=foes()[0],b=S.battle
 assert.equal(legal({...a},'guard').length>0,true)
 assert.equal(performTurn(e,'secure'),false)
 const def=e.defense
 Object.assign(a,{x:1,y:2});Object.assign(e,{x:2,y:2})
 const partner=allies()[1];Object.assign(partner,{x:3,y:2})
 const dmg=damage(a,e);assert(flank(a,e))
 partner.x=4;assert.equal(damage(a,e),dmg-1)
 assert.equal(absorbed(20,4,-25),20);assert.equal(absorbed(20,4,50),8)
 e.vulnerable={fire:25};assert.equal(reduction(e,20,'fire'),25)
 assert.equal(reduction(e,20,'cut',0,true),16-def+4-(coverAt(e)?2:0))
 const obs=currentMap().objects
 obs.push({x:2,y:3,solid:true})
 const other=allies()[2];Object.assign(other,{x:2,y:4})
 assert(coverAt(e));assert.equal(reduction(e,20,'cut',0,true),18-def)
 assert.match(sightBlock(e,other),/перекрыта/)
 assert.match(legal(a,'shelter',other),/перекрыта/)
 obs.pop()
 e.defense=100;let impact
 bus.addEventListener('impact',x=>impact=x.detail,{once:true})
 assert(performTurn(a,'heavy',e));assert.equal(impact.n,0)
 assert.equal(growth(a.id).uses.heavy,1)
 assert(!performTurn(a,'guard'));assert.equal(a.ap,0)
 for(const id of D.battles.maps.map(m=>m.id)){
  fresh();S.flags.katarinaJoined=true;startBattle(id)
  const before=clone(S)
  assert(validSave({version:3,state:before}))
  const mutate=clone(before);mutate.battle.units[0].steps=-1;assert(!validSave({version:3,state:mutate}))
  for(let i=0;i<60&&S.phase==='battle';i++)endTurn()
  assert.equal(S.phase,'defeat',id)
  startBattle(id);assert.deepEqual(S.battle.units,before.battle.units)
  endTurn();const snap=clone(S.battle)
  Store.restore({version:3,state:before});endTurn();assert.deepEqual(S.battle,snap)
 }
 console.log('Damage, cover, flank, sight, impact, all 3 defeats / retries and deterministic AI OK')
}
