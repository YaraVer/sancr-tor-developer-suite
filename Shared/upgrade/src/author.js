const authorDev=SancrToolsBridge.getCompatibilityInfo().developer
function authorField(key,body){
 return authorDev&&key&&SANCR_CONTRACT.keys.includes(key)?'<span data-author="'+esc(key)+'">'+body+'</span>':body
}
function authorItem(it,key){return authorField('/items/items/'+D.items.items.findIndex(o=>o.id===it.id)+'/'+key,esc(it[key]))}
function authorLine(row){
 if(!authorDev)return
 for(const [k,n] of Object.entries(D.scenario)){
  const i=n.lines.indexOf(row);if(i>=0)return '/scenario/'+k+'/lines/'+i+'/text'
 }
 for(const [j,n] of D.episodes.episodes.entries()){
  const i=n.beats.indexOf(row);if(i>=0)return '/episodes/episodes/'+j+'/beats/'+i+'/text'
 }
}
function authorOption(t,o){
 const ep=episode(),tree=D.scenario[t.key]
 if(tree)return '/scenario/'+t.key+'/options/'+tree.options.findIndex(x=>x.id===o.id)+'/label'
 if(ep?.id===t.key)return '/episodes/episodes/'+S.episodeIndex+'/choice/options/'+o.index+'/label'
 if(t.key==='final')return '/finale/'+D.finale.findIndex(x=>x.id===o.id)+'/label'
}
function authorQuest(q,body){
 if(!authorDev)return body
 for(const k of SANCR_CONTRACT.keys.filter(k=>k.startsWith('/quests/')).sort((a,b)=>b.length-a.length)){
  const s=esc(k.split('/').slice(1).reduce((v,n)=>v[n],D))
  if(s&&body.includes(s))return body.replace(s,()=>authorField(k,s))
 }
 return body
}
if(authorDev){
 const api=SancrToolsBridge
 const send=(type,payload)=>parent.postMessage({sancr:1,type,payload},'*')
 const css=document.createElement('style')
 css.textContent='.editing [data-author]{outline:1px dashed #d6ba78;cursor:text;pointer-events:auto}.editing [data-author].picked{outline:2px solid #7affd0;background:#22695d55}.editing .target .label{display:block;opacity:1;visibility:visible}.authorbox{position:fixed;z-index:2147483647;padding:10px;background:#12282b;color:#e7dbbb;font:14px/1.5 Segoe UI,sans-serif;border:1px solid #bb9861;box-shadow:0 8px 30px #0009}.authorbox textarea{background:#09191d;color:#fff;font:17px/1.4 Georgia;width:100%;height:100px;display:block;user-select:text;padding:8px}.authorbox button{padding:4px 10px;margin-top:5px;font:inherit}'
 document.head.append(css)
 let active=false,el=null,box=null,ta=null,original='',key
 function list(){
  const scope=document.querySelector('#modal:not(:empty),#curtain:not(:empty)')||document.querySelector('.conversation')||document
  return [...scope.querySelectorAll('[data-author]')].filter(e=>e.getClientRects().length)
 }
 function pickEl(v){
  el?.classList.remove('picked');el=v
  if(v){v.classList.add('picked');v.scrollIntoView({block:'nearest'});send('selected',v.dataset.author)}
 }
 // A redraw recreates the feed nodes. Preserve the F8 cursor by path.
 window.rebindSancrLine=k=>{
  if(!active||box)return
  const next=list().find(v=>v.dataset.author===k)
  if(next){el?.classList.remove('picked');el=next;el.classList.add('picked')}
 }
 function move(dir){
  const a=list();pickEl(a[(a.indexOf(el)+dir+a.length)%a.length])
 }
 function finish(ok){
  if(!box)return
  if(ok){
   const patch={[key]:ta.value}
   try{api.applyTextPatch(patch,api.getRevision())}catch(e){send('error',e.message);return}
   send('text',patch)
  }else el.innerHTML=original
  box.remove();box=ta=null
  if(ok&&S){
   if(S.phase==='intro')introductory()
   else if(S.talk)showTalk()
   pickEl(list().find(e=>e.dataset.author===key))
  }
 }
 function edit(){
  if(!el||box)return
  key=el.dataset.author;original=el.innerHTML
  const r=el.getBoundingClientRect(),w=Math.min(570,innerWidth-20)
  box=document.createElement('section');box.className='authorbox'
  box.style.cssText='width:'+w+'px;left:'+Math.max(5,Math.min(innerWidth-w-8,r.left))+'px;top:'+Math.max(6,Math.min(innerHeight-211,r.top-160))+'px'
  box.innerHTML=esc(key)+'<textarea></textarea><button>Применить · Ctrl+Enter</button> <button>Отмена · Esc</button>'
  document.body.append(box)
  ta=box.querySelector('textarea')
  ta.value=api.getTextCatalog().find(x=>x.path===key).value
  ta.oninput=()=>{el.textContent=ta.value}
  box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>finish(!i))
  ta.focus();ta.select()
 }
 window.toggleAuthor=()=>{
  finish(false);active=!active;document.body.classList.toggle('editing',active);pickEl(active?list()[0]:null);send('mode',active)
 }
 addEventListener('keydown',e=>{
  if(e.key==='F8'){e.preventDefault();e.stopImmediatePropagation();window.toggleAuthor();return}
  if(!active)return
  e.stopImmediatePropagation()
  const ctrl=e.ctrlKey||e.metaKey
  if(ctrl&&e.code==='KeyS'){e.preventDefault();finish(true);if(!box)send('save');return}
  if(e.key==='Tab'){e.preventDefault();finish(true);if(!box)move(e.shiftKey?-1:1);return}
  if(e.key==='Escape'){e.preventDefault();if(box)finish(false);else window.toggleAuthor();return}
  if(ta){if(ctrl&&e.key==='Enter'){e.preventDefault();finish(true)}return}
  e.preventDefault()
  if(e.key==='Enter')edit()
  if(ctrl&&['KeyZ','KeyY'].includes(e.code))send(e.code==='KeyY'||e.shiftKey?'redo':'undo')
 },true)
 for(const type of ['keyup','pointerdown','pointerup','click','dblclick','wheel','contextmenu'])addEventListener(type,e=>{
  if(!active)return
  if(box?.contains(e.target)){if(type==='click'&&e.target.tagName==='BUTTON'){e.stopImmediatePropagation();finish(e.target===box.querySelector('button'))}return}
  e.stopImmediatePropagation()
  if(type==='click'){
   e.preventDefault()
   const f=e.target.closest('[data-author]')
   if(f){finish(false);pickEl(f);edit()}
  }
 },true)
}
