'use strict'
// Editing views share the same application session, review, undo stack and export.
const Desk=(()=>{
 const tool=()=>$('tool').value
 const world=()=>doc?.model.scripts.find(s=>s.index?.world)?.index.world
 const b=(name,fn,on=false)=>button(name,fn,on)
 let level=0,ox=0,oz=0,unit=16,grid=true,brush='pick',lastWorld,sticky,graphLevel=0
 const names={bed:'Кровать',stool:'Табурет',table:'Стол',winch:'Лебёдка',lift:'Подъёмник',pot:'Котёл',crate:'Ящик',bones:'Кости',drum:'Барабан',cog:'Шестерня',barrel:'Бочка',shelf:'Полка',rug:'Ковёр',bench:'Скамья',rack:'Стойка',chest:'Сундук',cups:'Кружки',herbs:'Травы',candle:'Свеча',hearth:'Очаг',map:'Карта',loom:'Станок',bows:'Луки'}
 const groupTitle={Manager:'Проект',SancrKit:'Проект',MapEditor:'План',HTMLRed:'Геометрия',SancrText:'Тексты',SancrAssetStudio:'Холст',QuestMaker_ST:'Граф заданий',SancrGodot:'Перенос'}
 function title(a){
  if(a.name?.startsWith('sprite('))return 'Персонаж · '+a.context.split(' · ').at(-1)
  const k=a.name?.split(' · ').at(-1)
  return a.group==='map'?(names[k]||label(a)):(a.group==='drops'?Stock51.label(a):label(a))
 }
 function reset(){
  if(lastWorld!==doc){lastWorld=doc;level=0;graphLevel=0;sticky=null;brush='pick';unit=0}
  $('work').classList.remove('artFull','hubView')
  const name=home.app==='Manager'?'Manager':tool()
  $('desk').textContent=groupTitle[name]||'Проект'
  $('desk').hidden=false;$('editLive').hidden=tool()!=='SancrText'
  $('brand').textContent=home.app==='Manager'?'Manager':'HTML'
  $('planTools')?.remove()
  $('work').classList.toggle('cartography',['MapEditor','HTMLRed'].includes(tool())&&!!world())
 }
 function display(){
  reset()
  if(home.app==='Manager'&&tool()==='SancrKit')return manager()
  if(['MapEditor','HTMLRed'].includes(tool())&&world())return plan()
  if(tool()==='QuestMaker_ST'&&(records.quests||records.texts))return quests()
  if(tool()==='SancrText'&&(records.ui||records.texts||records.quests))return texts()
  if(tool()==='SancrAssetStudio')return ArtLink.gallery()
  if(tool()==='SancrGodot')return migration()
  return overview()
 }
 function view(markup,kind){
  mode=kind;viewId++
  $('frame').innerHTML=markup
 }
 function manager(){
  $('work').classList.add('hubView')
  view(`<div id="manage"><small>РАБОЧИЙ ПРОЕКТ　/　HTML</small><h1>${h(doc.project.name)}</h1>
   <nav id="projectPath"><input id="path" aria-label="Папка проекта"><button id="browse">Обзор…</button><button id="attach">Подключить</button></nav><nav id="operations"></nav>
   <div class="available"></div></div>`,'manager')
  $('path').value=doc.path
  async function connectFolder(pick){
   const el=$('path'),browse=$('browse'),attach=$('attach')
   if(browse.disabled||dirty())return note('Сначала завершите текущую операцию.',true)
   browse.disabled=attach.disabled=true
   try{
    const path=pick?await api('webManagerPick'):el.value.trim()
    if(!path||!el.isConnected)return
    el.value=path
    const info=await api('webLocate',{path})
    if(!el.isConnected)return
    if(info?.kind==='native'){
     await api('webNative',{path:info.path});location.replace('./?follow=1');return
    }
    if(info?.kind==='import')return prepareImport(info.path)
    if(info?.kind==='children')return dialog('Выберите проект',info.message,info.children.map(x=>[x,()=>openProject(x)]))
    await openProject(info?.path||path)
   }catch(e){error(e)}
   finally{browse.disabled=attach.disabled=false}
  }
  $('attach').onclick=()=>connectFolder(false)
  $('browse').onclick=()=>connectFolder(true)
  $('path').onkeydown=e=>{if(e.key==='Enter')connectFolder(false)}
  $('operations').append(b('Запустить игру',()=>launch('texts'),true),b('Собрать HTML',exportGame),b('Проверить проект',overview),b('Сменить проект',()=>landing()),b('Вернуться к Native',backNative))
  const labels=['Карты и объекты','Тексты и диалоги','Графика и анимация','Задания и связи','Геометрия','Перенос в Godot','Сборка и сравнение']
  applications.forEach((name,i)=>{
   const el=document.createElement('article')
   el.innerHTML=`<small>0${i+1}　/　${h(name)}</small><h3>${labels[i]}</h3>`
   el.append(b('Открыть '+name,async()=>{
    if(dirty())return review()
    await api('webLaunch',{app:name});note(name+' · '+doc.project.name)
   }))
   $('manage').querySelector('.available').append(el)
  })
 }
 function gridData(){
  const cells=Array.from({length:30},()=>Array(290).fill('#'))
  const rects=new Map((records.geometry||[]).map(a=>[a.operation,values(a)]))
  world().ops.forEach(([l,x,z,u,v,ch],n)=>{
   if(l!==level)return
   if(rects.has(n))({X1:x,Z1:z,X2:u,Z2:v}=rects.get(n))
   for(let j=z;j<=v;j++)cells[j]?.fill(ch,x,u+1)
  })
  for(const [key,t]of Object.entries(draft.patch['@cells']||{})){
   let [l,x,z]=key.split('/').map(Number);if(level===l)cells[z][x]=t
  }
  return cells
 }
 function markers(){
  const result=[]
  const add=(a,x,z,dx=0,dz=0,w=290,d=30)=>{if(Number.isFinite(x)&&Number.isFinite(z))result.push({a,x:x+dx,z:z+dz,dx,dz,w,d})}
  for(const a of [...records.map||[],...records.actors||[],...records.npc||[],...records.enemies||[]]){
   const v=values(a)
   if(a.group==='enemies'){if(+a.context.split(' · ')[1]===level)add(a,v.X,v.Z);continue}
   if(a.group==='actors'){if(!level)add(a,v.X,v['Z до смещения']+8);continue}
   if(a.context.startsWith('Локальные')){
    if(!level)continue
    for(const r of world().rooms)if([r.title,...r.shared].some(n=>a.name.startsWith(n+' · ')))add(a,v.X,v.Z,...r.at,...r.size)
   }else if(level===+(a.group==='npc'||a.context.startsWith('prop · ')&&a.context!=='prop · script'))add(a,v.X,v.Z)
  }
  for(const o of draft.objects)if(o.area===level)add(o,o.x,o.y)
  return result
 }
 function plan(){
  view('<canvas id="atlas" tabindex="0" aria-label="План локации"></canvas>','plan')
  $('planTools')?.remove()
  const nav=document.createElement('div')
  nav.id='planTools';$('right').prepend(nav)
  const c=$('atlas'),ctx=c.getContext('2d')
  const base=gridData(),points=markers()
  let cells=structuredClone(base),drag=null,strokes={},preview=null
  function fit(){
   unit=Math.max(2,Math.min((c.clientWidth-24)/(level?290:90),(c.clientHeight-20)/30))
   ox=12;oz=(c.clientHeight-30*unit)/2
  }
  function center(x,z,k=unit){
   unit=k;ox=c.clientWidth/2-x*unit;oz=c.clientHeight/2-z*unit;draw()
  }
  function zoom(f,x=c.clientWidth/2,z=c.clientHeight/2){
   const u=Math.min(96,Math.max(1.5,unit*f));ox=x-(x-ox)*u/unit;oz=z-(z-oz)*u/unit;unit=u;draw()
  }
  function draw(){
   if(!c.isConnected)return
   c.width=c.clientWidth;c.height=c.clientHeight
   ctx.translate(ox,oz)
   ctx.fillStyle='#192622';ctx.fillRect(0,0,290*unit,30*unit)
   for(let z=0;z<30;z++)for(let x=0;x<290;x++){
    let t=cells[z][x]
    ctx.fillStyle=t==='#'?'#24332f':t==='.'?'#927455':'BHYoR'.includes(t)?'#564846':'#e2af55'
    ctx.fillRect(x*unit,z*unit,unit-(grid&&unit>5?1:0),unit-(grid&&unit>5?1:0))
    if(unit>=16&&t!=='.'&&t!=='#'){ctx.fillStyle='#171d1c';ctx.fillText(t,x*unit+3,(z+.74)*unit)}
   }
   if(level)world().rooms.forEach((r,i)=>{
    const [x,z]=r.at
    ctx.strokeStyle='#edcd83';ctx.strokeRect(x*unit,z*unit,r.size[0]*unit,r.size[1]*unit)
    if(unit>=14){ctx.fillStyle='#efe1b1';ctx.fillText(values(records.rooms[i])['Название'],x*unit,z*unit-5)}
   })
   if(active?.group==='geometry'&&world().ops[active.operation]?.[0]===level){
    const v=values(active);ctx.strokeStyle='#ffec87';ctx.lineWidth=2;ctx.strokeRect(v.X1*unit,v.Z1*unit,(v.X2-v.X1+1)*unit,(v.Z2-v.Z1+1)*unit)
   }
   for(const p of points){
    const {a}=p,x=p.x*unit,y=p.z*unit
    ctx.beginPath();ctx.arc(x,y,Math.max(2.6,Math.min(9,unit*.31)),0,Math.PI*2)
    ctx.fillStyle=a.group==='actors'?'#77ebca':['npc','enemies'].includes(a.group)?'#ff8e86':a.group?'#fadd9c':'#94c6ff'
    ctx.fill();ctx.lineWidth=active===a?3:1.2;ctx.strokeStyle=active===a?'white':'#15211d';ctx.stroke()
    if(unit>=29||active===a){
     let s=a.group?title(a):Stock51.label(a)
     ctx.font='12px Segoe UI, sans-serif';ctx.fillStyle='#0c1618df';ctx.fillRect(x+6,y-21,ctx.measureText(s).width+8,17)
     ctx.fillStyle='#fff4d7';ctx.fillText(s,x+10,y-9)
    }
   }
   if(preview){ctx.strokeStyle='#a5ffd1';ctx.strokeRect(preview[0]*unit,preview[1]*unit,unit,unit)}
   $('magnify').textContent=Math.round(unit*100/24)+'%'
  }
  function showPoint(a){
   const point=points.find(p=>p.a===a)
   if(point){center(point.x,point.z,Math.max(24,unit));focus={x:point.x,y:point.z,area:level}}
   else draw()
  }
  c.locate=showPoint
  let row=document.createElement('nav'),place=document.createElement('select')
  place.setAttribute('aria-label','Локация')
  place.innerHTML=opt('0','Уровень 1')+opt('1','Уровень 2')+world().rooms.map((r,i)=>opt('r'+i,values(records.rooms[i])['Название'])).join('')
  place.value=sticky||String(level)
  place.onchange=()=>{
   sticky=place.value;level=+!!(sticky!=='0')
   if(sticky.startsWith('r')){
    const r=world().rooms[+sticky.slice(1)]
    unit=Math.min(c.clientWidth/(r.size[0]+3),c.clientHeight/(r.size[1]+3),64)
    ox=c.clientWidth/2-(r.at[0]+r.size[0]/2)*unit;oz=c.clientHeight/2-(r.at[1]+r.size[1]/2)*unit
    focus={x:r.at[0]+r.size[0]/2,y:r.at[1]+r.size[1]/2,area:1}
   }else{fit();focus=level?'town':'chest'}
   plan()
  }
  const mag=b('100%',()=>zoom(24/unit));mag.id='magnify'
  row.append(b('−',()=>zoom(.8)),mag,b('+',()=>zoom(1.25)),b('Вписать',()=>{fit();draw()}))
  nav.append(place,row)
  const buttons=document.createElement('nav')
  for(const [id,t]of [['pick','Выбрать'],['floor','Кисть · пол'],['wall','Стена'],['restore','Восстановить'],['pan','Рука']]){
   const n=b(t,()=>{brush=id;buttons.querySelectorAll('button').forEach(el=>el.classList.toggle('primary',el===n))},id===brush)
   buttons.append(n)
  }
  nav.append(buttons,b('Сетка',()=>{grid=!grid;draw()}),b('Предметы',()=>{$('group').value='drops';selectGroup()}))
  const around=e=>[(e.offsetX-ox)/unit,(e.offsetY-oz)/unit]
  c.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.18:1/1.18,e.offsetX,e.offsetY)}
  function dab(x,z){
   if(x<1||z<1||x>=289||z>=29||!['.','#'].includes(base[z][x]))return
   if(brush==='wall'&&points.some(p=>Math.floor(p.x)===x&&Math.floor(p.z)===z))return
   const key=level+'/'+x+'/'+z
   let t=brush==='wall'?'#':brush==='floor'?'.':null
   strokes[key]=t
   if(t)cells[z][x]=t
   draw()
  }
  c.onpointerdown=e=>{
   c.setPointerCapture(e.pointerId)
   const [x,z]=around(e)
   let action=e.button===1||e.shiftKey?'pan':brush
   const hit=points.find(p=>Math.hypot(p.x-x,p.z-z)<Math.max(.38,6/unit))
   drag={x,z,u:e.offsetX,v:e.offsetY,ox,oz,action,hit}
   if(!['pan','pick'].includes(action))dab(Math.floor(x),Math.floor(z))
  }
  c.onpointermove=e=>{
   const [x,z]=around(e)
   note('Уровень '+(level+1)+' · X '+x.toFixed(1)+'　Z '+z.toFixed(1)+'　·　Колесо — масштаб, Shift — перемещение')
   if(!drag)return
   if(drag.action==='pan'||(drag.action==='pick'&&!drag.hit)){
    ox=drag.ox+e.offsetX-drag.u;oz=drag.oz+e.offsetY-drag.v;draw()
   }else if(drag.action==='pick'){preview=[Math.floor(x),Math.floor(z)];draw()}
   else dab(Math.floor(x),Math.floor(z))
  }
  c.onpointercancel=()=>{drag=null;plan()}
  c.onpointerup=e=>{
   if(!drag)return
   const [x,z]=around(e),{action,hit,u,v}=drag,moved=Math.hypot(e.offsetX-u,e.offsetY-v)>4
   drag=preview=null;draw()
   if(action==='pan')return
   if(action!=='pick'){
    const deltas=strokes;strokes={}
    change(s=>{
     const edit=s.patch['@cells']??={}
     for(const [k,t]of Object.entries(deltas))if(t)edit[k]=t;else delete edit[k]
     if(!Object.keys(edit).length)delete s.patch['@cells']
    });return
   }
   if(!hit&&moved)return
   const X=Math.floor(x)+.5,Z=Math.floor(z)+.5
   if(!hit){
    if(cells[Z|0]?.[X|0]!=='.')return note('Выберите свободную клетку пола.')
    selected={area:level,x:X,y:Z};focus=selected
    if($('group').value==='drops'){
     if(pencil){
      const {t,n,hide}=pencil
      if(!draft.objects.some(o=>o.area===level&&o.x===X&&o.y===Z&&o.rows.some(r=>r.item===t.id)))change(s=>s.objects.push(Stock51.make(t,selected,n,hide)))
     }else stock().position(selected)
    }
    return note('Выбрано · X '+X+'　Z '+Z)
   }
   const a=hit.a
   if(!moved)return a.group?choose(a):stock().edit(a.id)
   if(cells[Math.floor(z)]?.[Math.floor(x)]!=='.')return note('Перенос возможен на свободный пол.',true)
   if(!a.group)return change(s=>Object.assign(s.objects.find(o=>o.id===a.id),{x:X,y:Z}))
   const px=X-hit.dx,pz=Z-hit.dz-(a.group==='actors'?8:0),zk=a.group==='actors'?'Z до смещения':'Z'
   if(px<0||pz<0||px>=hit.w||pz>=hit.d||!a.fields.X||!a.fields[zk])return note('За границей объекта или комнаты.',true)
   if(/^(HALL|BEDROOM) ·/.test(a.name)&&!confirm('Это общая расстановка нескольких домов. Переместить во всех связанных помещениях?'))return
   active=a;change(s=>{const f=s.patch[a.id]??={};f.X=px;f[zk]=pz})
  }
  const obs=new ResizeObserver(()=>{if(!c.isConnected)obs.disconnect();else draw()})
  obs.observe(c)
  if(!unit)fit()
  draw()
  note('Выберите объект или перетащите его. Золотые клетки — проходы и специальные участки. Сетка отражает исходную геометрию.')
 }
 function locate(a){
  if(mode!=='plan')return
  const roomIndex=records.rooms?.indexOf(a)
  if(roomIndex>=0){const el=$('planTools').querySelector('select');el.value='r'+roomIndex;el.onchange();return}
  let l=a.group==='geometry'?world().ops[a.operation]?.[0]:a.group==='enemies'?+a.context.split(' · ')[1]:a.group==='npc'||a.context?.startsWith('Локальные')||a.context?.startsWith('prop · ')&&a.context!=='prop · script'?1:0
  if(l!=null&&l!==level){level=l;sticky=null;plan()}
  if(a.group==='geometry'){
   const v=values(a);unit=26;ox=$('atlas').clientWidth/2-(v.X1+v.X2+1)*unit/2;oz=$('atlas').clientHeight/2-(v.Z1+v.Z2+1)*unit/2;focus={x:v.X1+.5,y:v.Z1+.5,area:level}
  }
  $('atlas')?.locate(a)
 }


 function hit3D(v){
  if(![0,1].includes(v.area)||![v.x,v.y].every(Number.isFinite)||!world())return
  level=v.area
  const pts=markers()
  if(!v.move){
   const p=pts.find(q=>Math.hypot(q.x-v.x,q.z-v.y)<.2)
   if(p)return p.a.group?choose(p.a):stock().edit(p.a.id)
   return note('Динамический объект без прямой привязки координат.')
  }
  const p=pts.find(q=>q.a===active)
  if(!p||!v.ok)return note('Выберите объект текущего уровня и свободную клетку пола.',true)
  const x=Math.floor(v.x)+.5-p.dx,z=Math.floor(v.y)+.5-p.dz-(active.group==='actors'?8:0)
  if(x<0||x>=p.w||z<0||z>=p.d)return note('За границей комнаты.',true)
  if(/^(HALL|BEDROOM) ·/.test(active.name)&&!confirm('Изменить общую расстановку нескольких домов?'))return
  const key=active.group==='actors'?'Z до смещения':'Z'
  if(active.fields.X&&active.fields[key])change(s=>Object.assign(s.patch[active.id]??={},{X:x,[key]:z}))
 }
 function texts(){
  view(`<div class="paper"><small>ТЕКСТЫ И ДИАЛОГИ</small><h1>${h(doc.project.name)}</h1><p>Щёлкните по реплике, чтобы изменить текст. В игре используйте Alt и щелчок по строке.</p><div id="reading"></div></div>`,'reading')
  const group=$('group').value
  const rows=(['ui','texts','quests'].includes(group)&&records[group])||records.texts||[]
  let last
  for(const a of rows){
   if(!a.fields)continue
   const section=a.context.split(' · ')[0]||a.file
   if(last!==section){last=section;const head=document.createElement('h3');head.textContent=section;$('reading').append(head)}
   const line=b(label(a),()=>choose(a),active===a);line.title=a.file+' · '+a.line;$('reading').append(line)
  }
 }
 function quests(){
  view('<div class="routes"><small>УСЛОВИЯ И ПОСЛЕДСТВИЯ</small><h1>Задания</h1><nav id="routeLevels"></nav><p>Строка показывает условие появления, задачу и проверку завершения. Щёлкните по задаче для правки.</p><section id="chain"></section></div>','routes')
  const all=[...records.quests||[]].sort((a,b)=>a.line-b.line||a.fields['Текст'].range[0]-b.fields['Текст'].range[0])
  if(!all.length)return texts()
  for(const [v,t]of [[0,'Уровень 1'],[1,'Уровень 2'],[2,'Прочие']]){
   const rows=all.filter(a=>(a.rule?.area??2)===v)
   if(rows.length)$('routeLevels').append(b(t+' · '+rows.length,()=>{graphLevel=v;quests()},graphLevel===v))
  }
  if(!all.some(a=>(a.rule?.area??2)===graphLevel))graphLevel=all[0].rule?.area??2
  for(const a of all.filter(a=>(a.rule?.area??2)===graphLevel)){
   const wrap=document.createElement('div'),r=a.rule,v=values(a)
   const cond=s=>s==='1'?'Всегда':s?.replaceAll('flags.','')||'—'
   wrap.innerHTML=`<span>${h(cond(v['Флаг появления']||r?.when))}</span><div></div><span>${h(cond(v['Флаг завершения']||r?.done))}</span>`
   wrap.children[1].append(b(label(a),()=>choose(a),active===a))
   if(r?.branch)wrap.firstElementChild.append(document.createElement('br'),r.branch)
   if(v['Опыт']!=null)wrap.lastElementChild.append(document.createElement('br'),'Опыт +'+v['Опыт'])
   if(Number.isFinite(v.X)&&Number.isFinite(v.Z)&&world())wrap.children[1].append(b('На карте · '+v.X+', '+v.Z,()=>{
    $('tool').value='MapEditor';level=r.area;sticky=null;reset();switchTool()
    unit=28;ox=$('atlas').clientWidth/2-(v.X+.5)*unit;oz=$('atlas').clientHeight/2-(v.Z+.5)*unit
    focus={x:v.X+.5,y:v.Z+.5,area:level};plan()
   }))
   $('chain').append(wrap)
  }
 }
 function migration(){
  view(`<div><small>SANCRGODOT　/　${h(doc.project.name)}</small><h1>Перенос в Godot</h1><p>Исходные файлы и зависимости доступны слева.</p><section class="card" id="target"></section></div>`,'godot')
  if(!world()){$('target').textContent='Для этой структуры пока доступен только анализ зависимостей.';return}
  $('target').innerHTML=`<h3>Два уровня · 3D</h3><p>Создаётся отдельный проект Godot 4 с полом, стенами, коллизиями, стартами отряда и данными заданий. Игровая логика и модели Three.js не конвертируются. Существующие файлы Godot не перезаписываются.</p>`
  $('target').append(b('Создать проект Godot',async()=>{
   if(dirty())return review()
   const r=await api('webGodot')
   dialog('Создана отдельная копия','<p>Откройте в Godot 4</p><pre>'+h(r.path)+'</pre><p>WASD — движение, Tab — другой уровень.</p>')
  },true))
 }
 function redraw(){
  if(mode==='plan')plan()
  if(mode==='routes')quests()
  if(mode==='reading')texts()
  if(mode==='studio')ArtLink.reload()
 }
 return {display,redraw,hit3D,reset,locate,world,title,texts,plan}
})()

