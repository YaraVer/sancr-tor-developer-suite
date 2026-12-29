// Anchors are fractions of the available travel, independent of resolution.
const Desk={
 open:new Set(),drag:null,
 reset(){
  this.open.clear();this.drag=null;focusSlot=-1;disciplineRow=0;choosingPath=false;clearTransfer()
  pocket='shared';dollDir=0;packPane='items';profileId=bagHero=''
 },
 show(key){
  this.open.add(key);panel=key;this.draw()
 },
 toggle(key){
  if(this.open.has(key))return this.hide(key)
  const id=bagHero||profileId||S.battle?.selected||S.activeCharacter
  if(key==='bag')inventory(id)
  else biography(id)
 },
 hide(key){
  this.open.delete(key)
  if(key==='profile'){focusSlot=-1}
  if(!this.open.size)return closePanel()
  panel=[...this.open][0];this.draw()
 },
 pair(){return this.open.size===2&&S.rpg.docked},
 draw(){
  const both=this.open.size===2,pair=this.pair()
  const old={}
  for(const win of document.querySelectorAll('[data-window]')){
   old[win.dataset.window]=[win.querySelector('.rpg-scroll').scrollTop,[...win.querySelectorAll('details')].map(d=>d.open),win.querySelector('.rpg-grid')?.scrollTop,win.querySelector('.rpg-grid')?.dataset.scope]
  }
  const out=['profile','bag'].filter(k=>this.open.has(k)).map(kind=>{
   const profile=kind==='profile'
   return RPGUIBridge.render('window',{kind,title:profile?'Персонаж':'Инвентарь',key:profile?'B':'I',
    dock:both?btn('dock',pair?'Разделить':'Соединить'):'',
    body:profile?profileBody(profileId):bagBody()})
  }).join('')
  $('modal').innerHTML=`<div class="rpg-layer">${pair?'<div class="rpg-pair">'+out+'</div>':out}<div class="rpg-snap">Отпустите, чтобы соединить окна</div></div>`
  for(const win of document.querySelectorAll('[data-window]')){
   const k=win.dataset.window,t=old[k]
   win.style.zIndex=k===panel?2:1
   if(t){
    win.querySelectorAll('details').forEach((d,i)=>d.open=!!t[1][i])
    win.querySelector('.rpg-scroll').scrollTop=t[0]
    const grid=win.querySelector('.rpg-grid')
    if(grid&&grid.dataset.scope===t[3])grid.scrollTop=t[2]
   }
  }
  this.layout()
 },
 bounds(el){return [Math.max(0,innerWidth-el.offsetWidth),Math.max(0,innerHeight-el.offsetHeight)]},
 place(el,x,y){
  const [w,h]=this.bounds(el)
  el.style.left=Math.max(0,Math.min(w,x))+'px'
  el.style.top=Math.max(0,Math.min(h,y))+'px'
  el.style.setProperty('--desk-x',el.style.left);el.style.setProperty('--desk-y',el.style.top)
 },
 layout(){
  if(!this.open.size)return
  const pair=this.pair(),both=this.open.size===2
  for(const el of document.querySelectorAll(pair?'.rpg-pair':'[data-window]')){
   const k=pair?'pair':el.dataset.window,[w,h]=this.bounds(el)
   const pos=S.rpg.positions[k]
   const left=k==='profile',narrow=innerWidth<1300
   const gap=Math.max(8,(innerWidth-1298)/2)
   let x=w/2,y=h/2
   if(both&&!pair){x=left?gap:w-gap;if(narrow)y=left?8:h-8}
   if(pos){x=w*pos[0];y=h*pos[1]}
   this.place(el,x,y)
  }
 },
 dock(){
  S.rpg.docked=!S.rpg.docked;this.draw();Store.write()
 },
 begin(e){
  const win=e.target.closest('[data-window]')
  if(!win||e.button!==0)return false
  panel=win.dataset.window
  for(const w of document.querySelectorAll('[data-window]'))w.style.zIndex=w===win?2:1
  if(!e.target.closest('.rpg-handle')||e.target.closest('button'))return false
  const el=this.pair()?win.parentElement:win,r=el.getBoundingClientRect()
  this.drag={el,x:e.clientX,y:e.clientY,a:r.left,b:r.top,key:this.pair()?'pair':panel,pid:e.pointerId}
  e.preventDefault();return true
 },
 move(e){
  const d=this.drag
  if(!d||d.pid!==e.pointerId)return false
  const dx=e.clientX-d.x,dy=e.clientY-d.y
  if(!moved&&Math.abs(dx)+Math.abs(dy)<4)return true
  moved=true;this.place(d.el,d.a+dx,d.b+dy)
  if(this.open.size===2&&!this.pair()){
   const other=document.querySelector('[data-window]:not([data-window="'+d.key+'"])')
   const r=other.getBoundingClientRect(),t=d.el.getBoundingClientRect()
   const near=Math.min(Math.abs(t.right-r.left),Math.abs(t.left-r.right))<32&&Math.min(t.bottom,r.bottom)>Math.max(t.top,r.top)+25
   d.snap=near||e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
   other.classList.toggle('rpg-target',d.snap)
   document.querySelector('.rpg-snap').classList.toggle('show',d.snap)
  }
  return true
 },
 finish(e){
  const d=this.drag
  if(!d||e.pointerId!=null&&e.pointerId!==d.pid)return
  this.drag=null
  if(!moved)return
  if(e.type==='pointerup'){
   const [w,h]=this.bounds(d.el),r=d.el.getBoundingClientRect()
   S.rpg.positions[d.key]=[w?Math.min(1,Math.max(0,r.left/w)):.5,h?Math.min(1,Math.max(0,r.top/h)):.5]
   if(d.snap)return this.dock()
   Store.write()
  }else this.draw()
 }
}
