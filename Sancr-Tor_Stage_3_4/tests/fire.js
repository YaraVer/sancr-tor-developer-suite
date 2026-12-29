{
 fresh();startBattle('cauldron_hall')
 const mage=allies()[2],enemy=foes()[0]
 act(mage);act(enemy);assert.equal(mage.ap,2)
 Object.assign(enemy,{x:6,y:5})
 assert.match(attackBlock(mage,enemy,'fire'),/перекрыта/)
 assert(!prepareCommand('fire'))
 Loadout.set('pyrokar',5,'fire')
 Object.assign(enemy,{x:1,y:1});const hp=enemy.hp
 assert(prepareCommand('fire'));act(enemy);assert.equal(mage.ap,1)
 assert.equal(enemy.hp,hp-damage(mage,enemy,'fire'))
 assert.equal(growth('pyrokar').mana,12)
 enemy.hp=1;assert(prepareCommand('fire'));act(enemy)
 assert.equal(enemy.state,'shutdown');assert(!foes().includes(enemy))
 Store.write(2);handler('menu');handler('load:2')
 assert.equal(S.battle.units.find(o=>o.id===enemy.id).state,'shutdown')
 assert(ground.innerHTML.includes('fallen'))
 console.log('Fire and shutdown OK')
}
