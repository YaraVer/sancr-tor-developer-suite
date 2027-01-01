'use strict'
const $=id=>document.getElementById(id),h=v=>String(v??'').replace(/[<>"'&]/g,t=>'&#'+t.charCodeAt(0)+';'),fmt=v=>JSON.stringify(v,null,2),clone=structuredClone
const groups={npc:'Жители',enemies:'Противники',actors:'Персонажи',items:'Предметы',texts:'Реплики',rooms:'Помещения',map:'Объекты',geometry:'Границы пола',drops:'Размещение и добыча',skills:'Способности',quests:'Задачи',ui:'Интерфейс',colors:'Графика',values:'Параметры',functions:'Функции',handlers:'Управление',events:'События',flags:'Флаги',storage:'Сохранения',assets:'Ресурсы',files:'Файлы',styles:'Стили'}
const tools={SancrKit:Object.keys(groups),MapEditor:['map','rooms','geometry','drops','items','actors','npc','enemies'],SancrText:['texts','ui','quests'],SancrAssetStudio:['colors','assets'],QuestMaker_ST:['quests','flags','events','texts'],HTMLRed:['geometry','rooms','map','npc','drops','styles','ui'],SancrGodot:['files','assets','functions','storage']}
const applications=['MapEditor','SancrText','SancrAssetStudio','QuestMaker_ST','HTMLRed','SancrGodot','SancrKit']
const helpModes={
 MapEditor:'Объекты и помещения HTML-игры. Для поддерживаемых карт доступна «Сцена 3D».',
 SancrText:'Тексты HTML-игры. В предпросмотре нажмите Alt и щёлкните по реплике.',
 SancrAssetStudio:'Параметры графики и найденные ресурсы HTML-игры.',
 QuestMaker_ST:'Задачи, реплики и найденные ссылки на события. Граф эпизодов Native к этой игре не применяется.',
 HTMLRed:'Распознанная геометрия и оформление HTML-игры. Редактор геометрии Native доступен для Санкр-Тор.',
 SancrGodot:'Исходные файлы и зависимости. Для grid3d доступно создание отдельной 3D-сцены.'
}
const opt=(k,v=k)=>`<option value="${h(k)}">${h(v)}</option>`
const note=(s,bad=false)=>{$('status').textContent=s;$('status').title=s;$('status').className=bad?'bad':''}
let home,doc,base,draft,undo=[],redo=[],records={},mode='overview',active=null,selected=null,viewId=0
const dirty=()=>!!doc&&(ArtLink.pending()||fmt(base)!==fmt(draft))
const closeDlg=()=>$('modal').close()
function error(e){note(e.message||e,true);if($('modal').open&&$('err')){$('err').textContent=e.message||e;$('err').scrollIntoView()}}
async function api(op,arg={},file=null){
 const done=window.SuiteLink?.begin()
 try{return await request(op,arg,file)}finally{done?.()}
}
async function request(op,arg,file){
 const headers={'Content-Type':'application/json','X-Sancr':'1',...window.SuiteLink?.headers()}
 let body=JSON.stringify({op,token:doc?.token,revision:doc?.revision,...arg})
 if(file){
  // The selected File stays in the browser until analysis. Only send to our own loopback origin.
  const meta=new TextEncoder().encode(body)
  headers['X-Sancr-File']=String(meta.byteLength)
  headers['Content-Type']='application/octet-stream'
  body=new Blob([meta,file])
 }
 let r
 try{r=await fetch('api',{method:'POST',headers,body})}
 catch(err){if(!file)throw err;throw Error('Не удалось прочитать файл. Выберите его заново или вставьте полный путь.')}
 const v=await r.json();if(v.error)throw Error(v.error);return v.value
}
function button(title,fn,primary=false){
 const b=document.createElement('button');b.textContent=title;if(primary)b.className='primary'
 b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){error(e)}finally{b.disabled=false}}
 return b
}
function dialog(title,content,actions=[]){
 $('ttl').textContent=title;$('content').innerHTML=content+'<p class="bad" id="err"></p>'
 $('buttons').replaceChildren(...actions.map(([t,f],n)=>button(t,f,!n)))
 if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0
}
function abandon(){return !dirty()||confirm('Закрыть черновик без сохранения?')}
function picker(id,label,folder){
 return `<label for="${id}">${label}<span class="row"><input id="${id}" autocomplete="off" placeholder="${folder?'Путь к папке':'Выберите файл или вставьте полный путь'}"><button type="button" data-pick="${id}" onclick="${folder?'pickFolder':'pickFile'}('${id}')">Обзор…</button></span></label>`
}
function pickFile(id){
 // A direct click is required to retain the browser's user activation.
 const field=$(id),chooser=document.createElement('input')
 chooser.type='file';chooser.accept='.html,.htm,.zip';chooser.multiple=false
 chooser.onchange=()=>{
  const f=chooser.files[0]
  if(!f||!field.isConnected)return
  if(!/\.(html?|zip)$/i.test(f.name)||!f.size||f.size>150000000)return error(Error('Выберите непустой HTML, HTM или ZIP до 150 МБ.'))
  field.value=f.name
  field.dispatchEvent(new Event('input',{bubbles:true}))
  field.sourceFile=f
  note('Выбран файл «'+f.name+'». Нажмите «'+($('modal').open?'Сравнить версии':'Анализировать')+'».')
 }
 chooser.oncancel=()=>{if(field.isConnected)note('Выбор отменён. Прежнее значение сохранено.')}
 chooser.click()
}
let folderBusy=false
async function pickFolder(id){
 const field=$(id),prev=field.value
 if(folderBusy){note('Окно выбора папки уже открыто.');return}
 folderBusy=true
 const buttons=[...document.querySelectorAll('[data-pick="'+id+'"]')]
 buttons.forEach(b=>b.disabled=true)
 note('Открываю окно выбора папки…')
 try{
  const path=await api('webPick',{folder:true})
  if(!field.isConnected||field.value!==prev)return
  if(!path){note('Выбор папки отменён.');return}
  field.value=path;field.dispatchEvent(new Event('input',{bubbles:true}))
  note('Папка выбрана.');return path
 }catch(err){if(field.isConnected)error(err)}
 finally{buttons.forEach(b=>b.disabled=false);folderBusy=false}
}
function landing(which='open'){
 if(!abandon())return
 $('frame').replaceChildren();$('work').classList.remove('artFull')
 doc=null;runId=0;viewId++;$('frame').replaceChildren();closeDlg()
 $('welcome').hidden=false;$('name').textContent='HTML-проекты';$('controls').hidden=$('work').hidden=$('tool').hidden=true
 $('brand').textContent=home.app;$('changed').textContent=''
 $('welcome').innerHTML=`<div><small>МАСТЕРСКАЯ　/　ОТДЕЛЬНЫЙ ПРОЕКТ</small><h1>HTML-проекты</h1>
 <p>Одна папка содержит одну игру. Её ресурсы, история и правки хранятся вместе. Настройки других проектов останутся прежними.</p>
 <nav id="ways"></nav><div class="card" id="wizard"></div><div id="result"></div>
 <p><small>Сначала распакуйте готовый проект и выберите папку с devsuite.project.json. Можно также импортировать его ZIP в новую папку. Игра запускается только по вашей команде.</small></p>${!home.root?'<a href="./">Вернуться в '+h(home.app)+'</a>':''}</div>`
 for(let [k,t]of [['open','Открыть проект'],['import','Импортировать HTML или ZIP'],['new','Создать новый проект']]){
  $('ways').append(button(t,()=>{
   if(k!==which)return landing(k)
   if(k==='open')$('openReady').click()
  },which===k))
 }
 if(which==='open'){
  $('wizard').innerHTML='<h3>Папка подготовленного проекта</h3>'+picker('folderPath','Проект',true)
  const open=button('Открыть',async()=>{
   const path=$('folderPath').value.trim()||await pickFolder('folderPath')
   if(!path||!open.isConnected)return
   const info=await api('webLocate',{path})
   if(!open.isConnected)return
   if(info?.kind==='native'){
    await api('webNative',{path:info.path})
    return location.replace('./?follow=1')
   }
   if(info?.kind==='import')return prepareImport(info.path)
   if(info?.kind==='children'){
    $('result').replaceChildren()
    const title=document.createElement('p');title.textContent=info.message;$('result').append(title)
    for(const dir of info.children)$('result').append(button(dir,()=>openProject(dir)))
    return
   }
   await openProject(info?.path||path)
  },true)
  open.id='openReady'
  $('wizard').append(open)
  $('folderPath').onkeydown=e=>{if(e.key==='Enter')open.click()}
 }else wizard(which,false)
}
function prepareImport(path){
 landing('import')
 $('input').value=path
 $('input').dispatchEvent(new Event('input',{bubbles:true}))
 note('Это исходные файлы игры. Задайте отдельную папку, проанализируйте и подтвердите создание проекта.')
}
function wizard(which,update){
 const fresh=which==='new',container=update?'content':'wizard'
 $(container).innerHTML=`<h3>${fresh?'Новый проект':update?'Изменённый источник':'Импорт в отдельную папку'}</h3>${fresh?'<label>Шаблон<select id="type">'+[['empty','Пустой HTML'],['2d','2D'],['iso','Изометрия'],['3d','3D · перспективная проекция']].map(x=>opt(...x)).join('')+'</select></label>':picker('input','HTML или ZIP',false)+'<button type="button" data-pick="input" onclick="pickFolder(\'input\')">Выбрать папку с игрой…</button><label>Точка входа<input id="entry" placeholder="Автоматически или pages/play.html"></label>'}
 <label>Название<input id="title" placeholder="${fresh?'Введите название':'Из заголовка страницы'}"></label>${picker('parent','Сохранить в',true)}
 <label>Новая папка<input id="folder" placeholder="Имя новой папки"></label>
 <div id="go"></div>${update?'<div id="result"></div><p class="bad" id="err"></p>':''}`
 const panel=$('go')
 let generation=0
 if(!fresh)$('input').oninput=e=>{e.target.sourceFile=null}
 $(container).oninput=()=>{generation++;$('result')?.replaceChildren()}
 $('go').append(button(fresh?'Проверить':update?'Сравнить версии':'Анализировать',async()=>{
  let q=Object.fromEntries(['input','parent','folder','entry','title'].map(id=>[id,$(id)?.value.trim()||'']));q.template=$('type')?.value||'import'
  const source=fresh?null:$('input').sourceFile,request=generation
  if(source)q.input=source.name
  note('Разбор исходных файлов…');$('result').replaceChildren()
  const a=await api(update?'webRecheck':'webPlan',q,source)
  if(!panel.isConnected||request!==generation)return
  $('result').innerHTML=`<article><h3>${h(a.title)}</h3><div class="path">${h(a.entry)} · ${h(a.tech.join(', '))}</div><p>Файлов — ${a.files}, функций — ${a.functions}, карточек — ${a.entities}, зависимостей — ${a.dependencies}.</p>
  <p>${a.adapter==='grid3d'?'Обнаружена объёмная сцена с игровой сеткой.':'Доступно редактирование распознанных данных.'} Остальной код сохраняется как есть.</p>
  ${a.issues.length?'<pre>'+h(a.issues.map(x=>x.join(' · ')).join('\n'))+'</pre>':''}
  ${a.diff?'<pre>Файлы с изменениями\n'+h(a.diff.join('\n'))+'\nЗатронутые функции\n'+h(a.functionsChanged.join(', '))+'</pre>':''}
  <p class="path">Новая папка · ${h(q.parent)}/${h(q.folder)}</p><nav id="commit"></nav></article>`
  $('commit').append(button(update?'Создать обновлённую копию':'Создать и открыть',async()=>{
   if(!q.parent||!q.folder)throw Error('Укажите родительскую папку и имя проекта, затем повторите анализ')
   if(!panel.isConnected||request!==generation)return
   note('Проверяю источник и создаю копию…')
   const location=await api(update?'webUpdate':'webImport',{...q,stamp:a.stamp,confirm:true},source)
   if(!panel.isConnected||request!==generation)return note('Создан проект · '+location)
   await openProject(location)
  },true));$('result').scrollIntoView();note('Проверьте результат перед созданием.')
 },true))
}
function groupRows(){
 records={}
 const add=(g,name,info)=>{(records[g]??=[]).push({group:g,name,info})}
 for(const a of doc.model.entities)(records[a.group]??=[]).push(a)
 if(is3())records.drops=[]
 for(const s of doc.model.scripts){
  for(const f of s.index?.functions||[])add('functions',f.name+' · '+f.line,{...f,file:s.file})
  for(const g of ['handlers','flags','events','storage'])for(const x of s.index?.[g]||[])add(g,x[0]+' · '+x[1],{file:s.file,script:s.line,data:x})
  for(const a of s.index?.generators||[])add('assets',a[0]+' · '+a[1],{file:s.file,scope:a[2]})
 }
 for(const a of doc.model.assets)add('assets',a.file,a)
 for(const a of doc.model.styles)add('styles',a.file+' · '+a.line,a)
 for(const [k,v]of Object.entries(doc.project.files))add('files',k,{sha256:v,ui:doc.model.ui[k],links:doc.model.dependencies.filter(x=>x[0]===k)})
}
const is3=()=>doc.model.adapter==='grid3d'
async function openProject(root,automatic=false){
 if(!root)throw Error('Выберите папку проекта')
 note('Чтение и проверка контрольных сумм…')
 const result=await api('webOpen',{root,automatic})
 window.SuiteLink?.accept(result.selection)
 home.root=result.path;home.active=true
 runId=0;pencil=null;focus="chest";doc=result;draft=clone(base=doc.state);undo=[];redo=[];active=null;mode='overview';selected=null
 groupRows();closeDlg();$('content').oninput=null
 $('welcome').hidden=true;$('welcome').replaceChildren();$('work').hidden=$('tool').hidden=$('controls').hidden=false
 $('name').textContent=doc.project.name;$('name').title=doc.path
 document.title=home.app+' · '+doc.project.name
 $('tool').innerHTML=Object.keys(tools).map(k=>opt(k)).join('')
 if([...$('tool').options].some(o=>o.value===home.app))$('tool').value=home.app
 $('scene').hidden=!is3();$('center').hidden=!is3()
 switchTool();note(doc.path)
}
function switchTool(){
 let tool=$('tool').value;$('brand').textContent=home.app==='Manager'?'Manager':'HTML'
 $('group').innerHTML=tools[tool].filter(g=>records[g]).map(g=>opt(g,groups[g])).join('')
 if(!$('group').options.length)$('group').innerHTML=opt('files','Файлы')
 selectGroup();Desk.display()
}
function selectGroup(){pencil=null;$('find').value='';active=null;drawList();side();if(mode==='reading'&&$('tool').value==='SancrText')Desk.texts()}
function values(a){return {...Object.fromEntries(Object.entries(a.fields).map(([k,x])=>[k,x.value])),...draft.patch[a.id]}}
function label(a){let v=a.fields?values(a):{};return String(v['Название']||v['Имя']||v['Текст']||v['Приём']||a.name)}
function drawList(){
 const g=$('group').value,l=$('list'),s=$('find').value.toLowerCase().trim()
 l.replaceChildren()
 const rows=g==='drops'?draft.objects:records[g]||[]
 for(const a of rows){
  const name=g==='drops'?Stock51.label(a):Desk.title(a)
  if(s&&!((name+' '+JSON.stringify(a)).toLowerCase().includes(s)))continue
  l.append(button((a.id&&draft.patch[a.id]?'• ':'')+name.slice(0,100),()=>g==='drops'?stock().edit(a.id):choose(a),active===a))
 }
 $('count').textContent='Показано '+l.children.length+' из '+rows.length
 $('changed').textContent=dirty()?'Есть изменения':'';$('undo').disabled=!undo.length;$('redo').disabled=!redo.length
}
function change(fn){
 const v=clone(draft);fn(v);if(fmt(v)===fmt(draft))return
 undo.push(draft);if(undo.length>100)undo.shift();redo=[];draft=v;redraw()
}
function historyMove(forward){if(!ArtLink.guard())return;let a=forward?redo:undo;if(!a.length)return;(forward?undo:redo).push(draft);draft=a.pop();redraw()}
function redraw(){
 closeDlg();drawList();side();Desk.redraw()
 if(mode==='scene')show('scene')
 else if(mode==='overview')overview()
 else note('Черновик изменён. Нажмите «Игра» для запуска с новыми значениями.')
}
function choose(a){
 active=a;drawList();side();Desk.locate(a)
 if(!a.fields)return dialog(a.name,'<pre>'+h(fmt(a.info))+'</pre>')
 const data=values(a),fields=Object.keys(data)
 let form=fields.map((k,i)=>{
  let v=data[k],f=a.fields[k],id='f'+i
  let input=f.identifier?'<select id="'+id+'">'+[...new Set(doc.model.scripts.flatMap(s=>(s.index?.flags||[]).filter(r=>!r[2]&&/^[a-z_$][a-z0-9_$]*$/i.test(r[0])).map(r=>r[0])))].sort().map(t=>'<option '+(t===v?'selected':'')+'>'+h(t)+'</option>').join('')+'</select>':typeof v==='number'?`<input type="number" step="any" id="${id}" value="${v}" min="${f.min??-1e20}" max="${f.max??1e20}">`:typeof v==='boolean'?`<input type="checkbox" id="${id}" ${v?'checked':''}>`: /^#[\da-f]{6}$/i.test(v)?`<input type="color" id="${id}" value="${v}">`:k==='Текст'||v.length>65?`<textarea id="${id}">${h(v)}</textarea>`:`<input id="${id}" value="${h(v)}">`
  return `<label>${h(k)}${input}</label>`
 }).join('')
 let extra=a.group==='items'&&a.context.includes(' · ')?'<p>Это общее определение. Изменение действует при следующем создании вещей этим вызовом. Вещи в прежних слотах сохраняют свои параметры.</p>':''
 if(a.rule)extra+='<p>В исходнике появление — '+h(a.rule.when)+'<br>Завершение — '+h(a.rule.done)+'</p>'
 if(/^(HALL|BEDROOM) ·/.test(a.name))extra+='<p class="warn">Общая расстановка нескольких домов. Изменение отразится во всех связанных помещениях.</p>'
 if(a.group==='geometry'||a.group==='map')extra+='<p class="warn">Проверьте проходимость и связанные метки в игре.</p>'
 dialog(a.group==='texts'?'Текст реплики':'Свойства объекта',`<fieldset><legend>${h(groups[a.group])}</legend>${form}</fieldset>${extra}<details><summary>Дополнительно</summary>${h(a.file)} · строка ${a.line}<pre>${h(a.context)}</pre></details>`,[['Применить',()=>{
  let patch={}
  for(const [i,k]of fields.entries()){
   let f=$('f'+i),v=f.type==='checkbox'?f.checked:f.type==='number'?f.valueAsNumber:f.value
   if(!f.reportValidity()||typeof v==='number'&&!Number.isFinite(v))throw Error('Проверьте поле '+k)
   if(a.fields[k].value!==v)patch[k]=v
  }
  closeDlg();change(s=>{if(Object.keys(patch).length)s.patch[a.id]=patch;else delete s.patch[a.id]})
 }],['Исходные значения',()=>{closeDlg();change(s=>delete s.patch[a.id])}]])
}
function side(){
 const r=$('right');const tools=$('planTools');r.replaceChildren();if(tools)r.append(tools)
 if(is3()&&$('group').value==='drops'){
  stock().library(r);if(tools)r.prepend(tools)
  if(pencil)r.prepend(button('Завершить кисть · '+pencil.t.name,()=>{pencil=null;side()},true))
  return
 }
 if(active){
  const title=document.createElement('h3');title.textContent=label(active);r.append(title)
  const p=document.createElement('p');p.textContent=active.context||'Только просмотр';r.append(p)
  if(active.fields)r.append(button('Свойства',()=>choose(active)))
 }
 if(home.app==='Manager'){
  const title=document.createElement('h3');title.textContent='Инструменты';r.append(title)
  for(const name of applications)r.append(button('Открыть '+name,async()=>{
   if(dirty())throw Error('Сначала сохраните правки или отмените их.')
   await api('webLaunch',{app:name});note(name+' · '+doc.project.name)
  }))
  r.append(button('Сменить проект',()=>landing()),button('Вернуться к Native',backNative))
 }
 if(is3()&&$('tool').value!=='SancrGodot'){
  r.insertAdjacentHTML('beforeend','<h3>Сцена</h3>')
  for(let [title,area]of [['Сундук отряда','chest'],['Камеры','start'],['Поселение','town']])r.append(button(title,()=>focusScene(area)))
  r.append(button('Положить предмет…',()=>{if(!$('group').querySelector('[value=drops]')){$('tool').value='MapEditor';switchTool()}$('group').value='drops';selectGroup()}))
 }
 r.insertAdjacentHTML('beforeend','<h3>Проект</h3>')
 r.append(button('Сравнить изменения',review),button('Восстановить…',restore),button('Обновить из исходника…',reimport))
 r.insertAdjacentHTML('beforeend',`<details><summary>Дополнительно</summary><p>${h(doc.path)}</p><p>${h(doc.project.id)}</p>${is3()?'В SancrGodot доступен перенос сетки и маркеров.':'Полное преобразование в Godot недоступно.'}</details>`)
}
function overview(){
 if(!ArtLink.guard())return
 Desk.reset()
 mode='overview';viewId++;let m=doc.model,s=m.scripts
 const tool=$('tool').value
 const intro=helpModes[tool]||'Выберите раздел слева. Проект подключён к инструментам этого комплекта.'
 const extra=tool!=='SancrKit'&&!tools[tool].some(g=>records[g])?' Данные этого раздела не распознаны. Доступен список файлов.':''
 $('frame').innerHTML=`<div><small>СТРУКТУРА ПРОЕКТА</small><h1>${h(doc.project.name)}</h1>
 <p>${h(doc.project.entry)} · ${h(m.technologies.join(', '))}</p><div class="stats">${[['файлов',Object.keys(doc.project.files).length],['карточек',m.entities.length],['функций',records.functions?.length||0],['зависимостей',m.dependencies.length]].map(([k,n])=>'<div><b>'+n+'</b>'+k+'</div>').join('')}</div>
 <div class="card"><b>${h(tool)} · HTML</b><p>${h(intro+extra)}</p><small class="path">${h(doc.path)}</small></div>
 <nav id="webSearch"></nav><div id="matches"></div><h3>Разделы</h3><nav id="sections"></nav>
 <div class="card"><b>Что сохраняется</b><p>Редакторы меняют данные, которые удалось связать с исходным кодом. Остальные участки сохраняются без изменений. Изменения хранятся в проекте отдельно. Для выпуска копии выберите «Экспорт игры».</p>
 ${s.filter(x=>x.library).map(x=>'<p>'+h(x.library)+' · '+h(x.file)+' · строка '+x.line+'</p>').join('')}<p>Для проверки в игре используйте отдельное окно предварительного просмотра. В нём нет постоянных сохранений.</p></div>
 <details ${m.diagnostics.length?'open':''}><summary>Диагностика · ${m.diagnostics.length}</summary><pre>${h(m.diagnostics.map(a=>a.join(' · ')).join('\n')||'Ошибок разбора не обнаружено.')}</pre></details></div>`
 if(tool==='SancrKit'){
  const field=document.createElement('input');field.placeholder='Текст, флаг или функция';field.id='searchAll'
  const go=button('Найти в проекте',async()=>{
   const rows=await api('webFind',{term:field.value,state:draft})
   if(!field.isConnected)return
   $('matches').replaceChildren()
   $('matches').textContent='Найдено строк · '+rows.length+(rows.length===200?' и более':'')
   for(const [file,n,line]of rows){
    const pre=document.createElement('pre');pre.textContent=file+' · '+n+'\n'+line;$('matches').append(pre)
   }
  })
  field.onkeydown=e=>{if(e.key==='Enter')go.click()}
  $('webSearch').append(field,go,button('Сравнить с версией',reimport))
 }
 for(let [g,arr]of Object.entries(records))$('sections').append(button(groups[g]+' · '+arr.length,()=>{$('tool').value='SancrKit';switchTool();$('group').value=g;selectGroup()}))
}

let focus='chest',runId=0,pencil=null
function send(cmd){$('screen')?.contentWindow.postMessage(cmd,'*')}
async function show(next){
 if(!ArtLink.guard())return
 Desk.reset()
 const seq=++viewId
 note('Подготовка просмотра…')
 const url=await api('webView',{mode:next,state:draft})
 if(seq!==viewId)return
 mode=next
 let f=document.createElement('iframe')
 f.sandbox='allow-scripts';f.id='screen';f.title='Просмотр';f.src=url
 $('frame').replaceChildren(f);note(next==='scene'?'Колесо — расстояние. Потяните для поворота. Щелчок — свойства, Alt и щелчок — переместить выбранное на пол.':'Игра в отдельном сеансе. Для выбора текста нажмите Alt и щёлкните по реплике. Постоянные сохранения выключены.')
}
function launch(next){if(!runId&&!confirm('Запустить код выбранной игры в изолированном окне без постоянной записи?'))return;runId++;return show(next)}
function focusScene(area){
 if(is3()){
  const pos=typeof area==='object'?area:area==='town'?{area:1,x:3.5,y:10.5}:area==='start'?{area:0,x:6.5,y:10.5}:{area:0,x:41.5,y:11.5}
  if(pos.area!==selected?.area)pencil=null
  selected=pos
  if($('group').value==='drops')side()
 }
 focus=area;if(mode!=='scene')return launch('scene');send(area)}
window.addEventListener('message',e=>{
 if(!$('screen')||e.source!==$('screen').contentWindow)return
 let v=e.data
 if(v==='ready'){send(focus);return}
 if(mode==='scene'&&v?.type==='target')return Desk.hit3D(v)
 if(v?.type==='editMode'&&mode==='texts'){note(v.on?'Щёлкните по тексту в игре. F8 — вернуться к управлению.':'Включено управление игрой.');return}
 if(v==='chest'&&mode==='scene'&&is3()){const a=records.map?.find(a=>a.context.startsWith('CH ·'));if(a)choose(a)}
 if(v?.type==='cell'&&mode==='scene'&&is3()&&[v.x,v.y].every(Number.isFinite)){
  if(![0,1].includes(v.area))return;const changed=selected?.area!==v.area;selected=v;if(changed)side();note('Точка · X '+v.x+'　Z '+v.y)
  if($('group').value==='drops'){
   if(pencil){
    const {t,n,hide}=pencil
    if(!stock().pack().some(i=>i.id===t.id)){pencil=null;side();return}
    if(draft.objects.some(o=>o.area===v.area&&o.x===v.x&&o.y===v.y&&o.rows.some(r=>r.item===t.id)))return note('Этот предмет уже есть в точке. Количество меняется в свойствах.')
    focus={x:v.x,y:v.y,area:v.area}
    change(s=>s.objects.push(Stock51.make(t,v,n,hide)))
   }else stock().position(v)
  }
 }
 if(mode==='texts'&&typeof v?.text==='string'&&v.text.length<2200&&v.text.trim()){
  let candidates=doc.model.entities.filter(a=>['texts','ui','quests'].includes(a.group)&&(v.text.includes(label(a))||label(a).includes(v.text.trim()))).sort((a,b)=>label(b).length-label(a).length)
  if(candidates.length===1||candidates.length>1&&label(candidates[0]).length>label(candidates[1]).length)choose(candidates[0]);else if(candidates.length)dialog('Выберите вхождение','Совпадений · '+candidates.length,candidates.slice(0,60).map(a=>[a.context+' · '+a.line+' · '+label(a).slice(0,76),()=>choose(a)]))
  else note('Не найдено точное соответствие. Выберите текст в списке.',true)
 }
})
function differences(a,b,base='',out=[]){
 if(fmt(a)===fmt(b))return out
 if(/\/\s*@(sprites|png)$/.test(base)){
  for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})]))if(fmt(a?.[k])!==fmt(b?.[k]))out.push('Рисунок и слои · '+k+' · '+(b?.[k]?'обновить':'восстановить'))
  return out
 }
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
  for(const k of new Set([...Object.keys(a),...Object.keys(b)]))differences(a[k],b[k],base+' / '+(doc.model.entities.find(x=>x.id===k)?.name||k),out)
 }else out.push(base+'\n− '+(fmt(a)??'—')+'\n+ '+(fmt(b)??'—'))
 return out
}
async function review(){
 if(ArtLink.pending()&&!await ArtLink.save())return
 const snap=clone(draft),old=doc.revision,delta=differences(base,snap)
 if(!delta.length)return dialog('Сохранить','Изменений нет. Исходные файлы сохранены без изменений.',[['Восстановить…',restore]])
 const info=await api('webCheck',{state:snap})
 dialog('Сравнение перед записью','<p>Перед записью будет создана и проверена резервная ZIP-копия. Оригиналы останутся без изменений.</p><pre>'+h(delta.join('\n\n'))+'</pre><p>Файлы с отличиями от оригинала · '+h(info.files.join(', ')||'нет')+'</p>',[['Подтвердить запись',async()=>{
  if(old!==doc.revision||fmt(snap)!==fmt(draft))throw Error('Повторите сравнение')
  let result=await api('webSave',{stamp:info.stamp,state:snap,confirm:true})
  doc.revision=result.revision;doc.backups.unshift(result.backup);base=clone(draft);drawList();closeDlg();note('Сохранено. Резервная копия · '+result.backup)
 }]])
}
function restore(){
 dialog('Восстановить изменения','<p>Возврат выполняется в черновик. Проверка и запись — через «Сохранить».</p><select id="version">'+opt('base','Состояние при открытии или последней записи')+opt('original','Исходная игра')+doc.backups.map(k=>opt(k,k.split('-')[0])).join('')+'</select>',[['Сравнить',async()=>{
  const id=$('version').value
  let st=id==='base'?base:id==='original'?{...base,patch:{},objects:[],variants:[]} :await api('webRestore',{file:id})
  dialog('Сравнение','<pre>'+h(differences(draft,st).join('\n')||'Совпадает')+'</pre>',[['Вернуть в черновик',()=>{closeDlg();change(s=>Object.assign(s,clone(st)))}]])
 }]])
}
function reimport(){
 if(dirty())return review()
 dialog('Обновить из исходника','')
 wizard('import',true)
}
async function exportGame(){
 if(dirty())return review()
 const v=await api('webExport',{bundle:true})
 dialog('Экспорт проверен',`<p>${v.equal?'Игровые файлы побайтово совпадают с оригиналом.':'Подготовлена игра с сохранёнными изменениями.'}</p>Запуск<pre>${h(v.entry)}</pre>Игра<pre>${h(v.zip)}</pre>Проект редактора<pre>${h(v.project)}</pre>`,[['Открыть папку экспорта',()=>api('webFolder')]])
}
function stock(){
 return Stock51.instance({data:()=>draft,base:()=>Object.values(doc.library).map(i=>{let v=values(doc.model.entities.find(a=>a.id===i.id));return {...i,name:v['Название'],d:v['Урон']??0,a:v['Броня']??0,h:v['Здоровье']??0}}),dialog,close:closeDlg,change,at:()=>selected||{x:6.5,y:10.5,area:0},grid:true,brush:(t,n,hide)=>{
  pencil={t,n,hide};side()
  if(mode!=='scene'&&mode!=='plan')launch('scene')
  note('Выберите свободную клетку. Завершите кисть кнопкой справа.')
 },refresh:side,focus:o=>focusScene({x:o.x,y:o.y,area:o.area})})
}
let currentDesk=''
$('desk').onclick=()=>{if(ArtLink.guard())Desk.display()}
$('tool').onfocus=()=>currentDesk=$('tool').value
$('tool').onchange=()=>{if(!ArtLink.guard()){$('tool').value=currentDesk;return}switchTool();currentDesk=$('tool').value}
$('find').oninput=drawList;$('group').onchange=selectGroup
$('close').onclick=closeDlg;$('undo').onclick=()=>historyMove(false);$('redo').onclick=()=>historyMove(true)
$('save').onclick=review;$('export').onclick=exportGame;$('inspect').onclick=overview
$('editLive').onclick=async()=>{
 if(mode!=='texts'){await launch('texts');if($('screen'))$('screen').addEventListener('load',()=>send({editText:true}),{once:true})}
 else send({editText:true})
}
$('play').onclick=()=>launch('texts');$('scene').onclick=()=>launch('scene');$('center').onclick=()=>focusScene(focus)
$('panels').onclick=()=>$('work').classList.toggle('full')
$('help').onclick=()=>dialog('Управление','<p>Выберите раздел и нажмите на строку. «Применить» меняет черновик. Ctrl+S показывает разницу. Ctrl+Z и Ctrl+Y отменяют и возвращают изменение. Esc закрывает окно.</p><p>Для игры с собственными сохранениями используйте экспортированный HTML по постоянному адресу. Предпросмотр изолирован.</p>')
$('file').onclick=()=>dialog('Файл',doc?'<p class="path">'+h(doc.path)+'</p>':'',[
 ['Открыть проект',()=>landing()],['Импорт HTML',()=>landing('import')],['Новый проект',()=>landing('new')],
 ...(doc?[['Перечитать',async()=>{if(abandon())await openProject(doc.path,true)}],['Восстановить',restore],['Скачать патч',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([fmt({revision:doc.revision,state:draft})]));a.download='patch.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}]]:[]),
 ...(home.active?[['Вернуться к Native',backNative]]:[['Вернуться в '+home.app,()=>{location.href='./'}]])])
async function backNative(){
 if(dirty())return error(Error('Сохраните изменения или отмените их перед сменой проекта.'))
 await api('suiteNative')
 location.replace('./?follow=1')
}
onbeforeunload=e=>{if(dirty()){e.preventDefault();e.returnValue=''}}
addEventListener('keydown',e=>{if(e.code==='F8'&&doc&&$('tool').value==='SancrText'&&!$('modal').open){e.preventDefault();$('editLive').click();return}
 if(!doc||!e.ctrlKey||$('modal').open)return
 if(e.code==='KeyS'){e.preventDefault();review()}
 if(!e.target.matches('input,textarea')&&['KeyZ','KeyY'].includes(e.code)){e.preventDefault();historyMove(e.code==='KeyY'||e.shiftKey)}
})
onunhandledrejection=e=>{e.preventDefault();error(e.reason)}
setInterval(()=>api('ping').catch(error),20000)
;(async()=>{
 home=await api('webHome')
 const requested=location.hash.slice(1)
 if(requested==='import-folder'&&home.pending)return prepareImport(home.pending)
 landing(['new','import'].includes(requested)?requested:'open')
 if(home.broken)error(Error('Запись активного проекта повреждена. Выберите папку заново или вернитесь к Native через «Файл».'))
 if(home.root&&!requested){
  const wizard=$('welcome')
  wizard.inert=true
  $('folderPath').closest('.card').querySelector('h3').textContent='Открываю активный проект…'
  $('folderPath').defaultValue=home.root
  try{await openProject(home.root,true)}
  catch(e){
   if($('folderPath'))$('folderPath').closest('.card').querySelector('h3').textContent='Выберите другую папку или вернитесь к Native через «Файл»'
   error(e)
  }finally{wizard.inert=false}
 }
})()

