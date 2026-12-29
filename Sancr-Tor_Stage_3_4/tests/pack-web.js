(()=>{
 const $=q=>document.querySelector(q),click=k=>{const b=$('[data-a="'+k+'"]');if(!b||b.disabled)throw Error(k);b.click()}
 const check=(x,n)=>{if(!x)throw Error(n)}
 const drag=(a,b)=>{
  const dt=new DataTransfer()
  for(const [type,el] of [['dragstart',a],['dragover',b],['drop',b]])el.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:dt}))
 }
 window.bagStep=(window.bagStep||0)+1
 try{
  switch(bagStep){
   case 1:
    fresh();enter('charles_room');redraw(true);issueKit();give('bread',4);inventory('celestina')
    click('item:'+S.pack.items.find(x=>x.id==='bread').uid)
    click('split:'+S.inventorySelection)
    drag($('.rpg-grid .active'),$('[data-cell="31"]'))
    check($('[data-cell="31"]').dataset.item==='bread','move '+JSON.stringify([S.inventorySelection,S.pack.items.filter(o=>o.id==='bread'),document.querySelector('#toast').textContent,document.querySelector('[data-cell="31"]').dataset.item]))
    return 'moved'
   case 3:{const cells=document.querySelectorAll(".rpg-grid .rpg-cell"),a=cells[0].getBoundingClientRect(),b=cells[8].getBoundingClientRect();check(Math.abs(a.width-a.height)<1&&a.bottom<=b.top,"squares "+JSON.stringify(a));}return 'snap-bag.png'
   case 4:
    click('merge:'+S.inventorySelection)
    check($('.rpg-grid .active b').textContent==5,'merge')
    for(let i=0;i<65;i++)give('ring34')
    Desk.draw()
    const g=$('.rpg-grid'),rect=$('.rpg-coins').getBoundingClientRect()
    g.scrollTop=450
    check(g.scrollTop>0&&$('.rpg-coins').getBoundingClientRect().top===rect.top,'scroll')
    check($('.rpg-scroll').scrollHeight<=$('.rpg-scroll').clientHeight+1,'outer')
    click('rotateDoll:1');check(+$('.doll34 .actor').dataset.dir===1,'turn')
    check($('.rpg-grid').scrollTop>0,'retention');return 'resize 390 844'
   case 6:return 'snap-mobilepack.png'
   case 7:
    check($('.rpg-grid').clientHeight>80&&$('.rpg-scroll').scrollWidth<=$('.rpg-scroll').clientWidth+1,'mobile')
    click('pane:gear');check($('.rpg-figure').offsetHeight>180,'gear tab')
    return 'DONE backpack'
  }
  return 'waiting'
 }catch(e){return 'FAIL '+bagStep+' '+e+' '+e.stack}
})()
