// Each window keeps its own draft and binds to another project only by navigation.
;(()=>{
 const tag=document.currentScript
 const headers=()=>({'X-Sancr-Window':tag.dataset.window})
 let key=tag.dataset.key,waiting=null,inFlight=false,navigating=false,requested=0
 const panel=document.createElement('section')
 panel.id='suiteSwitch'
 panel.setAttribute('role','status')
 panel.style.cssText='position:fixed;z-index:2147483640;bottom:12px;left:50%;transform:translateX(-50%);width:min(650px,92vw);box-sizing:border-box;padding:12px 16px;color:#fff4d8;background:#253731;border:1px solid #dbb964;box-shadow:0 6px 24px #000b;font:15px/1.45 Segoe UI,sans-serif;white-space:normal'
 const line=document.createElement('div'),action=document.createElement('button')
 action.style.cssText='margin-top:8px;padding:5px 10px;background:#d8b260;color:#1b201d;cursor:pointer'
 panel.append(line,action)
 const accept=v=>{key=v;waiting=null;panel.remove()}
 window.SuiteLink={accept,headers,begin:()=>{requested++;return ()=>requested--}}
 function reason(){
  if(typeof dirty==='function'&&dirty())return 'Сохраните правки в прежнем проекте или отмените их.'
  if((typeof saving!=='undefined'&&saving)||requested||document.querySelector('.busy')||
    (typeof checking!=='undefined'&&checking)||(typeof folderBusy!=='undefined'&&folderBusy))return 'Дождитесь завершения операции.'
  if(document.querySelector('dialog[open] input:not([hidden]):not([type=hidden]),dialog[open] textarea,dialog[open] select,dialog[open] [contenteditable=true]'))return 'Завершите редактирование в открытом окне.'
  if(document.activeElement?.matches('input,textarea,[contenteditable=true]'))return 'Завершите ввод в поле.'
  return ''
 }
 function follow(force=false){
  if(!waiting||navigating)return
  const blocked=reason()
  const playing=!!document.querySelector('#screen')
  const filled=[...document.querySelectorAll('#wizard input')].some(e=>e.value!==e.defaultValue)
  const why=blocked||(playing?'Идёт предпросмотр. При переходе он завершится.':filled?'При переходе текущая форма будет закрыта.':'')
  if(!why||(force&&!blocked)){
   navigating=true
   location.replace('./?follow=1')
   return
  }
  line.textContent='Выбран другой проект — '+waiting.name+'. '+why
  line.title=waiting.root
  action.textContent='Перейти к выбранному проекту'
  action.hidden=!!blocked
  const target=document.querySelector('dialog[open]')||document.body
  if(panel.parentNode!==target)target.append(panel)
 }
 action.onclick=()=>follow(true)
 async function check(){
  if(inFlight||navigating||!key)return
  inFlight=true
  const prior=key
  try{
   const r=await fetch('api',{method:'POST',headers:{...headers(),'Content-Type':'application/json','X-Sancr':'1'},body:'{"op":"suiteStatus"}'})
   const result=await r.json()
   if(prior!==key||!result.value)return
   if(result.value.key===key){waiting=null;panel.remove();return}
   waiting=result.value;follow()
  }catch{}finally{inFlight=false}
 }
 addEventListener('focus',check)
 addEventListener('pageshow',()=>{navigating=false;check()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
 setInterval(check,1400)
})()

