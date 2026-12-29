{
 fresh();enter('charles_room');redraw()
 const hero=S.activeCharacter
 const tip=dataset=>Tooltip.content({dataset})
 assert(tip({ability:'heavy'}).includes('Урон оружия +3'))
 assert(!D.abilities.lesson&&!D.abilities.strike&&!D.abilities.ward)
 assert(!tip({item:'bread'}).includes('Урон'))
 assert($('hud').innerHTML.includes('invoke:'+hero+'/1'))
 for(const [i,k] of [[0,'strike'],[5,'lesson']]){
  assert(!Loadout.set(hero,i,k))
  const snap=JSON.stringify(S);assert.equal(Loadout.get(hero)[i],null);assert.equal(JSON.stringify(S),snap)
 }
 assert(Loadout.set(hero,5,'heal'));handler('invoke:'+hero+'/5');assert.equal(armed,'heal');armed=''
 startBattle('cauldron_hall');const a=unit()
 Loadout.set(a.id,0,'guard');handler('invoke:'+a.id+'/0');assert(a.guarding&&a.ap===1&&!a.spent)
 console.log('Tooltips, real actions, retired demos blocked OK')
}
