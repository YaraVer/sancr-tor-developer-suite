'use strict'
// Run the unmodified Studio drawing, layer, frame and animation code.
;(()=>{
 if(!parent.ArtLink)return
 const link=parent.ArtLink
 const cfg=link.config()
 const native=api
 api=async(op,q={})=>op==='studioLayout'?native('webStudio',{action:op,...q}):['studioEncode','studioDecode'].includes(op)?native('webStudio',{action:op,...q}):Promise.reject(Error('Команда доступна в исходном проекте Native.'))
 source=cfg.chosen
 let cur=null
 R={manifest:{projectId:cfg.path},writable:['studio'],blocked:[],status:'HTML',issues:[],operations:{}}
 state={app:'SancrAssetStudio',path:cfg.path,report:R,assets:Object.fromEntries(cfg.keys.map(n=>[n,{}])),data:{studio:{clips:{},profiles:{},images:{}},anchors:{},characters:{}}}
 dependencies48=()=>({message:'Рисунок привязывается к выбранному ресурсу HTML-проекта. Исходные пиксели сохраняются.'})
 connect=()=>link.file()
 diagnose=()=>say(cfg.name+' · '+cfg.path)
 openArt=async name=>{
  if(writing||(externalDirty||frameDirty)&&!confirm('Закрыть несохранённый рисунок?')){$('asset').value=source;return false}
  const ticket=++artSeq
  const data=await link.read(name),c=await decodeRGBA(data.src)
  if(ticket!==artSeq)return false
  if(data.saved&&data.type==='@sprites'){
   const raw=Uint8ClampedArray.from(atob(data.saved.image),v=>v.charCodeAt(0))
   c.getContext('2d').putImageData(new ImageData(raw,64,80),0,0)
   rgbaSources.set(c,{raw,display:sampleData(c)})
  }
  cur={...data,w:c.width,h:c.height,name}
  $('asset').value=name;setImage(c,name)
  if(data.saved){
   const pack=data.saved.layers
   const docs=await Promise.all(pack.layers.map(async({png,...rest})=>({...rest,c:await decodeRGBA(png)})))
   if(ticket!==artSeq)return false
   if(docs.length&&docs.every(v=>v.c.width===c.width&&v.c.height===c.height)){
    const prev=layers;layers=docs
    if(!composite().every((v,i)=>actual(c)[i]===v)){layers=prev;return say('Слои отличаются от сохранённой картинки.',true)}
    active=Math.min(pack.active||0,layers.length-1)
    if(pack.frames?.length&&pack.frames.every(ArtDesk.validFrame)){frames=pack.frames;pos=0;$('loop').value=pack.mode;$('clipName').value=pack.name;timeline()}
    paint()
   }
  }
  externalDirty=pixelDirty=frameDirty=false;flag()
  return true
 }
 stage=async()=>{
  if(writing||!cur)return false
  if(cur.w!==layers[0].c.width||cur.h!==layers[0].c.height)throw Error('Для замены сохраните исходный размер '+cur.w+' × '+cur.h+'. Другой размер можно скачать как PNG.')
  writing=true
  try{
   const pixels=composite(),data=await layerDoc()
   let image
   if(cur.type==='@sprites')image=btoa(String.fromCharCode(...pixels))
   else image=(await encodeRGBA(merged(),pixels)).url.split(',')[1]
   externalDirty=pixelDirty=frameDirty=false;P={}
   link.stage(cur.name,image,data)
   flag();say('В черновике · '+cur.name)
   return true
  }finally{writing=false}
 }
 keepClip=stage
 save=async()=>{if(!webArt.pending()||await stage())await link.review()}
 historyStep=v=>link.history(v)
 function compare(){
  if(!cur)return
  const box=document.createElement('div')
  popup('Примерка · '+cur.name,'<div id="variants" style="display:flex;flex-wrap:wrap;gap:12px"></div>')
  const i=cur.key.split('/')[0]
  const pair=cfg.keys.filter(n=>n.startsWith('Герой '+(+i+1)+' · '))
  for(const n of pair.length?pair:[cur.name]){
   const entry=document.createElement('figure');entry.textContent=n;$('variants').append(entry)
   link.read(n).then(async data=>{
    let c=await decodeRGBA(data.src)
    if(n===cur.name)c=merged()
    else if(data.saved&&data.type==='@sprites')c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(data.saved.image),x=>x.charCodeAt(0)),64,80),0,0)
    c.style.cssText='display:block;width:192px;max-width:100%;image-rendering:pixelated';entry.append(c)
   })
  }
 }
 refresh=async()=>{
  if(externalDirty&&!confirm('Перечитать рисунок?'))return
  externalDirty=false;await start()
  const controls=$('assetBar')
  const put=Workbench.button('В проект',stage)
  controls.append(put)
  for(const el of document.querySelectorAll('button')){
   const text=el.textContent.trim()
   if(text==='Примерка'||text==='Проверка креплений')el.onclick=compare
   if(text==='Сохранить проект')el.onclick=save
   if(text==='Привязать версию'||text==='Копия PNG')el.onclick=stage
  }
  $('status').textContent=cfg.name
 }
 window.webArt={pending:()=>!!(externalDirty||frameDirty||writing),stage,reload:()=>openArt(cur?.name||source)}
})()

