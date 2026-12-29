{
 fresh();enter('charles_room');const id=S.activeCharacter
 const fixture=JSON.parse(fixtureText)
 D.items.items.push(...fixture)
 for(const it of fixture){S.inventory[it.id]=0;give(it.id)}
 const [w,s,r]=S.pack.items.slice(-3)
 assert(!Bags.transfer(s.uid,id,'left'));assert(Bags.transfer(w.uid,id,'right'))
 assert(!Bags.transfer(s.uid,'shared'));assert(!Bags.transfer(w.uid,id,'right'))
 assert(Bags.locked(id,'left'));assert(Bags.transfer(s.uid,id,'left'))
 assert(!Bags.transfer(r.uid,id,'ring2'));assert(Bags.valid(S))
 const invalid=clone(S);Object.assign(invalid.pack.items.at(-2),{owner:id,slot:'left'})
 assert(!Bags.valid(invalid));assert(!Bags.transfer(w.uid,id));assert(!Bags.locked(id,'left'))
 assert(!Bags.transfer(s.uid,id,'left'));assert(Bags.valid(S))
 D.items.items.splice(-3);fresh()
 console.log('Equipment rules OK')
}
{
 const rows=Object.keys(D.interface.slots).map(k=>({id:'gear_'+k,slots:[k],category:'#armor',type:'armor',name:k}))
 D.items.items.push(...rows)
 fresh();enter('charles_room');redraw()
 const hero=S.activeCharacter
 assert(!Bags.transfer(Bags.worn(hero).find(o=>o.slot==='armor').uid,hero))
 for(const it of rows){
  give(it.id)
  const o=S.pack.items.at(-1),slot=it.slots[0]
  assert(Bags.transfer(o.uid,hero,slot==='neck'?'head':'neck'))
  assert(!Bags.transfer(o.uid,hero,slot))
 }
 assert.equal(Bags.worn(hero).length,10)
 assert(Store.write(3));const ids=Bags.worn(hero).map(o=>o.uid)
 fresh();Store.restore(Store.read(3))
 assert.deepEqual(Bags.worn(hero).map(o=>o.uid),ids)
 for(const uid of ids)assert(!Bags.transfer(uid,hero))
 assert(!Bags.worn(hero).length&&Bags.valid(S))
 D.items.items.splice(-rows.length);fresh()
 console.log('All ten mounts round trip OK')
}
