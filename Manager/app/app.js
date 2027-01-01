const apps={
 SancrText:['01','Тексты и диалоги','Реплики, подписи и ссылки глоссария. В игре — F8.','scenario'],
 HTMLRed:['02','Геометрия','Настройте геометрию существующих объектов поверх работающей игры.','maps'],
 MapEditor:['03','Карты','Создавайте статичные локации, проходы и пометки. <span tabindex="0" data-help="legacy">Legacy</span> доступен отдельно.','maps'],
 SancrAssetStudio:['04','Графика и анимации','Правьте листы и кадры на большом холсте, собирайте клипы и примеряйте экипировку.','studio'],
 SancrKit:['05','Сборка и сравнение','Запускайте проверки, сравнивайте версии и переносите текст.','build'],
 SancrGodot:['06','Перенос в Godot','Проверьте сценарий, откройте сцены или экспортируйте игру для Windows x64.','godot'],
 QuestMaker_ST:['07','Квесты и развилки','Эпизоды, выборы, условия, последствия и разбор Word.','episodes']
}
async function launch(a){
 if(checking)return say('Проверка выбранной папки ещё выполняется.')
 let pid=await api('launch',{app:a});say(a+' · запущен процесс '+pid)
}
async function openPath(target){say(await api('open',{target}))}
async function verifySuite(){
 say('Сверка файлов сборки…')
 report('Комплект и контрольные суммы',await api('kit',{command:'verify'}))
 say('Сверка завершена')
}
async function tests(){
 if(!confirm('Запустить тесты доверенного проекта в отдельной копии?'))return
 say('Запущены Node, validate и art…')
 let s=await api('kit',{command:'tests'});await refresh();report('Штатные проверки',s)
}
async function register(){
 const v=await api('register');popup('Подключение исходной 3.4','<pre>'+h(str(v))+'</pre>',[['Сделать копию и подключить',async()=>{let res=await api('register',{revision:R.revision,confirm:true});await refresh();report('Миграция',res)}]])
}
async function adapters(){
 popup('Адаптеры',`<p>Скопируйте декларативный JSON в Shared/adapters, проверьте источник и SHA-256. Включение действует после перепроверки. Изменённый файл не получает доверие автоматически.</p><nav><button onclick="openPath('adapters')">Открыть каталог</button><button onclick="refresh().then(plugins)">Перечитать</button></nav><pre>${h(str(R.adapter))}</pre>${state.plugins.map((v,i)=>`<details open><summary>${h(v.file)}</summary><pre>${h(str(v))}</pre><button ${v.error?'disabled':''} onclick="toggle(${i})">${v.enabled?'Отключить':'Включить'}</button></details>`).join('')}`)
}
async function toggle(i){
 if(!confirm('Подтверждаете изменение списка адаптеров?'))return
 await api('plugin',{hash:state.plugins[i].hash,confirm:true});$('modal').close();await refresh()
}
async function restore(){
 const name=$('archives').value
 if(name&&confirm('Извлечь проверенную резервную копию в новую папку Restored?')){const dir=await api('restore',{name});report('Восстановлено в отдельную папку',dir)}
}
async function openGodot(){await api('godot',{job:'open',revision:R.revision})}
start=()=>{
 let ops=R.operations
 root.innerHTML=`<div class="pad"><section class="card" style="border-top:2px solid #ba995f"><div class="row"><div class="grow"><div class="eyebrow">РАБОЧИЙ ПРОЕКТ　 /　 ${h(R.manifest.projectId||'—')}</div><h1>Крипты Санкр-Тор　<span style="color:#86cabc">${h(R.manifest.projectVersion)}</span></h1></div><button onclick="location.href='project.html'">HTML-проекты</button><button data-help="adapters"  onclick="adapters()">Адаптеры</button><button onclick="diagnose()">Диагностика проекта · ${R.issues.length}</button></div>
 <nav><input class="grow" id="path" value="${h(state.path)}" placeholder="Путь к папке проекта"><button id="browse" onclick="connect()">Обзор…</button><button id="attach" onclick="if($('path').value)connect($('path').value)">Подключить</button><button id="detach" onclick="connect('')">Отключить</button></nav><div role="status" id="browseNote" aria-live="polite"></div>
 <nav><button class="primary" onclick="openPath('game')" ${ops.Preview?'':'disabled'}>▶　Запустить игру</button><button onclick="checkedCommand(build)" ${ops['Сборка']?'':'disabled'}>Собрать HTML</button><button onclick="tests()" ${ops['Сборка']?'':'disabled'}>Проверить проект</button><button onclick="verifySuite()">Сверить комплект</button><button onclick="zipProject().then(()=>refresh())">Создать ZIP-копию</button><button onclick="openPath('folder')">Папка проекта</button><button onclick="openPath('logs')">Журналы</button><button onclick="checkedCommand(openGodot)" ${state.godot&&ops.Godot?'':'disabled'}>Godot Editor</button>${ops['Регистрация']?'<button onclick="register()">Подключить Bridge 1</button>':''}</nav>
 ${R.issues.slice(0,2).map(i=>`<div class="muted"><b ${i.code==='ST-LOCKED'?'data-help="locked" tabindex="0"':''}>${h(i.code)}</b>　<span ${i.code==='ST-LOCKED'&&String(i.found).includes('!ancestor_memory')?'data-help="action" tabindex="0"':''}>${h(i.found)}. ${h(i.action)}</span></div>`).join('')}</section>
 <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(350px,100%),1fr))">${Object.entries(apps).map(([a,[n,t,d,k]])=>`<article class="card" style="display:flex;flex-direction:column"><div class="row"><div class="grow eyebrow">${n}　 /　 ${a}</div><span class="${R.blocked.includes(k)||!state.tools[a]?'bad':'good'}">${!state.tools[a]?'Нет файла':R.blocked.includes(k)?'Ограничения':'EXE ✓'}</span></div><h3 style="margin-top:8px">${t}</h3><div class="grow muted">${d}</div><nav><button onclick="launch('${a}')" ${state.tools[a]?'':'disabled'}>Открыть ${a}　↗</button></nav></article>`).join('')}</div>
 ${gitPanel48()}<div class="grid" style="margin-top:12px"><section class="card"><h3>Восстановление</h3><nav><select id="archives">${opt(state.backups)}</select><button onclick="restore()" ${state.backups.length?'':'disabled'}>В новую папку</button><button onclick="openPath('backups')">Архивы</button></nav></section><section class="card"><h3>Последние операции</h3>${['build','tests'].map((k,i)=>'<div>'+['Сборка','Проверки'][i]+' · '+h(state.last[k]?.project===state.path?state.last[k].date+' '+state.last[k].result.slice(0,85):'пока не запускались в Manager')+'</div>').join('')}<div class="muted">Node · ${state.node?'найден':'отсутствует'}　 Godot · ${state.godot?'найден':'укажите путь в SancrGodot'}</div></section></div></div>`
}

let checking=false
async function checkedCommand(run){
 if(checking)return say('Дождитесь выбора проекта.')
 if(R.quick){
  const expected=state.path
  say('Проверка версии и файлов…')
  await refresh()
  if(expected!==state.path||R.blocked.includes('project'))return diagnose()
 }
 return run()
}
function locationStatus(message,bad=false,children=[]){
 const area=$('browseNote');if(!area)return
 area.className=bad?'bad':'muted'
 area.style.cssText='max-width:100%;overflow-wrap:anywhere;white-space:normal;padding:5px 0'
 area.textContent=message
 for(const folder of children){
  const b=document.createElement('button');b.textContent='Подключить '+folder;b.style.whiteSpace='normal'
  b.onclick=()=>browseProject(folder);area.append(document.createElement('br'),b)
 }
}
async function browseProject(requested){
 if(checking)return
 checking=true
 const field=$('path'),old=[...$('browseNote').childNodes],style=$('browseNote').style.cssText,kind=$('browseNote').className
 const controls=['browse','attach','detach'].map(k=>$(k))
 const lock=v=>{for(const n of controls)n.disabled=v;field.readOnly=v}
 lock(true)
 try{
  if(requested===undefined){
   locationStatus('Выберите папку в системном окне…')
   requested=await api('pick',{folder:true})
   if(!requested){
    $('browseNote').replaceChildren(...old);$('browseNote').style.cssText=style;$('browseNote').className=kind
    return
   }
  }
  $('path').value=requested
  $('path').title=requested
  locationStatus('Проверка… Ищем паспорт и файлы корня проекта.')
  const result=await api('probeFolder',{path:requested})
  if(result.kind==='import'){
   location.href='project.html#import-folder'
   return
  }
  if(result.kind==='html'){
   locationStatus('Проверяю HTML-проект…')
   await api('connect',{path:result.path})
   location.replace('./?follow=1')
   return
  }
  if(!result.ok){
   locationStatus('Manager · '+result.path+' · '+result.message,true,result.children)
   return
  }
  const linked=await api('connect',{path:result.path})
  window.SuiteLink?.accept(linked.key)
  await refresh(false,true)
  locationStatus(result.message,!result.usable)
 }catch(e){locationStatus('Manager · '+(requested||'Обзор')+' · '+e.message+' Проверьте путь, доступ и паспорт проекта.',true)}
 finally{checking=false;lock(false)}
}
let syncBusy48=false
function gitPanel48(){
 return `<details class="card" id="gitPanel"><summary style="cursor:pointer;font-size:19px;color:#edcf89">GitHub · проекты HTML и Godot</summary>
 <p>Эта панель работает только при установленном Git for Windows: без него нельзя ни сравнить, ни отправить изменения. Git Credential Manager входит в его стандартную установку. Вход выполняется в браузере, пароли и токены сюда вводить не нужно. Остальные инструменты работают без Git.</p>
 <nav><button onclick="github48('html','login')">Войти в GitHub</button>
 <input id="gitUser" placeholder="Имя автора коммита"><input id="gitMail" type="email" placeholder="Email автора">
 <input id="gitMsg" class="grow" placeholder="Описание изменений для публикации"></nav>
 <div class="grid">${['html','godot'].map((k,i)=>{
 const title=i?'Godot':'HTML'
 return `<article class="card"><h3>${title} · YaraVer/sancr-tor${i?'-godot':''}</h3>
 <nav><input id="gitFolder${k}" list="gitFolders${k}" class="grow" placeholder="Папка полного проекта" value="${h(i?'':state.path)}"><datalist id="gitFolders${k}"></datalist>
 <button onclick="gitChoose48('${k}')">Папка…</button>${i?'<button onclick="gitLocal48()">Сборки</button>':''}</nav>
 <nav><input aria-label="Ветка ${title}" value="main" id="gitBranch${k}" list="gitBranches${k}"><datalist id="gitBranches${k}"></datalist>
 <button onclick="github48('${k}','branches')">Ветки</button></nav>
 <button id="pull${k}" onclick="github48('${k}','pull')">Загрузить актуальную ${title}-версию из GitHub</button>
 <button id="push${k}" onclick="github48('${k}','push')">Выгрузить ${title}-версию в GitHub</button>
 <button onclick="github48('${k}','restore')">Восстановить до загрузки</button></article>`
 }).join('')}</div>
 <p id="gitStatus" style="overflow-wrap:anywhere">Операции с веткой начинаются с проверки. Для скачивания можно выбрать пустую папку. Выполняйте код только из доверенной версии.</p></details>`
}
async function gitChoose48(k){
 const f=await api('pick',{folder:true})
 if(f)$('gitFolder'+k).value=f
}
async function gitLocal48(){
 const found=await api('managerGit',{mode:'folders'})
 $('gitFoldersgodot').innerHTML=opt(found)
 if(found.length)$('gitFoldergodot').value=found[0]
 $('gitStatus').textContent=found.length?'Проверьте выбранный путь. Можно выбрать другую генерацию из списка.':'Укажите папку Godot или создайте проект через SancrGodot.'
}
function gitReview48(kind,p){
 const push=p.mode==='push'
 const details=(title,data,show=false)=>`<details ${show?'open':''}><summary>${title} · ${data.length}</summary><pre style="max-height:190px;overflow:auto">${h(data.join('\n'))}</pre></details>`
 const actions=[]
 if(p.conflicts.length&&!p.token)actions.push([push?'Выбрать локальные версии конфликтов и пересчитать':'Выбрать версии GitHub для конфликтов и пересчитать',async()=>{
  if(confirm('Это затронет все конфликтующие файлы. Сформировать новый предпросмотр?')){
   $('modal').close();await github48(kind,p.mode,true)
  }
 }])
 if(p.token)actions.push([push?'Подтвердить публикацию':'Создать копию и загрузить',async()=>{
  if(!confirm((push?'Опубликовать коммит '+p.commit+' в ':'Заменить перечисленные файлы в '+p.folder+' из ')+p.remote+' · '+p.branch+'?'))return
  $('modal').close();await github48(kind,'confirm',false,p.token)
 }])
 popup(push?'Проверка публикации':'Проверка загрузки',`<p>${h(p.remote)} · <b>${h(p.branch)}</b></p><p>${h(p.folder)}</p>
 <p>${push?'Локальный коммит · '+h(p.commit||'не сформирован'):'Ревизия · '+h(p.head)} </p>
 <p>${!Object.keys(p.changes).length?'Нет файлов для записи.':push?'Проверьте файлы, секреты и ветку перед публикацией.':'Проверьте замены и удаления. Перед записью будет создана ZIP-копия.'}</p>
 ${details('Конфликты',p.conflicts,true)}${details('План',Object.entries(p.changes).map(([k,v])=>v+' · '+k),true)}
 ${details('Локальные отличия от последней синхронизации',p.localChanges)}${details('Оставить без изменений',p.kept)}${details('Исключено',p.excluded)}
 <h3>Diff</h3><pre style="max-height:300px;overflow:auto">${h(p.diff)}</pre>`,actions)
}
async function github48(kind,mode,resolve=false,token=''){
 if(syncBusy48)return say('Операция Git уже выполняется')
 if(mode==='restore'&&!confirm('Восстановить версию перед последней загрузкой? Текущая версия будет скопирована.'))return
 syncBusy48=true
 const info=$('gitStatus'),branch=$('gitBranch'+kind),folder=$('gitFolder'+kind)
 info.textContent='Git · выполняется операция…'
 try{
  const result=await api('managerGit',{kind,mode,folder:folder.value,branch:branch.value,user:$('gitUser').value,email:$('gitMail').value,message:$('gitMsg').value,confirm:['confirm','restore'].includes(mode),resolve,token})
  if(mode==='branches'){
   $('gitBranches'+kind).innerHTML=opt(result)
   if(result.length&&!result.includes(branch.value))branch.value=result[0]
   info.textContent=result.join(' · ')||'Репозиторий пуст. Введите первую ветку.'
  }else if(['pull','push'].includes(mode)){
   info.textContent='Предпросмотр готов. Для записи требуется подтверждение.';gitReview48(kind,result)
  }else info.textContent=typeof result==='string'?result:[result.message,result.commit,result.backup,mode==='confirm'||mode==='restore'?'Обновите подключённый проект после загрузки.':''].filter(Boolean).join(' · ')
  say(info.textContent)
 }catch(e){info.textContent=e.message;fail(e)}
 finally{syncBusy48=false}
}
