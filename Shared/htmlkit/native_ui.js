'use strict'
const stockState51=()=>P.stock51||state.data.stock51||{schemaVersion:1,objects:[],variants:[]}
const stockChange51=fn=>locked()?diagnose():change(p=>fn(p.stock51??=clone(stockState51())))
let brush51,stroke51
function picture51(path){
 const k=path?.replace(/^assets\//,'')
 return k&&(state.assets[k]||P.images?.[k])?`<img src="${h(src(k))}" style="width:39px;height:36px;image-rendering:pixelated;object-fit:contain;vertical-align:middle;pointer-events:none">`:''
}
function stockTools51(){
 return Stock51.instance({data:stockState51,base:()=>items().filter(i=>i.id!=='gold'),dialog:popup,close:()=>$('modal').close(),change:stockChange51,
  at:()=>{let [x,y]=inMap(...lastCell)?lastCell:room().spawn;return {x,y,area:mid}},
  brush:(t,n,noImage)=>{brush51={t,n,noImage};$('modal').close();changeMode('loot51');say(t.name+' × '+n+' · проведите по клеткам. Esc — завершить.')},
  icon:picture51,grid:false,reopen:openStock51,editBase:id=>itemForm(id,true),
  suggest:(b,name)=>{
   const words=(b.id+' '+b.name+' '+name+' '+(b.image||'').split('/').pop()).toLowerCase().split(/[^a-zа-яё0-9]+/).filter(t=>t.length>=3&&!['png','webp'].includes(t))
   return [...new Set([b.image,...Object.keys({...state.assets,...P.images}).filter(k=>k.endsWith('.png')).map(k=>'assets/'+k)])].filter(Boolean).map(k=>[k,words.filter(w=>k.toLowerCase().includes(w)).length+(b.image===k?1:0)]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]).slice(0,6).map(a=>a[0])
  }})
}
function openStock51(){
 if(locked())return diagnose()
 const ops=[['Создать предмет',()=>itemForm(null,true)],['Убрать несколько…',remove51]],local=R.local51||{}
 const rows=(local.rows||[]).filter(a=>a.area===mid&&!stockState51().variants.some(v=>v.id===a.id))
 for(const v of rows)ops.push(['Импорт · '+v.id,()=>{if(confirm(str(v))){stockChange51(s=>s.variants.push(v));openStock51()}}])
 popup('Предметы · '+room().title,'<div id="library51"></div><p>'+h((local.issues||[]).join(' · '))+'</p>',ops)
 stockTools51().library($('library51'))
}
function row51(){
 return stockState51().objects.filter(o=>o.area===mid)
}
function stockArt51(){
 const library=stockTools51().pack()
 return row51().map(o=>{
  const image=o.noImage?'':picture51(o.kind==='container'?'assets/props/room/room_chest.png':library.find(v=>v.id===o.rows[0].item)?.image)
  const hidden=hiddenRows.has('stock/'+o.id)
  return hidden?'':`<button data-stock="${h(o.id)}" style="position:absolute;${at(o.x,o.y,o.z,550)};transform:translate(-50%,-90%);padding:1px;pointer-events:auto;background:#24372c70" title="${h(o.title)}">${image||h(o.title)}</button>`
 }).join('')
}
function stockList51(){
 const rows=row51()
 return rows.length?'<details open><summary>Предметы · '+rows.length+'</summary>'+rows.map(o=>`<nav><button data-toggle51="${h(o.id)}">${hiddenRows.has('stock/'+o.id)?'○':'◉'}</button><button data-edit51="${h(o.id)}">${h(Stock51.label(o))}</button></nav>`).join('')+'</details>':''
}
function paint51(x,y){
 let {t,n,noImage}=brush51
 const step=Math.max(1,Math.min(12,Math.floor(+$('step51').value||1)))
 if((x-stroke51.origin[0])%step||(y-stroke51.origin[1])%step)return
 if(!stockTools51().pack().some(v=>v.id===t.id)){stroke51=null;changeMode('select');return}
 for(let i=0;i<brush;i++)for(let j=0;j<brush;j++){
  const a=x+i-Math.floor(brush/2),b=y+j-Math.floor(brush/2)
  if(inMap(a,b))stroke51.set(a+','+b,Stock51.make(t,{x:a,y:b,area:mid},n,noImage))
 }
 say(t.name+' × '+n+' · '+stroke51.size+' клеток')
}
function bindStock51(){
 const o=sel(),existing=row51().find(t=>t.bind===o.id)
 if(existing)return stockTools51().edit(existing.id)
 const rows=meta().containers?.[o.id]||[],t=items().find(i=>i.id===rows[0]?.itemId)||items().find(i=>i.id!=='gold')
 const obj=Stock51.make(t,{x:o.x,y:o.y,area:mid},1,true,true)
 obj.title=pinLabel(o);obj.bind=o.id
 if(rows.length)obj.rows=rows.map(v=>({id:'s_'+crypto.randomUUID(),item:v.itemId,qty:v.qty}))
 stockTools51().form(obj)
}

function newContainer51(){
 if(locked())return diagnose()
 const c=stockTools51(),t=c.pack()[0],[x,y]=inMap(...lastCell)?lastCell:room().spawn
 if(t)c.form(Stock51.make(t,{x,y,area:mid},1,false,true))
 else openStock51()
}
function remove51(){
 const a=row51()
 popup('Убрать размещения',a.map(o=>`<p><label><input type="checkbox" value="${h(o.id)}"> ${h(Stock51.label(o))}</label></p>`).join('')||'На карте нет размещений.',[['Убрать выбранные',()=>{
  let ids=new Set([...$('content').querySelectorAll('input:checked')].map(t=>t.value))
  if(ids.size&&confirm('Убрать с карты · '+ids.size+'?')){stockChange51(s=>s.objects=s.objects.filter(v=>!ids.has(v.id)));$('modal').close()}
 }]])
}
function ghost51(x,y){
 let el=$('ghost51')
 if(!el){el=document.createElement('span');el.id='ghost51';$('plane').append(el)}
 if(!inMap(x,y)){el.replaceChildren();return}
 const {noImage,t}=brush51,art=noImage?'':picture51(t.image)
 const pts=[]
 for(let i=0;i<brush;i++)for(let j=0;j<brush;j++){
  const a=x+i-Math.floor(brush/2),b=y+j-Math.floor(brush/2)
  if(inMap(a,b))pts.push(`<span style="position:absolute;pointer-events:none;opacity:.72;background:#102e36b5;outline:1px solid #87d1c9;transform:translate(-50%,-90%);${at(a,b,0,5000)}">${art||h(t.name)}</span>`)
 }
 el.innerHTML=pts.join('')
}
