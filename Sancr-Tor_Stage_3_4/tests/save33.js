{
 const v=JSON.parse(save32)
 assert(!v.state.rpg);assert(validSave(v))
 Store.restore(v);assert.deepEqual(S.rpg,Loadout.defaults())
 assert.equal(S.inventory.bread,3);assert.equal(Bags.worn('celestina')[0].uid,v.state.pack.items[0].uid)
 const id=S.activeCharacter
 Loadout.set(id,0,'guard');Loadout.set(id,5,'heal')
 S.rpg.tab='#books';S.rpg.positions={profile:[.02,1],bag:[0,0],pair:[.99,.23]};S.rpg.docked=true
 assert(Store.write(3));const copy=clone(S)
 fresh();Store.restore(Store.read(3));assert.deepEqual(S.rpg,copy.rpg);assert.deepEqual(S.pack,copy.pack)
 for(const diff of [{tab:'missing'},{positions:{bag:[2,0]}},{docked:1},{actions:{celestina:['lesson',null,null,null]}},{actions:{celestina:['guard','guard',null,null]}},{actions:{charles:[null,null,'heal',null]}}]){
  const broken=clone(copy);Object.assign(broken.rpg,diff);assert(!validSave({version:3,state:broken}))
 }
 console.log('3.2 fixture, 3.4 round trip and invalid records OK')
}
{
 const v=JSON.parse(legacy33);assert(validSave(v));Store.restore(v)
 assert.equal(Loadout.get('pyrokar')[5],'fire');assert(costume('pyrokar').named);assert.equal(S.inventory.suit_pyrokar,1)
 assert.equal(allies()[0].ap,0);assert.equal(allies()[1].ap,2)
 assert.equal(S.battle.id,'cauldron_hall');assert.equal(S.battle.engine,34)
 assert(Store.write(1));assert(validSave(Store.read(1)))
 endTurn();assert.equal(S.battle.turn,2)
 console.log('3.3 battle fixture, AP and prepared spell migrated OK')
}
