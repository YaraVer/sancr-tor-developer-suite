'use strict'
const SpeechDesk=(()=>{
 const {make,button,menu,top,group,advanced}=Workbench
 const keys=[['Колесо','Масштаб под курсором'],['Мышь','Перетащить поле или узел'],['Ctrl + F','Поиск'],['Стрелки','Перейти между узлами'],['Enter / F2','Открыть узел'],['Ctrl + S','Сравнение и проверка'],['Ctrl + Z / Y','Отменить / вернуть'],['Delete','Удалить ветку с проверкой'],['Alt + ↑ / ↓','Порядок заданий в эпизоде']]
 const help='<p>Выберите эпизод сверху или найдите разговор слева. Нажмите на реплику, измените текст и нажмите «Применить». Точка у имени означает правку в черновике.</p><p>Для записи выберите «Сохранить» → «Сравнить и сохранить». Проверьте разницу и подтвердите создание копии. Переходы между сценами открываются по пунктирным карточкам.</p>'
 const picker=(episodes,at,choose)=>{
  let s=make('select'),l=make('label','','Эпизод')
  for(let e of episodes)s.add(new Option(e.title,e.id,false,e.id===at))
  s.onchange=()=>{let v=s.value;s.value=at;choose(v)}
  l.append(s);return l
 }
 function episodeBar(box,eps,ep,go){
  let row=box.querySelector('.eaTop'),[back,add,undo,redo,save,fold]=row.querySelectorAll('button')
  if(!fold)return
  back.textContent='Граф';fold.textContent='Свойства';undo.textContent='Отменить';redo.textContent='Вернуть'
  let bar=top({pick:[picker(eps,ep,k=>go('e:'+k))],add:menu('+ Добавить',[add]),save:[save],keys,help,tail:[back,undo,redo,fold,row.querySelector('#draft')]})
  row.replaceWith(bar)
 }
 let edits=[],past=[],future=[],onSearch
 function reset(){edits=[];past=[];future=[];onSearch=null}
 const job=()=>[{type:'episodes',changes:clone(edits),order:{},prefix:{}}]
 function history(redo){
  let from=redo?future:past
  if(!from.length)return
  ;(redo?past:future).push(edits);edits=from.pop()
 }
 const key=p=>JSON.stringify(p)
 const name=(s,info)=>s==='narrator'?'Рассказчик':state.data.characters[s]?.name||info.episodes.aliases[s]||s||'Рассказчик'
 function caption(i,info){
  if(i.kind==='Диалог')return (i.v.speaker?name(i.v.speaker,info)+' · ':'')+(i.v.lines?.[0]?.text.slice(0,39)||'Варианты ответа')
  return i.name
 }
 function toolbar({box,items,current,act,phase,mode,info}){
  let rail=box.querySelector('.qrail>div'),handle=k=>()=>act(k).catch(fail),cmd=(t,k,c)=>button(t,handle(k),c)
  const ep=items.filter(v=>v.kind==='Эпизод')
  const s=picker([{id:'E0',title:'Пролог'},...ep.map(i=>i.v)],current.ep||'E0',id=>handle('sel:'+(id==='E0'?'Диалог/'+(state.data.scenario.awake?'awake':Object.keys(state.data.scenario)[0]):'Эпизод/'+id))())
  let header=box.querySelector('.qbar')
  const status=make('span','wbState')
  const add=menu('+ Добавить',[cmd('Квест','newquest'),cmd('Сцена / ветка','newgroup'),...(current.kind==='Диалог'?[cmd('Ответ / переход','dialog')]:[])])
  const bar=top({pick:[s],add,save:[cmd('Сравнить и сохранить','wbSave'),cmd('Проверить','validate')],keys,help,extra:[cmd('Импорт DOCX','import'),cmd('В SancrText','launch')],tail:[cmd('Эпизоды','episodes'),cmd('Список','left'),status]})
  header.replaceWith(bar)
  box.querySelector('.stage').remove()
  let input=box.querySelector('#qfind'),tree=box.querySelector('#qtree')
  input.placeholder='Найти текст или флаг'
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();onSearch?.(input.value)}})
  rail.replaceChildren()
  group(rail,'Вид',['Граф','Дерево','Таблица','Игрок'].map(t=>cmd(t,'mode:'+t,mode===t?'sel':'')))
  group(rail,'Масштаб',[]).id='wbZoom'
  group(rail,'Правка',[cmd('Отменить','undo'),cmd('Вернуть','redo')])
  group(rail,'Проверка',[cmd('Флаги','flags'),cmd('Проверить','validate'),cmd('Свойства','right'),cmd('Диагностика','bottom')])
  group(rail,'Поиск',[input,...(mode==='Граф'?[button('Следующая реплика',()=>onSearch?.(input.value))]:[])])
  rail.append(tree)
 }
 function graph(ctx){
  let {i,answers,rows,info,layout,box,saveLayout,act,update,allow,expr,groups,eps}=ctx
  const main=box.querySelector('.qmain'),right=box.querySelector('.qright>div')
  const isEp=i.kind==='Эпизод',isGroup=i.kind==='Ветка',isQuest=i.kind==='Квест'
  const origin=isEp?['episodes','episodes',eps.indexOf(i.v)]:isGroup?['episodes','branching','groups',groups.indexOf(i.v)]:i.kind==='Диалог'?['scenario',i.id]:['quests',i.id]
  const opts=isEp?[...origin,'choice']:origin
  const read=p=>edits.find(e=>key(e.p)===key(p))?.v??p.reduce((x,k)=>x?.[k],state.data)
  const base=p=>p.reduce((x,k)=>x?.[k],state.data)
  const slots=[],nodes=[],links=[],targets=new Map()
  const positions=(layout.positions??={})['lines/'+i.key]??={}
  main.innerHTML='<div id="qcanvas"><div id="qworld"><svg></svg></div></div>'
  let world=$('qworld'),canvas=$('qcanvas'),svg=world.querySelector('svg')

  let panel=make('section','speechPanel')
  if(i.kind==='Диалог'||isEp){
   const old=[...right.children],extra=make('div')
   for(const e of old)if(e.tagName==='PRE'||e.tagName==='DETAILS'||e.tagName==='SMALL')extra.append(e)
   right.replaceChildren(make('h3','',isEp?i.v.title:'Диалог'),panel)
   const source=isEp?i.v.choice.id:i.id
   if(!i.v.draft)right.append(button('Все реплики',()=>{if(allow())return Episodes46.open('d:'+source)}))
   for(const e of old)if(e.tagName==='BUTTON')right.append(e)
   extra.prepend(make('small','',i.id))
   right.append(advanced(extra))
  }else{
   right.prepend(panel)
   if(isQuest){
    const refs=Episodes46.questScenes(i.id,state.data)
    if(refs.length){
     const linked=make('div','wbGroup')
     linked.append(make('b','','Диалоги задания'))
     for(const v of refs)linked.append(button(v.label,()=>act('sel:'+v.to)))
     right.prepend(linked)
    }
   }
  }
  let x=0,y=0,z=1,selected,hit=-1,query='',moved=false
  const element=(label,val)=>{let r=make('div','wbPair');r.append(make('small','',label),make('span','',val));return r}
  function details(a){
   panel.replaceChildren(element(isQuest?'Шаги':'Реплики',slots.length))
   for(let field of right.querySelectorAll('#baseForm,#questForm,#dlg,.answerForm,#routes,#rules')){
    field.inert=!!edits.length
   }
   if(a){
    panel.append(element('Выбрано',a.who),element('Текст',a.text))
    for(const l of links.filter(l=>l.b===a&&l.label))panel.append(element('Условие',l.label))
    panel.append(button('Свойства',()=>edit(a)))
    if(a.choice!=null&&!a.locked&&!i.v.draft&&!isGroup)panel.append(button('Поля выбора',()=>act('fields:'+a.choice+':'+(isEp?i.v.choice.id:i.id))))
    panel.append(advanced(make('code','',a.p.join(' / '))))
   }else if(slots.length)panel.append(element('В начале',slots[0].who),make('p','',isQuest?'Щёлкните по шагу, чтобы изменить текст.':'Щёлкните по реплике, чтобы изменить текст.'))
  }
  function show(a){
   let changed=edits.some(v=>key(v.p)===key(a.p)||a.s&&key(v.p)===key(a.s))
   a.who=a.s?name(read(a.s),info):a.role
   a.text=read(a.p)
   a.el.classList.toggle('changed',changed)
   a.el.replaceChildren(make('small','',a.num+' · '+a.who),make('span','',a.text||'Без текста'))
   a.el.title=a.who+'\n'+a.text+links.filter(l=>l.b===a&&l.label).map(l=>'\n'+l.label).join('')
  }
  function reflect(){
   slots.forEach(show);details(selected);update(edits.length)
   box.querySelector('.wbState').textContent=edits.length?'● Черновик':''
  }
  function edit(a){
   if(externalDirty&&!edits.length)return say('Сначала завершите изменения в форме справа.',true)
   selected=a;details(a)
   const actors={narrator:'Рассказчик',...Object.fromEntries(Object.keys(state.data.characters).map(k=>[k,name(k,info)])),...(isEp?info.episodes.aliases:{})}
   let lock=a.locked,who=a.s?'<select id="who50">'+Object.entries(actors).map(([k,t])=>'<option value="'+h(k)+'" '+(k===read(a.s)?'selected':'')+'>'+h(t)+'</option>').join('')+'</select>':h(a.who)
   popup((isQuest?'Свойства шага · ':'Свойства реплики · ')+a.num,'<fieldset class="wbFields"><legend>'+h(a.role)+'</legend>'+(isQuest?'':'<label>Говорящий '+who+'</label>')+'<label>'+(isQuest?'Текст шага':'Реплика')+'<textarea id="speech50" rows="6" '+(lock?'readonly':'')+'>'+h(a.text)+'</textarea></label>'+(lock?'<p tabindex="0" data-help="locked">ST-LOCKED</p>':'')+'<p class="bad" id="speechError"></p></fieldset><details><summary>Дополнительно</summary><code>'+h(a.p.join(' / '))+'</code></details>',lock?[]:[['Применить',()=>{
    const v=$('speech50').value
    if(!v.trim()){$('speechError').textContent='Введите текст реплики.';return}
    const fields=[[a.p,v===a.text.replace(/\r\n?/g,'\n')?a.text:v]]
    if(a.s)fields.push([a.s,$('who50').value])
    if(fields.some(([p,t])=>read(p)!==t)){
     past.push(edits);future=[]
     edits=edits.filter(e=>!fields.some(([p])=>key(e.p)===key(p)))
     for(let [p,t] of fields)if(base(p)!==t)edits.push({p,v:t,a:'set'})
     reflect()
    }
    $('modal').close();a.el.focus({preventScroll:true})
   }]])
   if(a.s&&!Object.hasOwn(actors,read(a.s)))$('who50').add(new Option(a.who,read(a.s),true,true))
   $('speech50').focus()
  }
  function connect(a,b,label='',dashed=false){
   if(a&&b){links.push({a,b,label,dashed});if(label)b.el.title+='\n'+label}
  }
  function node(id,col,row,cls,click){
   const el=make('button','qnode '+cls);el.type='button';world.append(el)
   let a={id,el,x:positions[id]?.x??col*294,y:positions[id]?.y??row*149}
   nodes.push(a)
   el.onpointerdown=e=>{
    e.stopPropagation();moved=false
    let l=a.x,t=a.y
    function move(f){
     let dx=f.clientX-e.clientX,dy=f.clientY-e.clientY
     if(!moved&&Math.hypot(dx,dy)<5)return
     moved=true;a.x=l+dx/z;a.y=t+dy/z;positions[id]={x:a.x,y:a.y};paint()
    }
    const stop=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointercancel',stop);window.removeEventListener('pointerup',stop);if(moved)saveLayout()}
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop)
   }
   el.onclick=e=>{if(!moved||!e.detail)click(a);moved=false}
   el.onkeydown=e=>{if(e.key==='F2'){e.preventDefault();e.stopPropagation();click(a)}}
   el.onfocus=()=>{if(el.matches(':focus-visible')&&el.isConnected)reveal(a,false)}
   return a
  }
  function line(p,s,role,col,row,cls='',choice=null,locked=false){
   const a=node(p.join('/'),col,row,cls,edit)
   Object.assign(a,{p,s,role,num:slots.length+1,choice,locked})
   if(locked)a.el.dataset.help='locked'
   a.el.dataset.line=p.join('/');slots.push(a);show(a);return a
  }
  function target(id,label,link,col,row){
   if(targets.has(id))return targets.get(id)
   const a=node('go/'+id,col,row,'target',()=>link?act('sel:'+link).catch(fail):popup('Переход','<p>'+h(label)+'</p><details><summary>Дополнительно</summary>'+h(id)+'</details>'))
   if(id==='!ancestor_memory')a.el.dataset.help='locked'
   a.el.append(make('small','','Переход →'),make('span','',label));a.el.title=label+' · '+id;targets.set(id,a);return a
  }
  let prev=null
  // Alternate adjacent columns so the last line of one runs directly into the next.
  let count=rows.length+(isEp&&i.v.choice.prompt||isGroup&&i.v.title?1:0),height=Math.min(5,Math.max(3,Math.ceil(Math.sqrt(count*1.6))))
  function sequence(p,s,label){
   let n=slots.length,c=Math.floor(n/height),r=n%height
   let a=line(p,s,label,c,c%2?height-1-r:r)
   connect(prev,a);prev=a
  }
  rows.forEach((v,n)=>{let p=[...origin,isEp?'beats':'lines',n];sequence([...p,'text'],[...p,'speaker'],'Реплика')})
  if(isEp&&i.v.choice.prompt)sequence([...opts,'prompt'],null,'Вопрос')
  if(isGroup&&i.v.title)sequence([...opts,'title'],null,'Вопрос')
  const start=Math.ceil(slots.length/height),total=answers.reduce((v,o)=>v+Math.max(1,(o.outcomeIf?.length||0)+1+(o.later?1:0)),0)
  let cursor=(prev?Math.round((slots.length-1)/2/Math.max(1,start)):0)-(total-1)/2
  const end=start+2+Math.max(0,...answers.map(a=>a.reply?.length||0))
  answers.forEach((o,j)=>{
   const p=[...opts,'options',j],r=cursor,locked=o.to==='!ancestor_memory'
   cursor+=1+(o.outcomeIf?.length||0)+(o.later?1:0)
   if(isQuest){
    let route=target(o.id,o.label,null,0,r);route.el.querySelector('small').textContent='Маршрут'
    const steps=i.v.branches[o.id].steps
    steps.forEach((s,l)=>{const a=line([...origin,'branches',o.id,'steps',l],null,'Шаг задания',l+1,r);connect(route,a);route=a})
    return
   }
   let a=line([...p,'label'],null,'Игрок',start,r,'answer',j,locked)
   let cond=[o.optional?'Тема':'',o.condition,o.when?.length?expr(o.when):'',locked?'ST-LOCKED':''].filter(Boolean).join(' · ')
   if(!prev&&cond)connect(target('from','Выбор',null,-1,0),a,cond)
   else connect(prev,a,cond)
   let tail=a,col=start+1
   const dest=o.next||o.target||o.to||(isEp&&!i.v.encounter?eps[eps.indexOf(i.v)+1]?.id:null)
   const link=o.next?'Ветка/'+o.next:o.target?'Эпизод/'+o.target:o.to&&state.data.scenario[o.to]?'Диалог/'+o.to:dest&&isEp?'Эпизод/'+dest:null
   const title=o.next?groups.find(g=>g.id===dest)?.title:o.to?o.to==='!close'?'Вернуться в игру':o.to.startsWith('!')?(locked?'ST-LOCKED':'Игровое действие'):state.data.scenario[dest]?.lines?.[0]?.text:eps.find(e=>e.id===dest)?.title
   const result=dest?target(dest,title||'Продолжить',link,o.outcome||o.reply?.length||isEp||isGroup?end:start+1,r):null
   if(o.outcome){let n=line([...p,'outcome'],null,'Исход',col++,r,'later',j);connect(tail,n,o.outcomeIf?.length?'Иначе':'');tail=n}
   for(let [n,v] of (o.reply||[]).entries()){
    const root=[...p,'reply',n],b=line([...root,'text'],[...root,'speaker'],'Ответ',col++,r,'',j)
    connect(tail,b);tail=b
   }
   if(result)connect(tail,result,o.target&&!o.next&&o.jumpIf?.length?expr(o.jumpIf):'')
   if(o.next&&o.target){
    const jump=target(o.target,eps.find(e=>e.id===o.target)?.title||'Перейти','Эпизод/'+o.target,end+1,r+.5)
    connect(tail,jump,o.jumpIf?.length?expr(o.jumpIf):'После выбора',true)
   }
   for(let [n,v] of (o.outcomeIf||[]).entries()){
    const b=line([...p,'outcomeIf',n,'outcome'],null,'Условный исход',start+1,r+n+1,'later',j)
    connect(a,b,v.hasFlag,true);connect(b,result)
   }
   if(o.later?.text)connect(a,line([...p,'later','text'],null,'Позже',start+1,cursor-1,'later',j),o.later.when?.length?expr(o.later.when):'Позже',true)
  })
  if(isEp)groups.filter(g=>g.episode===i.id).forEach((g,n)=>connect(target(g.id,g.title,'Ветка/'+g.id,-1,n),slots[0],g.when?.length?expr(g.when):'До выбора',true))
  for(let dest of targets.values()){
   const from=links.filter(l=>l.b===dest).map(l=>l.a.y)
   if(from.length>1&&!positions[dest.id]&&targets.size===1)dest.y=(Math.min(...from)+Math.max(...from))/2+20
  }
  function paint(){
   for(let a of nodes){a.el.style.left=a.x+'px';a.el.style.top=a.y+'px'}
   svg.innerHTML='<defs><marker id="arrow50" orient="auto" markerWidth="7" markerHeight="7" refX="6" refY="3.5"><path d="M0 0 L7 3.5 L0 7Z" fill="#a5c9ab"/></marker></defs>'+links.map(({a,b,label,dashed})=>{
    const dx=b.x-a.x,dy=b.y-a.y,vert=Math.abs(dx)<104,sign=Math.sign(vert?dy:dx)||1
    let x1=a.x+110+(vert?0:sign*110),x2=b.x+110-(vert?0:sign*113)
    let y1=a.y+a.el.offsetHeight*(vert?(sign>0?1:0):.5),y2=b.y+b.el.offsetHeight*(vert?(sign>0?0:1):.5)-(vert?3*sign:0)
    const mx=(x1+x2)/2,my=(y1+y2)/2
    const path=vert?[x1,my,x2,my]:[mx,y1,mx,y2]
    return '<g><title>'+h(label)+'</title><path d="M'+x1+' '+y1+' C '+path.join(' ')+' '+x2+' '+y2+'" fill="none" stroke="'+(dashed?'#d9b866':'#88af94')+'" stroke-width="2" marker-end="url(#arrow50)" '+(dashed?'stroke-dasharray="6 4"':'')+'/>'+(label?'<text x="'+mx+'" y="'+(my-8)+'" text-anchor="middle">'+h(label)+'</text>':'')+'</g>'
   }).join('')
  }
  function move(){
   world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';$('pct').textContent=Math.round(z*100)+'%'
  }
  function fit(){
   delete canvas.dataset.user;if(!nodes.length)return
   const l=Math.min(...nodes.map(n=>n.x)),t=Math.min(...nodes.map(n=>n.y)),w=Math.max(...nodes.map(n=>n.x+220))-l,r=Math.max(...nodes.map(n=>n.y+n.el.offsetHeight))-t
   z=Math.min(1.15,(canvas.clientWidth-38)/w,(canvas.clientHeight-42)/r);z=Math.max(.001,z)
   x=(canvas.clientWidth-w*z)/2-l*z;y=(canvas.clientHeight-r*z)/2-t*z;move()
  }
  function zoom(v,l=canvas.clientWidth/2,t=canvas.clientHeight/2){
   canvas.dataset.user='1';let old=z;z=Math.max(.001,Math.min(v,4));x=l-(l-x)*z/old;y=t-(t-y)*z/old;move()
  }
  function reveal(a,large){
   let c=canvas.getBoundingClientRect(),r=a.el.getBoundingClientRect()
   if(!large&&r.left>c.left&&r.right<c.right&&r.top>c.top&&r.bottom<c.bottom)return
   if(large)z=Math.max(1,z)
   x=c.width/2-(a.x+110)*z;y=c.height/2-(a.y+54)*z;move()
  }
  onSearch=q=>{
   let term=q.trim().toLocaleLowerCase()
   let rows=slots.filter(a=>(a.text+' '+a.who).toLocaleLowerCase().includes(term))
   if(!rows.length){say('В открытой сцене совпадений нет. Выберите другую запись из списка слева.');return}
   hit=query===term?(hit+1)%rows.length:0;query=term
   for(let a of slots)a.el.classList.toggle('found',rows[hit]===a)
   selected=rows[hit];reveal(selected,true);details(selected);say('Совпадение '+(hit+1)+' из '+rows.length)
  }
  canvas.onwheel=e=>{e.preventDefault();let r=canvas.getBoundingClientRect();zoom(z*(e.deltaY>0?.88:1/.88),e.clientX-r.left,e.clientY-r.top)}
  canvas.onpointerdown=e=>{
   e.preventDefault();let l=x,t=y;canvas.setPointerCapture(e.pointerId)
   canvas.onpointermove=f=>{x=l+f.clientX-e.clientX;y=t+f.clientY-e.clientY;move()}
   canvas.onpointercancel=canvas.onpointerup=()=>canvas.onpointermove=null
  }
  const bar=$('wbZoom')
  const old=box._sizeWatch
  if(old)old.disconnect()
  let width=canvas.clientWidth,height0=canvas.clientHeight
  box._sizeWatch=new ResizeObserver(()=>{
   if(!canvas.isConnected)return
   if(width!==canvas.clientWidth||height0!==canvas.clientHeight){
    width=canvas.clientWidth;height0=canvas.clientHeight
    if(!canvas.dataset.user)fit()
   }
  })
  box._sizeWatch.observe(canvas)
  bar.hidden=false
  bar.replaceChildren(make('b','','Масштаб'),button('−',()=>zoom(z/1.2)),button('100%',()=>zoom(1)),button('+',()=>zoom(z*1.2)),button('Вписать',fit),button('Разложить',()=>{delete layout.positions['lines/'+i.key];saveLayout();graph(ctx)}))
  let pct=make('small');pct.id='pct';bar.append(pct)
  paint();reflect();fit()
 }
 return {graph,caption,toolbar,episodeBar,reset,history,job,get count(){return edits.length},get historyActive(){return past.length||future.length}}
})()
