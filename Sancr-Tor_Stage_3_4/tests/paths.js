{
 fresh();enter('charles_room');redraw()
 const id='celestina',k='katarina',mage='pyrokar'
 assert.deepEqual(Loadout.get(id),Array(15).fill(null))
 assert(!Paths34.choose(id,'fire'))
 assert(Paths34.choose(id,'tactics'))
 assert(Loadout.set(id,2,'heavy'))
 assert(Paths34.choose(id,'shield'));assert(!Loadout.get(id)[2])
 assert(!Loadout.set(id,2,'heavy'));assert(Loadout.set(id,3,'guard'))
 assert(Paths34.choose(id,'tactics'));assert.equal(Loadout.get(id)[2],'heavy')
 assert(Store.write(1));fresh();Store.restore(Store.read(1))
 assert(Paths34.choose(id,'shield'));assert.equal(Loadout.get(id)[3],'guard')
 assert(!Loadout.get(id)[2]);const bad=clone(S);bad.rpg.actions[id][2]='heavy'
 assert(!validSave({version:3,state:bad}))
 const retired=clone(S);delete retired.rpg.paths;delete retired.rpg.banks
 retired.rpg.actions[id]=['strike','guard','lesson',null]
 assert(validSave({version:3,state:retired}));Store.restore({version:3,state:retired})
 assert.equal(Loadout.get(id)[1],'guard');assert(!Loadout.get(id)[0]&&!Loadout.get(id)[5])
 assert(!Paths34.matches(k,'fire','fire'));assert(Paths34.matches(k,'aid','valor'))
 assert(!Paths34.matches(k,'aid','mend'))
 assert(!Paths34.matches(id,'protection','valor'))
 fresh();startBattle('cauldron_hall')
 const p=growth(mage);Loadout.set(mage,6,'fire');act(allies()[2])
 Object.assign(foes()[0],{x:1,y:2})
 assert(prepareCommand('fire'));act(foes()[0])
 assert.equal(Paths34.skill(mage,'fire').pct,20);assert.equal(Paths34.progress(mage,'fire').pct,5)
 assert(Store.write(2));fresh();Store.restore(Store.read(2))
 assert.equal(Paths34.skill(mage,'fire').pct,20);assert.equal(Paths34.progress(mage,'fire').pct,5)
 for(const [name,a] of Object.entries(D.abilities)){
  assert(a.id===name&&a.effect&&a.description&&a.requirements&&A[a.icon]&&Number.isInteger(a.ap))
  assert(Object.values(D.disciplines).some(d=>d.actions.includes(name)))
 }
 console.log('Independent discipline banks, legacy demo removal, school and spell experience OK')
}
