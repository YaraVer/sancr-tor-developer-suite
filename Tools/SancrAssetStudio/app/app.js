editor='studio'
let source='characters/pixel/celestina_walk.png',hero='celestina',frames=[],pos=0,zoom=4,layers=[],active=0,historyPx=[],futurePx=[],timer=0,dir=1,base,mask,clip,drag,original,lastPoint,palette='#bd7943',drawTool='Карандаш',pathPts=[],fitImage='characters/fittings/sword.png',anim='walk',layerGhost=false
const studio=()=>P.studio||state.data.studio
const put=fn=>change(p=>fn(p.studio??=clone(state.data.studio)))
const inputs=(o,fn)=>Object.entries(o).filter(([k,v])=>Number.isFinite(v)&&/^[a-z0-9_]+$/i.test(k)).map(([k,v])=>`<label>${h(ArtDesk.labels[k]||k)}<input type="number" id="p_${k}" value="${v}" step="any" onchange="${fn}"></label>`).join(' ')
const num=k=>+$('p_'+k).value
function surface(w,h){
 let c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').imageSmoothingEnabled=false;return c
}
function duplicate(c){let v=surface(c.width,c.height);v.getContext('2d').drawImage(c,0,0);if(rgbaSources.has(c))rgbaSources.set(v,rgbaSources.get(c));return v}
function layer(c){return {c,show:true,lock:false,alpha:1}}
function merged(){
 let c=surface(layers[0].c.width,layers[0].c.height),g=c.getContext('2d')
 for(let l of layers)if(l.show){g.globalAlpha=l.alpha;g.drawImage(l.c,0,0)}
 return c
}
const snapshotPx=()=>({frames:clone(frames),pos,frameDirty,mode:$('loop').value,layers:layers.map(l=>({...l,c:duplicate(l.c)})),active})
function stash(pixel=true){
 if(pixel)pixelDirty=true
 historyPx.push(snapshotPx());if(historyPx.length>Math.min(25,Math.max(2,Math.floor(24000000/(base.width*base.height*layers.length)))))historyPx.shift()
 futurePx=[];externalDirty=true;flag()
}
function restorePx(redo){
 let a=redo?futurePx:historyPx;if(!a.length)return
 ;(redo?historyPx:futurePx).push(snapshotPx())
 let s=a.pop();layers=s.layers;active=s.active;pixelDirty=true;frames=s.frames;pos=s.pos;frameDirty=s.frameDirty;$('loop').value=s.mode;mask=null;externalDirty=true;flag();timeline();paint();transform48()
}
function paint(){
 if(!frames[pos])return
 studioPaint(merged())
 if(!drag)drawStrip()
 $('layerList').innerHTML=layers.map((l,i)=>`<div><button class="${i===active?'active':''}" onclick="active=${i};paint()">${i+1}</button> <label><input type="checkbox" ${l.show?'checked':''} onchange="stash();layers[${i}].show=this.checked;paint()">Вид</label> <label><input type="checkbox" ${l.lock?'checked':''} onchange="stash();layers[${i}].lock=this.checked">Замок</label><input style="width:96px" type="range" min="0" max="1" step=".05" value="${l.alpha}" onchange="stash();layers[${i}].alpha=+this.value;paint()"></div>`).reverse().join('')
 showFrame()
}
function setImage(c,key){
 stopPlayback();pixelDirty=false;frameDirty=false;rangeDir='';thumbCache=null;lastPoint=null;source=key;original=duplicate(c);base=c;layers=[layer(c)];historyPx=[];futurePx=[];active=0;mask=null;externalDirty=false;flag()
 let native=c.height===448&&/_(walk|idle)\.png$/.test(key)
 let w=native?80:c.width,ht=native?112:c.height
 zoom=layout.zoom
 $('spec').innerHTML=inputs({W:w,H:ht,Cols:c.width/w,Rows:c.height/ht,X:0,Y:0,GapX:0,GapY:0,FPS:7.142857},'')
 $('clipName').value=native?key.split('/').pop().replace('_walk.png','.walk').replace('_idle.png','.idle'):'clip'
 let old=studio().clips[$('clipName').value]
 if(old?.asset===key){frames=clone(old.frames);$('loop').value=old.mode;pos=0;timeline()}else slice(true)
 mode('sheet');$('uses48').textContent=dependencies48().message;transform48();ArtDesk.update();say((key?.split('/').pop()||'Новая картинка')+' · '+c.width+' × '+c.height)
}
async function openArt(k){
 if(writing||externalDirty&&!confirm('Отбросить несведённые изменения рисунка?')){$('asset').value=source;return false}
 const ticket=++artSeq,src=studio().images[k]||k
 stopPlayback()
 try{
  const blob=P.images?.[src]||await (await fetch(asset(src))).blob()
  const c=await decodeRGBA(blob)
  if(ticket!==artSeq)return false
  $('asset').value=k;setImage(c,k)
  await reopenLayers(k,src)
  return true
 }catch(e){$('asset').value=source;fail(e);return false}
}
function slice(initial=false){
 let a=[],cols=num('Cols'),rows=num('Rows'),w=num('W'),ht=num('H')
 if(![cols,rows,w,ht].every(n=>Number.isInteger(n)&&n>0)||cols*rows>2048||num('FPS')<=0)return say('Проверьте сетку',true)
 for(let i=0;i<cols*rows;i++){
  let col=$('order').checked?Math.floor(i/rows):i%cols,row=$('order').checked?i%rows:Math.floor(i/cols)
  a.push({x:num('X')+col*(w+num('GapX')),y:num('Y')+row*(ht+num('GapY')),w,h:ht,ms:Math.round(1000/num('FPS')),dir:row,px:w/2,py:ht===112?105:ht,dx:0,dy:0})
 }
 if(a.some(f=>![f.x,f.y].every(Number.isInteger)||f.x<0||f.y<0||f.x+w>layers[0].c.width||f.y+ht>layers[0].c.height))return say('Кадры выходят за границы листа',true)
 if(!initial){stopPlayback();stash(false);frameDirty=true}
 frames=a;pos=0;timeline()
}
function timeline(){
 updateStrip()
 $('frameMeta').innerHTML=inputs(frames[pos],"frameUpdate(this)")
 if(view!=='sheet'){studioPaint(merged());resizeViewport()}
 showFrame()
}
function showFrame(){
 if(!frames[pos])return
 const f=frames[pos],m=merged(),c=$('sample'),g=c.getContext('2d')
 c.width=Math.min(2048,f.w+40);c.height=Math.min(2048,f.h+40);c.style.width=Math.min(290,c.width*2)+'px'
 g.imageSmoothingEnabled=false
 function place(q,a){if(!q)return;g.globalAlpha=a;g.drawImage(m,q.x,q.y,q.w,q.h,20+q.dx+f.w/2-q.px,20+q.dy+(f.h===112?105:f.h)-q.py,q.w,q.h)}
 if($('onion').checked){place(frames[pos-1],.24);place(frames[pos+1],.24)}
 place(f,1);g.fillStyle='#fcb973';g.fillRect(20+f.w/2,20+(f.h===112?105:f.h),2,2)
 $('time').textContent=(pos+1)+' / '+frames.length+' · '+f.ms+' мс · направление '+f.dir
}
function stepBy(n){stopPlayback();stepFrame(n)}
function play(){runAnimation()}
function rearrange(op){
 stopPlayback();stash(false);frameDirty=true
 if(op==='copy')frames.splice(pos,0,clone(frames[pos]))
 else if(op==='delete'&&frames.length>1)frames.splice(pos,1)
 else if(typeof op==='number'&&frames[pos+op]){let f=frames.splice(pos,1)[0];pos+=op;frames.splice(pos,0,f)}
 pos=Math.min(pos,frames.length-1);externalDirty=true;flag();timeline()
}
function sheet(single){
 const cols=single?1:Math.max(1,num('Cols')),list=single?[frames[pos]]:frames,w=list[0].w,ht=list[0].h
 if(!list.every(v=>v.w===w&&v.h===ht)||w*ht*cols*Math.ceil(list.length/cols)>16777216)return say('Различаются размеры или лист больше 16 Мп',true)
 let c=surface(w*cols,ht*Math.ceil(list.length/cols)),g=c.getContext('2d'),m=merged()
 list.forEach((v,i)=>g.drawImage(m,v.x,v.y,v.w,v.h,i%cols*w,Math.floor(i/cols)*ht,w,ht));return c
}
function png(c){c?.toBlob(b=>download('sancr.png',b))}
async function version(c){
 const {key:k,url}=await encodeRGBA(c,composite())
 if(!state.assets[k])change(p=>(p.images??={})[k]=url,false)
 return k
}
async function stage(override=false){
 if(writing)return
 const m=layers[0].c
 if(override&&!confirm(dependencies48().message+'\nПодготовить привязки?'))return
 if(override&&(!state.assets[source]||m.width!==state.assets[source].w||m.height!==state.assets[source].h)){say('Размер отличается или нет исходника. Доступна копия.',true);return}
 writing=true;root.classList.add('busy')
 try{
  const id=await version(m)
  const doc=await layerDoc()
  await api('studioDocument',{key:await documentKey(override?source:id,id),doc})
  if(override){
   const all=[source,...dependencies48().linked]
   put(x=>{for(const key of all)if(key!==id)x.images[key]=id})
  }
  pixelDirty=false;externalDirty=frameDirty;flag();say('Подготовлен '+id+'. Нажмите «Сохранить».'+(frameDirty?' Для клипа нажмите «В проект».':''));return id
 }finally{writing=false;root.classList.remove('busy')}
}
async function keepClip(){
 let name=$('clipName').value.trim()
 if(!/^[\wа-яё.-]+$/i.test(name))throw Error('Задайте имя клипа')
 const k=source&&state.assets[source]?source:await stage()
 if(!k)return
 put(x=>x.clips[name]={...x.clips[name],asset:k,frames:clone(frames),mode:$('loop').value})
 if(frameDirty){frameDirty=false;externalDirty=pixelDirty;flag()}
 say('Клип подготовлен. Для выгрузки правок рисунка подготовьте PNG отдельно.')
}
function point(e){
 let r=$('pixels').getBoundingClientRect(),f=scopeBox()
 return [f.x+Math.floor((e.clientX-r.left)*f.w/r.width),f.y+Math.floor((e.clientY-r.top)*f.h/r.height)]
}
function brush(g,a,b){
 g.fillStyle=$('color').value
 let n=Math.max(1,Math.min(256,+$('brush').value)),[x,y]=a,dx=b[0]-x,dy=b[1]-y,l=Math.max(1,Math.abs(dx),Math.abs(dy))
 for(let i=0;i<=l;i++)g[drawTool==='Ластик'?'clearRect':'fillRect'](Math.round(x+i*dx/l),Math.round(y+i*dy/l),n,n)
}
function colorOp(g,x,y,all=false){
 let w=g.canvas.width,H=g.canvas.height,b=g.getImageData(0,0,w,H),a=new Uint32Array(b.data.buffer),seed=x+y*w,old=a[seed],n=parseInt($('color').value.slice(1),16)
 const next=(0xff000000|((n&255)<<16)|(n&65280)|(n>>16))>>>0
 if(old===next)return
 const f=scopeBox(),inside=i=>i%w>=f.x&&i%w<f.x+f.w&&Math.floor(i/w)>=f.y&&Math.floor(i/w)<f.y+f.h
 const q=[seed];function mark(i){if(inside(i)&&a[i]===old){a[i]=next;q.push(i)}}
 if(all){for(let i=0;i<a.length;i++)if(inside(i)&&a[i]===old)a[i]=next}
 else while(q.length){let i=q.pop();a[i]=next;if(i%w)mark(i-1);if(i%w<w-1)mark(i+1);if(i>=w)mark(i-w);if(i<a.length-w)mark(i+w)}
 g.putImageData(b,0,0)
}
function selectRegion(pts){
 let xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x+1,ht=Math.max(...ys)-y+1,p=new Path2D()
 if(drawTool==='Лассо'){for(let a of pts)p.lineTo(...a);p.closePath()}else p.rect(x,y,w,ht)
 mask={path:p,x,y,w,ht}
}
function copyRegion(){
 let c=layers[active].c;if(!mask){clip=duplicate(c);return}
 const {path,x,y,w,ht}=mask;clip=surface(w,ht);const g=clip.getContext('2d');g.translate(-x,-y);g.clip(path);g.drawImage(c,0,0)
}
function pointer(e){
 if(writing||view==='animation'||$('before').checked||panDrag||e.type==='pointerdown'&&e.button!==0)return
 const f=scopeBox()
 const g=layers[active].c.getContext('2d')
 g.save()
 try{
  g.beginPath();g.rect(f.x,f.y,f.w,f.h);g.clip()
  applyPointer(e)
 }finally{g.restore()}
}
function applyPointer(e){
 const l=layers[active],g=l.c.getContext('2d'),b=point(e)
 const f=scopeBox()
 b[0]=clamp(b[0],f.x,f.x+f.w-1);b[1]=clamp(b[1],f.y,f.y+f.h-1)
 if(l.lock||!l.show)return
 if(e.type==='pointerdown'){
  $('pixels').setPointerCapture(e.pointerId);drag=lastPoint=b;pathPts=[b];drawTool=$('tool').value
  if(drawTool==='Пипетка'){$('color').value='#'+[...g.getImageData(...b,1,1).data].slice(0,3).map(x=>x.toString(16).padStart(2,'0')).join('');drag=null;return}
  if(!['Лассо','Выделение'].includes(drawTool))stash()
  if(drawTool==='Заливка')colorOp(g,...b)
  if(drawTool==='Перенос'&&mask)copyRegion()
 }
 if(!drag)return
 if(erasers48.includes(drawTool)){
  if(e.type==='pointerdown')priorErase48=g.getImageData(f.x,f.y,f.w,f.h)
  if(priorErase48)g.putImageData(priorErase48,f.x,f.y)
  erase48(g,drag,b);if(e.type==='pointerup')priorErase48=null
 }
 if(['Карандаш','Ластик'].includes(drawTool))brush(g,lastPoint,b)
 pathPts.push(b);lastPoint=b
 if(e.type==='pointerup'){
  if(drawTool==='Линия')brush(g,drag,b)
  if(['Лассо','Выделение'].includes(drawTool))selectRegion(pathPts)
  if(drawTool==='Перенос'&&mask){
   g.save();g.clip(mask.path);g.clearRect(0,0,l.c.width,l.c.height);g.restore();g.drawImage(clip,mask.x+b[0]-drag[0],mask.y+b[1]-drag[1]);mask=null
  }
  drag=null
 }
 paint()
}
function raster(op,newW,newH){
 if(view==='frame'&&['flipX','flipY'].includes(op))return adjustFrame48(op)
 if(view==='animation')return say('Выберите кадр или лист для редактирования.')
 if(view==='frame'&&['crop','resize','size','rotate','flipX','flipY'].includes(op))return say('Преобразования листа доступны в режиме «Лист».')

 const l=layers[active],c=l.c,g=c.getContext('2d')
 if(l.lock&&op!=='new')return
 if(op==='copy')return copyRegion()
 if(op==='crop'&&!mask)return
 if(op==='colors')return paletteView()
 stash()
 if(op==='paste'&&clip){const f=scopeBox();g.save();g.beginPath();g.rect(f.x,f.y,f.w,f.h);g.clip();g.drawImage(clip,mask?.x??f.x,mask?.y??f.y);g.restore()}
 if(op==='replace')colorOp(g,...(lastPoint||[scopeBox().x,scopeBox().y]),true)
 if(op==='new'||op==='dup'){layers.push(layer(op==='dup'?duplicate(c):surface(c.width,c.height)));active=layers.length-1}
 if(op==='del'&&layers.length>1){layers.splice(active,1);active=0}
 if(op==='up'&&active<layers.length-1){layers.splice(active+1,0,layers.splice(active,1)[0]);active++}
 if(['flipX','flipY','rotate','resize','size','crop'].includes(op)){
  let w=c.width,ht=c.height
  if(op==='resize'||op==='size'){w=newW??+prompt('Ширина',w);ht=newH??+prompt('Высота',ht)}
  if(op==='rotate')[w,ht]=[ht,w]
  if(op==='crop'){w=mask.w;ht=mask.ht}
  if(w<1||ht<1||w*ht>16777216||!Number.isInteger(w)||!Number.isInteger(ht))return
  if(layers.some(v=>v.lock))return say('Разблокируйте слои',true)
  for(const v of layers){
   const z=surface(w,ht),q=z.getContext('2d')
   if(op==='flipX'){q.translate(w,0);q.scale(-1,1)}
   if(op==='flipY'){q.translate(0,ht);q.scale(1,-1)}
   if(op==='rotate'){q.translate(w,0);q.rotate(Math.PI/2)}
   if(op==='crop')q.translate(-mask.x,-mask.y)
   q.drawImage(v.c,0,0,op==='resize'?w:v.c.width,op==='resize'?ht:v.c.height)
   const src=actual(v.c),rgba=new Uint8ClampedArray(w*ht*4),sw=v.c.width,sh=v.c.height
   for(let y=0;y<ht;y++)for(let x=0;x<w;x++){
    let ox=x,oy=y
    if(op==='flipX')ox=sw-1-x
    if(op==='flipY')oy=sh-1-y
    if(op==='rotate'){ox=y;oy=sh-1-x}
    if(op==='crop'){ox+=mask.x;oy+=mask.y}
    if(op==='resize'){ox=Math.floor((x+.5)*sw/w);oy=Math.floor((y+.5)*sh/ht)}
    if(ox<sw&&oy<sh){
     const j=(oy*sw+ox)*4
     rgba.set(src.subarray(j,j+4),(y*w+x)*4)
    }
   }
   q.putImageData(new ImageData(rgba,w,ht),0,0);rgbaSources.set(z,{raw:rgba,display:sampleData(z)});v.c=z
  }
  if(op==='resize'&&(w!==c.width||ht!==c.height)){
   const scaled=(n,r)=>Math.round(n*r)
   const sx=w/c.width,sy=ht/c.height
   for(const f of frames){
    let xx=Math.min(w-1,scaled(f.x,sx)),yy=Math.min(ht-1,scaled(f.y,sy))
    f.w=Math.max(1,scaled(f.x+f.w,sx)-xx);f.h=Math.max(1,scaled(f.y+f.h,sy)-yy)
    f.x=xx;f.y=yy;f.px*=sx;f.py*=sy;f.dx*=sx;f.dy*=sy
   }
   frameDirty=true;timeline()
  }
  mask=null;resizeViewport();transform48()
 }
 paint()
}
function inspectFrames(){
 const a=[],m=merged(),g=m.getContext('2d')
 for(const [i,f] of frames.entries()){
  let b=g.getImageData(f.x,f.y,f.w,f.h).data,count=0,edge=0
  for(let j=3;j<b.length;j+=4)if(b[j]){count++;const k=j>>2;if(!(k%f.w)||k%f.w===f.w-1||k<f.w||k>=f.w*(f.h-1))edge++}
  if(!count||edge||f.x+f.w>m.width||f.y+f.h>m.height)a.push([i+1,count?'Край или обрезка':'Пустой',edge])
  if(i&&Math.hypot(f.px-frames[i-1].px,f.py-frames[i-1].py)>3)a.push([i+1,'Скачок опоры'])
 }
 report('Проверка '+frames.length+' кадров',a.length?a:'Нет пустых кадров, касаний границ и скачков pivot > 3 px.')
}
async function importArt(f){
 if(!f||externalDirty&&!confirm('Открыть файл вместо текущего рисунка?'))return
 if(!/^image\/(png|gif|webp)$/.test(f.type))throw Error('Выберите PNG, GIF или WebP')
 let im=await createImageBitmap(f)
 if(im.width*im.height>16777216)throw Error('Слишком большой лист')
 if(f.type==='image/gif'&&window.ImageDecoder){
  let decoder=new ImageDecoder({data:await f.arrayBuffer(),type:f.type});await decoder.tracks.ready
  let n=decoder.tracks.selectedTrack.frameCount
  if(n>1&&n*im.width*im.height<=16777216){
   const sheet=surface(im.width*n,im.height),dur=[]
   for(let i=0;i<n;i++){let frame=(await decoder.decode({frameIndex:i})).image;sheet.getContext('2d').drawImage(frame,i*im.width,0);dur.push(frame.duration/1000||120);frame.close()}
   setImage(sheet,'');$('p_W').value=im.width;$('p_Cols').value=n;slice();frames.forEach((v,i)=>v.ms=dur[i]);timeline();return
  }
 }
 setImage(await decodeRGBA(f),'');externalDirty=true;flag()
}

function fitScene(){
 return {id:'charles_room',hero:$('hero').value,pose:$('pose').value,dir:+$('direction').value,frame:$('pose').value==='walk'?+$('step').value:0}
}
function fitting(){
 const s=fitScene(),scope=$('scope').selectedIndex
 return {hero:s.hero,pose:scope===0?'*':s.pose,slot:$('slot').value,dir:scope>1?s.dir:-1,frame:scope>2?s.frame:-1}
}
function fitKey(v){return [v.hero,v.slot,v.pose,v.dir,v.frame].join(':')}
function loadFit(){
 let v=fitting(),q=studio().profiles[fitKey(v)]
 $('fitAsset').value=q?.asset||fitImage;$('flip').checked=q?.flip||false
 let props={x:0,y:0,width:15,px:.5,py:.82,angle:0,z:15,opacity:1}
 if(q)for(const k in props)props[k]=q[k]
 $('fprops').innerHTML=inputs(props,'previewFit()').replaceAll('id="p_','id="fit_');previewFit()
}
function profile(){
 const v=fitting(),k=fitKey(v);fitImage=$('fitAsset').value
 return {...studio().profiles[k],...v,asset:fitImage,flip:$('flip').checked,...Object.fromEntries(['x','y','width','px','py','angle','z','opacity'].map(a=>[a,+$('fit_'+a).value]))}
}
function previewFit(){
 if(!$('fprops')?.children.length)return
 const v=profile(),s=fitScene(),st=clone(studio())
 st.profiles[fitKey(v)]=v
 const p=state.data.anchors[s.hero].directions[s.dir].frames[s.frame][v.slot]
 const a=state.assets[v.asset]||{w:1,h:1},ht=v.width*a.h/a.w
 $('anchor').textContent='Опора '+p.join(', ')+(p[0]+v.x-v.px*v.width<0||p[0]+v.x+(1-v.px)*v.width>80||p[1]+v.y-v.py*ht<0||p[1]+v.y+(1-v.py)*ht>112?' · возможен выход за кадр':'')
 if(ready)send('sync',{scene:s,studio:st,revision:R.revision,images:P.images})
}
function keepFit(){let v=profile();put(x=>x.profiles[fitKey(v)]=v);say('Профиль подготовлен · '+fitKey(v))}
function fitView(on){
 stopPlayback()
 $('fit').style.display=on?'flex':'none';$('drawing').hidden=on;$('viewBar').hidden=on
 for(const id of ['fullBtn','tabBottom'])$(id).hidden=on
 if(!on)setLayout()
 if(on)loadFit()
}
function useSheet(){if(!source)return say('Сначала подготовьте копию и сохраните');$('fitAsset').value=source;previewFit()}
function loadClip(k){let a=studio().clips[k];if(!a)return;openArt(a.asset).then(ok=>{if(!ok)return;frames=clone(a.frames);$('clipName').value=k;$('loop').value=a.mode;pos=0;timeline()})}
start=async()=>{
 stopPlayback();observer?.disconnect();studioEvents?.abort()
 layout={...defaults,...await api('studioLayout')}
 const paths=Object.keys(state.assets)
 if(!state.data.anchors||!state.data.studio||R.blocked.includes('studio')){root.innerHTML='<div class="pad">Графика · только просмотр. <button onclick="diagnose()">Подробнее</button><hr>'+paths.map(k=>'<img style="max-width:160px" loading="lazy" src="'+asset(k)+'" title="'+h(k)+'">').join('')+'</div>';return}
 root.innerHTML=`<div style="display:flex;flex-direction:column;height:100%"><div class="tools"><button onclick="fitView(false)">Графика и клипы</button><button onclick="fitView(true)">Примерка на герое</button><select id="asset" style="max-width:330px" onchange="openArt(this.value)">${opt(paths,source)}</select><label class="btn">Импорт<input type="file" hidden accept="image/png,image/webp,image/gif" onchange="importArt(this.files[0])"></label><button onclick="stage(false)">Копия PNG</button><button onclick="stage(true)">Привязать версию</button><button onclick="png(merged())">Скачать PNG</button></div>
 <div id="drawing" class="columns scroll">
 <div class="pane side" style="width:250px"><h3>Пиксели</h3><select id="tool">${opt(['Карандаш','Ластик',...erasers48,'Выделение','Лассо','Перенос'])}</select>
 <nav><input type="color" id="color" hidden value="#000000"><input type="number" id="brush" min="1" max="256" value="1"></nav>
 <nav><button onclick="restorePx(false)">↶ Рисунок</button><button onclick="restorePx(true)">↷</button>${Object.entries({copy:'Копия',paste:'Вставка',crop:'Обрезать',resize:'Размер',size:'Холст',rotate:'90°',flipX:'↔',flipY:'↕',}).map(([k,t])=>`<button onclick="raster('${k}')">${t}</button>`).join('')}</nav>
 <hr><h3>Слои</h3><nav><button onclick="raster('new')">+</button><button onclick="raster('dup')">Копия</button><button onclick="raster('up')">↑</button><button onclick="raster('del')">×</button></nav><div id="layerList"></div><nav><button onclick="exportLayers()">Слои ↓</button><label class="btn">Слои ↑<input hidden type="file" accept=".json" onchange="importLayers(this.files[0])"></label></nav><button onclick="rigAudit()">Проверить всех героев</button><p class="muted">В проект передаётся сводный PNG. Сохраните отдельный документ со слоями до смены файла. Экипировка хранится отдельно.</p>
 </div><div class="center"><div class="tools">${[1,2,4,8,16,32].map(n=>`<button onclick="zoom=${n};paint()">${n}×</button>`).join('')}<label><input type="checkbox" id="grid" checked onchange="paint()"> Сетка</label><label><input type="checkbox" id="checker" checked onchange="paint()"> Фон</label><input id="bg" type="color" onchange="paint()"><label><input type="checkbox" id="before" onchange="paint()"> До</label></div>
 <div class="scroll" style="padding:16px"><div id="board" style="position:relative;margin:auto"><canvas id="pixels" style="cursor:crosshair;touch-action:none"></canvas><i id="pixgrid"></i></div></div>
 <div class="tools"><button onclick="stepBy(-1)">◀</button><button onclick="play()">Пуск / пауза</button><button onclick="stepBy(1)">▶</button><select id="loop">${opt(['loop','once','ping'])}</select><select id="speed">${opt([.25,.5,1,1.5,2],1)}</select><label><input type="checkbox" id="onion" onchange="showFrame()"> Калька</label></div><div id="strip" class="tools" style="max-height:114px;overflow:auto"></div>
 <div class="tools"><button onclick="rearrange(-1)">←</button><button onclick="rearrange(1)">→</button><button onclick="rearrange('copy')">Дубль</button><button onclick="rearrange('delete')">Удалить</button><button onclick="png(sheet(true))">Кадр</button><button onclick="png(sheet(false))">Лист</button><button onclick="inspectFrames()">Проверить</button><button onclick="frameDirections()">Все ракурсы</button><button onclick="timingDialog()">Диапазон</button></div>
 </div><div class="side pane" style="width:330px"><h3>Анимация</h3><canvas id="sample"></canvas><div id="time"></div><nav><input id="clipName" style="width:140px"><button onclick="keepClip()">В проект</button></nav><select onchange="loadClip(this.value)"><option value="">Клипы проекта</option>${opt(Object.keys(studio().clips))}</select>
 <details open><summary>Параметры кадра</summary><div id="frameMeta"></div></details>
 <details open><summary>Нарезка листа</summary><div id="spec"></div><label><input type="checkbox" id="order"> По столбцам</label><button onclick="slice()">Разрезать</button></details></div></div>
 <div class="columns scroll" id="fit" style="display:none"><div class="side pane" style="width:340px"><h3>Точки крепления</h3>${Object.entries({hero:Object.keys(state.data.anchors),pose:['idle','walk','attack','guard'],direction:[0,1,2,3],step:[1,2,3,4],slot:['right','left','head','neck','chest','belt','ring1','ring2'],scope:['Все состояния','Поза','Поза и направление','Один кадр']}).map(([k,a],i)=>`<label style="display:block">${['Герой','Поза','Направление','Шаг','Опора','Область'][i]} <select id="${k}" onchange="loadFit()">${opt(a)}</select></label>`).join('')}
 <hr><select id="fitAsset" onchange="previewFit()">${opt(paths,fitImage)}</select><label><input type="checkbox" id="flip" onchange="previewFit()"> Отражение</label><div id="fprops"></div><div id="anchor" class="muted"></div><nav><button class="primary" onclick="keepFit()">В профиль</button><button onclick="put(x=>delete x.profiles[fitKey(fitting())]);loadFit()">Удалить</button></nav><hr><label><input id="wardrobe" type="checkbox"> Именной костюм</label><nav><button onclick="contactSheet()">20 кадров</button></nav><label>Примерить на другом герое<select id="targetHero">${opt(Object.keys(state.data.anchors))}</select></label><button onclick="contactSheet($('targetHero').value)">Просмотр переноса</button><p>Включите позу и выберите область до правки. У героя свои опоры, для каждой позы можно переопределить смещения.</p></div><div class="center">${frame()}</div></div></div>`
 frames=[];layers=[];installStudio();install48();ArtDesk.install()
 for(let k of ['pointerdown','pointermove','pointerup'])$('pixels').addEventListener(k,pointer)
 await openArt(state.assets[source]?source:paths[0])
}
gameReady=()=>{if($('fit').style.display!=='none')previewFit()}
afterChange=()=>{if($('fit').style.display!=='none')previewFit()}
beforeSave=async()=>{
 if(writing)return false
 if(externalDirty){
  say(frameDirty?'Сначала нажмите «В проект» для клипа.':'Подготовьте рисунок через «Привязать версию» или «Копия PNG».',true)
  return false
 }
 return true
}

async function exportLayers(){download('sancr-layers.json',await layerDoc())}
async function importLayers(f){
 const doc=JSON.parse(await f.text())
 if(doc.kind!=='SancrPixels'||doc.schema!==1||!Array.isArray(doc.layers)||!doc.layers.length||doc.width*doc.height*doc.layers.length>33554432)throw Error('Нужен документ SancrPixels v1 до 32 Мп')
 const items=[]
 for(const v of doc.layers){
  if(!v.png.startsWith('data:image/png;base64,')||typeof v.alpha!=='number'||v.alpha<0||v.alpha>1)throw Error('Формат слоя')
  const image=await decodeRGBA(v.png)
  if(image.width!==doc.width||image.height!==doc.height)throw Error('Неверный размер слоя')
  items.push({c:duplicate(image),alpha:v.alpha,lock:!!v.lock,show:!!v.show})
 }
 if(!doc.frames.length||!doc.frames.every(frame=>Object.keys(frame).every(k=>['x','y','w','h','ms','px','py','dir','dx','dy'].includes(k)&&Number.isFinite(frame[k]))))throw Error('Некорректный клип')
 if(externalDirty&&!confirm('Открыть слои и закрыть текущий рисунок?'))return
 setImage(duplicate(items[0].c),Object.hasOwn(state.assets,doc.source)?doc.source:'')
 layers=items;active=clamp(doc.active||0,0,items.length-1);frames=doc.frames;pos=0;$('loop').value=doc.mode;$('clipName').value=doc.name;paint();timeline();externalDirty=true;flag()
}
async function rigAudit(){
 const stats=[]
 for(const hero of Object.keys(state.data.anchors)){
  const d=state.data.anchors[hero].directions
  for(const type of ['pixel','wardrobe'])for(const anim of ['idle','walk']){
   const k='characters/'+type+'/'+hero+'_'+anim+'.png',src=studio().images[k]||k,im=new Image()
   im.src=P.images?.[src]||asset(src);await im.decode()
   let rows=0,bad=0,jumps=0;const g=duplicate(im).getContext('2d',{willReadFrequently:true})
   for(let r=0;r<4;r++){
    let prev
    for(let f=0;f<(anim==='walk'?4:1);f++){
     const a=g.getImageData(f*80,r*112,80,112).data
     let left=80,right=-1,top=112,bottom=-1
     for(let j=3;j<a.length;j+=4)if(a[j]!==0){const x=(j>>2)%80,y=Math.floor((j>>2)/80);left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)}
     if(left<=0||right>=79||top<=0||bottom!==105)bad++
     let pt=d[r]?.frames[anim==='idle'?0:f+1]?.right
     if(!pt||(prev&&Math.hypot(pt[0]-prev[0],pt[1]-prev[1])>15))jumps++
     prev=pt;rows++
    }
   }
   stats.push([k,rows,bad,jumps].join(' · '))
  }
 }
 report('Листы · кадры · края или опора ≠105 · скачки кисти >15',stats.join('\n'))
}
function frameDirections(){
 let html=''
 for(const [i,f] of frames.entries()){
  if(f.w*f.h>4194304)continue
  const c=surface(f.w,f.h);c.getContext('2d').drawImage(merged(),f.x,f.y,f.w,f.h,0,0,f.w,f.h)
  html+='<div style="width:130px"><img style="max-width:120px;max-height:145px" src="'+c.toDataURL()+'"><br>'+String(i+1)+' · '+f.dir+' · '+f.ms+' мс</div>'
  if(i>=63)break
 }
 popup('Контрольный лист · до 64 кадров','<div class="row">'+html+'</div>')
}


// Compare positioning in the actual 80 × 112 source frames, prior to baked effects.
async function contactSheet(target=$('hero').value){
 const v={...profile(),hero:target},key=fitKey(v)
 const clothes=$('wardrobe').checked,all={...studio().profiles,[key]:v},cache=new Map()
 const load=async path=>{
  const k=studio().images[path]||path
  if(!cache.has(k)){let img=new Image();img.src=P.images?.[k]||asset(k);await img.decode();cache.set(k,img)}
  return cache.get(k)
 }
 const warnings=[],rows=[],d=state.data.anchors[target].directions
 for(let r=0;r<4;r++){
  let last={}
  for(let j=0;j<=4;j++){
   let pose=j?'walk':'idle',tiles=await load('characters/'+(clothes?'wardrobe':'pixel')+'/'+target+'_'+pose+'.png')
   let p=d[r].frames[j],points={...p,...(clothes?p.outfit:{})},chosen={}
   for(let item of Object.values(all)){
    if(item.hero!==target||!['*',pose].includes(item.pose)||![r,-1].includes(item.dir)||![j,-1].includes(item.frame))continue
    let priority=+(item.pose!=='*')+2*(item.dir>=0)+4*(item.frame>=0)
    if((chosen[item.slot]?.priority??-1)<=priority)chosen[item.slot]={item,priority}
   }
   const w=80,ht=112,pad=24,full=surface(w+pad*2,ht+pad*2),g=full.getContext('2d'),base=surface(w,ht)
   base.getContext('2d').drawImage(tiles,80*Math.max(j-1,0),112*r,w,ht,0,0,w,ht)
   const layers=[{z:0,body:true},...Object.values(chosen).map(a=>a.item)].sort((a,b)=>a.z-b.z)
   let seen=new Uint8Array(w*ht),label=pose+' '+r+' / '+j,issues=[]
   for(let piece of layers){
    if(piece.body){g.drawImage(base,pad,pad);continue}
    const pt=points[piece.slot],img=await load(piece.asset)
    if(!pt)continue
    const left=pt[0]+piece.x,top=pt[1]+piece.y,hh=piece.width*img.height/img.width
    const c=surface(full.width,full.height),q=c.getContext('2d')
    q.translate(left+pad,top+pad);q.rotate(piece.angle*Math.PI/180);q.scale(piece.flip?-1:1,1);q.globalAlpha=piece.opacity
    q.drawImage(img,-piece.width*piece.px,-hh*piece.py,piece.width,hh)
    g.drawImage(c,0,0)
    let rgba=q.getImageData(0,0,c.width,c.height).data,overlap=0,edge=0,visible=0
    for(let i=3;i<rgba.length;i+=4)if(rgba[i]){
     const x=(i>>2)%c.width-pad,y=Math.floor((i>>2)/c.width)-pad
     if(x<0||x>=w||y<0||y>=ht){edge++;continue}
     visible++;if(seen[y*w+x]++)overlap++
    }
    let prior=last[piece.slot]
    if(prior&&Math.hypot(piece.x-prior.x,piece.y-prior.y)>3)issues.push(piece.slot+' · смещение опоры > 3 px')
    if(prior&&Math.abs(piece.width/prior.width-1)>.2)issues.push(piece.slot+' · ширина изменилась > 20%')
    if(edge||!visible)issues.push(piece.slot+' · '+(visible?'за краем '+edge+' px':'вне кадра или скрыто'))
    if(overlap)issues.push(piece.slot+' · перекрытие слоёв '+overlap+' px')
    last[piece.slot]=piece
   }
   g.strokeStyle=issues.length?'#ebac68':'#758c92';g.strokeRect(pad-.5,pad-.5,w+1,ht+1)
   rows.push('<div><img style="max-width:100%;image-rendering:pixelated" src="'+full.toDataURL()+'"><div>'+h(label)+'</div></div>')
   for(let issue of issues)warnings.push(target+' · '+label+' · '+issue)
  }
 }
 const actions=[['Скачать проверку',()=>download('fit-'+target+'.json',{hero:target,profiles:all,warnings})]]
 if(target!==$('hero').value)actions.unshift(['Применить к '+target,()=>{
  if(!confirm('Записать в черновик '+key+'? Изменения попадут в проект после общего сравнения.'))return
  put(x=>x.profiles[key]=v);$('hero').value=target;$('modal').close();loadFit()
 }])
 popup('Примерка · '+target+' · 20 кадров','<p>Первая колонка — покой, остальные — шаги. Оранжевая рамка отмечает повод для проверки. Перекрытия могут быть намеренными. Рисунок тела и слои остаются раздельными.</p><div id="fitSheet" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));text-align:center">'+rows.join('')+'</div><pre>'+h(warnings.join('\n')||'Проверенные пороги не превышены')+'</pre>',actions)
}
function paletteView(){
 const c=layers[active].c,b=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 const counts=new Map()
 for(let i=0;i<b.length;i+=4)if(b[i+3]){
  let color='#'+[b[i],b[i+1],b[i+2]].map(n=>n.toString(16).padStart(2,'0')).join('')
  counts.set(color,(counts.get(color)||0)+1)
 }
 const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,128)
 popup('Палитра слоя · '+counts.size+' цветов','<p>До 128 наиболее частых цветов. Нажмите образец, чтобы выбрать цвет кисти.</p><div class="row">'+top.map(([k,n])=>`<button class="swatch" title="${k} · ${n} px" style="background:${k};min-width:38px;height:38px" onclick="$('color').value='${k}';$('modal').close()"></button>`).join('')+'</div>',[['Экспорт палитры',()=>download('palette.json',Object.fromEntries(top))]])
}
function timingRange(){
 const first=+$('frameFirst').value-1,last=+$('frameLast').value-1,direction=+$('frameDir').value,ms=+$('frameTime').value
 if(![first,last,direction,ms].every(Number.isInteger)||first<0||last<first||last>=frames.length||direction<0||direction>15||ms<10||ms>8192)throw Error('Проверьте диапазон, направление и время')
 stash(false);frameDirty=true;for(let i=first;i<=last;i++)Object.assign(frames[i],{dir:direction,ms})
 pos=first;externalDirty=true;flag();$('modal').close();timeline()
}
function timingDialog(){
 popup('Группа кадров',`<label>С <input type="number" id="frameFirst" value="${pos+1}"></label><label>По <input type="number" id="frameLast" value="${frames.length}"></label><label>Направление <input id="frameDir" type="number" value="${frames[pos].dir}"></label><label>мс <input id="frameTime" type="number" value="${frames[pos].ms}"></label>`,[['Применить к кадрам',timingRange]])
}


// Runtime uses the exact key, with a single studio.images indirection.
function dependencies48(){
 const linked=Object.entries(studio().images).filter(([,v])=>v===source).map(([k])=>k)
 const names=new Set([source,...linked]),uses=new Set()
 function walk(v,path){
  if(v&&typeof v==='object')for(const [k,q] of Object.entries(v))walk(q,path+'/'+k)
  if(typeof v==='string'&&names.has(v.replace(/^assets\//,'')))uses.add(path)
 }
 for(let [k,d] of Object.entries(state.data))if(k!=='studio')walk(d,'data/'+k+'.json')
 walk(studio(),'data/studio.json')
 for(let [id,c] of Object.entries(state.data.characters)){
  if(c.spriteKey)for(let pose of ['idle','walk'])for(let dir of ['pixel','wardrobe']){
   if(names.has('characters/'+dir+'/'+c.spriteKey+'_'+pose+'.png'))uses.add('data/characters.json/'+id+' · '+pose+' · '+dir)
  }
 }
 for(const key of names)for(const path of R.consumers?.[key]||[])uses.add(path)
 return {linked,uses:[...uses],message:['Изменится привязка в data/studio.json. Оригиналы останутся целыми.','Появится версия PNG в assets/studio и обновится index.html.',...names,...uses,'Godot обновляется через SancrGodot.'].join('\n')}
}
function transform48(){
 const c=layers[0].c,init=scopeBox()
 const wrap=$('transform48')
 if(!wrap)return
 wrap.innerHTML=`<summary>Преобразование</summary><div class="size48"><label>Ширина<input id="artW" type="number" min="1" value="${init.w}"></label><label>Высота<input id="artH" type="number" min="1" value="${init.h}"></label></div>
 <label><input id="ratio48" type="checkbox"> Вместе</label>
 <nav><button onclick="scale48()">Применить размер</button><button onclick="raster('flipX')">↔ По горизонтали</button><button onclick="raster('flipY')">↕ По вертикали</button><button onclick="clear48()">Удалить выделение</button></nav>
 <p class="muted">Кадр изменяется внутри своих границ. Лист другого размера сохраняется отдельной копией.</p>`
 for(let k of ['W','H'])$('art'+k).oninput=e=>{if($('ratio48').checked)$('art'+(k==='W'?'H':'W')).value=Math.max(1,Math.round(+e.target.value*(k==='W'?init.h/init.w:init.w/init.h)))}
}
function scale48(){
 const w=+$('artW').value,ht=+$('artH').value
 if(![w,ht].every(v=>Number.isInteger(v)&&v>0&&v<=8192)||w*ht>16777216)return say('Проверьте размер',true)
 if(view==='frame')return adjustFrame48('resize',w,ht)
 raster('resize',w,ht)
}
function adjustFrame48(op,w,ht){
 const f=frames[pos],l=layers[active]
 if(l.lock||!l.show||view!=='frame')return
 stash();w=w||f.w;ht=ht||f.h
 const x0=Math.floor((f.w-w)/2),y0=Math.floor((f.h-ht)/2),src=actual(l.c),out=new Uint8ClampedArray(src)
 for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
  const i=((y+f.y)*l.c.width+x+f.x)*4
  let a=Math.floor((x-x0+.5)*f.w/w),b=Math.floor((y-y0+.5)*f.h/ht)
  if(op==='flipX')a=f.w-1-x
  if(op==='flipY')b=f.h-1-y
  if(a<0||b<0||a>=f.w||b>=f.h){out.fill(0,i,i+4);continue}
  const j=((f.y+b)*l.c.width+f.x+a)*4
  out.set(src.subarray(j,j+4),i)
 }
 l.c.getContext('2d').putImageData(new ImageData(out,l.c.width,l.c.height),0,0)
 rgbaSources.set(l.c,{raw:out,display:sampleData(l.c)});mask=null;paint()
}
function clear48(){
 const l=layers[active]
 if(l.lock||view==='animation'||!mask)return say('Выделите часть изображения на незаблокированном слое.')
 stash();const g=l.c.getContext('2d'),f=scopeBox()
 g.save();g.clip(mask.path);g.clearRect(f.x,f.y,f.w,f.h);g.restore();mask=null;paint()
}
let priorErase48
const erasers48=['Линия 5 pt','Прямоугольник','Треугольник ▷','Треугольник ◁']
function erase48(g,a,b){
 const [x0,y0]=a,[x1,y1]=b,dx=x1-x0,dy=y1-y0
 const x=Math.min(x0,x1),y=Math.min(y0,y1),w=Math.abs(dx)+1,ht=Math.abs(dy)+1
 if(drawTool===erasers48[0]){
  const r=5*96/72/2
  for(let j=y-4;j<y+ht+4;j++)for(let i=x-4;i<x+w+4;i++){
   const t=clamp(((i-x0)*dx+(j-y0)*dy)/(dx*dx+dy*dy||1),0,1)
   if((i-x0-t*dx)**2+(j-y0-t*dy)**2<=r*r)g.clearRect(i,j,1,1)
  }
 }else if(drawTool===erasers48[1])g.clearRect(x,y,w,ht)
 else for(let j=0;j<ht;j++){
  const span=1+Math.round((w-1)*j/Math.max(1,ht-1))
  g.clearRect(drawTool===erasers48[2]?x:x+w-span,y+j,span,1)
 }
}
function remap48(){
 const from=+$('dirFrom48').value,to=+$('dirTo48').value
 if(from===to||!frames.some(f=>f.dir===from))return
 stopPlayback();stash(false)
 for(const f of frames)if(f.dir===from)f.dir=to;else if(f.dir===to)f.dir=from
 frameDirty=true;rangeDir='';timeline();paint()
}
function duration48(){
 const ms=+$('ms48').value
 if(!Number.isInteger(ms)||ms<10||ms>8192)return say('Длительность 10–8192 мс')
 stopPlayback();stash(false);frameDirty=true
 for(const f of frames)if(rangeDir===''||String(f.dir)===rangeDir)f.ms=ms
 timeline()
}
function install48(){
 $('toolPane').insertAdjacentHTML('afterbegin','<details id="transform48" open></details><details><summary>Связанные файлы</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere" id="uses48"></pre></details>')
 $('previewPane').insertAdjacentHTML('beforeend',`<details open><summary>Ракурсы и время</summary><p>Обменять направления</p>
 <nav><select id="dirFrom48">${opt([0,1,2,3],0)}</select>↔<select id="dirTo48">${opt([0,1,2,3],1)}</select><button onclick="remap48()">Обменять</button></nav>
 <label>Длительность, мс<input id="ms48" type="number" min="10" max="8192" value="140"></label>
 <button onclick="duration48()">Применить к серии</button><p>Параметр ms задаёт время отдельного кадра. Множитель скорости действует при просмотре.</p></details>`)
 $('timeBar').insertAdjacentHTML('afterbegin',`<button onclick="fold('Bottom')" title="Свернуть шкалу">⌄</button>`)
 $('color').value=layout.color==='#ffffff'?'#ffffff':'#000000'
 $('fastColor').value=$('color').value
 $('color').onchange=()=>$('fastColor').value=$('color').value
 $('color').insertAdjacentHTML('afterend',`<button title="Чёрный" onclick="ink48('#000000')">⚫</button><button title="Белый" onclick="ink48('#ffffff')">⚪</button>`)
 $('speed').title='Скорость предпросмотра'
}
function ink48(v){$('color').value=v;$('color').dispatchEvent(new Event('change'))}
