{
for(const m of Object.values(D.maps)){
 const occupied=new Set()
 for(const o of m.objects.filter(o=>o.solid)){
  for(const [x,y] of o.cells||[[o.x,o.y]]){
   const cell=[x,y].join()
   assert(!occupied.has(cell),m.id+cell);assert(Iso.inside(m,x,y))
   occupied.add(cell)
  }
  if(['#14','wardrobe','bookshelf'].includes(o.asset))assert(o.x===0||o.y===0)
 }
 for(const s of ['l','r']){
  let edge=-24
  for(const w of m.walls.filter(w=>w.side===s).sort((a,b)=>a.n-b.n)){
   assert(w.n*48-w.width/2>=edge,m.id+w.asset)
   edge=w.n*48+w.width/2
   assert(edge<=48*((s==='l'?m.h:m.w)-.5))
  }
 }
}
for(const key of ['charles','celestina','katarina','tan','bronn','pyrokar','patrol_guard','pale_guard'])assert(img(art(key+'_shutdown')))
fresh();enter('charles_room');redraw(true)
assert(ground.innerHTML.includes(img(art('charles_lying'))));assert(ground.innerHTML.includes('quilt'))
S.flags.charlesRecovered=true;redraw();assert(!ground.innerHTML.includes('quilt'))
S.flags.prologue2Complete=true;enter('celestina_room');redraw()
assert(ground.innerHTML.includes(img(art('celestina_lying'))))
assert.equal(D.maps.hall_1f.objects.filter(o=>o.asset==='inn_chair'&&o.solid).length,48)
console.log('Scenery OK')
}
