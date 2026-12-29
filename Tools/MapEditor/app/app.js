'use strict'
editor='maps'
let mid='charles_room',group='objects',idx=-1,grid=true,numbers=false,collisions=false,placing='',mode='select',tab='tree',cat='objects',lib='',filter='',hiddenRows=new Set(),cameraView,drag,brush=1,tileKey='atlas/terrain0.webp',addSide='l',newKind='object',lastCell=[0,0]
const maps=()=>P.maps||state.data.maps,room=()=>maps()[mid],hasMeta=m=>m.editorMeta?.schema==='sancr.location'&&m.editorMeta.version===1
function meta(m=room(),write=false){
 if(hasMeta(m))return m.editorMeta
 if(!write)return {}
 if('editorMeta'in m)throw Error('Область editorMeta уже занята. Нужен адаптер.')
 return m.editorMeta={schema:'sancr.location',version:1}
}
const items=()=>[...new Set([...state.data.items.items.map(v=>v.id),...Object.keys(P.items||{})])].map(id=>({...state.data.items.items.find(v=>v.id===id),...P.items?.[id],id}))
function heroRow(m){
 const cid=R.scenery?.roles?.[posePreview?'rested':'start']
 return {id:m.id+'.spawn',cid,asset:cid?'@'+cid:'',title:'Старт · '+(state.data.characters[cid]?.name||cid||'нет связи'),x:m.spawn[0],y:m.spawn[1],dir:m.spawn[2],width:80}
}
const isBattle=()=>!!R.scenery?.slots?.[mid]?.length
function figureProblem(o){
 const a=actorInfo(o.asset),path=a?.path,target=state.data.studio.images?.[path]||path
 const file=state.assets[target]
 if(!o.asset)return 'Нет связи spawn с activeCharacter. Проверьте src/core/state.js и src/systems/dialogue.js.'
 if(!a||!path||!file)return o.asset+' · data/characters.json → '+(target||'spriteKey / idleSprite')+' · нет ресурса. Проверьте путь и регистр.'
 if(a.sheet&&(file.w!==80||file.h!==448||![0,1,2,3].includes(o.dir??1)))return o.asset+' · '+target+' · проверьте лист 80×448 и направление 0–3.'
 return ''
}
function samePosition(a,b){
 return a.x===b.x&&a.y===b.y&&(a.z??0)===(b.z??0)
}
function duplicates(o){
 const occupied=room().objects.some(a=>a.asset==='@'+o.cid&&samePosition(o,a)||
  bedInfo(a)?.cid===o.cid&&(o.cid==='charles'?!posePreview:posePreview))
 return occupied||R.scenery?.slots?.[mid]?.some(u=>{
  const [x,y]=room()[u.group]?.[u.slot]||[]
  return u.cid===o.cid&&samePosition(o,{x,y})
 })
}
function rawRows(g,m){
 // Sprite metadata belongs to the preview. Edit the existing source rows.
 return g==='spawns'?m[g]||meta(m)[g]||[]:rows(g,m)
}
function spawnNotes(){
 const notes=(R.scenery?.notes||[]).filter(n=>n.path.startsWith('data/maps.json#/'+mid+'/')).map(n=>n.id+' · '+n.expected+' · '+n.found)
 for(const u of R.scenery?.slots?.[mid]||[]){
  const actual=state.data.studio.images?.[u.path]||u.path
  if(!state.assets[actual])notes.push(u.id+' · '+u.cid+' · '+actual+' · нет спрайта боевой позиции')
 }
 if(!isBattle())notes.push(figureProblem(heroRow(room())))
 for(const o of room().objects)if(o.asset?.startsWith('@'))notes.push(figureProblem(o))
 for(const o of rows('spawns'))if(o.cid)notes.push(figureProblem(o))
 return notes.filter(Boolean).map(t=>'<p class="bad">'+h(mid+' · '+t)+'</p>').join('')
}
function rows(g,m=room()){
 if(g==='hero')return [heroRow(m)]
 if(g==='spawns')return (m[g]||meta(m)[g]||[]).map(o=>{
  const cid=o.characterId||o.actorId||(R.scenery?.actors?.[o.id]?o.id:'')
  return cid?{...o,cid,asset:'@'+cid,width:o.width||80}:o
 })
 if(g==='floor')return [{title:m.style+' · '+Object.keys(meta(m).floor||{}).length+' клеток'}]
 return m[g]||meta(m)[g]||[]
}
const sel=()=>rows(group)[idx],visible=(g,i)=>!hiddenRows.has(g+':'+i)
const locked=()=>['schemaVersion','mapSchemaVersion'].some(f=>(room()[f]??1)!==1)
function update(fn){
 if(locked())return diagnose()
 change(p=>{const m=(p.maps??=clone(state.data.maps))[mid];fn(m,rawRows(group,m)[idx])})
}
function setProp(k,v){if(sel())update((m,o)=>{o[k]=v})}
function position(o,x,y){
 if(o.cells)o.cells=o.cells.map(([a,b])=>[a+Math.round(x)-Math.round(o.x),b+Math.round(y)-Math.round(o.y)])
 Object.assign(o,{x,y})
}
function moveTo(x,y){
 update((m,o)=>{
  if(group==='hero'){m.spawn[0]=x;m.spawn[1]=y}
  else if(group==='walls'){o.n=o.side==='l'?y:x;syncWall(m,o)}
  else if(o)position(o,x,y)
 })
}
const xy=(x,y,z=0)=>[(x-y)*48,(x+y)*24-z*48]
function coord(e){
 let [u,v]=cameraView.world(e);return [Math.round(v/48+u/96),Math.round(v/48-u/96)]
}
function at(x,y,z=0,depth=0){
 let [u,v]=xy(x,y,z);return `left:${u}px;top:${v}px;z-index:${1000+Math.round(20*(x+y)+10*z)+depth}`
}
const visual=a=>!a?'':a.startsWith('@')?actorInfo(a)?.path||'':/^(studio|atlas|props|objects|characters)\//.test(a)?a:a.startsWith('#')?'atlas/'+a.slice(1)+'.png':a==='reagents34'?'props/dungeon/flasks_3_1.png':(state.assets['atlas/room/'+a+'.png']?'atlas/room/':'props/room/')+a+'.png'
const src=k=>P.images?.[k]||asset(state.data.studio.images?.[k]||k)
const terrain=m=>['crypt','cellar','hall'].includes(m.style)?1:m.style==='winter'?3:0
const pinLabel=o=>o.label||o.title||o.id||o.asset||'Коллизия'
// Static projection of actual Stage records, independent of the runtime.
const bedInfo=o=>o?.asset==='bed'?R.scenery?.beds[mid+'/'+o.id]:null
const actorInfo=a=>a?.startsWith('@')?R.scenery?.actors[a.slice(1)]:null
let posePreview=false,partsHidden=new Set(),walkFrame=0
function partVisible(key,part){return !partsHidden.has(mid+'/'+key+'/'+part)}
function togglePart(key,part){
 const tag=mid+'/'+key+'/'+part
 partsHidden.has(tag)?partsHidden.delete(tag):partsHidden.add(tag)
 panel();draw()
}
function parts(o){
 const info=bedInfo(o)
 if(!info)return ''
 return '<div class="component">'+(info.cid==='celestina'?'<label><input id="restPose" type="checkbox" '+(posePreview?'checked':'')+' onchange="posePreview=this.checked;panel();draw()"> После пролога</label>':'')+info.layers.map((k,i)=>`<button data-part-toggle="${i}" onclick="togglePart('${o.id}',${i})" title="${h(k)}">${partVisible(o.id,i)?'◉':'○'}　${h(['Кровать',state.data.characters[info.cid].name+' · лёжа','Покрывало'][i])}</button>`).join('')+'<small>Один ID · '+h(o.id)+' · слои связаны</small></div>'
}
function composite(o,info){
 const [bed,body,quilt]=info.layers,who=info.cid
 const size=state.assets[state.data.studio.images?.[bed]||bed],height=175*size.h/size.w
 const show=who==='charles'?!posePreview:posePreview
 const q=h(src(quilt)),b=h(src(bed))
 return `<div class="bedRig" style="width:175px;height:${height}px;transform:scale(${(o.width||175)/175},${o.height?o.height/height:(o.width||175)/175})">
  <img data-layer="bed" width="175" src="${b}" style="visibility:${partVisible(o.id,0)?'visible':'hidden'}">
  ${show&&partVisible(o.id,1)?`<div class="sleeper patient ${who}"><img data-layer="patient" width="109" src="${h(src(body))}"></div>`:''}
  ${show&&partVisible(o.id,2)?`<div class="linen34 ${who}"><img class="hem34" width="175" src="${q}"><img data-layer="linen" class="quilt fitted ${who}" width="175" src="${q}"><img class="turn34" width="175" src="${q}"></div><img class="fold ${who}" width="175" src="${q}">`:''}
  ${show&&partVisible(o.id,0)?`<img class="bedpost" width="175" src="${b}">`:''}
 </div>`
}
function still(o,path,sheet){
 const w=o.width||80,hgt=o.height||w*112/80
 const row=sheet?(o.dir??1):0
 return `<span class="stillCrop" style="height:${hgt}px;margin-bottom:${sheet?-6*hgt/112:0}px"><img data-dir="${row}" src="${h(src(path))}" style="width:100%;height:${sheet?400:100}%;transform:translateY(${-25*row}%) scaleX(${o.flip?-1:1})"></span>`
}
function artwork(o,k,flip){
 const a=actorInfo(o.asset),b=bedInfo(o)
 if(a)return still(o,a.path,a.sheet)
 if(b){
  const base=state.data.studio.images?.[b.layers[0]]||b.layers[0]
  if(!state.assets[base])return ''
  const size=state.assets[base],v=(o.height||o.width*size.h/size.w)
  return `<div class="bedWrap" style="height:${v}px;transform:scaleX(${flip})">${composite(o,b)}</div>`
 }
 return `<img draggable="false" style="width:100%;height:${o.height?o.height+'px':'auto'};transform:scaleX(${flip})" src="${h(src(k))}">`+
 (o.id==='table_potion'?`<img width="25" class="tablePotion" src="${h(src('props/dungeon/flasks_1_1.png'))}">`:'')
}
function battleFigures(){
 return (R.scenery?.slots?.[mid]||[]).map((u,i)=>{
  if(!state.assets[state.data.studio.images?.[u.path]||u.path])return ''
  const [x,y]=room()[u.group][u.slot]
  return `<div data-unit="${h(u.id)}" title="${h(u.label)} · ${u.group}[${u.slot}]" class="unitArt" style="${at(x,y)};width:80px;transform:translate(-50%,-100%);${u.group==='foes'?'filter:hue-rotate(-30deg) brightness(.77)':''}">${still({width:80,dir:u.dir},u.path,true)}</div>`
 }).join('')
}
function charPalette(){
 const out=[]
 for(const [id,a] of Object.entries(R.scenery?.actors||{})){
  out.push({id,path:a.path,asset:'@'+id,title:a.name+' · покой',sheet:a.sheet})
  for(const [pose,path] of Object.entries(a.variants)){
   out.push({id,path,pose,asset:path,title:a.name+' · '+({walk:'лист ходьбы',lying:'лёжа',shutdown:'повержен'})[pose]})
  }
 }
 // The combat catalogue also has figures without a data/characters.json ID.
 // Their sheets can be inspected without manufacturing a new @ character.
 for(const u of Object.values(R.scenery?.slots||{}).flat()){
  if(out.some(t=>t.path===u.path))continue
  out.push({path:u.path,sheet:true,inspect:true,asset:u.path,title:u.label+' · боевые позиции'})
  for(const name of ['walk','shutdown']){
   const path=u.path.replace(/_idle\.png$/,'_'+name+'.png')
   if(path!==u.path&&state.assets[path])out.push({path,asset:path,pose:name,inspect:name==='walk',title:u.label+(name==='walk'?' · лист ходьбы':' · повержен')})
  }
 }
 for(const [id,a] of Object.entries(R.scenery?.actors||{})){
  const path='characters/pixel/'+id+'.png'
  if(state.assets[path]&&!out.some(t=>t.path===path))out.push({path,asset:path,title:a.name+' · отдельный спрайт'})
 }
 for(const v of Object.values(R.scenery?.beds||{}))out.push({path:v.layers[2],asset:v.layers[2],title:(state.data.characters[v.cid]?.name||v.cid)+' · покрывало'})
 // File-only sheets are inspectable even when the character registry has no ID.
 for(const path of Object.keys({...state.assets,...P.images})){
  if(!/^characters\/pixel\/[^/]+\.(?:png|webp)$/i.test(path)||out.some(x=>x.path===path))continue
  const pose=path.match(/_(walk|idle|lying|shutdown)\./i)?.[1]?.toLowerCase()
  out.push({path,asset:path,pose,sheet:pose==='idle',inspect:true,title:path.split('/').pop()+' · вне реестра'})
 }
 return out.filter(x=>(x.title+' '+x.path+' '+x.asset).toLowerCase().includes(lib.trim().toLowerCase()))
}
function characterShelf(){
 const entries=charPalette()
 for(const name of ['palette','lib']){
  const shelf=$(name);if(!shelf)continue
  shelf.innerHTML=entries.map(({path,title,sheet,asset,pose},i)=>{
   const missing=!state.assets[state.data.studio.images?.[path]||path]&&!P.images?.[path]
   const thumb=sheet||pose==='walk'?`<span class="sheetThumb"><img style="width:${sheet?100:400}%;height:400%" src="${h(src(path))}"></span>`:`<img src="${h(src(path))}">`
   return `<button type="button" class="figure ${placing===asset?'active':''}" data-k="${h(path)}" data-index="${i}" title="${h(title+' · '+path)}" ${missing?'disabled':''}>${missing?'<strong class="bad">Нет файла</strong>':thumb}<small>${h(missing?path:title)}</small></button>`
  }).join('')||'<small>По запросу нет персонажей</small>'
  shelf.onclick=e=>{
   const b=e.target.closest('button[data-index]');if(!b)return
   const entry=entries[b.dataset.index]
   if(entry.inspect){
    const size=state.assets[state.data.studio.images?.[entry.path]||entry.path]
    return popup(entry.title,`<p>${h(entry.path)} · ${size?.w||'…'} × ${size?.h||'…'}. Для этого файла нет отдельного доступного ID размещения. Показан исходный ресурс.</p><img src="${h(src(entry.path))}" style="max-width:100%;image-rendering:pixelated">`)
   }
   if(entry.pose==='walk')return inspectSheet(entry)
   walkFrame=0
   placing=entry.asset;newKind='object';mode='place';toolsActive();library()
  }
 }
}
function inspectSheet(e){
 const s=state.assets[state.data.studio.images?.[e.path]||e.path]
 popup(e.title,`<p>${h(e.path)} · ${s.w} × ${s.h}. Выберите кадр для просмотра. На карту ставится статичная фигура.</p><div id="frameGrid">${Array.from({length:16},(_,i)=>`<button data-frame="${i}" title="Направление ${i>>2}, кадр ${i%4+1}"><img draggable="false" src="${h(src(e.path))}" style="transform:translate(${-25*(i%4)}%,${-25*(i>>2)}%)"></button>`).join('')}</div>`,[['Разместить в покое',()=>{placing='@'+e.id;newKind='object';mode='place';$('modal').close();toolsActive();library()}]])
 $('frameGrid').onclick=ev=>{
  const b=ev.target.closest('button');if(!b)return
  $('frameGrid').querySelector('.active')?.classList.remove('active');b.classList.add('active');walkFrame=+b.dataset.frame
 }
}


function model(g,i,o){
 if(!visible(g,i))return ''
 const isWall=g==='walls',sign=o.side==='l'?-1:1,active=group===g&&idx===i
 let x=o.x??(sign>0?o.n:-.5),y=o.y??(sign>0?-.5:o.n),z=o.z||0
 let props=`data-g="${g}" data-i="${i}" title="${h(pinLabel(o))}"`
 const bound=g==='hero'||(g==='spawns'&&o.cid)
 if(bound){
  if(g==='hero'&&isBattle()||duplicates(o)||figureProblem(o))return ''
  if(g==='spawns'&&((!isBattle()&&o.cid===heroRow(room()).cid&&samePosition(o,heroRow(room())))||rows(g).slice(0,i).some(u=>u.cid===o.cid&&samePosition(o,u))))return ''
  props+=' data-actor="'+h(o.cid)+'"'
 }
 if(o.asset?.startsWith('@')&&figureProblem(o))return ''
 if(!bound&&(!['objects','walls'].includes(g)||!o.asset)){
  if(g==='objects'&&!o.asset&&(!o.id||room().walls.some(w=>w.id===o.id)))return ''
  return `<div ${props} class="pin ${active?'pick':''} ${g==='planningMarkers'?'mark':''}" style="${at(x,y,z,9000)}"><span>${h(pinLabel(o))}</span><i></i></div>`
 }
 const k=visual(o.asset),w=o.width||(actorInfo(o.asset)?80:48),sc=o.asset==='wall_sconce',mt=state.data.fixtures.sconce
 const px=o.pivotX??(sc?(sign===1?mt.mountX:1-mt.mountX):.5),py=o.pivotY??(sc?mt.mountY:1)
 let rot=(o.angle||0),skew=isWall&&!sc?sign*(o.asset==='shutter_window'?11:26.565):0
 let flip=(sc?sign:o.asset==='shutter_window'&&sign===1?-1:1)*(o.flip?-1:1)
 let style=at(x,y,z,o.depthOffset||0)+(isWall&&!sc?';z-index:'+(5+(o.depthOffset||0)):sc?';z-index:'+(1000+Math.round(20*(x+y))+(o.depthOffset||0)):'')
 let handles=active&&!bound?['nw','n','ne','e','se','s','sw','w'].map(d=>`<i data-edge="${d}" class="handle" style="left:${d.includes('w')?0:d.includes('e')?100:50}%;top:${d.includes('n')?0:d.includes('s')?100:50}%;cursor:${d}-resize"></i>`).join(''):''
 return `<div ${props} class="art ${o.asset==="room_rug"?"rug":""} ${active?'pick':''}" style="${style};width:${w}px;transform-origin:${100*px}% ${100*py}%;transform:translate(${-100*px}%,${-100*py}%) rotate(${rot}deg) skewY(${skew}deg)">${artwork(o,k,flip)}${handles}</div>`
}
function draw(){
 if(!$('plane')||!room())return
 const m=room(),md=meta(),wh=m.wallHeight||160,blocked=new Set(m.objects.flatMap(o=>o.solid!==false?(o.cells||[[o.x,o.y]]).map(v=>v.join(',')):[]))
 let html=axes48(m)+(visible('floor',0)?`<div class="surface" style="width:${m.w*64}px;height:${m.h*64}px;background-image:url('${src('atlas/terrain'+terrain(m)+'.webp')}')">${m.carpet?'<div class="carpet"></div>':''}</div>`:'')
 if(!['winter','outside'].includes(m.style))for(let side of ['l','r']){
  const sign=side==='l'?-1:1
  html+=`<div class="wall" style="width:${(sign>0?m.w:m.h)*48}px;height:${wh}px;top:${-24-wh}px;transform:matrix(${sign},.5,0,1,0,0);background-image:url('${src(md.wallTextures?.[side]||'atlas/terrain1.webp')}')"></div>`
 }
 for(let x=0;x<m.w;x++)for(let y=0;y<m.h;y++){
  let key=x+','+y,f=md.floor?.[key],taken=blocked.has(key)
  html+=`<div data-xy="${key}" data-block="${+taken}" class="cell ${grid?'grid':''} ${collisions&&taken?'taken':''}" style="${at(x,y)};z-index:1;${f&&visible('floor',0)?'background-image:url('+src(f)+')':''}${collisions&&taken?';box-shadow:inset 0 0 0 40px #cc514e66':''}"></div>`
  if(numbers)html+=`<span class='xy48' style='${at(x,y,0,12000)}'>${key}</span>`
 }
 for(let g of ['walls','objects','hero','spawns','planningMarkers'])html+=rows(g).map((o,i)=>model(g,i,o)).join('')
 if(guide48.labels||guide48.anchors)for(let g of ['objects','walls','hero','spawns','planningMarkers'])rows(g).forEach((o,i)=>{
  if(!visible(g,i)||g==='objects'&&!o.asset&&m.walls.some(t=>t.id===o.id))return
  let x=o.x??(o.side==='r'?o.n:-.5),y=o.y??(o.side==='l'?o.n:-.5)
  html+=`<span class="anchor48" style="${at(x,y,o.z||0,16000)}">${guide48.anchors?'⊕':''}${guide48.labels?'<em>'+h(o.id||pinLabel(o))+'</em>':''}</span>`
 })
 $('plane').classList.toggle('all48',guide48.frames)
 $('plane').innerHTML=html+battleFigures()+'<div class="guide" id="guide" hidden></div>'
}
function fitBounds(){const m=room(),w=(m.w+m.h)*48,z=m.wallHeight||160
 return {x:(m.w-m.h)*24,y:(m.w+m.h-2)*12-z/2,width:w+52,height:w/2+z+42}}
function inMap(x,y){return x>=0&&y>=0&&x<room().w&&y<room().h}
function choose(g,i){
 if(g==='objects'&&i>=0){
  const o=room().objects[i]
  const w=o?.id&&!o.asset?room().walls.findIndex(v=>v.id===o.id):-1
  if(w!==-1){g='walls';i=w}
 }
 group=g;idx=i;mode='select';placing='';tab='tree';draw();if($('right').hidden)foldPanel('right');panel();toolsActive()}
function changeMode(k){mode=k;placing='';toolsActive();if(['lock','unlock'].includes(k)){collisions=true;$('coll').classList.add('active');draw()}}
function toolsActive(){document.querySelectorAll('[data-mode]').forEach(n=>n.classList.toggle('active',n.dataset.mode===mode));say(({select:'Выберите объект · тяните за рамку для изменения размера',place:'Поставьте на карту · '+placing,brush:'Кисть · '+tileKey,spawn:'Укажите клетку старта',note:'Укажите место пометки',lock:'Заблокировать свободные клетки',unlock:'Снять нарисованную блокировку'})[mode]||'Укажите клетку')}
function brushAction(x,y){
 if(mode==='drop'){tileKey=meta().floor?.[x+','+y]||'atlas/terrain'+terrain(room())+'.webp';changeMode('brush');return}
 if(!['fill','brush','erase','lock','unlock'].includes(mode))return
 let points=[],seen=new Set(),todo=[[x,y]],floor=meta().floor||{}
 if(mode==='fill'){
  while(todo.length){let [a,b]=todo.pop(),k=a+','+b;if(!inMap(a,b)||seen.has(k)||floor[k]!==floor[x+','+y])continue
   seen.add(k);points.push([a,b]);todo.push([a-1,b],[a+1,b],[a,b+1],[a,b-1])}
 }else for(let i=0;i<brush;i++)for(let j=0;j<brush;j++)if(inMap(x+i,y+j))points.push([x+i,y+j])
 update(m=>{
  if(mode==='lock'||mode==='unlock'){
   for(let [a,b] of points){
    let j=m.objects.findIndex(o=>o.asset===''&&!o.id&&o.label==='Зона · '+a+','+b&&o.x===a&&o.y===b)
    if(mode==='lock'&&j<0&&!(a===m.spawn[0]&&b===m.spawn[1]))m.objects.push({asset:'',id:'',x:a,y:b,width:0,z:0,solid:true,label:'Зона · '+a+','+b,cells:[[a,b]]})
    else if(mode==='unlock'&&j>=0)m.objects.splice(j,1)
   }
  }else{
   const v=meta(m,true).floor??={}
   for(let pt of points){if(mode==='erase')delete v[pt];else v[pt]=tileKey}
  }
 })
}
function interact(){
 const v=$('view')
 cameraView?.destroy()
 cameraView=new ViewportController(v,c=>{
  $('plane').style.transform=`translate(${c.x}px,${c.y}px) scale(${c.k})`;$('viewScale').textContent=Math.round(100*c.k)+'%'
 },fitBounds)
 v.onpointerdown=e=>{
  if(e.button!==0||locked())return
  const [x,y]=coord(e),target=e.target.closest('[data-g]'),edge=e.target.dataset.edge
  if(picking)return back48(x,y)
  if(e.altKey&&inMap(x,y)){update(m=>{m.spawn.splice(0,2,x,y)});return}
  if(mode==='select'&&target){
   let rect=target.getBoundingClientRect(),ar=target.offsetHeight
   choose(target.dataset.g,+target.dataset.i)
   drag={u:e.clientX,v:e.clientY,edge,w:sel().width,h:sel().height||ar,x,y,rect};v.setPointerCapture(e.pointerId);return
  }
  if(!inMap(x,y))return
  if(mode==='select')return choose('objects',-1)
  if(mode==='place')return place(x,y)
  if(mode==='note')return noteEditor(x,y)
  if(mode==='spawn')return spawnEditor(x,y)
  brushAction(x,y)
  if(['brush','erase','lock','unlock'].includes(mode)){drag={painting:true,undo:undo.length-1,pt:[x,y]};v.setPointerCapture(e.pointerId)}
 }
 v.onpointermove=e=>{
  let [x,y]=coord(e);lastCell=[x,y];$('coords').textContent='X '+x+'　Y '+y+'　Z '+(sel()?.z||0)
  $('guide').hidden=!inMap(x,y);$('guide').style.cssText=at(x,y,0,9000)
  if(drag?.painting&&inMap(x,y)&&String(drag.pt)!==String([x,y])){brushAction(x,y);drag.pt=[x,y];if(drag.undo>=0)undo.splice(drag.undo+1)}
 }
 v.onpointercancel=()=>{drag=null}
 v.onpointerup=e=>{
  let d=drag;drag=null
  if(!d||d.painting||Math.hypot(d.u-e.clientX,d.v-e.clientY)<3)return
  let [x,y]=coord(e)
  if(!d.edge){if(inMap(x,y))moveTo(x,y);return}
  let dx=(e.clientX-d.u)/cameraView.k,dy=(e.clientY-d.v)/cameraView.k
  let w=d.w+(d.edge.includes('e')?dx:d.edge.includes('w')?-dx:0)
  let ht=d.h+(d.edge.includes('s')?dy:d.edge.includes('n')?-dy:0)
  if(e.shiftKey){if(Math.abs(w/d.w-1)>Math.abs(ht/d.h-1))ht=d.h*w/d.w;else w=d.w*ht/d.h}
  const px=n=>Math.max(1,Math.min(2048,Math.round(n)))
  update((m,o)=>{if(w!==d.w)o.width=px(w);if(e.shiftKey&&!o.height)return;if(ht!==d.h)o.height=px(ht)})
 }
 v.oncontextmenu=e=>{e.preventDefault();let n=e.target.closest('[data-g]');if(n){choose(n.dataset.g,+n.dataset.i);context()}else if(inMap(...coord(e)))noteEditor(...coord(e))}
}
function chooseRoom(k){
 mid=k;idx=-1;group='objects';tab='tree';hiddenRows.clear();filter='';mode='select';placing='';drag=null;refreshMap();cameraView.fit()
}
function refreshMap(){
 if(!room())mid=Object.keys(maps())[0]
 $('mapList').innerHTML=Object.entries(maps()).map(([k,v])=>`<option value="${h(k)}" ${k===mid?'selected':''}>${h(v.title||k)}</option>`).join('')
 $('caption').textContent=room().title+'   ·   '+room().w+' × '+room().h
 $('saveMap').disabled=locked();$('compat').textContent=locked()?'Только чтение':'Native · '+R.manifest.projectVersion
 $('saveMap').textContent=dirty()?'Сохранить •':'Сохранить ▾'
 panel();draw();if(cameraView?.auto)cameraView.fit()
 $('logPane').textContent='История · '+undo.length+' действий　'+(P.maps?diff(state.data.maps,P.maps,'/maps').map(s=>s.split('\\n')[0]).join('   '):'')
}
function panel(){
 const md=meta(),o=sel(),selArt=o&&['objects','walls'].includes(group)
 $('right').innerHTML=`<div class="headrow"><button onclick="switchTab('tree')" class="${tab==='tree'?'active':''}">Локация (объекты)</button><button onclick="switchTab('lib')" class="${tab==='lib'?'active':''}" title="Библиотека">▦</button><button onclick="foldPanel('right')" aria-label="Закрыть панель">×</button></div>`
 if(tab==='lib'){
  $('right').innerHTML+=`<b>Библиотека</b><input class="full" placeholder="Имя или путь" id="libSearch" value="${h(lib)}"><div id="lib" class="thumbs"></div>`
  $('libSearch').oninput=e=>{lib=e.target.value;library()};library();return
 }
 $('right').innerHTML+=`<section id="selected">${o?'<b>'+h(pinLabel(o))+'</b>':''}
 ${o?'<nav><button onclick="properties()">Свойства</button>'+(group==='objects'&&o.asset?'<button onclick="contents()">Содержимое</button>':'')+'<button onclick="context()">•••</button></nav>':''}</section>
 <input id="treeFilter" placeholder="Найти в локации" value="${h(filter)}" oninput="filter=this.value;tree()"><div id="tree"></div>`
 tree();if(o)inspect48(o)
}
function switchTab(t){if($('right').hidden)foldPanel('right');tab=t;panel()}
function tree(){
 let html=spawnNotes()+(!isBattle()?'<label><input id="stagePose" type="checkbox" '+(posePreview?'checked':'')+' onchange="posePreview=this.checked;panel();draw()"> После отдыха Селестины</label>':'')
 for(let [g,name] of Object.entries({floor:'Пол',walls:'Стены',objects:'Объекты',hero:'Старт',spawns:'Точки появления',planningMarkers:'Пометки'})){
  let entries=rows(g).map((o,i)=>[o,i]).filter(([o])=>(str(o)+' '+str(bedInfo(o))+' '+(actorInfo(o.asset)?.name||'')).toLowerCase().includes(filter.toLowerCase()))
  let list=entries.map(([o,i])=>`<div class="treeRow" data-row="${g}:${i}"><button title="Видимость" onclick="toggleRow('${g}',${i})">${visible(g,i)?'◉':'○'}</button><button title="${h(o.id||o.asset)}" class="${group===g&&idx===i?'active':''}" onclick="choose('${g}',${i})" oncontextmenu="event.preventDefault();choose('${g}',${i});context()">${meta().passages?.includes(o.id)||state.data.transitions?.[mid]?.[o.id]?'↗ ':''}${h(pinLabel(o))}</button></div>${bedInfo(o)&&group===g&&idx===i?parts(o):''}`).join('')
  html+=`<details ${g!=='walls'||group===g||filter?'open':''}><summary>${name} · ${entries.length}</summary>${list}</details>`
 }
 $('tree').innerHTML=html
}
function toggleRow(g,i){let k=g+':'+i;if(hiddenRows.has(k))hiddenRows.delete(k);else hiddenRows.add(k);tree();draw()}
function order(dir){
 if(!rows(group)[idx+dir]||['floor','hero'].includes(group))return
 hiddenRows.clear();update((m,o)=>{let a=rawRows(group,m);a.splice(idx+dir,0,a.splice(idx,1)[0]);idx+=dir})
}
function context(){
 if(!sel())return
 const o=sel(),acts=[['Свойства',properties],['Скрыть / показать',()=>{$('modal').close();toggleRow(group,idx)}]]
 if(!['hero','floor'].includes(group))acts.push(['Выше',()=>{$('modal').close();order(-1)}],['Ниже',()=>{$('modal').close();order(1)}],['Удалить',removeObj])
 if(group==='objects'&&o.asset)acts.push(['Содержимое',contents],['Пометка',()=>noteEditor(Math.round(o.x),Math.round(o.y),-1,o.id)])
 popup('Элемент локации',`<p>${h(pinLabel(o))} · ${h(o.id||'без ID')}</p><pre>${h(str(o))}</pre>`,acts)
}
function removeObj(){
 let id=sel().id
 if(['objects','walls'].includes(group)&&id&&!meta().authored?.includes(id))return report('Связанный ID',id+' · сначала перенесите связи в кодовом инструменте.')
 if(id&&(P.routes?.[mid]?.[id]||state.data.transitions[mid]?.[id]))return report('Переход','Объект участвует в переходе')
 if(!confirm('Удалить выбранный элемент?'))return
 $('modal').close()
 update(m=>{let md=meta(m);if(id&&md.authored?.includes(id)){
  if(md.containers?.[id]?.length||md.planningMarkers?.some(v=>v.objectId===id))throw Error('Сначала перенесите содержимое или пометку')
  if(group==='walls')m.objects=m.objects.filter(x=>x.id!==id||x.asset)
  if(md.containers)delete md.containers[id]
  for(let f of ['authored','passages'])if(md[f])md[f]=md[f].filter(v=>v!==id)
 };rawRows(group,m).splice(idx,1);idx=-1})
}

const uid=s=>s+'_'+crypto.randomUUID().slice(0,8),val=k=>$(k).value.trim(),num=k=>{if(val(k)===''||!Number.isFinite(+val(k)))throw Error('Нужно число '+k);return +val(k)}
const field=(key,label,value='',type='text')=>`<label>${label}<input type="${type}" id="${key}" value="${h(value)}" ${type==='number'?'step="any"':''}></label> `
const numeric=(id,label,v)=>field(id,label,v,'number')
function validID(key,ids){if(!/^[a-zA-Z0-9_][\w.-]{0,95}$/.test(key)||key in Object.prototype||ids.includes(key))throw Error('Занятый или неверный ID · '+key)}
function dialog(title,form,fn,other=[]){
 popup(title,form+'<p class="bad" id="warning"></p>',[['Применить',()=>{try{fn();$('modal').close()}catch(e){if($('warning'))$('warning').textContent=e.message;else fail(e)}}],...other])
}
function roomForm(fresh=false){
 const m=room(),id=fresh?uid('room'):mid
 let ops=[]
 if(!fresh&&meta().created)ops.push(['Удалить локацию',()=>{if(confirm('Удалить '+mid+' из черновика?')){change(p=>{if(p.parents)delete p.parents[mid];if(p.routes)delete p.routes[mid];delete (p.maps??=clone(state.data.maps))[mid];mid=Object.keys(p.maps)[0]});$('modal').close();chooseRoom(mid)}}])
 dialog(fresh?'Добавить локацию':'Размеры и оформление',`${fresh?field('newId','ID',id)+(R.locations?'<label>Родитель<select id="parent48">'+destinations(Object.keys(R.locations),mid)+'</select></label>':''):h(id)} ${field('roomTitle','Название',fresh?'':m.title)}<p>${numeric('w','Ширина X',m.w)}${numeric('h','Длина Y',m.h)}${numeric('tile','Тайл',m.tile)}${numeric('wallH','Высота стен',m.wallHeight||160)} <label>Стиль<select id="style">${opt([...new Set(Object.values(state.data.maps).map(x=>x.style))],m.style)}</select></label></p>${fresh?'':m.spawn.map((v,i)=>numeric('s'+i,['Старт X','Старт Y','Ракурс'][i],v)).join('')}`,()=>{
  const key=fresh?val('newId'):mid;if(fresh)validID(key,Object.keys(maps()))
  let data={id:key,title:val('roomTitle'),w:num('w'),h:num('h'),style:val('style'),tile:num('tile'),spawn:fresh?[0,0,1]:[num('s0'),num('s1'),num('s2')]}
  if(num('wallH')!==160||m.wallHeight)data.wallHeight=num('wallH')
  if(!data.title||![data.w,data.h].every(n=>Number.isInteger(n)&&n>0&&n<=512))throw Error('Название и размеры 1–512')
  if(fresh){
   change(p=>{if($('parent48'))(p.parents??={})[key]=val('parent48');(p.maps??=clone(state.data.maps))[key]={...data,objects:[],walls:[],editorMeta:{schema:'sancr.location',version:1,created:true}}})
   chooseRoom(key)
  }else update(m=>Object.assign(m,data))
 },ops)
}
function spawnEditor(x,y,i=-1){marker('spawns',x,y,i)}
function noteEditor(x,y,i=-1,id=''){marker('planningMarkers',x,y,i,id)}
function marker(g,x,y,i,id=''){
 let sp=g==='spawns',a=(sp?(room()[g]||meta()[g]||[])[i]:rows(g)[i])||{id:uid(sp?'spawn':'mark'),kind:sp?'companion':'сюжет',objectId:id,status:'planned'}
 const labels={id:'ID',title:'Название',...sp?{}:{kind:'Тип',objectId:'ID объекта',event:'Задуманный триггер',note:'Программисту',codeRef:'Ссылка на код'}}
 dialog(sp?'Точка появления':'Пометка · без выполнения',Object.entries(labels).map(([k,label])=>field('mk'+k,label,a[k])).join('')+numeric('sx','X',x)+numeric('sy','Y',y)+(sp?`<select id="spKind">${opt(['hero','companion','NPC','other'],a.kind)}</select><p>hero — старт игрока. Дополнительные точки доступны для привязки по ID.</p>`:field('tags','Теги через запятую',a.tags?.join(', '))+`<select id="mkStatus">${opt(['planned','linked','implemented'],a.status)}</select><textarea id="desc" placeholder="Описание">${h(a.description)}</textarea>`),()=>{
  let v={...a,x:num('sx'),y:num('sy')}
  for(let k in labels)v[k]=val('mk'+k)
  if(sp)v.kind=val('spKind')
  else Object.assign(v,{status:val('mkStatus'),tags:val('tags').split(',').map(s=>s.trim()).filter(Boolean),description:$('desc').value})
  if(i<0)validID(v.id,rows(g).map(o=>o.id))
  if(!inMap(v.x,v.y))throw Error('За границей карты')
  if(!v.title)v.title=v.id
  update(m=>{if(sp&&v.kind==='hero'){m.spawn.splice(0,2,v.x,v.y);return}
   let arr=Array.isArray(m[g])?m[g]:(meta(m,true)[g]??=[]);arr[i<0?arr.length:i]=v})
  changeMode('select')
 });$('mkid').readOnly=i>=0
}
function properties(){
 let o=sel()
 if(group==='floor'||group==='hero')return roomForm()
 if(group==='spawns')return spawnEditor(o.x,o.y,idx)
 if(group==='planningMarkers')return noteEditor(o.x,o.y,idx)
 let wall=group==='walls',nums=wall?['n','z','width']:['x','y','z','width']
 const initial={pivotX:.5,pivotY:1,dir:1}
 if(!wall&&o.asset)nums.push('angle','pivotX','pivotY','depthOffset')
 if(actorInfo(o.asset)?.sheet)nums.push('dir')
 dialog('Свойства · '+(o.id||o.asset),field('label','Подпись',o.label)+`<p>${nums.map(k=>numeric('q'+k,({width:'Ширина',n:'Позиция',angle:'Угол °',depthOffset:'Глубина',dir:'Направление 0–3'})[k]||k,o[k]??initial[k]??0)).join('')}${wall?'<select id="side">'+opt(['l','r'],o.side)+'</select>':'<label><input id="solid" type="checkbox" '+(o.solid!==false?'checked':'')+'> Коллизия</label>'}</p>${wall?'':'Занятые клетки<textarea id="cells">'+h(o.cells?str(o.cells):'')+'</textarea>'}<label><input id="pass" type="checkbox" ${meta().passages?.includes(o.id)?'checked':''}> Объект перехода</label><p>${h(str(state.data.transitions?.[mid]?.[o.id]||'Условия в правой панели'))}</p>`,()=>{
  update((m,r)=>{
   if((r.label||'')!==val('label'))r.label=val('label')
   for(let k of nums)if(num('q'+k)!==(r[k]??initial[k]??0)){
    if(k==='dir'&&![0,1,2,3].includes(num('qdir')))throw Error('Направление должно быть от 0 до 3')
    if(k==='x'||k==='y')position(r,num('qx'),num('qy'))
    else r[k]=num('q'+k)
   }
   if(wall){r.side=val('side');syncWall(m,r)}
   else{if((r.solid!==false)!==$('solid').checked)r.solid=$('solid').checked
    if(val('cells'))r.cells=JSON.parse(val('cells'));else delete r.cells}
   if($('pass').checked){ensureId(m,r);let a=meta(m,true).passages??=[];if(!a.includes(r.id))a.push(r.id)}
   else if(meta(m).passages?.includes(r.id))meta(m).passages=meta(m).passages.filter(k=>k!==r.id)
  })
 })
}
function ensureId(m,o){
 if(o.id)return o.id
 let id=uid('obj');o.id=id;(meta(m,true).authored??=[]).push(id);return id
}
function contents(){
 const o=sel(),a=meta().containers?.[o.id]||[]
 function alter(fn){update((m,v)=>{let id=ensureId(m,v);fn((meta(m,true).containers??={})[id]??=[])});contents()}
 popup('Содержимое · '+pinLabel(o),`<p>Предметы привязаны к ID объекта. Выдачу игроку определяет обработчик.</p><div id="stock">${a.map((v,i)=>`<nav>${h(items().find(t=>t.id===v.itemId)?.name)} × ${v.qty} <button data-id="${i}" data-op="-1">↑</button><button data-id="${i}" data-op="1">↓</button><button data-id="${i}" data-op="0">Удалить</button></nav>`).join('')}</div><select id="itemId">${items().map(t=>`<option value="${h(t.id)}">${h(t.name)} · ${h(t.id)}</option>`).join('')}</select> ${numeric('qty','Количество',1)}`,[['Добавить предмет',()=>{let qty=num('qty'),itemId=val('itemId');if(Number.isInteger(qty)&&qty>0)alter(arr=>arr.push({itemId,qty}))}],['Создать предмет',()=>itemForm()],['Свойства предмета',()=>itemForm(val('itemId'))]])
 $('stock').onclick=e=>{let i=+e.target.dataset.id,k=+e.target.dataset.op;if(Number.isInteger(i))alter(arr=>{if(!k)arr.splice(i,1);else if(arr[i+k])arr.splice(i+k,0,arr.splice(i,1)[0])})}
}
function itemForm(key){
 let o=items().find(a=>a.id===key)||{id:uid('item'),category:'#materials',image:'assets/ui/stock/healing_potion.png'}
 let icons=Object.keys(state.assets).filter(k=>k.endsWith('.png')).map(k=>'assets/'+k)
 dialog('Предмет · data/items.json',field('iid','ID',o.id)+field('iname','Название',o.name)+field('icon','Значок',o.icon)+`<textarea id="idesc" placeholder="Описание">${h(o.description)}</textarea><select id="icategory">${opt(Object.keys(state.data.interface.tabs).filter(k=>k.startsWith('#')),o.category)}</select><label><input id="stack" type="checkbox" ${o.stackable?'checked':''}> Стопка</label> <span>Размер в Stage 3.4 · 1 × 1</span><p><select id="image">${opt(icons,o.image)}</select></p><details><summary>Механика · только чтение</summary><pre>${h(str(o))}</pre></details>`,()=>{
  let id=val('iid');if(!key)validID(id,items().map(x=>x.id))
  let v={name:val('iname'),icon:val('icon'),image:val('image'),category:val('icategory'),stackable:$('stack').checked,description:$('idesc').value}
  if(!v.name||!v.category||id==='gold')throw Error('Проверьте название и категорию. Золото ведёт игровая система.')
  if(key)for(let k in v)if(v[k]===(o[k]??(k==='stackable'?false:'')))delete v[k]
  change(p=>{(p.items??={})[id]={...p.items?.[id],...v}})
  setTimeout(()=>{contents();$('itemId').value=id})
 });$('iid').readOnly=!!key
}

function place(x,y){
 let wall=cat==='walls',id=uid(newKind==='passage'?'door':wall?'wall':'object')
 dialog('Разместить · '+placing,field('oid','Стабильный ID',id)+field('olabel','Подпись',actorInfo(placing)?.name||placing)+numeric('owidth','Ширина',actorInfo(placing)?80:placing.endsWith('_lying.png')?109:placing.includes('/linen_')?175:wall?78:64)+numeric('oz','Z',wall?1:0)+`<p><label><input id="oPass" type="checkbox" ${newKind==='passage'?'checked':''}> Проход</label> ${wall?'Сторона <select id="oside">'+opt(['l','r'],addSide)+'</select>':''}</p>`,()=>{
  let m=room(),key=val('oid');validID(key,[...m.objects,...m.walls].map(o=>o.id))
  let o={id:key,asset:placing,width:num('owidth'),z:num('oz'),label:val('olabel')}
  if(wall){addSide=val('oside');Object.assign(o,{side:addSide,n:addSide==='l'?y:x})}
  else Object.assign(o,{x,y,solid:false,flip:false})
  if(actorInfo(placing)?.sheet)o.dir=walkFrame>>2
  let next=wall?'walls':'objects'
  update(m=>{m[next].push(o);let md=meta(m,true);(md.authored??=[]).push(key);if($('oPass').checked){
   (md.passages??=[]).push(key)
   if(wall){m.objects.push({id:key,label:o.label,asset:'',width:0,z:0,x,y,solid:false,flip:false});syncWall(m,o)}
  }})
  choose(next,room()[next].length-1)
 })
}
let tags={}
function library(){
 if(cat==='characters')return characterShelf()
 const keys=Object.keys({...state.assets,...P.images}).filter(k=>cat==='props'?/^(objects|props\/dungeon)\//.test(k):cat==='floor'||cat==='paintWall'?/^atlas\/terrain\d+.webp/.test(k)||k.startsWith('studio/'):cat==='items'?k.startsWith('ui/stock/'):cat==='doors'?/door|stair|flight/.test(k)&&/room\//.test(k):tags[cat]?tags[cat].includes(k):/^(atlas\/room|props\/room|studio)\/|^atlas\/\d+\.png$/.test(k)).filter(k=>k.toLowerCase().includes(lib.toLowerCase())).sort((a,b)=>Number(b.includes("room/"))-Number(a.includes("room/"))||a.localeCompare(b))
 for(let name of ['lib','palette']){
  if(!$(name))continue
  $(name).innerHTML=keys.map(k=>`<button data-k="${h(k)}" title="${h(k)}" class="${visual(placing)===k?'active':''}"><img loading="lazy" src="${h(src(k))}"></button>`).join('')
  $(name).onclick=e=>{
   let k=e.target.closest('button')?.dataset.k;if(!k)return
   if(cat==='items'){if(group==='objects'&&sel()){contents();let item=items().find(o=>o.image==='assets/'+k);if(item)$('itemId').value=item.id}else say('Сначала выберите объект');return}
   if(cat==='paintWall')return dialog('Покрытие стены','Сторона <select id="side"><option>l</option><option>r</option></select>',()=>update(m=>{(meta(m,true).wallTextures??={})[val('side')]=k}))
   if(cat==='floor'){tileKey=k;changeMode('brush');return}
   placing=cat==='props'||k.startsWith('studio/')?k:k.replace(/^atlas\/(\d+)/,'#$1').split('/').pop().slice(0,-4)
   if(visual(placing)!==k)placing=k
   newKind=cat==='doors'||/door|stair|flight/.test(k)?'passage':'object';mode='place';toolsActive();library()
  }
 }
}
async function loadFolder(files){
 for(let f of files)if(/image\/(png|webp)/.test(f.type))await addPNG(f)
}
function tagGroup(){
 let s=prompt('Имя группы для выбранного ресурса');if(!s||!placing)return say('Сначала выберите ресурс')
 let key='tag_'+s;(tags[key]??=[]).push(visual(placing));if(![...$('cat').options].some(o=>o.value===key))$('cat').add(new Option(s,key))
 say('Добавлено в группу · '+s)
}
function foldPanel(id){
 let t=$(id);t.hidden=!t.hidden;$(id+'Split').hidden=t.hidden
}
function splitter(id){
 let side=$(id),s=$(id+'Split')
 s.onpointerdown=e=>{s.setPointerCapture(e.pointerId);s.onpointermove=v=>{
  let w=id==='left'?v.clientX:innerWidth-v.clientX
  side.style.width=Math.max(164,Math.min(innerWidth*.29,innerWidth*.61-$(id==='left'?'right':'left').offsetWidth,w))+'px'
 }}
 s.onlostpointercapture=()=>s.onpointermove=null
 s.ondblclick=()=>side.style.width=''
}
function fileMenu(){
 popup('Файл',`<p>${h(state.path)}</p><nav><button onclick="$('modal').close();connect()">Открыть папку проекта</button><button onclick="$('modal').close();api('pick',{folder:false}).then(p=>p&&connect(p))">Открыть index.html</button><button onclick="$('modal').close();refresh(true)">Перечитать</button></nav><h3>Импорт/Экспорт</h3><nav><label class="btn">Открыть Native JSON<input id="importNative" type="file" hidden accept=".json" onchange="importMap(this.files[0])"></label><button onclick="nativeExport()">Экспорт</button><a target="_blank" rel="noopener" href="tile/editor.html">Tilemap / Legacy ↗</a></nav>`,[['Восстановить',restoreMap],['Выгрузить патч',exportPatch],['Резервная копия',zipProject],['Диагностика',diagnose]])
}
async function importMap(f){
 try{
  let raw=await f.text(),v=JSON.parse(raw)
  if(v.layers&&v.cols)return report('Tilemap / Legacy','Откройте через Файл → Импорт/Экспорт → Tilemap / Legacy.')
  if(!v.id&&v[mid]){if(str(v[mid])!==str(maps()[mid]))throw Error('Для другой версии maps.json подключите её папку. Выберите отдельную карту для импорта.');$('modal').close();chooseRoom(mid);return}
  let key=v.id;validID(key,[])
  const found=Object.hasOwn(maps(),key)
  if(!found&&!hasMeta(v))v.editorMeta={schema:'sancr.location',version:1,created:true,authored:[...v.objects,...v.walls].map(o=>o.id).filter(Boolean)}
  await api('nativeCheck',{raw,id:key,revision:R.revision,map:v})
  popup('Изменения Native · '+key,'<pre>'+h(diff(maps()[key],v).join('\n')||'Поля совпадают')+'</pre>',[['Открыть в черновике',()=>{
   if(diff(maps()[key],v).length)change(p=>{(p.maps??=clone(state.data.maps))[key]=v;if(!found)(p.nativeSources??={})[key]=raw})
   $('modal').close();chooseRoom(key)
  }]])
 }catch(err){report('Только просмотр · '+f.name,err.message+'\n'+await f.text())}
}
function keysHelp(){report('Клавиши и мышь','Колесо — масштаб под курсором. Space + мышь или средняя кнопка — панорама.\nCtrl+0 — вписать, Ctrl +/− — масштаб. Tab — панели.\nВыбор и перетаскивание — перемещение. Маркеры рамки — размер, Shift сохраняет пропорции.\nAlt + клик — старт героя. Правая кнопка — меню или пометка.\nCtrl+Z / Ctrl+Y — отменить / вернуть. Ctrl+S — сравнить и сохранить.\nВытяните нижнюю границу карты вверх для просмотра списка изменений.')}
function toolbar(){
 let actions=a=>Object.entries(a).map(([k,t])=>`<button data-mode="${k}" onclick="changeMode('${k}')">${t}</button>`).join('')
 return `<b>Рисование</b><nav>${actions({brush:'Кисть',erase:'Ластик',fill:'Заливка',drop:'Пипетка'})}</nav><b>Объекты</b><nav>${actions({select:'Выбрать',spawn:'Старт',note:'Пометка'})}<button onclick="switchTab('lib')">Добавить</button></nav><b>Сетка</b><nav>${actions({lock:'Заблокировать',unlock:'Разблокировать'})}</nav><label>Размер кисти <input id="brush" type="number" min="1" max="12" value="${brush}" onchange="brush=Math.max(1,Math.min(12,Math.floor(+this.value)))"></label>
 <b>Ассеты</b><nav><label class="btn">Выбрать папку<input type="file" webkitdirectory hidden onchange="loadFolder(this.files)"></label><button onclick="api('state').then(v=>{if(v.report.revision!==R.revision)return say('Изменилась версия проекта. Выгрузите патч и перечитайте проект.',true);state.assets=v.assets;R.scenery=v.report.scenery;library();draw()})">Обновить</button><button onclick="tagGroup()">+ Группа</button><label class="btn">+ PNG<input type="file" accept="image/png,image/webp" hidden onchange="addPNG(this.files[0])"></label>
 <select id="cat" class="full" onchange="cat=this.value;lib='';library()"><option value="objects">Объекты</option><option value="characters">Персонажи</option><option value="props">Предметы сцены</option><option value="floor">Пол</option><option value="walls">Стены · декор</option><option value="paintWall">Покрытие стен</option><option value="doors">Двери и проходы</option><option value="items">Предметы</option></select></nav><div class="thumbs" id="palette"></div>`
}
start=()=>{
 if(!R.writable.includes('maps')||!state.data.maps)return rawMapView()
 if(!maps()[mid])mid=Object.keys(maps())[0]
 posePreview=false;partsHidden.clear();walkFrame=0;cat='objects';tags={};lib='';tab='tree';drag=null;mode='select';idx=-1
 root.innerHTML=`<div class="mbar"><button onclick="fileMenu()">Файл ▾</button><button onclick="gridSettings()">Сетка координат</button><button onclick="roomForm()">Размеры</button>Локация <select id="mapList" onchange="chooseRoom(this.value)"></select><button onclick="roomForm(true)">＋ Добавить локацию</button><button id="saveMap" onclick="saveMap()">Сохранить ▾</button><button onclick="keysHelp()">Клавиши ▾</button><button onclick="keysHelp()">?</button><button id="compat" onclick="diagnose()"></button></div>
 <div class="mlayout"><aside id="left" class="mtools">${toolbar()}</aside><div class="msplit" id="leftSplit"></div>
 <section class="mworkspace"><div id="bar2"><button onclick="foldPanel('left')" title="Инструменты">◧</button><button onclick="historyStep(false)">↶</button><button onclick="historyStep(true)">↷</button><span id="caption"></span><button onclick="grid=!grid;draw()" title="Сетка">▦</button><button onclick="numbers=!numbers;draw()">XY</button><button id="coll" onclick="collisions=!collisions;this.classList.toggle('active',collisions);draw()">Блоки</button>${viewKeys()}<button onclick="foldPanel('right')" title="Структура">◨</button></div><div id="view"><div id="plane"></div></div><div id="shelf"></div><div id="logPane" hidden></div></section><div class="msplit" id="rightSplit"></div><aside class="mtree" id="right"></aside></div>`
 if(!$('coords')){$('msg').insertAdjacentHTML('beforebegin','<span id="coords">X —　Y —　Z —</span>')}
 splitter('left');splitter('right')
 let shelf=$('shelf')
 shelf.onpointerdown=e=>{shelf.setPointerCapture(e.pointerId);shelf.onpointermove=q=>{const n=Math.min(innerHeight*.35,innerHeight-24-q.clientY);$('logPane').hidden=n<12;$('logPane').style.height=n+'px'}}
 shelf.onlostpointercapture=()=>shelf.onpointermove=null
 if(R.focus){
  const [roomId,objectId]=R.focus.split('/')
  if(Object.hasOwn(maps(),roomId)){mid=roomId;group='objects';idx=objectId?room().objects.findIndex(o=>o.id===objectId):-1}
  R.focus=''
 }
 interact();refreshMap();library();toolsActive();cameraView.fit()
}
afterChange=()=>{refreshMap();library()}
addEventListener('keydown',e=>{
 if($('modal').open||e.target.closest('input,textarea,select')||!$('view'))return
 if(e.key==='Escape'&&picking)return back48()
 if(e.key==='Escape')changeMode('select')
 if(e.key==='Tab'&&!e.shiftKey&&e.target===document.body){e.preventDefault();foldPanel('left');foldPanel('right')}
 if(e.ctrlKey&&e.code==='KeyS'&&!dirty())saveMap()
})

async function addPNG(f){
 const c=document.createElement('canvas'),im=await createImageBitmap(f)
 if(!['image/png','image/webp'].includes(f.type)||im.width*im.height>16777216)throw Error('Ожидается PNG/WebP до 16 Мп')
 c.width=im.width;c.height=im.height;let ctx=c.getContext('2d');ctx.drawImage(im,0,0)
 const src=c.toDataURL(),k='studio/'+await hex(await (await fetch(src)).arrayBuffer())+'.png'
 if(Object.values(state.assets).some(v=>v.hash===k.slice(7,-4))||P.images?.[k])return say('Дубликат ресурса',true)
 let a=ctx.getImageData(0,0,c.width,c.height).data
 if(!confirm(c.width+' × '+c.height+' · '+(a.some((v,i)=>i%4===3&&v<255)?'есть прозрачность':'непрозрачный')+'. Подготовить копию PNG?'))return
 change(p=>(p.images??={})[k]=src);placing=k;library()
}
async function rawMapView(){
 const raw=await api('mapsRaw');let j
 try{j=JSON.parse(raw)}catch{}
 root.innerHTML='<div class="pad"><h2>Карты · только чтение</h2><p>Схема или адаптер не подтверждены. Исходные значения показаны без преобразования.</p><nav><button onclick="diagnose()">Почему сохранение закрыто</button><button disabled>Сохранить карту</button><button id="rawCopy">Выгрузить исходный JSON</button><a target="_blank" href="tile/editor.html">Tilemap / Legacy</a></nav><pre id="raw"></pre></div>'
 for(const x of R.issues.filter(v=>v.domain==='maps')){
  const error=document.createElement('p');error.className='bad';error.textContent=[x.code,x.file,x.expected,x.found,x.impact,x.action].join(' · ')
  $('raw').before(error)
 }
 $('raw').textContent=raw;$('rawCopy').onclick=()=>download('maps-raw.json',raw)
}
async function saveMap(){
 if(dirty())return save()
 const id=mid,copy=clone(maps()),rev=R.revision
 popup('Сохранение · '+id,'<p>Изменений нет. Будет создана резервная копия исходного maps.json и проверено повторное чтение. Исходники сохранят прежние байты.</p>',[['Сохранить без изменений',async()=>{
  $('modal').close()
  const result=await api('apply',{revision:rev,confirm:true,maps:copy,mapId:id})
  say(id+' · '+result.message+' · резервная копия проверена')
  $('saveMap').dataset.done=id
 }]])
}
async function restoreMap(){
 const versions=await api('mapVersions')
 popup('Вернуть карту · '+mid,`<p>Откатится только выбранная карта. Перед записью появится сравнение.</p><select class="full" id="version"><option value="">Состояние при открытии</option>${opt(versions)}</select>`,[['Сравнить',async()=>{
  const file=$('version').value
  const m=file?await api('mapVersion',{file,id:mid}):state.data.maps[mid]
  const rows=diff(room(),m)
  popup('Восстановить '+mid,'<pre>'+h(rows.join('\n')||'Значения совпадают')+'</pre>',rows.length?[['Вернуть в черновик',()=>{change(p=>{(p.maps??=clone(state.data.maps))[mid]=clone(m)});$('modal').close()}]]:[])
 }]])
}
function converted(){
 const m=room(),items=[],lost=[]
 const omit=(s,reason)=>lost.push({field:'/maps/'+mid+'/'+s,reason,effect:'Значение не переносится. Изменится вид или логика карты.'})
 for(const k of Object.keys(m))if(!['w','h','objects'].includes(k))omit(k,'Нет прямого поля в Tilemap')
 for(const [i,o] of m.objects.entries()){
  if(!o.asset||o.asset.startsWith('@')){omit('objects/'+i,'Персонаж или игровой триггер');continue}
  let a=o.asset
  if(a.startsWith('#'))a='atlas/'+a.slice(1)+'.png'
  else if(a==='reagents34')a='props/dungeon/flasks_3_1.png'
  else if(!a.startsWith('studio/'))a=(state.assets['atlas/room/'+a+'.png']?'atlas/room/':'props/room/')+a+'.png'
  items.push({asset:a,x:o.x,y:o.y,z:(o.z||0)*48,width:o.width,rot:o.angle||0,flip:o.flip})
  for(const k of Object.keys(o))if(!['asset','x','y','z','width','angle','flip'].includes(k))omit('objects/'+i+'/'+k,'Tilemap не содержит эту нативную привязку')
 }
 return {map:{version:3,mode:'iso',tw:96,th:48,cols:m.w,rows:m.h,layers:[{name:'Пол',on:true,cells:{}},{name:'Объекты',on:true,type:'obj',items}]},lost}
}
function nativeExport(){
 popup('Копия карты · '+mid,'<p>JSON Native сохраняет вложенные поля. Конвертация всегда создаёт отдельный файл.</p><pre>'+h(str(room()))+'</pre>',[['Скачать Native',async()=>{
  if(!P.maps)download(mid+'.json',await api('nativeCopy',{id:mid,revision:R.revision}))
  else download(mid+'.json',await api('nativeCopy',{id:mid,revision:R.revision,maps:P.maps,nativeSources:P.nativeSources}))
 }],['Просмотр Tilemap',()=>{
  const v=converted()
  popup('Native → Tilemap · предварительный просмотр',`<p>w → cols, h → rows, objects → layers[1].items, z × 48 → z, angle → rot. Файлы текстур потребуются отдельно. Пропускается ${v.lost.length} полей или элементов. Исходник останется без изменений.</p><details open><summary>Потери</summary><pre>${h(str(v.lost))}</pre></details><details><summary>Результат</summary><pre>${h(str(v.map))}</pre></details>`,[['Скачать отчёт',()=>download(mid+'-loss.json',v.lost)],['Подтвердить отдельный Tilemap',()=>download(mid+'-tile.json',v.map)]])
 }]])
}


root.addEventListener('error',e=>{
 if(e.target.tagName!=='IMG')return
 const image=e.target,context=image.closest('[data-g],[data-k]'),file=context?.dataset.k||image.getAttribute('src')?.split('asset/').pop()
 const note='MapEditor · '+mid+' / '+(context?.dataset.g||'палитра')+' / '+(context?.dataset.i||'')+' · ожидался '+file+' · декодирование не удалось. Не сохраняйте до восстановления файла.'
 image.alt='Нет изображения';image.title=note;image.closest('button')?.classList.add('bad');say(note,true)
},true)

// CP48. Every overlay is expressed in the same world coordinates as the map.
let guide48={axes:false,frames:false,anchors:false,labels:false}, picking=null
function gridSettings(){
 const pairs={grid:'Сетка',numbers:'Числа XY',axes:'Оси XYZ',frames:'Рамки объектов',anchors:'Точки привязки',labels:'Подписи'}
 popup('Сетка координат',Object.entries(pairs).map(([k,label])=>`<p><label><input id="show_${k}" type="checkbox" ${({grid,numbers,...guide48})[k]?'checked':''} onchange="overlay48('${k}',this.checked)"> ${label}</label></p>`).join(''),[['Включить всё',()=>{Object.keys(pairs).forEach(k=>overlay48(k,true));$('modal').close()}],['Готово',()=>$('modal').close()]])
}
function overlay48(k,v){if(k==='grid')grid=v;else if(k==='numbers')numbers=v;else guide48[k]=v;draw()}
function axes48(m){
 if(!guide48.axes)return ''
 return '<svg class="xyz">'+[['X',m.w,0,0,'#ff968b'],['Y',0,m.h,0,'#9bffc6'],['Z',0,0,(m.wallHeight||160)/48,'#98cfff']].map(([k,x,y,z,c])=>{
 let [a,b]=xy(x,y,z);return `<line x2="${a}" y2="${b}" stroke="${c}" stroke-width="2"/><text x="${a}" y="${b}" fill="${c}">${k}</text>`}).join('')+'</svg>'
}
function locationName(k){
 const a=[],ls=R.locations||{},seen=new Set()
 let v=k
 while(v&&!seen.has(v)){seen.add(v);a.unshift(maps()[v]?.title||ls[v]?.title||v);v=ls[v]?.parent||P.parents?.[v]}
 const info=ls[k]||ls[P.parents?.[k]]
 return (info?.episode||'')+(info?.draft?' · черновик':'')+' / '+a.join(' / ')+' · '+k
}
function destinations(ids,current){
 return ids.map(k=>`<option value="${h(k)}" ${k===current?'selected':''}>${h(locationName(k))}</option>`).join('')
}
function section48(title,content,expanded=false){
 return `<details ${expanded?'open':''}><summary>${title}</summary>${content}</details>`
}
function inspect48(o){
 const el=$('selected'),m=room(),wall=group==='walls',hero=group==='hero',art=wall||group==='objects'
 const g=[],add=(k,t,v,lo,hi,step=1)=>{
  const attrs=`min="${lo}" max="${hi}" step="${step}" value="${v}" data-geo="${k}"`
  g.push(`<label class="dim48">${t}<input aria-label="${t}" type="number" ${attrs}><input aria-label="Ползунок · ${t}" type="range" ${attrs}></label>`)
 }
 if(group!=='floor'){
  if(wall)add('n',o.side==='r'?'X':'Y',o.n,0,(o.side==='r'?m.w:m.h)-.01,.01)
  else for(let k of ['x','y'])add(k,k.toUpperCase(),o[k],art?-.5:0,(k==='x'?m.w:m.h)-(art?.01:1),art?.01:1)
  if(hero||actorInfo(o.asset)?.sheet&&art)add('dir','Ракурс',o.dir??1,0,3)
  if(art){
   add('z','Высота Z',o.z||0,-64,64,.01)
   if(o.asset){
    add('width','Ширина',o.width,1,2048,.1)
    add('height','Высота',o.height||document.querySelector('.art.pick')?.offsetHeight||o.width,1,2048,.1)
    add('angle','Угол °',o.angle||0,-360,360,.1)
    add('depthOffset','Глубина',o.depthOffset||0,-2048,2048)
    add('pivotX','Якорь X',o.pivotX??.5,-2,2,.01);add('pivotY','Якорь Y',o.pivotY??1,-2,2,.01)
    g.push(`<label><input id="flip48" type="checkbox" ${o.flip?'checked':''} onchange="setProp('flip',this.checked)"> Разворот</label>`)
   }
  }
 }
 const route=P.routes?.[mid]?.[o.id]||state.data.transitions[mid]?.[o.id]
 const gate=art&&o.id&&(route||meta().passages?.includes(o.id)||/door|stairs/.test(o.asset))
 let buttons=el.querySelector('nav')?.outerHTML||''
 el.innerHTML=`<b>${h(pinLabel(o))}</b>`+section48('Основные сведения',h([o.id,o.asset].filter(Boolean).join(' · '))+buttons,true)+
 (g.length?section48('Геометрия объекта',g.join(''),!gate):'')+
 (art?section48('Переход',route?.action?'Сценарное ограничение · '+h(route.action):!o.id||!m.objects.some(x=>x.id===o.id)?'Для прохода нужен объект с ID на карте.':door48(route),!!gate):'')+
 section48('Действия',h(state.data.interactions?.[mid]?.[o.id]?.action||'Нет сценарного действия')+'<nav><button onclick="context()">Операции с объектом</button></nav>')+
 section48('Дополнительные свойства','<pre>'+h(str(rawRows(group,m)[idx]||o))+'</pre>')
 el.querySelectorAll('[data-geo]').forEach(n=>{
  let before
  n.oninput=()=>{
   if(!n.value||!n.validity.valid||locked())return
   const k=n.dataset.geo,v=+n.value
   const applyGeo=p=>{
    const mm=(p.maps??=clone(state.data.maps))[mid],row=rawRows(group,mm)[idx]
    if(hero)mm.spawn[['x','y','dir'].indexOf(k)]=v
    else if(k==='x'||k==='y')position(row,k==='x'?v:row.x,k==='y'?v:row.y)
    else{row[k]=v;if(k==='n')syncWall(mm,row)}
   }
   if(!before){before=clone(P);change(applyGeo,false)}
   else {applyGeo(P);flag()}
   el.querySelectorAll('[data-geo="'+k+'"]').forEach(x=>{if(n!==x)x.value=n.value})
   draw()
   if(k==='width'&&!sel().height)el.querySelectorAll('[data-geo=height]').forEach(x=>x.value=document.querySelector('.art.pick')?.offsetHeight||sel().width)
   $('saveMap').textContent='Сохранить •';el.querySelector('pre').textContent=str(rawRows(group,room())[idx]||sel())
  }
  n.onchange=()=>{before=null;if(!n.validity.valid||!n.value)panel()}
 })
 const f=$('door48')
 if(f)bindDoor(f)
 $('right').scrollTop=0
}
function syncWall(m,o){
 const left=o.side==='l'
 if('x' in o){o.x=left?-.5:o.n;o.y=left?o.n:-.5}
 const trigger=o.id&&m.objects.find(x=>x.id===o.id&&!x.asset)
 if(trigger)position(trigger,left?0:Math.round(o.n),left?Math.round(o.n):0)
}
function door48(r){
 const l=r?.lock,k=r?.map||mid,sp=r?.spawn||maps()[k].spawn
 return `<form id="door48">
 <label><input name="closed" type="checkbox" ${r?.closed?'checked':''}> Дверь закрыта</label>
 <label><input name="locked" type="checkbox" ${l?'checked':''}> Заперто</label>
 <div id="keyset"><label>Ключ<select name="item">${items().map(t=>`<option value="${h(t.id)}" ${t.id===l?.item?'selected':''}>${h(t.name||t.title||t.id)} · ${h(t.id)}</option>`).join('')}</select></label>
 <label><input type="checkbox" name="consume" ${l?.consume?'checked':''}> Ключ расходуется</label>
 <label><input type="radio" name="keep" value="yes" ${l?.keep===false?'':'checked'}> Дверь остаётся открытой</label>
 <label><input type="radio" name="keep" value="no" ${l?.keep===false?'checked':''}> После прохода закрывается</label>
 <label>Текст без ключа<input name="message" value="${h(l?.text||'Заперто.')}"></label></div>
 <label>Целевая карта<select name="targetMap">${destinations(Object.keys(maps()),k)}</select></label>
 ${['X','Y','Ракурс'].map((name,i)=>`<label>${name} <input type="number" min="0" required name="s${i}" value="${sp[i]}"></label>`).join('')}
 <nav><button type="button" id="pick48">Указать на карте</button><button type="button" id="go48">Перейти туда</button></nav>
 <small id="doorStatus"></small><button class="primary">Применить переход</button></form>`
}
function bindDoor(f){
 const a=f.elements
 function opts(){a.locked.disabled=a.closed.checked;$('keyset').hidden=!a.locked.checked||a.closed.checked}
 a.closed.onchange=()=>{if(a.closed.checked)a.locked.checked=false;opts()};a.locked.onchange=opts;opts()
 a.targetMap.onchange=()=>maps()[a.targetMap.value].spawn.forEach((v,i)=>a['s'+i].value=v)
 $('go48').onclick=()=>chooseRoom(a.targetMap.value)
 $('pick48').onclick=()=>{
  picking={mid,group,idx,data:new FormData(f)}
  chooseRoom(a.targetMap.value);$('caption').textContent='Кликните по свободной клетке · Esc — отмена'
 }
 f.onsubmit=e=>{
  e.preventDefault()
  const map=a.targetMap.value,spawn=[0,1,2].map(i=>+a['s'+i].value),[x,y,d]=spawn
  if(!available48(maps()[map],x,y)||d>3){$('doorStatus').textContent='Проверьте границы, коллизии и направление';return}
  const lock=a.locked.checked?{item:a.namedItem('item').value,keep:a.keep.value==='yes',consume:a.consume.checked,text:a.message.value}:null
  const id=sel().id
  change(p=>{((p.routes??={})[mid]??={})[id]={map,spawn,closed:a.closed.checked,lock}})
  say('Переход в списке изменений. Сохраните после сверки.')
 }
}
function available48(m,x,y){
 const free=(x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h&&!m.objects.some(o=>o.solid!==false&&(o.cells||[[o.x,o.y]]).some(([a,b])=>x===a&&y===b))
 return free(x,y)&&[[1,0],[0,1],[-1,0],[0,-1]].some(([dx,dy])=>free(x+dx,y+dy))
}
function back48(x,y){
 let p=picking
 if(x!==undefined&&(mid!==p.data.get('targetMap')||!available48(room(),x,y)))return say('Выберите свободную клетку целевой карты')
 picking=null;chooseRoom(p.mid);choose(p.group,p.idx)
 const f=$('door48');if(!f)return
 for(let el of f.elements)if(el.name){
  if(el.type==='checkbox')el.checked=p.data.has(el.name)
  else if(el.type==='radio')el.checked=p.data.get(el.name)===el.value
  else el.value=p.data.get(el.name)
 }
 if(x!==undefined){f.elements.s0.value=x;f.elements.s1.value=y}
 f.elements.locked.onchange();f.closest('details').open=true;f.scrollIntoView({block:'nearest'})
}
