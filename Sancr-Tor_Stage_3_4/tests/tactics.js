{
 assert.deepEqual([39,40,59,60,84,85,100].map(rankOf),[0,1,1,2,2,3,3])
 assert.deepEqual([rawHit(12,50,2),rawHit(10,30,1),rawHit(14,90,3),absorbed(17,4,20),absorbed(3,8,0)],[17,11,24,10,0])
 fresh();enter('charles_room');assert(issueKit());assert(!issueKit())
 const token=id=>S.pack.items.find(o=>o.id===id).uid
 assert(!Bags.transfer(token('blade34'),'celestina','right'));assert(Bags.transfer(token('stout34'),'celestina','right'))
 S.flags.campaignStarted=true;enter('E4');redraw()
 const id='pyrokar',p=growth(id)
 assert(!Bags.transfer(token('ring34'),id,'ring2'))
 assert.equal(maxMana(id),20);assert.equal(gearStats(id).regen,1)
 assert(!Bags.transfer(token('ring34'),'shared'));assert.equal(maxMana(id),16)
 p.school.xp=2100;const top=arcana(id).power;p.school.xp=3200;assert.equal(arcana(id).power,top)
 assert(!meditate(id));assert(!Bags.transfer(token('focus34'),id,'neck'));p.mana=0;assert(meditate(id));assert.equal(p.mana,4)
 p.school.xp=450;assert(talent(id)&&talent(id)&&!talent(id));assert.equal(p.school.xp,50)
 p.spells.fire.boost=0
 for(const [xp,chance] of [[0,90],[100,90],[300,90],[600,70],[1000,55]]){p.spells.fire.xp=xp;assert.equal(arcana(id).chance,chance)}
 startBattle('cauldron_hall')
 const a=allies()[2],t=foes()[0];act(a);p.mana=0;p.school.xp=1200
 assert(drink(id,token('mana_small')))
 assert(!drink(id,token('mana_medium')));assert.equal(a.pending,6);assert.equal(p.mana,0)
 const snapshot=clone(S);assert(validSave({version:3,state:snapshot}))
 endTurn();assert.equal(p.mana,6);assert(!a.pending)
 Object.assign(t,{x:1,y:2});p.mana=0;Loadout.set(id,5,'fire');act(a);prepareCommand('fire')
 const save=clone(S);act(t);assert.equal(p.exhaustion,1);assert.equal(p.stamina,8)
 const result=JSON.stringify([p,t.hp,S.battle.seed]);Store.restore({version:3,state:save});act(foes()[0]);assert.equal(JSON.stringify([growth(id),foes()[0].hp,S.battle.seed]),result)
 const u=unit();assert(u.ap===1);act('guard');assert(!u.ap);assert(!spendAP(u,1))
 fresh();startBattle('cauldron_hall')
 const x=unit(),enemy=foes()[0];Object.assign(enemy,{x:3,y:4})
 const hp=x.hp;act({x:1,y:4});assert(!enemy.reaction&&x.hp<hp&&x.ap===1)
 addStatus(x,'stun',1,1,'test');refreshUnit(x);assert.equal(x.ap,1)
 assert(!legal(x,'guard'));assert(legal(x,'heavy',enemy))
 assert(!((S.battle.units.some(o=>o.ap<0))))
 console.log('AP, reactions, ranks, magic, potions and deterministic save OK')
}
