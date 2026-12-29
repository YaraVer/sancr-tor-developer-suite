let plan
async function job(k){
 if(k==='windows'&&!confirm('Экспортировать отдельную сборку Windows x64? Нужны шаблоны экспорта Godot 4.8.'))return
 if(k==='generate'&&!confirm('Копировать JSON и ресурсы в отдельный проект этой ревизии? Исходники останутся без изменений.'))return
 say('Godot · '+k)
 $('progress').textContent='Выполняется…'
 try{
  let result=await api('godot',{job:k,revision:R.revision})
  $('progress').textContent=String(result);say('Операция завершена')
 }catch(e){$('progress').textContent=e.message;say(e.message,true)}
}
async function chooseGodot(){
 let path=await api('pick',{folder:false})
 if(path)await api('godotPath',{path})
 await refresh()
}
start=async()=>{
 if(sync48?.source!==state.path){sync48=null;folder48=''}
 root.innerHTML='<div class="pad"><h1>Перенос в Godot 4.8</h1><div id="plan"></div></div>'
 if(!R.operations.Godot){$('plan').innerHTML='<button onclick="diagnose()">Генерация остановлена · диагностика</button>';return}
 plan=await api('godot',{job:'audit'})
 $('plan').innerHTML=`${body48()}<div class="card"><h3>Сборка отдельной ревизии</h3><p>${h(Object.entries(plan.sourceFiles).map(([k,v])=>k+' · '+v).join('　'))}</p>${plan.warnings.map(t=>'<p>'+h(t)+'</p>').join('')}<nav><button class="primary" onclick="job('generate')">Создать проект</button><button onclick="download('migration-plan.json',plan)">Скачать план</button><button onclick="chooseGodot()">Указать Godot</button><button ${state.godot?'':'disabled'} onclick="job('test')">Импорт и тест</button><button ${state.godot&&R.operations.Preview?'':'disabled'} onclick="job('combat')">Сверить бои с HTML</button><button ${state.godot?'':'disabled'} onclick="job('story')">Сценарий и тест исследования</button><button ${state.godot?'':'disabled'} onclick="job('windows')">Экспорт Windows x64</button><button ${state.godot?'':'disabled'} onclick="job('open')">Открыть в Editor</button></nav><p>${h(state.godot||'Для запуска выберите установленный Godot. Сформировать файлы можно без него.')}</p><pre id="progress">Проверка в движке в этом окне ещё не запускалась</pre></div>
 <div class="grid"><section class="card"><h3>Native · ${Object.keys(plan.maps).length} карт</h3>${Object.entries(plan.maps).map(([k,v])=>'<div>'+h(k)+' · '+v.objects+' объектов · '+v.walls+' стен</div>').join('')}</section><section class="card"><h3>Оставшийся перенос</h3>${plan.remaining.map(t=>'<p>◇ '+h(t)+'</p>').join('')}<details><summary>Соответствия модулей</summary><pre>${h(str(plan.mapping.filter(x=>x.dependencies)))}</pre></details></section></div>`
}

let sync48=null,folder48='',work48=false
function body48(){
 return `<section class="card" id="repeat"><h2>Рабочий проект · синхронизация</h2>
 <p>Источник · ${h(state.path)}</p><nav><button onclick="connect()">Выбрать HTML-проект</button>
 <button onclick="select48()">Папка Godot…</button><button onclick="folder48='';run48('Plan')">Стандартная папка</button>
 <button class="primary" onclick="run48('Plan')">Анализ и сравнение</button></nav>
 <p id="folder48">${h(folder48||'Выберите пустой каталог или ранее сгенерированный проект с migration.json.')}</p>
 <div id="preview48"></div><pre id="notice48"></pre></section>`
}
async function select48(){
 const f=await api('pick',{folder:true})
 if(f){folder48=f;await run48('Plan')}
}
function registry48(){
 const term=$('search48').value.toLowerCase(),status=$('status48').value
 const list=sync48.rows.filter(r=>(!term||str(r).toLowerCase().includes(term))&&(!status||status===r.status))
 $('count48').textContent=list.length+' записей'
 $('registry48').innerHTML=list.map(r=>`<details><summary>${r.affected?'◆ ':''}${h(r.file)} → ${h(r.target||'—')} · <b>${h(r.status)}</b></summary>
 <p>${h(r.purpose)} · ${h(r.type)} · ${h(r.method)}</p>
 ${[['Логика',r.logic.join(', ')],['Зависимости',r.dependencies.join(', ')],['Данные',r.uses.join(', ')],['Проверка',r.check+' · '+r.result],['Задача',r.limit],['SHA-256',r.sha256]].map(([k,v])=>v?'<p>'+k+' · '+h(v)+'</p>':'').join('')}</details>`).join('')
}
function show48(){
 const p=sync48,n=Object.keys(p.changes).length
 const block=(k,v,opened)=>`<details ${opened?'open':''}><summary>${k} · ${Object.keys(v).length}</summary><pre style="max-height:300px;overflow:auto">${h(Array.isArray(v)?v.join('\n'):Object.entries(v).map(([f,d])=>f+' · '+d).join('\n'))}</pre></details>`
 $('folder48').textContent=p.folder
 $('preview48').innerHTML=`<h3>${p.previous?'Обновление':'Первая миграция'} · ${n} файлов Godot</h3>
 <p>${p.exchange?'Контракт обмена сохранениями распознан.':'Обмен отключён. Проверьте адаптер активных модулей.'}</p>
 <p>${p.legacy?'У этой сборки нет полного реестра исходников. При первой синхронизации создаётся база сравнения. ':''}Проверьте задачи адаптации. Скрипты JS и TS не переводятся автоматически. При конфликте сохраните локальную версию отдельно и согласуйте правки перед повторным анализом.</p>
 ${block('Изменения HTML',p.sourceDiff)}${block('Зависимые компоненты',p.dependent)}${block('План записи',p.changes,n>0&&n<10)}${block('Локальные файлы',p.manual)}${block('Конфликты',p.conflicts,p.conflicts.length)}
 ${block('Сравнение текстов · первые 40, до 10 000 знаков',p.details)}
 <nav><button class="primary" onclick="run48('Apply')" ${p.conflicts.length||(!p.metadata&&!n)?'disabled':''}>${p.previous?'Обновить изменения':'Перенести проект'}</button>
 <button onclick="run48('Undo')">Откатить запись</button><button onclick="download('SancrGodot-report.json',sync48)">Скачать отчёт</button></nav>
 ${p.previous?'<nav>'+Object.entries({Test:'HTML ↔ Godot',Full:'Импорт, тесты и бои',Open:'Открыть в Godot',Export:'Собрать Windows'}).map(([k,t])=>`<button onclick="run48('${k}')" ${!state.godot?'disabled':''}>${t}</button>`).join('')+'</nav>':''}
 <h3>Реестр компонентов</h3><nav><input id="search48" placeholder="Компонент, данные, файл" oninput="registry48()"><select id="status48" onchange="registry48()"><option value="">Все статусы</option>${opt([...new Set(p.rows.map(r=>r.status))])}</select><span id="count48"></span></nav>
 <div id="registry48" style="max-height:330px;overflow:auto;overflow-wrap:anywhere"></div>
 <p>Протоколы · ${h(p.report)}</p>${p.tests.tests?block(p.tests.ok?'Проверки пройдены':'Есть ошибки',p.tests.tests,true):''}`
 registry48()
}
async function run48(k){
 if(work48)return
 if(k!=='Plan'&&!confirm(({Undo:'Вернуть проект к состоянию перед последней записью?',Apply:'План проверен? Создать резервную копию и записать изменения?'})[k]||'Запустить код выбранных доверенных проектов?'))return
 work48=true
 const call=what=>api('godot',{job:'sync'+what,folder:folder48,confirm:what!=='Plan',token:sync48?.token})
 try{
  $('repeat').classList.add('busy');say('SancrGodot · идёт обработка…')
  $('notice48').textContent='Выполняется…'
  let r=k==='Plan'?null:await call(k)
  if(!['Open','Export'].includes(k)){
   sync48=await call('Plan');folder48=sync48.folder;show48()
  }
  $('notice48').textContent=r?.message?r.message+'\n'+(r.backup||''):r?str(r):'Анализ завершён. Запись проекта выполняется только по подтверждению.'
  say(r?.ok===false?'Проверка выявила ошибки':'Операция завершена',r?.ok===false)
 }catch(e){$('notice48').textContent=e.message;fail(e)}
 finally{work48=false;$('repeat')?.classList.remove('busy')}
}
