{
 let tested=0
 const cuts=new Set()
 for(const id of Object.keys(rules.heroes)){
  fresh();enter('charles_room');S.party=[id];S.activeCharacter=id;issueKit()
  for(const k of ['capeFit','bootsFit','waistFit','helmetFit','collarFit','ring34','bandFit']){
   const slot=k==='bandFit'?'ring2':Bags.slot(k)
   assert.equal(Bags.transfer(S.pack.items.find(o=>o.id===k).uid,id,slot),'')
  }
  const c=costume(id),style=D.tailoring[id];assert(c.named&&!c.baked)
  cuts.add(style.metal+'/'+style.cloth)
  for(let d=0;d<4;d++)for(let f=0;f<5;f++){
   const html=wearableLayers(c,d,f,f?'walk':'idle')
   assert(html.includes('cloak '+style.cloth)&&html.includes('armor '+style.metal))
   if(d<2)assert(html.includes('cuirass '+style.cloth))
   if(id==='celestina')assert(html.includes('mask:url'))
   assert(!/undefined|NaN/.test(html))
   tested++
  }
 }
 assert.equal(cuts.size,6)
 console.log('Named outfits and individual cuts OK',tested)
}
