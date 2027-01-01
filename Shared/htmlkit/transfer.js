// Placement contract v1. Persistent counters are keyed by identity, not display order.
const Transfer51=(()=>{
 function left(book,o){
  const tx=book?.[o.id]||{},spent=tx.taken||{}
  return [...o.rows,...(o.gold?[{id:'$gold',qty:o.gold,item:'$gold'}]:[])].map(r=>({...r,qty:Math.max(0,r.qty-(spent[r.id]||0))})).filter(r=>r.qty)
 }
 function take(book,o,id,n,credit){
  const row=left(book,o).find(r=>r.id===id)
  if(!row||!Number.isInteger(n)||n<1||n>row.qty)return false
  const tx=book[o.id]??={taken:{}}
  if(!credit(row.item,n))return false
  tx.taken[id]=(tx.taken[id]||0)+n;return true
 }
 function open(book,o){
  if(!o.once&&!left(book,o).length)delete book[o.id]
  return left(book,o)
 }
 return {left,take,open}
})()
