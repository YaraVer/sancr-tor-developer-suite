{
 fresh();enter('charles_room');assert(issueKit())
 S.flags.campaignStarted=true;enter('E4');redraw()
 const uid=id=>S.pack.items.find(o=>o.id===id).uid,m='pyrokar'
 growth(m).mana=0
 handler('fast:'+uid('mana_medium')+'/'+m)
 assert.equal(growth(m).mana,8);assert.equal(S.inventory.mana_medium,0)
 const base=arcana(m).chance
 assert(!Bags.transfer(uid('ring34'),m,'ring1'))
 assert.equal(arcana(m).chance,95)
 assert(!Bags.transfer(uid('ring34'),'shared'));assert.equal(arcana(m).chance,base)
 assert.equal(gearStats(m).regen,0)
 const draining={id:'fixture_drain',initial:0,name:'Пример',slots:['ring2'],drain:2}
 D.items.items.push(draining);S.inventory[draining.id]=0;give(draining.id)
 assert(!Bags.transfer(uid(draining.id),m,'ring2'))
 startBattle('cauldron_hall')
 const mage=allies().find(a=>a.id===m),foe=foes()[0],before=mage.hp
 refreshUnit(mage);assert.equal(mage.hp,before-2)
 act(mage);Loadout.set(m,5,'fire');prepareCommand('fire')
 Loadout.set(m,5,null);assert(!S.battle.action)
 const old=clone(S.battle.retry)
 for(const a of allies())wound(a,a.hp)
 assert(finishCheck()&&S.phase==='defeat');startBattle('cauldron_hall')
 assert.deepEqual(S.receipts,old.receipts);assert.equal(growth(m).hp,before)
 assert.deepEqual(S.inventory,old.inventory)
 fresh();enter('charles_room');S.flags.campaignStarted=true;enter('E4');redraw()
 give(draining.id);assert(!Bags.transfer(uid(draining.id),m,'ring2'))
 assert(!Bags.transfer(uid(draining.id),'shared'))
 startBattle('cauldron_hall');const v=allies().find(a=>a.id===m)
 refreshUnit(v);assert.equal(v.hp,before);D.items.items.pop()
 const target=foes()[0],a=unit();Object.assign(target,{x:a.x+1,y:a.y})
 assert(!legal(a,'attack',target));assert(legal(a,'fiction',target))
 assert(Loadout.set(a.id,10,'shelter'));assert(prepareCommand('shelter'))
 assert(combatPreview(a,target).why&&!combatPreview(a,v).why)
 assert(!performTurn(a,'shelter'));assert.equal(a.ap,2)
 const bad=clone(S);bad.battle.units[0].ap=3;assert(!validSave({version:3,state:bad}))
 const xp=growth(m).xp
 for(let i=0;i<2;i++)claim('example',()=>award(v,50))
 assert.equal(growth(m).xp,xp+50)
 console.log('Retry, adverse gear, hero potion, preview, AP validation and one-time XP OK')
}
