'use strict'
const $=k=>document.getElementById(k),root=$('root'),clone=structuredClone,str=o=>JSON.stringify(o,null,2),h=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;"),opt=(a,k)=>a.map(x=>'<option '+(x==k?'selected':'')+'>'+h(x)+'</option>').join(''),asset=k=>'asset/'+k.split('/').map(encodeURIComponent).join('/'),get=(o,k)=>k.split('/').slice(1).reduce((a,b)=>a[b],o)
let state,R,P={},undo=[],redo=[],start=()=>{},editor=false,externalDirty=false,afterChange=()=>{},beforeSave=()=>true,saving=false
const dirty=()=>externalDirty||Object.keys(P).length>0
function say(t,bad=false){$('msg').textContent=String(t);$('msg').className=bad?'bad':''}
function fail(e){say(e.message||e,true)}
onunhandledrejection=e=>{fail(e.reason);console.error(e.reason)}
window.addEventListener('error',e=>fail(e.message))
async function api(op,q={}){
 const done=window.SuiteLink?.begin()
 try{return await callNative(op,q)}finally{done?.()}
}
async function callNative(op,q){
 const r=await fetch('api',{method:'POST',headers:{'Content-Type':'application/json','X-Sancr':'1',...window.SuiteLink?.headers()},body:JSON.stringify({op,...q})})
 const v=await r.json();if(v.error)throw Error(v.error);return v.value
}
setInterval(()=>api('ping').catch(()=>say('Связь потеряна. Выгрузите патч перед закрытием.',true)),20000)
function download(name,v){
 let a=document.createElement('a');a.href=URL.createObjectURL(v instanceof Blob?v:new Blob([typeof v==='string'?v:str(v)]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function popup(title,body,actions=[]){
 $('subject').textContent=title;$('content').innerHTML=body;$('dialogNav').replaceChildren()
 for(let [label,fn] of [...actions,['Закрыть',()=>$('modal').close()]]){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;$('dialogNav').append(b)
 }
 $('modal').showModal();$('modal').scrollTop=0
}
function report(title,v){popup(title,'<pre>'+h(typeof v==='string'?v:str(v))+'</pre>',[['Скачать журнал',()=>download('sancr.log',typeof v==='string'?v:str(v))]])}
function projectBar(){
 $('folder').hidden=state.app==='Manager';$('title').textContent=document.title=state.app
 $('status').innerHTML=`<b>${h(R.manifest.projectVersion||'—')}</b>　${h(R.status)}　·　${h(R.revision?.slice(0,10))}<div class="path" title="${h(state.path)}">${h(state.path)}</div>`
}
function flag(){
 $('flag').textContent=dirty()?'● Есть изменения':''
 if(!editor||['MapEditor','HTMLRed'].includes(state.app))return
 let domain=editor===true?null:editor
 const ok=domain?R.writable.includes(domain):R.writable.length
 let why=R.issues.find(x=>['project',domain,'build'].includes(x.domain))||R.issues[0]
 $('savebar').innerHTML=`<button onclick="historyStep(false)" ${undo.length?'':'disabled'}>↶</button><button onclick="historyStep(true)" ${redo.length?'':'disabled'}>↷</button><button onclick="exportPatch()">Патч</button><button class="primary" onclick="save()" ${ok&&dirty()?'':'disabled'}>Сохранить</button>${ok?'':'<a class="bad" href="#" onclick="diagnose()">'+h(why?.code+' · '+why?.found)+'</a>'}`
}
function exportPatch(){download('sancr-patch.json',{revision:R.revision,...P})}
function change(fn,render=true){
 const old=clone(P);try{fn(P)}catch(e){P=old;throw e}
 if(JSON.stringify(old)===JSON.stringify(P))return
 undo.push(old);if(undo.length>50)undo.shift();redo=[];flag();if(render)afterChange()
}
function historyStep(forward){
 let a=forward?redo:undo;if(!a.length)return
 ;(forward?undo:redo).push(P);P=a.pop();flag();afterChange(true)
}
function patchText(pairs){
 for(const [k,v] of Object.entries(pairs))if(state.text[k]===undefined||!R.writable.includes(k.split('/')[1])||typeof v!=='string')throw Error('Закрыто для записи '+k)
 change(p=>{
  p.text??={}
  for(const [k,v] of Object.entries(pairs)){
   if(state.text[k]===undefined||!R.writable.includes(k.split('/')[1]))throw Error('Закрыто для записи '+k)
   if(v===state.text[k])delete p.text[k];else p.text[k]=v
  }
  if(!Object.keys(p.text).length)delete p.text
 },false)
}
function diff(a,b,path=''){
 if(a===b)return []
 if(a&&b&&typeof a==='object'&&typeof b==='object')return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(k=>diff(a[k],b[k],path+'/'+k))
 return [path+'\n− '+str(a)+'\n+ '+str(b)]
}
async function save(){
 if(saving||!await beforeSave())return
 const lines=Object.entries(P.text||{}).flatMap(([k,v])=>diff(state.text[k],v,k))
 for(const k of ['maps','studio'])if(P[k])lines.push(...diff(state.data[k],P[k],'/'+k))
 for(const [src,group] of Object.entries(P.routes||{}))for(const [id,route] of Object.entries(group)){
  let prev=state.data.transitions[src]?.[id]||{}
  lines.push(...diff(Object.fromEntries(Object.keys(route).map(k=>[k,prev[k]])),route,'/transitions/'+src+'/'+id))
 }
 if(P.stock51){
  lines.push(...diff(state.data.stock51||{schemaVersion:1,objects:[],variants:[]},P.stock51,'/stock51'))
  if(!state.data.stock51)lines.push('Подключить предметы к HTML этой копии · data/stock51.json, tools/build.py, tools/stock_compile51.py, src/inventory/stock51.js и transfer51.js. Для Godot требуется отдельная проверка.')
 }
 if(P.parents)lines.push(...diff({},P.parents,'/locations/parent'))
 for(const [id,patch] of Object.entries(P.items||{})){
  let item=state.data.items.items.find(v=>v.id===id)||{}
  lines.push(...diff(item,{...item,...patch},'/items/'+id))
  if(patch.category!==item.category)lines.push('Индекс категории '+id+' · '+(item.category||'—')+' → '+patch.category)
 }
 for(const [key,patch] of Object.entries(P.captions||{})){
  let path=key.slice(0,-5),row=get(state.data,path)
  lines.push(...diff(row,{...row,...patch},path))
 }
 for(const k of Object.keys(P.images||{}))lines.push('+ assets/'+k)
 if(P.lines)lines.push(str(P.lines))
 if(!lines.length)return say('Нет подготовленных изменений.')
 popup('Проверка изменений',`<p>После подтверждения будут проверены данные и сборка, создана ZIP-копия и заменены изменённые файлы.</p><pre>${h(lines.join('\n\n'))}</pre>`,[['Записать и собрать HTML',async()=>{
  $('modal').close();saving=true;root.classList.add('busy');say('Проверка и резервное копирование…')
  try{const result=await api('apply',{...P,mapId:P.maps?mid:undefined,confirm:true,revision:R.revision});await refresh();say(result.message)}
  catch(e){popup('Запись не подтверждена','<p>'+h(e.message)+'</p>Сохраните патч и сравните со свежей версией.',[['Выгрузить патч',exportPatch]])}
  finally{saving=false;root.classList.remove('busy')}
 }]])
}
async function refresh(ask=false,quick=false){
 if(ask&&dirty()&&!confirm('Отбросить несохранённые изменения?'))return
 state=await api('state',{quick,authorView:true});R=state.report;P={};undo=[];redo=[];externalDirty=false;projectBar();say(R.status+' · '+R.issues.length+' замеч.')
 if((!state.path||R.blocked.includes('project')&&!['HTMLRed','MapEditor'].includes(state.app))&&state.app!=='Manager'){
  if(state.app==='SancrKit'){await start();if(!state.path)root.innerHTML='<div class="pad"><a href="project.html">Открыть, создать или импортировать HTML-проект</a> <button onclick="connect()">Подключить Native</button></div>';return}
  root.innerHTML='<div class="pad"><h2>'+h(R.status)+'</h2><button onclick="connect()">Выбрать проект</button> <button onclick="diagnose()">Диагностика</button></div>';return
 }
 await start();flag()
}
async function connect(path){
 if(state.app==='Manager'&&path!=='')return browseProject(path)
 if(dirty()&&!confirm('Оставить текущие правки без сохранения?'))return
 if(path===undefined){path=await api('pick');if(!path)return}
 const linked=await api('connect',{path})
 if(linked.kind==='import')return location.assign('project.html#import-folder')
 if(linked.kind==='html')return location.replace('./?follow=1')
 window.SuiteLink?.accept(linked.key)
 await refresh()
}
async function diagnose(){
 const r=(await api('state')).report
 let issues=r.issues
 popup('Диагностика проекта',`<h3>${h(r.manifest.projectId)}　${h(r.manifest.projectVersion)} · ${h(r.status)}</h3>${Object.entries(r.operations).map(([k,v])=>'<span class="pill">'+k+' '+(v?'✓':'×')+'</span>').join('')}<p>Можно сохранять — ${h(r.writable.join(', ')||'нет')}. Заблокировано — ${h(r.blocked.join(', ')||'нет')}.</p><p>${h(r.next?.join(' '))}</p><nav>${['level','tool','domain','code'].map((k,i)=>'<select class="filter" data-key="'+k+'"><option value="">'+['Все уровни','Приложения','Разделы','Коды'][i]+'</option>'+opt([...new Set(issues.map(a=>a[k]))])+'</select>').join('')}</nav><div id="issues"></div><details><summary>Версии, функции и хеш</summary><pre>${h(str(r))}</pre></details>Сравнить с прошлым JSON <input id="compare" type="file" accept=".json"><pre id="result"></pre>`,[['Экспорт HTML · MD · JSON',async()=>{$('result').textContent='Shared/logs/diagnostics/'+await api('report')}],['Копировать',()=>navigator.clipboard.writeText(str(r))]])
 const filters=[...document.querySelectorAll('.filter')]
 const show=()=>$('issues').innerHTML=issues.filter(q=>filters.every(f=>!f.value||f.value===q[f.dataset.key])).map(i=>`<details open><summary>${h(i.code+' · '+i.level+' · '+i.tool)}</summary><code>${h(i.file)}</code><p>${h(i.found)}. Ожидалось — ${h(i.expected)}.</p>${h(i.impact)}. ${h(i.safe)}<p><b>${h(i.action)}</b></p></details>`).join('')||'Замечаний по фильтру нет'
 filters.forEach(f=>f.onchange=show);show()
 $('compare').onchange=async e=>{
  const rows=a=>Object.fromEntries(a.map(i=>[i.code+' '+i.file,i]))
  const old=rows(JSON.parse(await e.target.files[0].text()).issues),cur=rows(issues)
  $('result').textContent=[...new Set([...Object.keys(old),...Object.keys(cur)])].map(k=>!old[k]?'Новая '+k:!cur[k]?'Устранена '+k:str(old[k])!==str(cur[k])?'Изменена '+k:'').filter(Boolean).join('\n')||'Без изменений'
 }
}
let ready=false,synced={}
function frame(){ready=false;synced={};return R.operations.Preview?'<iframe id="game" title="Игровой preview" sandbox="allow-scripts" src="game.html#sancr-dev"></iframe>':'<p>Preview недоступен. Откройте диагностику и проверьте сборку.</p>'}
function send(type,payload){$('game')?.contentWindow.postMessage({sancr:1,type,payload},'*')}
function sync(scene,map){
 if(!ready)return
 const patch={...P.text}
 for(const k of Object.keys(synced))if(!(k in patch))patch[k]=state.text[k]
 synced={...P.text}
 send('sync',{revision:R.revision,text:patch,scene,map,images:P.images})
}
let gameReady=()=>{}
addEventListener('message',e=>{
 if(!$('game')||e.source!==$('game').contentWindow||e.data?.sancr!==1)return
 const {type,payload:v}=e.data
 if(type==='ready'){synced={};ready=v.sourceHash===R.revision;if(ready)gameReady();else say('Хеш HTML устарел',true)}
 if(type==='mode')say(v?'Правка включена · Tab, Enter, Ctrl+Enter, Esc, Ctrl+S':'Управление игрой')
 if(type==='selected')say(state.app==='SancrText'?'Текст выбран · Enter для правки':v)
 if(type==='error')say(v,true)
 if(type==='text'&&state.app==='SancrText'){if(Object.keys(v).some(k=>!keys.includes(k))){send('sync',{revision:R.revision,text:Object.fromEntries(Object.keys(v).map(k=>[k,state.text[k]]))});return say('Поле принадлежит MapEditor.',true)};editWords(v);synced={...P.text};textKey=Object.keys(v)[0];showText();send('captions',P.captions||{})}
 if(type==='save')save()
 if(type==='undo'||type==='redo')historyStep(type==='redo')
})
addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}})
addEventListener('keydown',e=>{
 if($('modal').open)return
 if(e.ctrlKey&&e.code==='KeyS'&&editor){e.preventDefault();save()}
 if(e.ctrlKey&&!['INPUT','TEXTAREA'].includes(e.target.tagName)&&['KeyZ','KeyY'].includes(e.code)){e.preventDefault();historyStep(e.code==='KeyY'||e.shiftKey)}
 if(e.key==='F8'&&state.app==='SancrText'&&$('game')){e.preventDefault();send('edit');$('game').focus()}
})
addEventListener('load',()=>refresh())

async function hex(b){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function build(){
 if(!confirm('Выполнить tools/build.py из доверенного проекта в копии и обновить index.html после проверок?'))return
 say('Сборка…')
 const result=await api('apply',{revision:R.revision,build:true,confirm:true});await refresh();say(result.message)
}
async function zipProject(){say('Архивация и проверка…');let s=await api('backup');say('Shared/backups/'+s);return s}

addEventListener('pagehide',()=>fetch('api',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Sancr':'1'},body:JSON.stringify({op:'idle'})}).catch(()=>{}))
addEventListener('pageshow',()=>api('ping').catch(()=>{}))
