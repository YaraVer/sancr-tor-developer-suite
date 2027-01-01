;(()=>{
 let edit=false
 const toggle=()=>{
  edit=!edit
  document.documentElement.style.cursor=edit?'text':''
  parent.postMessage({type:'editMode',on:edit},'*')
 }
 addEventListener('message',e=>{if(e.source===parent&&e.data?.editText)toggle()})
 addEventListener('keydown',e=>{if(e.code==='F8'){e.preventDefault();e.stopImmediatePropagation();toggle()}},true)
 function intercept(e){
  if(!edit&&!e.altKey)return
  const text=e.target.textContent?.trim()
  if(!text)return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.type==='click')parent.postMessage({text:text.slice(0,2000)},'*')
 }
 for(const k of ['pointerdown','pointerup','click'])addEventListener(k,intercept,true)
})()

