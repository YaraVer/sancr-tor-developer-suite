// Stage DOM adapter. Only a preview explicitly opened by the suite enables mutations.
const SancrToolsBridge=(()=>{
 const {info,keys,dimensions}=SANCR_CONTRACT
 const dev=typeof location!=='undefined'&&location.hash==='#sancr-dev'&&parent!==window
 let serial=0
 const revision=()=>info.sourceHash+'.'+serial
 const assert=(cond,msg)=>{if(!cond)throw Error(msg)}
 const allowed=(cap,r)=>{assert(dev&&info.capabilities.includes(cap),'Только чтение');assert(r===revision(),'Конфликт ревизии')}
 const field=k=>{
  assert(keys.includes(k),'Недоступное поле '+k)
  const a=k.split('/').slice(1),name=a.pop()
  const row=a.reduce((o,key)=>o[key],D)
  return {row,name}
 }
 function text(patch,r){
  allowed('dialogue.inline-edit',r)
  const changes=Object.entries(patch).map(([k,val])=>{
   const {row,name}=field(k)
   assert(typeof val==='string'&&val.trim()&&val.length<=30000,'Пустая строка или больше 30 000 знаков')
   return {row,name,val,k}
  })
  for(const {row,name,val,k} of changes){
   row[name]=val
   const t=S?.talk
   if(t&&k.startsWith('/scenario/'+t.key+'/options/'))for(const item of t.options)if(item.id===row.id)item.label=val
   if(t&&k.startsWith('/episodes/episodes/'+S.episodeIndex+'/choice/options/'))for(const item of t.options)if(item.id===row.id)item.label=val
   if(t&&k.endsWith('/prompt')&&episode()?.id===t.key)t.prompt=val
  }
  serial++;return revision()
 }
 function map(id,m,r){
  allowed('maps.native-objects',r)
  assert(Object.hasOwn(D.maps,id)&&m.id===id&&[m.w,m.h].every(n=>Number.isInteger(n)&&n>0&&n<=512)&&Array.isArray(m.objects)&&Array.isArray(m.walls)&&m.spawn.length===3,'Структура карты')
  for(const o of [...m.walls,...m.objects]){
   assert(typeof o.asset==='string'&&/^[\w@#./-]*$/.test(o.asset)&&(!o.id||/^[\w.-]+$/.test(o.id)),'ID объекта')
   for(const key of ['x','y','z','n','width','angle','depthOffset','pivotX','pivotY','dir'])if(o[key]!=null)assert(Number.isFinite(o[key]),key)
  }
  D.maps[id]=clone(m);serial++;return revision()
 }
 function studio(kind,entries,r){
  allowed(kind==='clips'?'animation.directional-sprites':'assets.character-fitting',r)
  assert(['profiles','clips','images'].includes(kind)&&entries&&typeof entries==='object','Структура')
  for(const [id,v] of Object.entries(entries)){
   assert(!['constructor','__proto__','prototype'].includes(id),'Ключ')
   if(kind==='profiles')assert(Object.hasOwn(D.anchors,v.hero)&&Object.hasOwn(A,v.asset)&&['x','y','width','px','py','angle','z','opacity'].every(k=>Number.isFinite(v[k])),'Профиль')
   if(kind==='clips')assert(Object.hasOwn(A,v.asset)&&v.frames.length&&v.frames.every(f=>['ms','x','y','dx','dy','w','h','px','py'].every(k=>Number.isFinite(f[k]))&&f.ms>=10),'Кадры')
   if(kind==='images')assert(Object.hasOwn(A,id)&&Object.hasOwn(A,v),'Ресурс')
  }
  D.studio[kind]=clone(entries);serial++;return revision()
 }
 function scene({id,dialog,hero,pose,dir,frame}){
  assert(dev,'Только preview')
  fresh();enter(Object.hasOwn(D.maps,id)?id:'charles_room')
  if(Object.hasOwn(D.anchors,hero))S.activeCharacter=hero
  if(Object.hasOwn(D.scenario,dialog))talk(dialog)
  const i=D.episodes.episodes.findIndex(e=>e.id===dialog)
  if(i>=0){S.episodeIndex=i;showEpisode()}
  redraw(true)
  const a=$('hero')?.querySelector('.actor')
  if(a&&hero&&[0,1,2,3].includes(dir)&&[0,1,2,3,4].includes(frame))applyPose(a,dir,frame,pose)
 }
 const api={
  getRevision:revision,getProjectInfo:()=>clone(info),getCompatibilityInfo:()=>({...clone(info),developer:dev,adapter:'sancr-dom-3'}),
  getTextCatalog:()=>keys.map(path=>{const {row,name}=field(path);return {path,value:row[name],type:path.split('/')[1]}}),
  applyTextPatch:text,getMapCatalog:()=>Object.keys(D.maps),getMap:id=>clone(D.maps[id]??null),applyMapPatch:map,
  getAssetCatalog:()=>Object.keys(A).map(id=>({id,size:dimensions[id]?.slice(),type:id.split('.').pop()})),
  exportProjectData:()=>clone(D),getDiagnostics:()=>({missingItems:D.items.items.filter(i=>!img(i.image)).map(i=>i.id),revision:revision()}),
  getAnimationCatalog:()=>clone(D.studio.clips),getAnimationClip:id=>clone(D.studio.clips[id]||null),
  getCharacterAssetProfile:id=>clone({rig:D.anchors[id],overrides:Object.values(D.studio.profiles).filter(v=>v.hero===id)}),
  applyAssetPatch:(v,r)=>studio('profiles',v,r),applyAnimationPatch:(v,r)=>studio('clips',v,r),
  getSchemaRegistry:()=>clone({versions:info.dataSchemaVersion,migrations:info.migrations})
 }
 if(dev){
  Store.write=()=>false
  const send=(type,payload)=>parent.postMessage({sancr:1,type,payload},'*')
  addEventListener('message',e=>{
   if(e.source!==parent||e.data?.sancr!==1)return
   try{
    const v=e.data.payload
    if(e.data.type==='sync'){
     assert(v.revision===info.sourceHash,'Исходники отличаются. Пересоберите HTML.')
     if(v.text&&Object.keys(v.text).length)text(v.text,revision())
     if(v.map)map(v.map.id,v.map,revision())
     if(v.images)for(const [a,url] of Object.entries(v.images))if(/^studio\/[a-f0-9]{64}\.png$/.test(a)&&url.startsWith('data:image/png;base64,'))A[a]=url
     if(v.studio){
      for(const k of ['profiles','clips','images'])studio(k,v.studio[k],revision())
     }
     if(v.scene){scene(v.scene);if(v.scene.grid!==undefined)geometryPreview(v.scene)}
     else if(S)redraw()
     send('applied',revision())
    }
    if(e.data.type==='edit')window.toggleAuthor?.()
   }catch(err){send('error',err.message)}
  })
  addEventListener('load',()=>send('ready',info))
 }
 return Object.freeze(api)
})()
window.SancrToolsBridge=SancrToolsBridge
