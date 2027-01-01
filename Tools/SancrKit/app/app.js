const formats={auto:'Авто',native:'Папка Native','legacy-folder':'Папка Legacy','legacy-html':'HTML Legacy'}
async function showSource(id){
 let path=$(id).value,target=$(id+'Info')
 $(id).title=path;target.textContent=path?'Проверяю…':''
 if(!path)return
 try{
  let type=await api('kit',{command:'detect',path})
  if($(id).value!==path)return
  let mode=id==='path'?$('format').value:'legacy-html'
  let ok=type in formats&&(mode==='auto'||mode===type)
  target.textContent=path+' · '+(formats[type]||type)+' · '+(ok?'Формат подходит':'Не подходит для выбранного режима')
  target.className=ok?'muted':'bad'
 }catch(e){if($(id).value===path){target.className='bad';target.textContent=path+' · '+e.message}}
}
async function pickPath(id,folder){
 let field=$(id),hint=$(id+'Info'),old=hint.textContent
 if(field.dataset.picking)return
 field.dataset.picking='1'
 hint.textContent='Выберите '+(folder?'папку':'файл HTML')+' в системном окне…'
 try{
  let v=await api('pick',{folder})
  if(v){field.value=v;await showSource(id)}
  else hint.textContent=old
 }catch(e){hint.textContent=e.message;hint.className='bad';fail(e)}
 finally{delete field.dataset.picking}
}
async function formatMenu(){
 const spec=await api('kit',{command:'formats',path:$('path').value.trim()})
 const info=spec.note||(spec.kind?'Обнаружено · '+spec.choices[spec.kind]:'Выберите формат первого источника')
 popup('Формат источника','<p>'+h(info)+'</p><div id="sourceModes"></div>')
 for(const [id,title] of Object.entries(spec.choices)){
  const b=document.createElement('button')
  b.dataset.mode=id;b.textContent=title
  b.setAttribute('aria-pressed',String($('format').value===id))
  b.onclick=async()=>{$('format').value=id;$('modal').close();await showSource('path')}
  $('sourceModes').append(b)
 }
}
async function kitCmd(command){
 if(command.startsWith("legacy:")){$("helpChoice").value=command.slice(7);help48()}
 if(command==='legacy:pull-data'&&!confirm('Применить данные второго файла только к новой копии Legacy в Builds/Legacy?'))return
 say('Выполняется '+command)
 if(command==='legacy:find'&&!$('legacyPattern').value.trim())return say('Укажите фрагмент для Legacy find')
 let v=await api('kit',{command,mode:$('format').value,path:$('path').value,second:$('second').value,query:$('legacyPattern').value})
 report(command,v);say('Результат · '+command)
}
async function pullText(f){
 let patch
 const raw=await f.text()
 if(/\.html?$/i.test(f.name)){
  const doc=new DOMParser().parseFromString(raw,'text/html'),b=doc.querySelector('template#sancr-snapshot')
  if(!b)throw Error('Нет контракта Bridge 1. Для data-dialogues выберите Legacy.')
  const v=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b.content.textContent),c=>c.charCodeAt(0))))
  if(v.info.projectId!==R.manifest.projectId||v.info.bridgeApiVersion!==R.manifest.bridgeApiVersion)throw Error('Другой проект или Bridge API')
  patch={revision:v.info.sourceHash,text:Object.fromEntries(Object.entries(v.text).filter(([k,x])=>R.writable.includes(k.split('/')[1])&&state.text[k]!=null&&state.text[k]!==x&&v.info.dataSchemaVersion[k.split('/')[1]]===R.manifest.dataSchemaVersion[k.split('/')[1]]))}
 }else patch=JSON.parse(raw)
 if(!patch.text||!Object.keys(patch.text).every(k=>typeof patch.text[k]==='string'))throw Error('Нужен текстовый патч SancrText')
 if(patch.revision!==R.revision&&!confirm('Ревизии различаются. Показать разницу с текущими исходниками?'))return
 patchText(patch.text);save()
}
start=()=>{
 if(!state.path)return
 root.innerHTML='<div class="pad"><button style="float:right" id="kitExit" onclick="close48()">Закрыть приложение</button><h2>SancrKit · '+h(R.status)+'</h2><div class="card"><h3>HTML-проекты</h3><nav><button class="primary" onclick="location.href=&quot;project.html#import&quot;">Импортировать HTML или ZIP</button><button onclick="location.href=&quot;project.html#new&quot;">Создать новый проект</button><button onclick="location.href=&quot;project.html&quot;">Открыть HTML-проект</button></nav></div><div class="card"><h3>Проект Native</h3><nav><button class="primary" onclick="build()">Собрать HTML</button><button onclick="zipProject()">Резервная копия</button><label class="btn">Pull-text · HTML / патч<input type="file" accept=".json,.html,.htm" hidden onchange="pullText(this.files[0])"></label><button onclick="connect()">Сменить проект</button></nav><nav>'+Object.entries({verify:'Сверить комплект',tests:'Тесты проекта',catalog:'Каталог и UI',roundtrip:'Две сборки'}).map(([v,t])=>'<button data-job="'+v+'">'+t+'</button>').join('')+'</nav><p class="muted">Проверки выполняются в копии.</p></div><div class="card"><h3>Сравнение и Legacy</h3><p>Выберите исходный HTML или папку. Legacy-команды работают в отдельной копии в Builds/Legacy. Для diff и pull-data укажите второй HTML.</p><nav><input id="path" class="grow" placeholder="Первая папка или HTML"><button onclick="pickPath(\'path\',true)">Папка</button><button onclick="pickPath(\'path\',false)">Файл</button><button id="formats" onclick="formatMenu()">Формат</button><label><select aria-label="Режим сравнения" id="format"><option value="auto">Авто</option><option value="native">Папка Native</option><option value="legacy-folder">Папка Legacy</option><option value="legacy-html">HTML Legacy</option></select></label></nav><div id="pathInfo" style="overflow-wrap:anywhere"></div><nav><input id="second" class="grow" placeholder="Второй HTML"><button onclick="pickPath(\'second\',false)">Файл</button></nav><div id="secondInfo" style="overflow-wrap:anywhere"></div><label>Фрагмент для Legacy find <input id="legacyPattern" placeholder="Только папка Legacy"></label><details id="kitHelp"><summary>Справка по 12 командам</summary><select id="helpChoice" onchange="help48()">'+opt(Object.keys(helpKit))+'</select><p id="helpText"></p></details><nav>' + ['split','pack','check','roundtrip','info','refs','find','api','diff','pull-data','vscode','dev'].map(k=>'<button data-job="legacy:'+k+'">'+k+'</button>').join('')+'</nav></div></div>'
 help48()
 for(let k of ['path','second','format'])$(k).onchange=()=>showSource(k==='format'?'path':k)
 for(let b of root.querySelectorAll('[data-job]'))b.onclick=()=>kitCmd(b.dataset.job)
}
const helpKit={
 split:'Разбирает монолитный Legacy HTML. Создаёт в Builds/Legacy проект с модулями, JSON, ресурсами и страницей для раздельной работы.',
 pack:'Собирает из папки и манифеста Legacy единый HTML, проверяет его и сохраняет в рабочей копии. Используйте перед передачей игры.',
 check:'Проверяет JSON и синтаксис скриптов папки Legacy с помощью Node.js. Выводит ошибки перед сборкой, содержимое не исправляет.',
 roundtrip:'Разбирает выбранный Legacy HTML и собирает обратно во временной папке. Сравнение байтов показывает, безопасен ли разбор этой версии.',
 info:'Читает манифест папки Legacy и выводит состав проекта. Используйте при первом знакомстве. Файлы игры не меняются.',
 refs:'Сверяет ссылки в коде и данных папки Legacy с ресурсами. Отчёт помогает найти пропуски после переименования. Автозамен нет.',
 find:'Ищет указанный фрагмент в src, data и page папки Legacy и показывает совпадения. Помогает найти реплику. Файлы игры не меняются.',
 api:'Читает скрипты папки Legacy, сопоставляет объявления и обращения к Sancr.* и root.*. Показывает зависимости перед правкой модуля без изменения исходников.',
 diff:'Сравнивает два Legacy HTML по модулям, данным и ресурсам. Перед объединением версий проверьте список отличий. Обе версии остаются неизменными.',
 'pull-data':'Переносит все блоки данных из второго HTML в копию первой папки Legacy. Проверьте diff перед импортом из HTMLRed. Меняются данные только в копии.',
 vscode:'Создаёт настройки и задачи .vscode в копии папки Legacy для запуска команд из редактора. Проверьте их перед переносом в проект.',
 dev:'Запускает отдельный локальный сервер разработки для копии папки Legacy. Изменения в копии запускают пересборку. Адрес записывается в dev.log. Для остановки завершите процесс сервера.'
}
function help48(){$('helpText').textContent=helpKit[$('helpChoice').value]+' Все команды работают в Builds/Legacy.'}
async function close48(){
 if(saving||root.classList.contains('busy'))return alert('Идёт запись. Дождитесь её завершения.')
 if(dirty()&&!confirm('Есть несохранённые изменения. Закрыть и отбросить их?'))return
 try{
  await api('kitClose',{confirm:true})
  P={};externalDirty=false
  window.close()
  document.body.textContent='Работа SancrKit завершена. Можно закрыть вкладку.'
 }catch(e){alert(e.message)}
}
