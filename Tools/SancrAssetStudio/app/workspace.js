'use strict'
// Browser canvases use premultiplied alpha. Keep the decoded source and the
// browser's corresponding samples so that unchanged pixels round-trip exactly.
const rgbaSources=new WeakMap()
const sampleData=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
function as64(blob){
 return new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=fail;reader.readAsDataURL(blob)})
}
async function decodeRGBA(blob){
 const a=await api('studioDecode',{b64:typeof blob==='string'?blob.split(',')[1]:await as64(blob)})
 const raw=Uint8ClampedArray.from(atob(a.b64),x=>x.charCodeAt(0)),c=surface(a.w,a.h)
 c.getContext('2d').putImageData(new ImageData(raw,a.w,a.h),0,0)
 rgbaSources.set(c,{raw,display:sampleData(c)})
 return c
}
function actual(c){
 const arr=sampleData(c),ref=rgbaSources.get(c)
 if(!ref)return arr
 const a=new Uint32Array(arr.buffer),b=new Uint32Array(ref.display.buffer),r=new Uint32Array(ref.raw.buffer)
 for(let i=0;i<a.length;i++)if(a[i]===b[i])a[i]=r[i]
 return arr
}
function composite(){
 const {width:w,height:ht}=layers[0].c
 let out=null
 for(const l of layers){
  if(!l.show||l.alpha===0)continue
  const data=actual(l.c)
  if(!out){out=data;if(l.alpha!==1)for(let i=3;i<out.length;i+=4)out[i]=Math.round(out[i]*l.alpha);continue}
  for(let i=0;i<data.length;i+=4){
   if(!data[i+3])continue
   const a=data[i+3]*l.alpha,b=out[i+3]*(1-a/255)
   for(let k=0;k<3;k++)out[i+k]=Math.round((data[i+k]*a+out[i+k]*b)/(a+b))
   out[i+3]=Math.round(a+b)
  }
 }
 return out||new Uint8ClampedArray(w*ht*4)
}
async function encodeRGBA(c,raw){
 const blob=await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).blob()
 return api('studioEncode',{b64:await as64(blob),w:c.width,h:c.height})
}
async function layerDoc(){
 const doc={kind:'SancrPixels',schema:1,width:layers[0].c.width,height:layers[0].c.height,source,frames:clone(frames),mode:$('loop').value,name:$('clipName').value,active,layers:[]}
 for(const {c,...rest} of layers)doc.layers.push({...rest,png:(await encodeRGBA(c,actual(c))).url})
 return doc
}
async function documentKey(k,file){
 return hex(new TextEncoder().encode(JSON.stringify([R.manifest.projectId,k,file])))
}
async function reopenLayers(k,file){
 if(!/^studio\/[0-9a-f]{64}\.png$/.test(file))return
 const doc=await api('studioDocument',{key:await documentKey(k,file)})
 if(!doc||k!==source)return
 const restored=await Promise.all(doc.layers.map(async({png,...v})=>({...v,c:await decodeRGBA(png)})))
 if(k!==source||restored.some(l=>l.c.width!==base.width||l.c.height!==base.height))return
 const ref=actual(base),prev=layers
 layers=restored
 if(!composite().every((x,i)=>x===ref[i])){layers=prev;say('Слои расходятся с PNG. Открыт PNG.',true);return}
 active=Math.min(doc.active||0,layers.length-1)
 paint()
}
function preciseSheet(single=false){
 const list=single?[frames[pos]]:frames
 if(list.some(f=>f.x<0||f.y<0||f.x+f.w>layers[0].c.width||f.y+f.h>layers[0].c.height))throw Error('Проверьте границы нарезки перед экспортом.')
 let c=sheet(single);if(!c)return
 const src=composite(),out=new Uint8ClampedArray(c.width*c.height*4),sw=layers[0].c.width,cols=single?1:num('Cols')
 ;(single?[frames[pos]]:frames).forEach((v,i)=>{
  for(let y=0;y<v.h;y++){
   const j=((v.y+y)*sw+v.x)*4
   out.set(src.subarray(j,j+v.w*4),((Math.floor(i/cols)*v.h+y)*c.width+(i%cols)*v.w)*4)
  }
 })
 return [c,out]
}
async function savePNG(kind){
 const pair=kind==='all'?[layers[0].c,composite()]:preciseSheet(kind==='frame')
 if(pair)download('sancr.png',await (await fetch((await encodeRGBA(...pair)).url)).blob())
}

const defaults={schema:1,left:205,right:236,bottom:125,hideLeft:false,hideRight:false,hideBottom:false,tool:'Карандаш',color:'#000000',brush:1,grid:true,checker:true,bg:'#172128',onion:false,speed:'1',fit:true,zoom:4}
let pixelDirty=false,layout={...defaults},view='sheet',panX=0,panY=0,panDrag=null,spaceDown=false,focusMode=false,studioEvents,observer,pendingLayout=Promise.resolve(),layoutTimer=0,thumbCache=null,frameDirty=false,rangeDir='',artSeq=0,writing=false
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
function persistLayout(now=false){
 clearTimeout(layoutTimer)
 const save=()=>{
  const current=clone(layout)
  pendingLayout=pendingLayout.then(()=>api('studioLayout',{layout:current})).catch(fail)
 }
 if(now)save();else layoutTimer=setTimeout(save,135)
}
function setLayout(){
 const host=$('drawing')
 if(!host)return
 const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight
 const a=layout.hideLeft?0:clamp(layout.left,174,Math.min(w*.32,440))
 const b=layout.hideRight?0:clamp(layout.right,190,Math.min(w*.34,470))
 const t=layout.hideBottom?0:clamp(layout.bottom,102,Math.max(102,h*.47))
 for(const [k,n] of [['left',a],['right',b],['bottom',t]])host.style.setProperty('--'+k,n+'px')
 for(const k of ['Left','Right','Bottom']){
  host.classList.toggle('fold'+k,layout['hide'+k])
  $('tab'+k).setAttribute('aria-pressed',String(!layout['hide'+k]))
 }
 if(frames.length&&layers.length)resizeViewport()
}
function fold(k){
 layout['hide'+k]=!layout['hide'+k]
 setLayout();persistLayout(true)
}
function splitter(elem,key,sign){
 const vertical=key==='bottom'
 elem.tabIndex=0
 elem.setAttribute('role','separator')
 elem.setAttribute('aria-orientation',vertical?'horizontal':'vertical')
 elem.title='Перетащите границу · двойной щелчок сбрасывает размер'
 const apply=v=>{
  const max=vertical?$('drawing').clientHeight*.47:Math.min(innerWidth*(key==='left'?.32:.34),key==='left'?440:470)
  layout[key]=Math.round(clamp(v,vertical?102:key==='left'?174:190,max));setLayout()
 }
 elem.onpointerdown=e=>{
  if(e.button!==0)return
  const n=layout[key],p=vertical?e.clientY:e.clientX
  elem.setPointerCapture(e.pointerId);elem.classList.add('moving')
  elem.onpointermove=v=>apply(n+sign*((vertical?v.clientY:v.clientX)-p))
 }
 elem.onlostpointercapture=()=>{elem.onpointermove=null;elem.classList.remove('moving');persistLayout(true)}
 elem.ondblclick=()=>{apply(defaults[key]);persistLayout(true)}
 elem.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();apply(layout[key]+sign*(e.key==='ArrowRight'||e.key==='ArrowDown'?10:-10));persistLayout()}}
}
function scopeBox(){
 const c=layers[0].c,f=frames[pos]
 return view==='sheet'||!f?{x:0,y:0,w:c.width,h:c.height}:f
}
function keepVisible(){
 const vp=$('viewport'),b=scopeBox(),limit=(n,len,size)=>clamp(n,Math.min(12,len-size-12),Math.max(12,len-size-12))
 panX=limit(panX,vp.clientWidth,b.w*zoom)
 panY=limit(panY,vp.clientHeight,b.h*zoom)
}
function placeBoard(){
 const v=$('board'),b=scopeBox()
 v.style.left=panX+'px';v.style.top=panY+'px'
 v.style.width=b.w*zoom+'px';v.style.height=b.h*zoom+'px'
 $('pixels').style.width='100%';$('pixels').style.height='100%'
 $('scaleValue').textContent=Number((zoom*100).toFixed(1))+'%'
 $('sizeInfo').textContent=b.w+' × '+b.h+' px'
 $('pixgrid').style.backgroundSize=zoom+'px '+zoom+'px'
 $('pixgrid').style.display=$('grid').checked&&zoom>=5&&view!=='animation'?'block':'none'
}
function centerArt(){
 const v=$('viewport'),b=scopeBox()
 panX=Math.floor((v.clientWidth-b.w*zoom)/2);panY=Math.floor((v.clientHeight-b.h*zoom)/2);placeBoard()
}
function resizeViewport(){
 const vp=$('viewport')
 if(!vp?.clientWidth||!layers.length||!frames.length)return
 if(layout.fit){
  const b=scopeBox(),z=Math.min((vp.clientWidth-24)/b.w,(vp.clientHeight-24)/b.h,96)
  zoom=z>=2?Math.floor(z):Math.max(.015625,z)
  centerArt()
 }else{keepVisible();placeBoard()}
}
function fitArt(){
 layout.fit=true;resizeViewport();persistLayout()
}
function zoomAt(next,x,y){
 const v=$('viewport'),r=v.getBoundingClientRect()
 x=x??r.width/2;y=y??r.height/2
 let scale=clamp(next,.015625,128)
 ;[panX,panY]=ViewportController.anchor(panX,panY,zoom,x,y,scale)
 zoom=scale;layout.zoom=scale;layout.fit=false;placeBoard();persistLayout()
}
function wheelScale(e){
 e.preventDefault()
 const r=$('viewport').getBoundingClientRect()
 const z=ViewportController.step(zoom,e.deltaY<0,.015625,128)
 if(z)zoomAt(z,e.clientX-r.left,e.clientY-r.top)
}
function stopPlayback(){
 clearTimeout(timer);timer=0
 if($('playBtn'))$('playBtn').textContent='▶ Пуск'
}
function mode(next,run=false){
 stopPlayback()
 view=next;mask=null;drag=null;lastPoint=null
 for(const k of ['sheet','frame','animation'])$(k+'Btn').classList.toggle('active',k===view)
 $('drawing').dataset.mode=view
 $('pixels').style.cursor=view==='animation'?'grab':'crosshair'
 $('directionFilter').hidden=view!=='animation'
 paint();resizeViewport();centerArt();if(frames.length&&$('transform48'))transform48()
 if(run)play()
}
function toggleFocus(){
 if(focusMode&&document.fullscreenElement){document.exitFullscreen().catch(()=>{});return}
 focusMode=!focusMode;focusStyle()
 if(focusMode&&document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>say('Развёрнуто внутри окна. Esc — выход.'))
}
function focusStyle(){
 document.body.classList.toggle('immersive',focusMode)
 $('fastTool').value=$('tool').value;$('fastColor').value=$('color').value
 $('fullBtn').textContent=focusMode?'↙ Выйти  Esc':'⛶  Экран'
 requestAnimationFrame(()=>{setLayout();resizeViewport()})
}
function bindViewport(on){
 const v=$('viewport')
 on(v,'wheel',wheelScale,{passive:false})
 on(v,'pointerdown',e=>{
  if(e.button!==1&&!(e.button===0&&(spaceDown||view==='animation'||e.target!==$('pixels'))))return
  if(drag)return
  e.preventDefault();e.stopPropagation()
  panDrag=[e.clientX-panX,e.clientY-panY];v.setPointerCapture(e.pointerId);v.classList.add('panning')
 },true)
 on(v,'pointermove',e=>{
  if(panDrag){
   panX=e.clientX-panDrag[0];panY=e.clientY-panDrag[1];layout.fit=false;layout.zoom=zoom;placeBoard();return
  }
  const [x,y]=point(e),b=scopeBox()
  $('coord').textContent=x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h?'X '+x+'   Y '+y:''
 })
 on(v,'lostpointercapture',()=>{if(panDrag)persistLayout();panDrag=null;v.classList.remove('panning');drag=null})
 on(v,'pointercancel',()=>{drag=null;panDrag=null})
 on(window,'blur',()=>{spaceDown=false;panDrag=null;drag=null})
 on(document,'fullscreenchange',()=>{focusMode=!!document.fullscreenElement;focusStyle()})
 on(window,'keydown',e=>{
  if($('modal').open||$('drawing').hidden||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
  const key=e.code
  const command=ViewportController.keys(e)
  if(command){e.preventDefault();e.stopImmediatePropagation();if(command==='fit')fitArt();else zoomAt(ViewportController.step(zoom,command==='in',.015625,128));return}
  if(e.ctrlKey&&['KeyZ','KeyY'].includes(key)){
   e.preventDefault();e.stopImmediatePropagation()
   const redo=key==='KeyY'||e.shiftKey
   if((redo?futurePx:historyPx).length)restorePx(redo);else historyStep(redo)
   return
  }
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(key==='Space'){spaceDown=true;e.preventDefault();return}
  if(e.repeat)return
  let fn={KeyF:fitArt,KeyC:centerArt,Digit1:()=>zoomAt(1),KeyT:()=>fold('Bottom'),KeyP:play,BracketLeft:()=>stepBy(-1),BracketRight:()=>stepBy(1),Escape:()=>{if(focusMode)toggleFocus()},F11:toggleFocus,Tab:()=>{let hide=!(layout.hideLeft&&layout.hideRight);layout.hideLeft=layout.hideRight=hide;setLayout();persistLayout(true)}}[key]
  if(fn){e.preventDefault();fn()}
 },true)
 on(window,'keyup',e=>{if(e.code==='Space')spaceDown=false})
}
function drawStrip(){
 const strip=$('strip')
 if(!strip||!layers.length||!frames.length)return
 const m=merged()
 const visibleStart=Math.max(0,Math.floor(strip.scrollLeft/66)-2),end=visibleStart+Math.ceil(strip.clientWidth/66)+6
 for(let i=visibleStart;i<Math.min(frames.length,end);i++){
  let f=frames[i],c=strip.children[i]?.querySelector('canvas');if(!c)continue
  const z=Math.min(96/f.w,144/f.h,1)
  c.width=Math.max(1,Math.round(f.w*z));c.height=Math.max(1,Math.round(f.h*z))
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(m,f.x,f.y,f.w,f.h,0,0,c.width,c.height)
 }
}
function updateStrip(){
 const strip=$('strip'),k=JSON.stringify(frames)
 if(k!==thumbCache||strip.children.length!==frames.length){
  thumbCache=k
  strip.innerHTML=frames.map((v,i)=>`<button draggable="true" title="Кадр ${i+1} · направление ${v.dir} · ${v.ms} мс" data-index="${i}"><span>${i+1} <small>↗${v.dir}</small></span><canvas></canvas><span>${v.ms} мс</span></button>`).join('')
  for(const b of strip.children){
   b.onclick=()=>{stopPlayback();pos=+b.dataset.index;timeline()}
   b.ondblclick=()=>mode('frame')
   b.ondragstart=e=>{stopPlayback();e.dataTransfer.setData('application/x-st-frame',b.dataset.index)}
   b.ondragover=e=>e.preventDefault()
   b.ondrop=e=>{
    e.preventDefault()
    let src=e.dataTransfer.getData('application/x-st-frame')
    if(!src||!frames[+src]||src===b.dataset.index)return
    stash(false);pos=+b.dataset.index;frames.splice(pos,0,frames.splice(+src,1)[0]);frameDirty=true;timeline()
   }
  }
  const dirs=[...new Set(frames.map(f=>f.dir))]
  if(!dirs.map(String).includes(rangeDir))rangeDir=''
  $('directionFilter').innerHTML='<option value="">Все ракурсы</option>'+dirs.map(v=>`<option value="${v}">Ракурс ${v}</option>`).join('')
  $('directionFilter').value=rangeDir
  drawStrip()
 }
 const next=strip.children[pos]
 strip.querySelector('.active')?.classList.remove('active')
 next.classList.add('active')
 if(next.offsetLeft<strip.scrollLeft||next.offsetLeft+next.offsetWidth>strip.scrollLeft+strip.clientWidth){
  strip.scrollLeft=Math.max(0,next.offsetLeft-strip.clientWidth/2);drawStrip()
 }
}
function frameUpdate(el){
 const k=el.id.slice(2),v=+el.value,f={...frames[pos],[k]:v}
 if(!Number.isFinite(v)||!el.value||!['w','h','x','y','dir','ms'].every(key=>Number.isInteger(f[key]))||f.w<=0||f.h<=0||f.x<0||f.y<0||f.x+f.w>layers[0].c.width||f.y+f.h>layers[0].c.height||f.ms<10||f.ms>8192||f.dir<0||f.dir>15){
  el.value=frames[pos][k];say('Проверьте границы кадра, ракурс и время.',true);return
 }
 stash(false);frames[pos]=f;frameDirty=true;timeline()
}
function installStudio(){
 studioEvents?.abort();observer?.disconnect()
 studioEvents=new AbortController()
 const on=(el,k,f,o={})=>el.addEventListener(k,f,{...(o===true?{capture:true}:o),signal:studioEvents.signal})
 const editor=$('drawing'),top=editor.previousElementSibling
 top.id='assetBar'
 top.parentElement.id='studioWindow'
 const [left,center,right]=editor.children
 const [bar,viewArea,transport,strip,ops]=center.children
 left.id='toolPane';right.id='previewPane';bar.id='viewBar';viewArea.id='viewport'
 $('board').removeAttribute('style')
 $('board').insertAdjacentHTML('beforeend','<canvas id="onionView"></canvas>')
 transport.id='transport';ops.id='clipOps'
 transport.children[1].id='playBtn'
 $('playBtn').textContent='▶ Пуск'
 transport.insertAdjacentHTML('beforeend','<select title="Фильтр направлений для воспроизведения" id="directionFilter" hidden></select>')
 $('directionFilter').onchange=()=>{rangeDir=$('directionFilter').value;if(rangeDir!=='')pos=frames.findIndex(f=>String(f.dir)===rangeDir);timeline()}
 const chosen=[...bar.querySelectorAll('label,#bg')]
 bar.innerHTML=`<button id="tabLeft" title="Инструменты · Tab" onclick="fold('Left')">◧ Инструменты</button>
 <div class="seg"><button id="sheetBtn" class="active" onclick="mode('sheet')">Лист</button><button id="frameBtn" onclick="mode('frame')">Кадр</button><button id="animationBtn" onclick="mode('animation',true)">Анимация</button></div>
 <button id="scaleDown" title="Уменьшить" onclick="zoomAt(ViewportController.step(zoom,false,.015625,128))">−</button><button id="scaleValue" title="Масштаб 1:1 · 1" onclick="zoomAt(1)">100%</button><button title="Увеличить" onclick="zoomAt(ViewportController.step(zoom,true,.015625,128))">+</button>
 <button title="Подогнать · F" onclick="fitArt()">Вписать</button><button title="Центрировать · C" onclick="centerArt()">Центр</button>
 <button id="tabRight" onclick="fold('Right')">Просмотр ◨</button><button id="tabBottom" title="Шкала · T" onclick="fold('Bottom')">◩ Шкала</button>
 <button id="fullBtn" title="Режим фокуса · F11" onclick="toggleFocus()">⛶ Экран</button>`
 bar.children[6].after(...chosen)
 viewArea.insertAdjacentHTML('beforeend','<div id="measure"><span id="sizeInfo"></span><span id="coord"></span></div><div id="assist">Колесо · масштаб　 /　 Пробел + мышь · сдвиг</div>')
 editor.insertAdjacentHTML('beforeend',`<div id="leftGrip" class="grip"></div><div id="rightGrip" class="grip"></div><div id="timePane"><div id="bottomGrip" class="grip"></div><div id="timeBar"></div></div>`)
 $('timeBar').append(transport,ops)
 $('timePane').append(strip)
 editor.append(viewArea);center.remove();top.after(bar)
 bar.className='studio-controls';editor.className='bench'
 splitter($('leftGrip'),'left',1);splitter($('rightGrip'),'right',-1);splitter($('bottomGrip'),'bottom',-1)
 $('strip').onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();strip.scrollLeft+=e.deltaY}}
 $('strip').onscroll=()=>requestAnimationFrame(drawStrip)
 $('loop').onchange=()=>{frameDirty=true;externalDirty=true;flag()}
 $('clipName').onchange=$('loop').onchange
 const fast=document.createElement('div');fast.id='focusTools'
 fast.innerHTML='<select id="fastTool" aria-label="Инструмент"></select><select id="fastColor" aria-label="Цвет"><option value="#000000">Чёрный</option><option value="#ffffff">Белый</option></select><button id="fastUndo" title="Отменить">↶</button><button id="fastRedo" title="Повторить">↷</button>'
 bar.insertBefore(fast,$('fullBtn'))
 $('fastTool').innerHTML=$('tool').innerHTML
 $('fastUndo').onclick=()=>restorePx(false);$('fastRedo').onclick=()=>restorePx(true)
 for(const [id,key] of [['fastTool','tool'],['fastColor','color']])$(id).onchange=()=>{$(key).value=$(id).value;$(key).dispatchEvent(new Event('change'))}
 const t=$('tool')
 const tools=document.createElement('div');tools.id='pencils'
 tools.innerHTML=[...t.options].map((o,i)=>`<button class="pencil" onclick="$('tool').selectedIndex=${i};$('tool').dispatchEvent(new Event('change'))">${o.text}</button>`).join('')
 t.after(tools);t.hidden=true
 const syncTools=()=>[...tools.children].forEach((b,i)=>b.classList.toggle('active',i===t.selectedIndex))
 for(const k of ['tool','brush','color','bg','checker','grid','onion','speed']){
  const el=$(k),field=el.type==='checkbox'?'checked':'value'
  el[field]=layout[k];if(k==='tool'&&el.selectedIndex<0)el.selectedIndex=0
  el.addEventListener('change',()=>{layout[k]=el[field];syncTools();persistLayout()})
 }
 syncTools()
 $('brush').title='Размер кисти в пикселях'
 $('onion').onchange=()=>{paint();showFrame()}
 $('toolPane').querySelector('h3').innerHTML='Пиксели <button title="Свернуть" onclick="fold(\'Left\')">‹</button>'
 $('previewPane').querySelector('h3').innerHTML='Анимация <button title="Свернуть" onclick="fold(\'Right\')">›</button>'
 const pn=$('previewPane')
 pn.querySelector('details:last-child').open=false
 $('clipOps').querySelector('button[onclick="png(sheet(true))"]').onclick=()=>savePNG('frame')
 $('clipOps').querySelector('button[onclick="png(sheet(false))"]').onclick=()=>savePNG('sheet')
 top.querySelector('button[onclick="png(merged())"]').onclick=()=>savePNG('all')
 bindViewport(on)
 observer=new ResizeObserver(()=>{resizeViewport();drawStrip()})
 observer.observe(viewArea);observer.observe(strip)
 on(window,'resize',()=>setLayout())
 on(window,'pagehide',()=>{
  clearTimeout(layoutTimer)
  fetch('api',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Sancr':'1'},body:JSON.stringify({op:'studioLayout',layout})}).catch(()=>{})
 })
 zoom=layout.zoom;view='sheet';thumbCache=null;rangeDir=''
 setLayout()
}
function studioPaint(m){
 const c=$('pixels'),f=scopeBox(),v=$('board'),g=c.getContext('2d')
 if(c.width!==f.w)c.width=f.w
 if(c.height!==f.h)c.height=f.h
 g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false
 const src=$('before').checked?original:m
 const offX=view==='animation'?Math.round(f.w/2-f.px+f.dx):0
 const offY=view==='animation'?Math.round((f.h===112?105:f.h)-f.py+f.dy):0
 g.drawImage(src,f.x,f.y,f.w,f.h,offX,offY,f.w,f.h)
 if(mask&&view!=='animation'){g.save();g.translate(-f.x,-f.y);g.strokeStyle='#ffcb69';g.lineWidth=1/zoom;g.setLineDash([4/zoom,3/zoom]);g.stroke(mask.path);g.restore()}
 const onion=$('onionView')
 onion.width=f.w;onion.height=f.h
 if(view==='frame'&&$('onion').checked){
  const o=onion.getContext('2d');o.imageSmoothingEnabled=false;o.globalAlpha=.22
  for(let a of [frames[pos-1],frames[pos+1]])if(a&&f.dir===a.dir)o.drawImage(m,a.x,a.y,a.w,a.h,Math.round(a.dx-f.dx+f.px-a.px),Math.round(a.dy-f.dy+f.py-a.py),a.w,a.h)
 }
 v.style.background=$('checker').checked?'repeating-conic-gradient(#3a444e 0 25%,#29333d 0 50%) 0 0/16px 16px':$('bg').value
 placeBoard()
}
function stepFrame(n){
 const d=view==='animation'?rangeDir:''
 for(let i=0;i<frames.length;i++){
  pos=(pos+n+frames.length)%frames.length
  if(d===''||String(frames[pos].dir)===d)break
 }
 mask=null;lastPoint=null;timeline()
}
function runAnimation(){
 if(timer)return stopPlayback()
 if(layout.hideBottom)fold('Bottom')
 if(view!=='animation')mode('animation')
 const list=frames.map((_,i)=>i).filter(i=>rangeDir===''||String(frames[i].dir)===rangeDir)
 if(!list.length)return
 if(!list.includes(pos)||$('loop').value==='once'&&pos===list.at(-1))pos=list[0]
 dir=1;timeline()
 function tick(){
  if(!document.contains($('sample')))return stopPlayback()
  const end=pos===list.at(-1)
  if(end&&$('loop').value==='once')return stopPlayback()
  if($('loop').value==='ping'){if(end)dir=-1;else if(pos===list[0])dir=1}
  else dir=1
  stepFrame(dir)
  timer=setTimeout(tick,Math.max(12,frames[pos].ms/+$('speed').value))
 }
 $('playBtn').textContent='Ⅱ Пауза'
 timer=setTimeout(tick,Math.max(12,frames[pos].ms/+$('speed').value))
}
