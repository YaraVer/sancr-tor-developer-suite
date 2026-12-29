// A cell holds references into the existing UID ledger. No duplicated quantities.
const Grid34={
 mayStack(o){return !o.slot&&!o.enchant&&Bags.item(o.id).stackable===true},
 same(a,b){return a.id===b.id&&this.mayStack(a)&&this.mayStack(b)},
 layout(owner,items=S.pack.items){
  const loose=items.filter(o=>o.owner===owner&&!o.slot),cells=new Map(),index=new Map()
  function place(o,n){
   if(!cells.has(n))cells.set(n,[])
   cells.get(n).push(o);index.set(o.uid,n)
  }
  const stacks=new Map()
  for(const o of loose)if(o.cell!=null){
   if(cells.has(o.cell)&&!this.same(o,cells.get(o.cell)[0]))return null
   place(o,o.cell)
   if(this.mayStack(o)&&!stacks.has(o.id))stacks.set(o.id,o.cell)
  }
  let gap=0
  for(const o of loose)if(o.cell==null){
   while(cells.has(gap))gap++
   const n=stacks.get(o.id)??gap
   place(o,n)
   if(this.mayStack(o))stacks.set(o.id,n)
  }
  return {cells,index}
 },
 valid(items){
  for(const o of items)if(o.cell!==undefined&&(o.slot||!Number.isInteger(o.cell)||o.cell<0||o.cell>4095))return false
  return [...new Set(items.map(o=>o.owner))].every(k=>this.layout(k,items))
 },
 move(uid,to,one=false,from){
  const o=Bags.find(uid)
  if(S.phase!=='world'||S.talk||!o||o.slot||!['shared',...Bags.roster(),...(Bags.chest()?['chest']:[])].includes(o.owner))return 'Сумка недоступна.'
  const {cells,index}=this.layout(o.owner),n=index.get(uid)
  if(from!=null&&from!==n)return 'Вещь перемещена.'
  if(!Number.isInteger(to)||to<0||to>4095)return 'За пределами сумки.'
  if(n===to)return ''
  const group=cells.get(n),other=cells.get(to)||[],swap=other.length&&!this.same(o,other[0])
  if(swap&&one&&group.length>1)return 'Для разделения нужна свободная ячейка.'
  for(const [cell,rows] of cells)for(const row of rows)row.cell=cell
  if(swap)for(const row of other)row.cell=n
  for(const row of one?[o]:group)row.cell=to
  return ''
 },
 arrange(uid,split){
  const o=Bags.find(uid)
  if(!o||!this.mayStack(o))return 'Эту вещь нельзя складывать.'
  const {cells,index}=this.layout(o.owner),n=index.get(uid)
  if(split){
   if(cells.get(n).length<2)return 'Одна вещь.'
   let to=0;while(cells.has(to))to++
   return this.move(uid,to,true)
  }
  const to=[...cells.keys()].find(i=>i!==n&&this.same(o,cells.get(i)[0]))
  return to==null?'Нет второй стопки.':this.move(uid,to)
 }
}
