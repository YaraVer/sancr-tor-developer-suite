'use strict'
// Only the built-in pixel editor is same-origin. Game code stays in an opaque sandbox.
const ArtLink=(()=>{
 let pictures={},paths={},artDoc
 function child(){return $('artdesk')?.contentWindow?.webArt}
 function pending(){return !!child()?.pending()}
 function guard(){if(!pending())return true;note('Завершите рисунок кнопкой «В проект» в мастерской или отмените правки.',true);return false}
 function gallery(){
  if(!guard())return
  $('work').classList.remove('artFull')
  mode='art';viewId++
  if(artDoc!==doc){artDoc=doc;paths={};pictures={}}
  $('frame').innerHTML='<div><small>ГРАФИКА И АНИМАЦИЯ</small><h1>SancrAssetStudio</h1><p>Пиксельный холст, слои, кадры и предпросмотр. Исходная картинка остаётся в проекте.</p><nav id="artActions"></nav><div id="pictures"></div></div>'
  for(const name of Object.keys(doc.project.files))if(/\.png$/i.test(name))paths[name]={type:'@png',key:name}
  const actions=$('artActions')
  if(Desk.world()?.characters?.length){
   actions.append(button('Открыть персонажей',async()=>{
    if(!confirm('Сгенерировать исходные спрайты функциями этой игры в изолированном окне?'))return
    const seq=++viewId
    const src=await api('webView',{mode:'portraits',state:draft})
    if(seq!==viewId)return
    const f=document.createElement('iframe')
    f.hidden=true;f.sandbox='allow-scripts'
    const stop=()=>{clearTimeout(timer);removeEventListener('message',on);f.remove()}
    const timer=setTimeout(()=>{stop();if(seq===viewId)note('Не удалось получить спрайты игры.',true)},15000)
    function on(e){
     if(e.source!==f.contentWindow||!e.data?.portraits)return
     stop();if(seq!==viewId)return
     const pics=e.data.portraits
     for(const [i,a]of records.actors.entries())for(const g of [0,1]){
      const key=i+'/'+g,src=pics[key]
      if(typeof src!=='string'||!src.startsWith('data:image/png;base64,')||src.length>200000)return note('Некорректный спрайт',true)
      const name='Герой '+(i+1)+' · '+values(a)['Имя'].replace(/[\\/]/g,' ')+' · '+(g?'экипировка':'обычный')+'.png'
      pictures[name]=src;paths[name]={type:'@sprites',key}
     }
     open(Object.keys(pictures)[0])
    }
    addEventListener('message',on);f.src=src;document.body.append(f)
   },true))
  }
  for(const name of Object.keys(paths))$('pictures').append(button(name,()=>open(name)))
  if(!Object.keys(paths).length&&!actions.children.length)actions.textContent='Не найдены отдельные PNG. Параметры процедурной графики доступны слева.'
 }
 let chosen
 function open(name){
  if(!guard())return
  chosen=name;mode='studio';viewId++;$('work').classList.add('artFull')
  $('frame').innerHTML='<iframe title="Пиксельный редактор" id="artdesk" src="artdesk.html"></iframe>'
  note('Сохранить рисунок в черновике — «В проект». Затем проверьте изменения и подтвердите запись.')
 }
 function config(){return {name:doc.project.name,path:doc.path,keys:Object.keys(paths),chosen}}
 async function read(name){
  chosen=name
  const {type,key}=paths[name],saved=draft.patch[type]?.[key]
  const src=type==='@sprites'?pictures[name]:'data:image/png;base64,'+(saved?.image||await api('webArt',{key}))
  return {src,saved:clone(saved),type,key}
 }
 function stage(name,image,layers){
  const {type,key}=paths[name]
  change(s=>{(s.patch[type]??={})[key]=clone({image,layers})})
  note('Рисунок добавлен в черновик. Нажмите «Сохранить» для проверки.')
 }
 return {gallery,config,read,stage,guard,pending,save:()=>child()?.stage(),reload:()=>{if(child()&&!child().pending())child().reload()},review:()=>review(),file:()=>$('file').click(),history:forward=>historyMove(forward)}
})()
window.ArtLink=ArtLink

