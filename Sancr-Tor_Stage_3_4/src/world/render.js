const ground=$('field')
let camera={x:0,y:0,k:1},motion=0,focus=null
const at=(x,y,z=0)=>{let [u,v]=Iso.project(x,y,z);return 'left:'+u+'px;top:'+v+'px;z-index:'+Iso.depth(x,y,z)}
function frameCamera(reset=false){
 const m=currentMap(),dialog=!!S.talk,top=60,bottom=dialog?innerHeight*.41:105
 const height=Math.max(180,innerHeight-top-bottom),width=innerWidth-24
 const fit=Math.min(width/((m.w+m.h)*48+40),height/((m.w+m.h)*24+168),1.35)
 const k=Math.max(.56,fit)*S.zoom
 if(reset||!focus)focus=fit<.56?[...Iso.project(S.player.x,S.player.y)]:[(m.w-m.h)*24,(m.w+m.h-2)*12-74]
 camera={k,x:Math.round(innerWidth/2-focus[0]*k),y:Math.round(top+height/2-focus[1]*k)}
 ground.style.transform='translate('+camera.x+'px,'+camera.y+'px) scale('+k+')'
}
function tileAt(x,y){return Iso.inverse((x-camera.x)/camera.k,(y-camera.y)/camera.k).map(Math.round)}
const props=a=>a.includes('/')&&A[a]?a:a==='reagents34'?'props/dungeon/flasks_3_1.png':a.startsWith('#')?'atlas/'+a.slice(1)+'.png':(A['atlas/room/'+a+'.png']?'atlas/room/':'props/room/')+a+'.png'
// Optional authoring fields. Original v1 rooms need no conversion.
function locationMeta(m){const a=m.editorMeta;return a?.schema==='sancr.location'&&a.version===1?a:{}}
function materialStyle(k){
 return k&&/^[\w.\/-]+$/.test(k)&&A[k]?';background-image:url('+img(k)+');background-size:cover':''
}
function wallHTML(m,side){
 const sign=side==='l'?-1:1,span=(sign===1?m.w:m.h)*48
 return `<div class="wall ${side}" style="width:${span}px;height:${m.wallHeight||160}px;top:${-24-(m.wallHeight||160)}px${materialStyle(locationMeta(m).wallTextures?.[side])};transform:matrix(${sign},.5,0,1,0,0)"></div>`+m.walls.filter(w=>w.side===side).map(w=>{
 const [x,y]=w.x!=null?[w.x,w.y]:sign===1?[w.n,-.5]:[-.5,w.n]
 if(w.asset==='wall_sconce'){
  const side=w.side==='l'?-1:1,meta=D.fixtures.sconce
  const mount=side===1?meta.mountX:1-meta.mountX
  const spot=side===1?meta.flameX:1-meta.flameX
  return `<div data-wall="${m.walls.indexOf(w)}" class="decor bracket" data-plane="${w.side}" style="${at(x,y,w.z)};z-index:${Iso.depth(x,y,0)+w.depthOffset};width:${w.width}px;aspect-ratio:${meta.width}/${meta.height};--radius:${Math.round(w.width*meta.aura)}px;--delay:-${(w.n*1.09%1.6).toFixed(2)}s;transform:translate(${-100*(w.pivotX??mount)}%,${-100*(w.pivotY??meta.mountY)}%) rotate(${w.angle||0}deg);height:${w.height?w.height+"px":"auto"};--face:${side*(w.flip?-1:1)};--light-x:${spot*100}%;--light-y:${meta.flameY*100}%"><img alt="" src="${img(props(w.asset))}"><i class="ember" aria-hidden="true"></i></div>`
 }
 return `<div data-wall="${m.walls.indexOf(w)}" class="decor ${w.id?'door':''}" style="${at(x,y,w.z)};z-index:${5+(w.depthOffset||0)};transform-origin:${100*(w.pivotX??.5)}% ${100*(w.pivotY??1)}%;transform:translate(${-100*(w.pivotX??.5)}%,${-100*(w.pivotY??1)}%) rotate(${w.angle||0}deg) skewY(${sign*(w.asset==='shutter_window'?11:26.565)}deg) scaleX(${(sign===1&&w.asset==='shutter_window'?-1:1)*(w.flip?-1:1)})" ${w.id?'data-target="'+w.id+'" data-tip="'+esc(w.label)+'"':''}><img width="${w.width}" ${w.height?'height="'+w.height+'"':''} src="${img(props(w.asset))}"></div>`
 }).join('')
}
function wick(){return '<i class="wick" style="background-image:url('+img('vfx/candle-flame.png')+')"></i>'}
function token(o,hero=false){
 const character=o.asset?.startsWith('@'),id=character?o.asset.slice(1):o.id
 const rug=o.asset==='room_rug',tag=hero?'hero':o.id?'obj-'+o.id:''
 let body=character?actor(id,o.dir??1):`<img width="${o.width}" ${o.height?'height="'+o.height+'"':''} src="${img(props(o.asset))}">`
 const sleeper=o.id==='bed_charles'&&!S.flags.charlesRecovered?'charles':o.id==='rest'&&S.flags.prologue2Complete?'celestina':''
 if(character&&!hero){
  const sheet=D.characters[id]?.spriteKey
  const w=o.width||80,h=o.height||w*112/80
  body=`<span class="staticDimensions" style="position:relative;display:block;width:${w}px;height:${sheet?h*106/112:h}px"><span style="display:block;width:80px;height:112px;transform-origin:0 0;transform:scale(${w/80},${h/112})">${body}</span></span>`
 }
 if(sleeper&&o.asset==='bed'){
  const quilt=img('atlas/room/linen_'+sleeper+'.png')
  const base=`<div class="sleeper patient ${sleeper}"><img width="109" alt="" src="${img(art(sleeper+'_lying'))}"></div><div class="linen34 ${sleeper}" aria-hidden="true">
   <img class="hem34" alt="" width="175" src="${quilt}">
   <img class="quilt fitted ${sleeper}" alt="" width="175" src="${quilt}">
   <img class="turn34" alt="" width="175" src="${quilt}">
   </div><img class="fold ${sleeper}" alt="" width="175" src="${quilt}"><img class="bedpost" alt="" width="175" src="${img(props('bed'))}">`
  const [bw,bh]=SANCR_CONTRACT.dimensions[props('bed')],w=o.width||175,height=o.height||w*bh/bw
  body=`<span style="display:block;width:${w}px;height:${height}px"><span class="bedRig" style="position:relative;display:block;width:175px;height:${175*bh/bw}px;transform-origin:0 0;transform:scale(${w/175},${height/(175*bh/bw)})"><img width="175" src="${img(props('bed'))}">${base}</span></span>`
 }
 if(o.asset==='floor_candlestick')body+=wick()
 if(o.id==='table_potion'&&!S.flags.potionTaken)body+=`<img class="potion" width="25" src="${img('props/dungeon/flasks_1_1.png')}">`
 const locked=o.id==='road_exit'&&(!cargoReady()||S.flags.patrolPassed)
 let active=(!!D.transitions[S.mapId]?.[o.id]||!locationMeta(currentMap()).authored?.includes(o.id))&&!locked&&o.id&&!hero&&!(o.id==='table_potion'&&S.flags.potionTaken||o.id==='bed_charles'&&S.flags.charlesRecovered)
 return `<div ${['#6','#0','#7','#8','#10','#14','wardrobe','bookshelf'].includes(o.asset)?'data-screen="'+o.x+','+o.y+'"':''} ${tag?'id="'+tag+'"':''} data-object="${currentMap().objects.indexOf(o)}" class="piece ${locked?'locked':''} ${hero?'player':''} ${rug?'rug':''} ${active?'target':''} ${o.asset==='floor_candlestick'||o.asset==='#9'?'fire':''}" style="${at(o.x,o.y,o.z)};z-index:${Iso.depth(o.x,o.y,o.z)+(o.depthOffset||0)};--w:${o.width}px" ${active?'data-target="'+o.id+'" data-tip="'+esc(sleeper==='celestina'?'Селестина спит':o.label)+'"':''}><div class="body" style="${(o.angle||o.pivotX!=null||o.pivotY!=null)?'transform-origin:'+((o.pivotX??.5)*100)+'% '+((o.pivotY??1)*100)+'%;transform:translate('+((.5-(o.pivotX??.5))*100)+'%,'+((1-(o.pivotY??1))*100)+'%) rotate('+(o.angle||0)+'deg) scaleX('+(o.flip?-1:1)+')':o.flip?'transform:scaleX(-1)':''}">${body}</div>${active?'<span class="label">'+authorField('/maps/'+S.mapId+'/objects/'+currentMap().objects.indexOf(o)+'/label',esc(sleeper==='celestina'?'Селестина спит':o.label))+'</span>':''}</div>`
}
function drawMap(reset=false){
 const m=currentMap(),battle=S.battle
 let html=`<div class="surface" style="width:${m.w*64}px;height:${m.h*64}px">${m.carpet?'<div class="carpet"></div>':''}</div>`
 for(let x=0;x<m.w;x++)for(let y=0;y<m.h;y++){
 
 html+=`<i class="tile" data-xy="${x},${y}" style="${at(x,y)};z-index:1${materialStyle(locationMeta(m).floor?.[x+","+y])};"></i>`
 }
 if(!['winter','outside'].includes(m.style))html+=wallHTML(m,'l')+wallHTML(m,'r')
 for(const o of m.objects)if(o.asset&&visible(o)&&!(o.asset==='reagents34'&&battle?.secured))html+=token(o)
 html+=battle?battleHTML():token({...S.player,asset:'@'+S.activeCharacter,width:80},true)
 if(!battle)for(const [id,p] of Object.entries(S.followers||{})){
  html+=token({...p,asset:'@'+id,width:80},true).replace('id="hero"','id="follow-'+id+'"').replace('piece player','piece player follower')
 }
 ground.className=m.style+(battle?' tactical':'');ground.innerHTML=html;fadeObstructions();frameCamera(reset);if(battle)highlight()
}
function visible(o){return !(o.asset?.startsWith('@')&&!locationMeta(currentMap()).authored?.includes(o.id)&&S.party.includes(o.asset.slice(1)))&&(!o.until||!S.flags[o.until])&&(!o.when||!!S.flags[o.when])}
function routeTo(t){const obs=currentMap().objects.filter(visible),adj=t.solid!==false&&!!t.id
 return Iso.route(currentMap(),S.player,t,obs.concat(Object.values(S.followers||{})),adj)??Iso.route(currentMap(),S.player,t,obs,adj)}
function stop(){motion++;if(S&&S.phase==='world'&&$('hero'))position(S.player,false)}
function fadeObstructions(){
 const points=S.battle?S.battle.units.filter(o=>o.hp):[S.player,...Object.values(S.followers||{})]
 for(const node of ground.querySelectorAll('[data-screen]')){
  const [x,y]=node.dataset.screen.split(',').map(Number)
  const hidden=points.some(p=>{
   const [u,v]=Iso.project(x-p.x,y-p.y)
   return Math.abs(u)<39&&v>0&&v<99
  })
  node.classList.toggle('cutaway',hidden)
 }
}
function position(q,walking){
 fadeObstructions()
 placeSprite('hero',q,walking)
 for(const [id,p] of Object.entries(S.followers||{}))placeSprite('follow-'+id,p,walking)
}
function placeSprite(id,q,walking){
 const h=$(id);if(!h)return
 h.style.cssText=at(q.x,q.y)+';--w:80px'
 stride(h.querySelector('.actor'),q.dir,walking)
}
function walk(t){
 const route=routeTo(t);if(!route)return notice('Проход закрыт.')
 const id=++motion
 function step(){
  if(id!==motion||!S)return
  const p=route.shift()
  if(!p){
   if(t.id)S.player.dir=Iso.dir(t.x-S.player.x,t.y-S.player.y)
   position(S.player,false);if(t.id){interact(t.id);redraw(true)}Store.write();return
  }
  if(Party.step(p)===false){position(S.player,false);return notice('Выберите другой путь.')};position(p,true)
  const [u,v]=Iso.project(p.x,p.y)
  if(Math.abs(camera.x+u*camera.k-innerWidth/2)>innerWidth*.39||Math.abs(camera.y+v*camera.k-innerHeight/2)>innerHeight*.33){focus=[u,v];frameCamera()}
  setTimeout(step,180)
 }step()
}
