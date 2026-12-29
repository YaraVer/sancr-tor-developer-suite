{
 fresh();enter('charles_room');redraw()
 const id='celestina',f=priest(id)
 assert.deepEqual([19,20,39,40,59,60,79,80,100].map(sense=>devotion({sense})),[1,2,2,3,3,4,4,5,5])
 assert(invokeDeity(id,'virtue'));assert(invokeDeity(id,'tempt'));assert(!invokeDeity(id,'virtue'))
 assert(Store.write(1));Store.restore(Store.read(1));assert(!invokeDeity(id,'virtue'))
 enter('hall_1f');assert.equal(visitsLeft(priest(id)),2)
 conduct(id,'innocent',{breach:true,protect:true});const v=priest(id).sense
 conduct(id,'innocent',{breach:true,protect:true});assert.equal(priest(id).sense,v)
 S.flags.katarinaJoined=true;priest('katarina').sense=60;startBattle('patrol_road_battle')
 const k=allies()[1],c=allies()[0],p=priest(k.id)
 act(k);assert.equal(aura(c),1)
 assert(!prepareCommand('shelter'));assert(Loadout.set(k.id,10,'shelter'));assert(prepareCommand('shelter'))
 act(c);assert(c.status.ward&&k.ap===1&&!p.free&&p.energy===10)
 assert(!prepareCommand('shelter'));assert(Loadout.set(k.id,11,'valor'));assert(prepareCommand('valor'));act(c)
 assert.equal(p.energy,7);assert(c.status.valor&&k.ap===0)
 assert(Store.write(2));Store.restore(Store.read(2));assert.equal(priest(k.id).energy,7);assert(allies()[0].status.valor)
 console.log('Divine energy, invocation limits, aura, costs, cooldowns and ledger OK')
}
