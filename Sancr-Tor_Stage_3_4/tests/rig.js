{
 let poses=0,mounts=0,paths=0
 const ids=Object.keys(rules.heroes)
 assert.equal(ids.length,6)
 const cuts=new Set()
 for(const hero of ids){
  fresh();enter('charles_room');S.party=[hero];S.activeCharacter=hero
  assert(issueKit());assert(!issueKit())
  // Use the actual accessory ledger and UIDs even when the costume uses a separate atlas.
  const item=k=>S.pack.items.find(o=>o.id===k)
  function add(k,slot){assert.equal(Bags.transfer(item(k).uid,hero,slot),'',hero+' '+k)}
  add('collarFit','neck');add('ring34','ring1');add('bandFit','ring2')
  assert(costume(hero).baked);assert(paperDoll(hero).includes('neck chain'))
  assert(!Bags.transfer(item('suit_'+hero).uid,hero))
  for(const [k,s] of Object.entries({mail34:'armor',waistFit:'belt',helmetFit:'head',bootsFit:'feet',capeFit:'cloak'}))add(k,s)
  if(hero==='tan')add('stout34','right')
  if(['charles','katarina','celestina'].includes(hero)){add('blade34','right');add('shield34','left')}
  assert(Store.write(2));const copy=clone(S.pack)
  Store.restore(Store.read(2));assert.deepEqual(S.pack,copy);assert(Bags.valid(S))
  const model=costume(hero)
  for(let d=0;d<4;d++){
   for(let f=0;f<=4;f++){
    const p=rigPose(model,d,f)
    if(!d&&!f)cuts.add(JSON.stringify([p.p.chest,p.p.right,p.p.neck,p.span,p.p.shoes]))
    assert.equal(p.p.shoulders.length,2)
    assert(p.p.shoes.every(([x,y])=>x>0&&x<80&&y>=90&&y<=106))
    assert(p.p.elbows.length===2&&p.p.knees.length===2)
    for(const k of ['right','left','ring1','ring2','chest','neck','head','belt'])assert(p.p[k].every(Number.isFinite))
    const html=wearableLayers(model,d,f,'walk')
    assert(!/undefined|NaN/.test(html))
    for(const slot of ['armor','neck','ring1','ring2','feet','belt','cloak','head'])assert(html.includes('gear34 '+slot))
    poses++
   }
   for(const pose of ['idle','guard','attack']){
    for(const k of Object.keys(D.grips)){
     const test={...model,slots:{...model.slots}}
     delete test.slots.left;delete test.slots.right
     test.slots[k==='shield'?'left':'right']={visual:k,hands:k==='greatsword'?2:1}
     const html=wearableLayers(test,d,0,pose)
     assert(html.includes(img('characters/fittings/'+k+'.png')))
     const body=rigPose(test,d,0,pose)
     if(body.two)assert(Math.abs(Math.hypot(body.p.right[0]-body.p.left[0],body.p.right[1]-body.p.left[1])-body.grip.second*body.reach)<.01)
     paths++
    }
   }
  }
  for(const o of Bags.worn(hero)){
   const slot=o.slot
   assert.equal(Bags.transfer(o.uid,hero),'')
   assert(!Bags.worn(hero).includes(o))
   assert.equal(Bags.transfer(o.uid,hero,slot),'')
   mounts++
  }
  assert(Bags.valid(S))
 }
 assert.equal(cuts.size,6)
 fresh();enter('charles_room');redraw();issueKit()
 delete S.receipts.fit34
 for(const v of D.items.items.filter(i=>i.fitting))Bags.change(v.id,-1)
 const prev=S.inventory.mail34
 assert(issueKit()&&!issueKit());assert.equal(S.inventory.mail34,prev)
 assert.equal(S.inventory.collarFit,1)
 rotateRow('celestina',2);Store.write(1);Store.restore(Store.read(1))
 assert.deepEqual(rowsOf('celestina'),[2,0,1])
 assert.equal(schoolTitle('celestina',2),'Связь с Богом');assert.equal(priest('celestina').name,'Мелиокс')
 console.log('Rig OK',poses,'body frames,',mounts,'mount cycles,',paths,'weapon renderer cases')
}
