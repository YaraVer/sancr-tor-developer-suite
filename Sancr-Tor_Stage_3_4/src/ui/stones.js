let selectedStone=null
function board(index=null){
 const g=S.stones??=Stones.start()
 if(index!==null&&!g.result){
  const legal=Stones.options(g),m=legal.find(a=>a.i===selectedStone&&a.to===index)
  if(m){
   Stones.apply(g,m);Stones.respond(g);selectedStone=g.chain
  }else if(g.chain!==null)notice('Продолжите серию той же шашкой.')
  else if(index===selectedStone)selectedStone=null
  else if(legal.some(a=>a.i===index)){
   selectedStone=index
  }else notice('Выберите светлую шашку или подсвеченное поле.')
 }else selectedStone=g.chain
 const opts=Stones.options(g)
 const text=g.result||(g.chain!==null?'Продолжите взятие':opts[0]?.victim!=null?'Можно взять или сделать обычный ход':'Ваш ход · светлые')
 const cells=g.cells.map((v,i)=>{
  const move=opts.some(a=>a.i===selectedStone&&a.to===i)
  const can=opts.some(a=>a.i===i)
  return `<button data-a="stone:${i}" aria-label="${'abcdefgh'[i%8]}${8-(i>>3)}" class="${(i%8+(i>>3))%2?'dark':''} ${selectedStone===i?'marked':move?'landing':can?'legal':''}">${v?'<i class="'+(v>0?'ivory':'coal')+(g.captured.includes(i)?' taken':'')+'">'+(Math.abs(v)===2?'♛':'')+'</i>':''}</button>`
 }).join('')
 popup('Камешки · Катарина','<center>'+text+'<div class="board">'+cells+'</div><small>Выберите светлую шашку и клетку хода. Повторное нажатие снимает выбор до первого взятия. Серию нужно закончить.</small></center>',(g.result?btn('rematch','Ещё партия'):'')+btn('close','Отложить'),'stones')
 Store.write()
}
bus.addEventListener('stones',()=>board())
