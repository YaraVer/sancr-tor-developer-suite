'use strict'
start=()=>QuestDesk.open()
const Episodes46=(()=>{
 let box,d,info,ep,key,tabs,ops,redoOps,order,pre,dirtyTabs,view,query,filter,global,bindings,events,issues,checked,busy,tabScroll
 const $e=id=>box.querySelector('#'+id),E=()=>d.episodes.episodes,G=()=>d.episodes.branching?.groups||[],Q=()=>Object.values(d.quests),I=()=>d.items.items
 const eps=()=>[{id:'E0',order:0,title:'Пролог'},...E()],entry=k=>eps().find(e=>e.id===k),V=p=>p.reduce((x,k)=>x?.[k],d),gu=()=>crypto.randomUUID().slice(0,8)
 const cats={main:'Главные квесты',side:'Дополнительные квесты'},labels={q:'Квесты',c:'Персонажи',d:'Диалоги',i:'Предметы',f:'Флаги и переменные',m:'Локации',x:'Игровые события',s:'Секции',e:'Эпизоды',a:'Способности'}
 const actor=id=>d.characters[id]?.name||info.episodes.aliases[id]||(id==='narrator'?'Рассказчик':id)
 const role=(alias=false)=>({narrator:'Рассказчик',...Object.fromEntries(Object.keys(d.characters).map(i=>[i,actor(i)])),...(alias?info.episodes.aliases:{})})
 const cut=(s,n=70)=>s?.length>n?s.slice(0,n)+'…':s||'',tag=s=>'<small>'+h(s)+'</small>',hd=s=>'<h3>'+h(s)+'</h3>',panel=s=>'<div class="eaCard">'+s+'</div>',row=s=>'<div class="eaRow">'+s+'</div>'
 const b=(name,action,cl='',attrs='')=>'<button type="button" class="'+cl+'" '+(typeof action==='string'?'data-nav="'+h(action)+'"':'data-fn="'+(events.push(action)-1)+'"')+' '+attrs+'>'+h(name)+'</button>'
 const opts=(obj,val)=>Object.entries(obj).map(([v,n])=>'<option value="'+h(v)+'" '+(v===val?'selected':'')+'>'+h(n)+'</option>').join('')
 const sub=(l,body,on=false)=>'<details '+(on?'open':'')+'><summary>'+h(l)+'</summary>'+body+'</details>'
 const uniq=a=>[...new Set(a.filter(Boolean))]
 const bk=()=>d.book,meta=()=>bk().episodes[ep],base=()=>['book','episodes',ep],locs=()=>Object.keys(bk().locations).filter(i=>bk().owners[i]===ep),titleOf=i=>bk().locations[i]?.title||i
 const pickList=(items,desc)=>Object.fromEntries(items.map(k=>[k,desc(k)+' · '+k]))
 function create47(a,parent){
  let isEp=a==='episode',n=Math.max(...eps().map(x=>x.order))+1,k=isEp?'E'+n:a==='section'?ep+'_s'+(meta().sections.length+1):'loc_'+gu()
  popup(isEp?'Новый эпизод':a==='section'?'Новая секция':'Дочерняя локация',
   '<label>Название<input id="name47"></label><label>ID<input id="id47" value="'+h(k)+'" '+(isEp?'readonly':'')+'></label>'+tag(isEp?'Черновик вне опубликованной кампании. Сохранения E0–E10 не изменятся.':'Ссылки проверяются перед записью.'),
   [['Создать',()=>{let title=$('name47').value.trim(),id=$('id47').value.trim()
    if(!title||!/^[a-zA-Z_][a-zA-Z_0-9-]{0,80}$/.test(id)||['constructor','prototype','__proto__'].includes(id)||bk().locations[id]||meta().sections.some(s=>s.id===id)){say('Проверьте название и уникальность ID');return}
    $('modal').close()
    let p=isEp?['book','episodes',id]:a==='section'?[...base(),'sections',id]:['book','locations',id]
    change({a,p,v:{title,parent,at:ep}},false);go(isEp?'e:'+id:a==='section'?'s:'+id+':'+ep:'m:'+id+':'+ep)
   }]])
  $('name47').focus()
 }
 function local47(a,k,v){
  let B=bk(),root=k+'_root',s=a==='section'
  if(a==='episode'){
   let item={id:k,order:+k.slice(1),title:v.title,location:'',mood:'',beats:[],choice:{id:'draft_'+k,prompt:'',options:[]},draft:true}
   E().push(item)
   B.episodes[k]={id:k,title:v.title,subtitle:'',summary:'',rootLocationId:root,entrySceneId:'',draft:true,sections:[],characterIds:[],itemIds:[]}
   B.owners[root]=k
  }else if(s){
   let e=B.episodes[v.at];e.sections.push({id:k,title:v.title,locationId:e.rootLocationId,entrySceneId:'',description:'',objective:'',when:[],completion:[],questIds:[],itemIds:[],characterIds:[],eventIds:[],nextSectionIds:[]});return
  }else{root=k;B.owners[k]=B.owners[v.parent]}
  B.locations[root]={id:root,type:'container',title:v.title,parentId:v.parent||null,description:'',when:[],unlock:[],questIds:[],eventIds:[],sceneIds:[]}
 }
 function refs47(p,fields){
  let cat={characterIds:['Персонажи',pickList(Object.keys(d.characters),actor)],itemIds:['Предметы',Object.fromEntries(I().map(x=>[x.id,x.name+' · '+x.id]))],questIds:['Квесты',Object.fromEntries(questList(ep).map(q=>[q.id,q.title+' · '+provisional(q)]))],eventIds:['События',pickList(Object.keys(bk().interactions).filter(k=>bk().owners[bk().interactions[k].mapId]===ep),i=>bk().interactions[i].interaction.label)],locationIds:['Локации',pickList(locs(),titleOf)],sceneIds:['Диалоги',pickList(ds().map(t=>t.id),k=>dlg(k).title)],nextSectionIds:['Следующие секции',Object.fromEntries(meta().sections.map(s=>[s.id,s.title]))]}
  return fields.split(' ').map(k=>{
   let path=[...p,k],values=V(path)||[],[label,options]=cat[k]
   let targets={characterIds:'c',itemIds:'i',questIds:'q',locationIds:'m',sceneIds:'d',eventIds:'x',nextSectionIds:'s'}
   return row(field(label,path,{'':'＋ Связать…',...Object.fromEntries(Object.entries(options).filter(([id])=>!values.includes(id)))},id=>id&&set(path,[...values,id]),'')+values.map(id=>row(b(cut(options[id]||id,38),targets[k]+':'+id+(['q','d'].includes(targets[k])?'':':'+ep))+b('×',()=>set(path,values.filter(t=>t!==id))))).join(''))
  }).join('')
 }
 function locTree(parent,trail=[]){
  return locs().filter(i=>bk().locations[i].parentId===parent&&!trail.includes(i)).map(i=>{
   let child=locTree(i,[...trail,i]),btn=b((d.maps[i]?'▧  ':'▸  ')+titleOf(i),'m:'+i+':'+ep,key==='m:'+i+':'+ep?'sel':'')
   return btn+(child?'<div class="eaBranch">'+child+'</div>':'')
  }).join('')
 }
 function sections47(){return meta().sections.map((s,i)=>b((i+1)+' · '+s.title,'s:'+s.id+':'+ep)).join('')+b('＋ Секция',()=>create47('section'))}
 function events47(){
  let B=bk()
  return [...Object.values(B.interactions),...Object.values(B.transitions)].filter(x=>B.owners[x.mapId||x.sourceMapId]===ep).map(x=>b((x.interaction?'◇ ':'→ ')+(x.interaction?.label||x.label||x.trigger)+' · '+(x.mapId||x.sourceMapId),'x:'+x.id+':'+ep)).join('')+d.checks.checks.filter(t=>t.episode===ep).map(t=>b('✓ '+t.label,'x:'+t.id+':'+ep)).join('')
 }
 function overview47(){
  let e=meta(),p=base()
  return row(b('Секции','l:'+ep+':s')+b('Сцены и сюжет','l:'+ep+':d')+b('Карты и локации','l:'+ep+':m')+b('События и проверки','l:'+ep+':x')+b('Проверить связи',()=>preview(true)))+
   sub('Метаданные',tag(ep+' / '+ep+'.json · '+(e.draft?'Черновик':'Кампания'))+row(field('Подзаголовок',[...p,'subtitle'])+field('Входная сцена',[...p,'entrySceneId'],e.draft?{'':'По первой сцене',...choices(ds().map(t=>t.id))}:{[e.entrySceneId]:e.entrySceneId}))+field('Описание эпизода',[...p,'summary'],'area')+b('Корневая локация · '+titleOf(e.rootLocationId),'m:'+e.rootLocationId+':'+ep),true)+
   (ep==='E0'?sub('Вступление · 5 абзацев',d.intro.opening.map((s,i)=>field('Абзац '+(i+1),['intro','opening',i],'area')).join('')):'')+sub('Участники и ресурсы',refs47(p,'characterIds itemIds'))+row(sections47())
 }
 function section47(k){
  let a=meta().sections,i=a.findIndex(s=>s.id===k),p=[...base(),'sections',i]
  return tag(k)+field('Название секции',[...p,'title'])+field('Описание',[...p,'description'],'area')+field('Цель',[...p,'objective'],'area')+row(field('Локация',[...p,'locationId'],pickList(locs(),titleOf))+field('Начальная сцена',[...p,'entrySceneId'],{'':'По событию',...choices(ds().map(t=>t.id))}))+cond('Доступность',[...p,'when'])+cond('Завершение',[...p,'completion'])+hd('Связи секции')+refs47(p,'questIds characterIds itemIds eventIds nextSectionIds')
 }
 function event47(k){
  let B=bk(),a=B.transitions[k],x=B.interactions[k],p=['book','transitions',k]
  if(a)return tag(k)+row(b(titleOf(a.sourceMapId),'m:'+a.sourceMapId+':'+ep)+tag(a.trigger+' → '+(a.targetSpawnId||a.action)))+(a.targetMapId?field('Название перехода',[...p,'label'])+field('Назначение',[...p,'targetMapId'],pickList(Object.keys(d.maps),titleOf),async id=>{let m=await api('qmMap',{map:id});change([{p:[...p,'targetMapId'],v:id},...m.spawn.map((v,i)=>({p:[...p,'spawn',i],v}))])})+tag('Точка входа · '+a.spawn.join(', '))+tag('Условие · '+(a.require||'—')+'    Флаг · '+(a.setFlag||'—'))+tag(a.lock?str(a.lock):''):tag('Закрытая дверь · обработчик room_unavailable'))
  if(x)return tag(k)+field('Подпись взаимодействия',['book','interactions',k,'interaction','label'])+row(b(titleOf(x.mapId),'m:'+x.mapId+':'+ep)+tag(x.objectId+' → '+x.interaction.action))
  let i=d.checks.checks.findIndex(t=>t.id===k),check=d.checks.checks[i]
  return check?tag(k)+field('Название проверки',['checks','checks',i,'label'])+['onSuccess','onFailure'].map(side=>panel(hd(side==='onSuccess'?'Успех':'Неудача')+tag(check[side].flags.join(', '))+tag(Object.entries(check[side].effects).map(([v,n])=>v+' '+n).join(' · ')))).join(''):tag('Проверка отсутствует')
 }
 async function attachMap(k){
  let candidates=await api('qmAttachable'),available=Object.fromEntries(Object.entries(candidates).filter(([id])=>id!==k&&bk().locations[id]?.parentId!==k))
  if(!Object.keys(available).length)return popup('Подключить карту',tag('Нет свободных карт. Создайте и сохраните локацию в MapEditor, затем обновите проект.'))
  popup('Переместить карту в «'+titleOf(k)+'»','<select id="transfer47">'+opts(available,'')+'</select>'+tag('Карта сменит родительскую папку. ID и геометрия сохранятся. Зависимости будут проверены перед записью.'),[['Переместить',()=>{let id=$('transfer47').value;$('modal').close();change({p:['book','locations',id,'parentId'],v:k});go('m:'+id+':'+ep)}]])
 }
 function location47(k){
  let B=bk(),loc=B.locations[k],p=['book','locations',k],mp=d.maps[k],all=Object.values(B.transitions),target=id=>'m:'+id+':'+B.owners[id]
  function allowed(i){let seen=new Set([k]);while(i){if(seen.has(i))return false;seen.add(i);i=B.locations[i].parentId}return true}
  let graph=(from)=>all.filter(t=>(from?t.sourceMapId:t.targetMapId)===k).map(t=>b(t.trigger+' → '+(titleOf(t.targetMapId)||t.action),'x:'+t.id+':'+B.owners[t.sourceMapId])).join('')||tag('—')
  return row(tag(k+' · '+(mp?mp.w?mp.w+' × '+mp.h:'Игровая карта':'Контейнер'))+b('＋ Дочерняя локация',()=>create47('container',k))+b('Подключить карту',()=>attachMap(k)))+
   field('Название локации',[...p,'title'])+field('Описание локации',[...p,'description'],'area')+
   (loc.parentId?row(field('Родитель',[...p,'parentId'],pickList(locs().filter(allowed),titleOf))+b('Вверх',target(loc.parentId))):tag('Корень эпизода'))+
   (mp?row(b('Предпросмотр карты',()=>previewMap(k))+b('Открыть карту в MapEditor',()=>api('qmOpenMap',{map:k}),'go')):'')+
   sub('Дочерние локации',locTree(k)||tag('—'),true)+sub('Исходящие переходы',graph(true),true)+sub('Входящие переходы',graph(false),true)+sub('Доступность',cond('Доступна',[...p,'when'])+cond('Открывается',[...p,'unlock']))+hd('Связи')+
   row(meta().sections.filter(s=>s.locationId===k).map(s=>b(s.title,'s:'+s.id+':'+ep)+(s.entrySceneId?b(s.entrySceneId,'d:'+s.entrySceneId):'')).join(''))+row(Object.values(B.interactions).filter(t=>t.mapId===k).map(t=>b(t.interaction.label,'x:'+t.id+':'+ep)).join(''))+refs47(p,'sceneIds questIds eventIds')
 }
 async function previewMap(k){
  let m=await api('qmMap',{map:k}),objects=m.objects.filter(o=>o.id)
  popup(m.title+' · '+m.w+' × '+m.h,'<canvas id="atlas47" width="720" height="380" style="width:100%;background:#101a20"></canvas><label>Объект<select id="obj47">'+opts({'':'Вся карта',...Object.fromEntries(objects.map(o=>[o.id,(o.label||o.asset||'')+' · '+o.id]))},'')+'</select></label>'+tag('План сверху · стены, занятые клетки, объекты и старт героя'),[['Открыть карту в MapEditor',()=>api('qmOpenMap',{map:k,object:$('obj47').value})]])
  let canvas=$('atlas47'),ctx=canvas.getContext('2d'),size=Math.min(680/m.w,340/m.h),x=(720-m.w*size)/2,y=(380-m.h*size)/2
  function draw(){
   ctx.clearRect(0,0,720,380);ctx.strokeStyle='#405359';ctx.lineWidth=1
   for(let i=0;i<m.w;i++)for(let j=0;j<m.h;j++)ctx.strokeRect(x+i*size,y+j*size,size,size)
   for(let w of m.walls){let left=['l','left','west','x'].includes(w.side);ctx.fillStyle='#be9870';ctx.fillRect(x+(left?0:w.n)*size-2,y+(left?w.n:0)*size-2,left?4:size,left?size:4)}
   for(let o of m.objects)for(let [i,j] of o.cells||[]){ctx.fillStyle='#775e49';ctx.fillRect(x+i*size+1,y+j*size+1,size-2,size-2)}
   for(let o of [...objects,{x:m.spawn[0],y:m.spawn[1]}]){
    let selected=o.id===$('obj47').value
    ctx.fillStyle=selected?'#ffd27d':o.id?'#92dad0':'#ee9681'
    ctx.beginPath();ctx.arc(x+(o.x+.5)*size,y+(o.y+.5)*size,selected?8:5,0,Math.PI*2);ctx.fill()
   }
  }
  $('obj47').onchange=draw;draw()
  canvas.onclick=e=>{let r=canvas.getBoundingClientRect(),px=((e.clientX-r.left)*720/r.width-x)/size-.5,py=((e.clientY-r.top)*380/r.height-y)/size-.5
   let near=objects.find(o=>Math.hypot(o.x-px,o.y-py)*size<=10);$('obj47').value=near?.id||'';draw()}
 }

 function dialogs(){
  const arr=[]
  function add(id,episode,x,path,lines,lp,type){
   const actors=uniq([x.speaker,...lines.map(l=>l.speaker),...x.options.flatMap(o=>(o.reply||[]).map(l=>l.speaker))]).filter(k=>k!=='narrator')
   arr.push({id,episode,x,path,lines,lp,type,actors,title:x.title||x.prompt||cut(lines[0]?.text,45)||id})
  }
  for(const [id,s] of Object.entries(d.scenario))add(id,'E0',s,['scenario',id],s.lines,['scenario',id,'lines'],'s')
  E().forEach((e,i)=>!e.draft&&add(e.choice.id,e.id,e.choice,['episodes','episodes',i,'choice'],e.beats,['episodes','episodes',i,'beats'],'e'))
  G().forEach((g,i)=>add(g.id,g.episode,g,['episodes','branching','groups',i],g.lines,['episodes','branching','groups',i,'lines'],'g'))
  return arr
 }
 const dlg=k=>dialogs().find(x=>x.id===k),ds=(at=ep)=>dialogs().filter(x=>x.episode===at)
 function actors(at=ep){
  let map=bk()?Object.keys(d.maps).filter(k=>bk().owners[k]===at):Object.keys(d.maps).filter(k=>at==='E0'?!entry(k):k===at)
  return uniq([...(bk()?.episodes[at]?.castIds||[]),...(bk()?.episodes[at]?.characterIds||[]),...(bk()?.episodes[at]?.sections.flatMap(x=>x.characterIds)||[]),...ds(at).flatMap(x=>x.actors),...map.flatMap(k=>d.maps[k].objects.map(o=>d.characters[o.id]?o.id:null))])
 }
 const atQ=q=>q.journalRule?.episode||q.episodeIds?.[0]||(['old_men','beer_for_hird'].includes(q.id)?'E0':'*')
 function questList(at,cat){
  let arr=Q().filter(q=>(atQ(q)===at||atQ(q)==='*'||q.episodeIds?.includes(at))&&(!cat||(q.journalRule?.category||'side')===cat))
  return order[at]?arr.sort((a,b)=>order[at].indexOf(a.id)-order[at].indexOf(b.id)):arr.sort((a,b)=>a.order-b.order)
 }
 function links(at,id){
  const res=[];let e=entry(at)
  if(e?.items?.includes(id)||bk()?.episodes[at]?.itemIds?.includes(id)||bk()?.episodes[at]?.sections.some(s=>s.itemIds.includes(id)))res.push('Вручную')
  if(info.episodes.categories[id]==='#quest')res.push('#quest')
  for(let q of questList(at))if(q.journalRule?.steps.some(t=>t.event?.item===id))res.push(q.id)
  if(at==='E0')for(const [m,v] of Object.entries(d.interactions))if(Object.values(v).some(x=>x.id===id||x.item===id))res.push(m)
  return res
 }
 const items=at=>I().filter(t=>links(at,t.id).length)
 function getTitle(t){
  let [kind,k,c]=t.split(':')
  return ({e:entry(k)?.title,q:d.quests[k]?.title||'Новый квест',c:actor(k),d:dlg(k)?.title,i:I().find(i=>i.id===k)?.name,m:bk()?.locations[k]?.title||d.maps[k]?.title,s:bk()?.episodes[c]?.sections.find(x=>x.id===k)?.title,a:d.abilities?.[k]?.name,x:k,l:cats[c]||labels[c]})[kind]||k
 }
 function tab(t){return '<span class="'+(key===t?'current':'')+'">'+b((dirtyTabs.has(t)?'● ':'')+(t.startsWith('l:')?t.split(':')[1]+' · ':'')+cut(getTitle(t),25),t)+b('×',()=>close(t),'','aria-label="Закрыть '+h(getTitle(t))+'"')+'</span>'}
 function close(t){
  if(dirtyTabs.has(t)&&!confirm('Закрыть вкладку? Несохранённые изменения останутся в общем черновике до записи или отмены.'))return
  tabs=tabs.filter(k=>k!==t)
  go(key===t?tabs.at(-1)||'e:'+ep:key)
 }
 function go(t,reset=true){
  if(!t)return
  let [kind,k,cat,at]=t.split(':')
  if(key&&$e('edMain'))tabScroll[key]=$e('edMain').scrollTop
  if(kind==='e'||kind==='l')ep=k
  if(kind==='q'&&d.quests[k]&&atQ(d.quests[k])!=='*')ep=atQ(d.quests[k])
  if(kind==='d'&&dlg(k))ep=dlg(k).episode
  if((kind==='c'||kind==='i'||kind==='m'||kind==='x'||kind==='s'||kind==='a')&&cat)ep=cat
  key=t;if(!tabs.includes(t))tabs.push(t)
  if(reset){query='';filter='';global=false}
  paint();$e('edMain').scrollTop=tabScroll[t]||0
  $e('tabs').querySelector('.current')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function mut(cmd){
  const {p,v,a='set',to}=cmd,k=p.at(-1)
  if(['episode','container','section'].includes(a))return local47(a,k,v)
  if(a==='order'){order[p[0]]=clone(v);return}
  if(a==='prefix'){pre[p[0]]=v;order[p[0]]=listIDs(p[0]);return}
  if(a==='new'){
   if(p[0]==='quests')d.quests[k]={id:k,title:'',description:'',journalRule:{...v,start:[],finish:[],fail:[],steps:[]}}
   else if(v==='E0')d.scenario[k]={speaker:'celestina',lines:[{speaker:'celestina',text:''}],options:[]}
   else (d.episodes.branching??={version:1,groups:[]}).groups.push({id:k,episode:v,title:'',lines:[],options:[],mode:'single'})
   return
  }
  if(a==='delete'){
   if(p[0]==='quests')delete d.quests[k]
   else if(d.scenario[k])delete d.scenario[k]
   else G().splice(G().findIndex(g=>g.id===k),1)
   return
  }
  const obj=V(p.slice(0,-1))
  if(a==='set'){
   if(v===null)delete obj[k];else obj[k]=clone(v)
   if(p[0]==='book'&&k==='parentId')bk().owners[p[2]]=bk().owners[v]
  }else if(a==='add'){
   const base={lines:{speaker:'narrator',text:''},beats:{speaker:'narrator',text:''},reply:{speaker:'narrator',text:''},steps:{text:'',optional:false,when:[]},options:{id:v,label:'',optional:false,...(p[0]==='scenario'?{to:'!close'}:{flags:[],reply:[]})},flagsIf:{hasFlag:'',flags:[]},outcomeIf:{hasFlag:'',outcome:''},items:v}
   ;(obj[k]??=[]).push(base[k])
  }else if(a==='move')obj[k].splice(to,0,obj[k].splice(v,1)[0])
  else obj[k].splice(v,1)
 }
 function mark(){
  externalDirty=ops.length>0;flag();dirtyTabs=new Set(ops.map(v=>v.tab));checked=false;issues=[];if($e('draft'))$e('draft').textContent=externalDirty?'● Черновик':'Сохранено'
 }
 function change(commands,repaint=true,merge=false){
  if(!Array.isArray(commands))commands=[commands]
  if(merge&&ops.at(-1)?.tab===key&&ops.at(-1).merge===merge)ops.pop()
  ops.push({tab:key,commands:clone(commands),merge});redoOps=[];commands.forEach(mut);mark()
  if(repaint)paint(true)
  else{$e('tabs').querySelector('.current button').textContent='● '+cut(getTitle(key),24);$e('edStatus').textContent='Изменения ожидают проверки'}
 }
 const set=(p,v)=>change({p,v}),add=(p,v)=>change({p,v,a:'add'})
 function rebuild(){
  d=clone(state.data);order={};pre={}
  for(const op of ops)op.commands.forEach(mut)
  mark();cleanTabs();go(tabs.includes(key)?key:'e:'+ep)
 }
 function cleanTabs(){if(!entry(ep))ep='E0';tabs=tabs.filter(t=>{let [a,k,c]=t.split(':');return a==='l'||a==='e'?!!entry(k):a==='s'?bk()?.episodes[c]?.sections.some(s=>s.id===k):a==='m'&&bk()?!!bk().locations[k]: a==='q'?!!d.quests[k]:a==='d'?!!dlg(k):true})}
 function field(label,p,type='',custom=null,val=V(p),hint=''){
  let idx=bindings.push({p,type,custom})-1,attr=' data-input="'+idx+'" data-path="'+h(p.join('/'))+'" aria-label="'+h(label)+'" '
  let control=type==='area'?'<textarea rows="2" '+attr+'>'+h(val)+'</textarea>':type==='bool'?'<input type="checkbox" '+attr+(val?'checked':'')+'>':typeof type==='object'?'<select '+attr+'>'+opts(type,val)+'</select>':'<input '+attr+' type="'+(type==='number'?'number':'text')+'" value="'+h(val)+'" placeholder="'+h(hint)+'">'
  return '<label class="'+(type==='bool'?'eaCheck':'')+'">'+h(label)+control+'</label>'
 }
 function tools(p,i,drop=true){
  let n=V(p).length
  return row(tag((i+1)+' / '+n)+(i?b('↑',()=>change({p,a:'move',v:i,to:i-1})):'')+(i<n-1?b('↓',()=>change({p,a:'move',v:i,to:i+1})):'')+(drop?b('Удалить',()=>{if(confirm('Убрать выбранный элемент? Ссылки проверяются перед записью.'))change({p,a:'drop',v:i})},'eaDanger'):''))
 }
 function newDialog(){
  let i=1,id
  do{id='dia'+String(entry(ep).order).padStart(3,'0')+String(i++).padStart(2,'0')}while(dlg(id)&&i<=100)
  if(dlg(id))throw Error('Заняты все 99 номеров')
  const cmd={p:['dialog',id],v:ep,a:'new'}
  const old=key;key='d:'+id;change(cmd,false);key=old;go('d:'+id)
 }
 function listIDs(at=ep){return order[at]||Q().filter(q=>atQ(q)===at).sort((a,b)=>a.order-b.order).map(q=>q.id)}
 function newQuest(cat){
  const id='pending_'+gu(),old=key;key='q:'+id
  change([{a:'new',p:['quests',id],v:{episode:ep,category:cat}},{a:'order',p:[ep],v:[...listIDs(),id]}],false)
  key=old;go('q:'+id)
 }
 function move(id,to){
  let a=[...listIDs()],i=a.indexOf(id),j=a.indexOf(to)
  if(i<0||j<0||i===j)return
  a.splice(j,0,a.splice(i,1)[0]);change({p:[ep],a:'order',v:a})
 }
 function remove(kind,id){
  if(!confirm('Подготовить удаление '+id+'? Зависимости будут проверены перед записью.'))return
  let cmds=[{a:'delete',p:[kind,id]}]
  if(kind==='quests')cmds.push({p:[ep],a:'order',v:listIDs().filter(k=>k!==id)})
  change(cmds,false);cleanTabs();go('e:'+ep)
 }
 function provisional(q){
  let at=atQ(q),n=listIDs(at).indexOf(q.id)
  if(!q.id.startsWith('pending_')||n<0||!order[at])return q.id
  let code=pre[at]||listIDs(at).find(k=>/^[a-z]{3}\d{5}$/.test(k))?.slice(0,3)||info.episodes.prefixes[at]||'???'
  let taken=new Set(listIDs(at).filter(k=>/^[a-z]{3}\d{5}$/.test(k)).map(k=>+k.slice(-2))),need=listIDs(at).slice(0,n+1).filter(k=>k.startsWith('pending_')).length
  n=0;while(need){n++;if(!taken.has(n))need--}
  return code+String(entry(at).order).padStart(3,'0')+String(n).padStart(2,'0')
 }
 function questRows(cat){
  return questList(ep,cat).map(q=>{
   let a=listIDs(),i=a.indexOf(q.id)
   return '<div class="eaQuest" '+(i<0?'':'draggable="true" data-q="'+h(q.id)+'"')+'>'+b((i<0?'◇ ':String(i+1)+'  ')+(q.title||provisional(q)),'q:'+q.id,key==='q:'+q.id?'sel':'')+(i>=0?row((i?b('↑',()=>move(q.id,a[i-1])):'')+(i<a.length-1?b('↓',()=>move(q.id,a[i+1])):'')+tag(provisional(q))):'')+'</div>'
  }).join('')||tag('В этой категории пока нет квестов.')
 }
 function tree(){
  return eps().map(e=>{
   let at=e.id
   if(at!==ep)return b(at+'  ·  '+e.title,'e:'+at,'eaEp')
   let list=ds(),a=actors(),inside=key.split(':'),k=inside[0],active=k==='q'||k==='l'&&cats[inside[2]]
   return b('▾  '+at+'  ·  '+e.title,'e:'+at,'eaEp sel')+'<div class="eaTree">'+
   (bk()?sub('Секции',sections47(),k==='s')+sub('Карты и локации',locTree(null),k==='m')+sub('События и проверки',events47()||tag('Нет событий'),k==='x'):'')+
   sub('Сюжетные развилки',b('Открыть сцены','l:'+at+':d','eaGroup')+ds(at).filter(t=>t.x.options.length>1).map(t=>b(cut(t.title,26)+' · '+t.x.options.length+' вариантов','d:'+t.id)).join(''))+
   sub('Журнал заданий',Object.keys(cats).map(c=>b(cats[c],'l:'+at+':'+c,'eaGroup')+((k==='l'?inside[2]:d.quests[inside[1]]?.journalRule?.category)===c?questRows(c)+b('＋ Квест',()=>newQuest(c)):'')).join(''),true)+
   sub('Персонажи  ·  '+a.length,b('Все участники','l:'+at+':c','eaGroup')+a.map(id=>b(actor(id),'c:'+id+':'+at)+(k==='c'&&inside[1]===id?list.filter(x=>x.actors.includes(id)).map(x=>b('↳ '+x.id,'d:'+x.id,'eaSub')).join(''):'')).join(''),k==='c')+
   sub('Диалоги  ·  '+list.length,b('Все диалоги','l:'+at+':d','eaGroup')+list.map(x=>b(cut(x.title,38),'d:'+x.id)).join(''),k==='d'&&list.length<10)+
   sub('Предметы  ·  '+items(at).length,b('Открыть каталог','l:'+at+':i','eaGroup')+items(at).map(t=>b(t.name,'i:'+t.id+':'+at)).join(''),k==='i')+'</div>'
  }).join('')
 }
 function allFlags(){
  return uniq(['prologue1Complete','prologue2Complete','prologue3Complete',...Object.values(bk()?.transitions||{}).flatMap(t=>[t.require,t.setFlag]),...Object.keys(info.flags),...dialogs().flatMap(g=>g.x.options.flatMap(emits))]).sort()
 }
 function emits(o){return uniq([o.flag,...o.flags||[],...(o.flagsIf||[]).flatMap(x=>x.flags),...(o.reply||[]).flatMap(l=>l.flags||[])])}
 const choices=a=>Object.fromEntries(a.map(k=>[k,k]))
 function cond(title,p){
  let rows=V(p)||[],flags=allFlags(),src=choices([...flags,...flags.map(k=>'!'+k)])
  return '<div class="eaCond"><strong>'+h(title)+'</strong>'+rows.map((ar,i)=>row((i?tag('ИЛИ'):'')+ar.map((k,j)=>(j?tag('И'):'')+field('Условие',p,src,x=>{let v=clone(rows);v[i][j]=x;set(p,v)},k)+b('×',()=>{let v=clone(rows);v[i].splice(j,1);if(!v[i].length)v.splice(i,1);set(p,v)})).join('')+b('＋ И',()=>{let v=clone(rows);v[i].push(flags[0]);set(p,v)}))).join('')+row((!rows.length?tag(p.at(-1)==='fail'?'Без провала':p.at(-1)==='finish'?'После всех обязательных фаз':'Без ограничений'):'')+(flags.length?b(rows.length?'＋ ИЛИ':'＋ Условие',()=>set(p,[...rows,[flags[0]]])):tag('Сначала назначьте флаг в диалоге')) )+'</div>'
 }
 function flagField(p){return field('Установить флаги',p,'flags',null,(V(p)||[]).join(', '),'ID через запятую')}
 function effects(p,native){
  const keys=native?['insight','time','faith','cohesion','warmth']:['insight','time','faith','unity','frost']
  return row(keys.map(k=>field(k,[...p,'effects',k],'number')).join(''))
 }
 function lineList(p,reply=false,num=1){
  return (V(p)||[]).map((l,i)=>{
   let x=[...p,i]
   return '<div class="eaLine">'+row(tag((reply||i?'→ ':'')+num+'.'+(i+1)) +field('Говорящий',[...x,'speaker'],role(p.at(-1)==='beats'))+tools(p,i))+field('Реплика',[...x,'text'],'area')+(reply?flagField([...x,'flags']):'')+'</div>'
  }).join('')+b(reply?'＋ Прямое продолжение':'＋ Реплика',()=>add(p))
 }
 function rules(p,k){
  return (V(p)||[]).map((r,i)=>panel(tools(p,i)+field('Если есть флаг',[...p,i,'hasFlag'],{'':'Выбрать',...choices(allFlags())})+(k==='flagsIf'?flagField([...p,i,'flags']):field('Условный исход',[...p,i,'outcome'],'area')))).join('')+b('＋ '+k,()=>add(p))
 }
 function dialogEditor(t){
  const {x,path:p,type,lp,id}=t,group=type==='g',native=type==='e',op=[...p,'options']
  let num=1
  if(group)num=ds().filter(y=>y.type==='g').findIndex(g=>g.id===id)+1
  const later=G().slice(G().indexOf(x)+1).filter(g=>g.episode===ep&&!g.when?.length)
  const qids=Object.fromEntries(Q().map(q=>[q.id,provisional(q)+' · '+q.title]))
  let main=group?field('Заголовок',[...p,'title'])+field('Квест',[...p,'quest'],{'':'Без связи',...qids})+cond('Появление',[...p,'when']):native?field('Общая фраза',[...p,'prompt'],'area'):field('Собеседник',[...p,'speaker'],role())
  let mode=view[key]||'dialog'
  let content=x.options.map((o,i)=>{
   let a=[...op,i],index=num+'.'+(i+1),locked=o.to==='!ancestor_memory'
   if(locked)return panel(tag('ST-LOCKED · '+o.condition)+hd(o.label)+tag(o.to))
   let text=row('<strong>'+index+'   Игрок</strong>'+sub('Дополнительно',tag(o.id))+(native?'':tools(op,i,group||o.id.startsWith('answer46_'))))+field('Выбор игрока',[...a,'label'],'area')
   if(native){
    text+=row(field('Метка',[...a,'tag'],choices(['C','D','G']))+field('Подсказка',[...a,'hint']))+field('Исход',[...a,'outcome'],'area')+effects(a,true)
    text+=sub('Флаги и условия  ·  '+(emits(o).join(', ')||'—'),(o.flag!==undefined?field('Флаг',[...a,'flag']):'')+flagField([...a,'flags'])+rules([...a,'flagsIf'],'flagsIf')+rules([...a,'outcomeIf'],'outcomeIf'),!!(o.flagsIf||o.outcomeIf))
   }else if(group){
    text+=row(field('Необязательный',[...a,'optional'],'bool')+flagField([...a,'flags']))+sub('Условия и ресурсы',cond('Доступно',[...a,'when'])+effects(a,false),!!o.when?.length)
    text+='<div class="eaReply">'+tag(index+'  →  Ответ и продолжения')+(o.outcome?panel(h(o.outcome)):'')+lineList([...a,'reply'],true,i+1)+'</div>'
    text+=row(field('После ответа',[...a,'next'],{'':'Exit · вернуться в игру',...Object.fromEntries(later.map(g=>[g.id,g.id+' · '+g.title]))})+(o.next?b('Перейти ↗','d:'+o.next):''))
    if(o.target||o.later)text+=tag('Переход '+(o.target||'—')+' · '+str(o.jumpIf||[])+(o.later?' / '+o.later.episode+' '+o.later.text:'')+' · правка в графе')
   }else{
    text+=row(field('Необязательный',[...a,'optional'],'bool')+flagField([...a,'flags']))+field('Условие доступности',[...a,'condition'],{'':'Всегда',...choices(uniq(Object.values(d.scenario).flatMap(s=>s.options.map(q=>q.condition))).filter(n=>n!=='ancestor_reputation_high'))})
    text+=o.to.startsWith('!')&&o.to!=='!close'?tag('→ Игровое действие '+o.to):row(field('Переход',[...a,'to'],{'!close':'Exit',...choices(Object.keys(d.scenario)),...Object.fromEntries((R.actions||[]).filter(x=>x!=='close').map(x=>['!'+x,'Действие · '+x]))})+(d.scenario[o.to]?b('Ответ ↗','d:'+o.to):''))
   }
   return '<article class="eaChoice" id="option'+i+'">'+text+'</article>'
  }).join('')
  let nav=row(b('Реплики',()=>page('dialog'),mode==='dialog'?'sel':'')+b('Весь сценарий',()=>page('read'),mode==='read'?'sel':'')+b('Проверить',()=>preview(true)))
  if(mode==='read')return nav+readDialog(t,new Set())
  return nav+main+sub('Описание и реплики · '+t.lines.length,lineList(lp),!native)+hd('Развилка')+content+(native?'':b('＋ Вариант игрока',()=>add(op,'answer46_'+gu()),'go'))+(/^dia\d{5}$/.test(id)?b('Удалить диалог',()=>remove('dialog',id),'eaDanger'):'')
 }
 function readDialog(t,trail){
  if(!t)return tag('Нет перехода')
  if(trail.has(t.id))return b('↪ '+t.id,'d:'+t.id)
  trail.add(t.id)
  const lines=arr=>arr.map(l=>'<p><b>'+h(actor(l.speaker))+'</b>  '+h(l.text)+' '+tag(l.flags?.join(', '))+'</p>').join('')
  return panel(b(t.id,'d:'+t.id)+lines(t.lines)+hd(t.x.prompt||t.x.title||'Ответы')+t.x.options.map((o,i)=>{const dest=o.next||o.to;return '<div class="eaReply">'+tag(i+1+' · '+o.id)+' <strong>'+h(o.label)+'</strong>'+lines(o.reply||[])+h(o.outcome)+row(tag([...emits(o),o.condition,o.when?.length&&str(o.when),o.outcomeIf?.length&&str(o.outcomeIf)].filter(Boolean).join(' · ')))+(dest&&!dest.startsWith('!')?readDialog(dlg(dest),trail):tag('→ '+(dest||o.target||'Exit')))+'</div>'}).join(''))
 }
 function phase(p,i){
  let ev=V(p)||{},kind=ev.kind||'',params='',w=[]
  let types={'':'По флагам',dia_npc_name:'dia_npc_name · разговор',Have_an_objects:'Have_an_objects · инвентарь',Put_an_object:'Put_an_object · разместить',Use_an_object_on:'Use_an_object_on · применить',Get_in_location:'Get_in_location · войти',Get_out_from_location:'Get_out_from_location · выйти'}
  let sources=dialogs().filter(t=>t.actors.some(k=>d.characters[k])&&t.x.options.length)
  function fresh(k,npc,id){
   if(!k)return null
   if(k==='dia_npc_name'){
    let t=sources.find(x=>id?x.id===id:npc?x.actors.includes(npc):x.episode===ep)||sources[0]
    return {kind:k,npc:npc||t.actors.find(x=>d.characters[x]),dialog:t.id,option:t.x.options[0].id}
   }
   if(k==='Have_an_objects')return {kind:k,item:I()[0].id}
   if(info.episodes.actions[k]){let [item,target]=info.episodes.actions[k];return {kind:k,item,target}}
   return {kind:k,map:ep==='E0'?'charles_room':ep}
  }
  const pick=(title,k,values,fx)=>field(title,p,values,v=>set(p,fx?fx(v):{...ev,[k]:v}),ev[k])
  const itemName=k=>I().find(i=>i.id===k)?.name+' · '+k
  if(kind==='dia_npc_name'){
   let t=dlg(ev.dialog),o=t?.x.options.find(x=>x.id===ev.option)
   params=pick('NPC','npc',Object.fromEntries(uniq(sources.flatMap(t=>t.actors)).filter(k=>d.characters[k]).map(k=>[k,actor(k)])),v=>fresh(kind,v))+
    pick('Диалог','dialog',Object.fromEntries(sources.filter(x=>x.actors.includes(ev.npc)).map(x=>[x.id,x.episode+' · '+x.id])),v=>fresh(kind,ev.npc,v))+
    pick('Ответ','option',Object.fromEntries((t?.x.options||[]).map(o=>[o.id,cut(o.label,72)])))+b('Открыть ↗','d:'+ev.dialog);w=o?emits(o):[]
  }else if(kind==='Have_an_objects'){params=pick('Предмет','item',Object.fromEntries(I().map(t=>[t.id,itemName(t.id)])));w=['inventory.'+ev.item+' ≥ 1']}
  else if(kind in info.episodes.actions){params=pick('Предмет','item',{[ev.item]:itemName(ev.item)})+pick('Цель','target',{[ev.target]:ev.target});w=[info.episodes.actions[kind][2]]}
  else if(kind){params=pick('Карта','map',Object.fromEntries(Object.entries(d.maps).map(([k,v])=>[k,k+' · '+v.title])))+b('Карта ↗','m:'+ev.map+':'+ep);w=[ev.map]}
  return field('Тип фазы',p,types,x=>set(p,fresh(x)),kind)+params+row(tag((kind||'Флаги')+' → '+(w.join(', ')||ev.option||'проверка')+' → фаза '+(i+1)))
 }
 function page(v){view[key]=v;paint()}
 function quest(q){
  let r=q.journalRule,k=q.id,p=['quests',k],rp=[...p,'journalRule'],sp=[...rp,'steps'],mode=view[key]||'base'
  let result=row(b('Карточка',()=>page('base'),mode==='base'?'sel':'')+b('Структура квеста',()=>page('phases'),mode==='phases'?'sel':'')+b('Проверить связи',()=>preview(true)))
  if(mode==='base'){
   result+=sub('Дополнительно',tag('ID · '+provisional(q)))+field('Название',[...p,'title'])+field('Описание',[...p,'description'],'area')
   if(r?.episode)result+=field('Категория',[...rp,'category'],cats)
   if(bk())result+=sub('Связанные сущности',refs47(p,'characterIds itemIds sceneIds locationIds eventIds'))
   result+=hd('Этапы в дневнике')
   if(r)result+=r.steps.map((t,i)=>panel(row(field('Этап '+(i+1),[...sp,i,'text'])+field('Дополнительно',[...sp,i,'optional'],'bool'))+(r.episode?tools(sp,i):''))).join('')+(r.episode?b('＋ Этап',()=>add(sp)):'')
   for(const [id,v] of Object.entries(q.branches||{})){
    let a=[...p,'branches',id]
    result+=panel(tag(id)+field('Маршрут',[...a,'title'])+v.steps.map((s,i)=>field('Шаг '+(i+1),[...a,'steps',i])).join(''))
   }
   if(r?.episode)result+=row(b('Удалить квест',()=>remove('quests',k),'eaDanger'))
   if(k==='old_men')result+=tag('Финал не написан · visitedMinzen')
   return result
  }
  if(k==='beer_for_hird')return result+hd('beerStarted → выбор пути')+['raid','herrick'].map((id,j)=>panel(hd(q.branches[id].title)+tag(id+'Route')+q.branches[id].steps.map((s,i)=>'<p>'+h(s)+' → <b>'+[['letterPending','letterReceived','kegsSwapped','patrolPassed'],['kegsInspected','ingredients','coldCellarReady','beerRepaired']][j][i]+'</b></p>').join('')+tag(j?'→ beerHerrickComplete':'→ beerRaidComplete'))).join('')+panel(hd('Сдача Тану → beerTurnedIn')+h(q.secretEnding.title)+tag(q.secretEnding.requires))+tag('Механика задана в quests.js и model.gd. Сдача закрывает альтернативный маршрут.')
  if(!r)return result+tag('oldMenStarted → visitedMinzen · далее нет авторского продолжения')
  result+=cond('Начало',[...rp,'start'])+hd('Фазы')
  result+=r.steps.map((t,i)=>panel(row('<strong>'+(i+1)+' · '+h(t.text)+'</strong>'+tools(sp,i))+(r.episode?phase([...sp,i,'event'],i):'')+cond('Условие перехода',[...sp,i,'when'])+tag('→ '+(r.steps[i+1]?.text||'Victory_point')))).join('')
  return result+b('＋ Фаза',()=>add(sp))+cond('Victory_point',[...rp,'finish'])+(r.episode?cond('Loose_point',[...rp,'fail']):'')
 }
 function results(){
  let found=[],s=query.trim().toLowerCase()
  function hit(cat,title,to,extra){
   if(filter&&cat!==filter)return
   if((labels[cat]+' '+title+' '+JSON.stringify(extra)).toLowerCase().includes(s))found.push(b(title,to,'eaResult','title="'+h(labels[cat])+'"'))
  }
  let at=global?eps().map(x=>x.id):[ep]
  for(let t of dialogs().filter(x=>at.includes(x.episode))){
   let name=t.episode+' · '+t.id+' · '+cut(t.title,40),to='d:'+t.id
   hit('d',name,to,[t.x,t.lines,t.actors.map(actor)])
   for(let o of t.x.options){
    const vars=uniq([...emits(o),...Object.keys(o.effects||{}),...o.when?.flat()||[],o.condition,...[...o.flagsIf||[],...o.outcomeIf||[]].map(v=>v.hasFlag)])
    if(vars.length)hit('f',vars.join(', ')+' → '+o.id,to,[o.id])
    hit('x',o.id+' · '+cut(o.label,35),to,o)
   }
  }
  for(let q of Q().filter(q=>global||atQ(q)===ep||atQ(q)==='*')){
   hit('q',q.title+' · '+provisional(q),'q:'+q.id,[q,cats[q.journalRule?.category||'side']])
   if(q.journalRule)hit('f',q.id+' · условия','q:'+q.id,q.journalRule)
   if(q.id==='beer_for_hird')hit('f','beerStarted · beerTurnedIn · beer_for_hird','q:'+q.id,'raidRoute herrickRoute letterPending letterReceived kegsSwapped patrolPassed beerRaidComplete beerHerrickComplete kegsInspected ingredients coldCellarReady beerRepaired feast')
  }
  for(let i of global?I():items(ep))hit('i',i.name+' · '+i.id,'i:'+i.id+':'+ep,i)
  for(let k of global?uniq([...Object.keys(d.characters),...at.flatMap(actors)]):actors())hit('c',actor(k)+' · '+k,'c:'+k+':'+(at.find(v=>actors(v).includes(k))||ep),d.characters[k])
  for(let e of eps().filter(e=>at.includes(e.id))){
   if(bk()){
    let a=bk().episodes[e.id]
    for(let s of a.sections){hit('s',s.title+' · '+s.id,'s:'+s.id+':'+e.id,s);hit('f',s.id+' · условия','s:'+s.id+':'+e.id,[s.when,s.completion])}
    for(let id of Object.keys(bk().locations).filter(i=>bk().owners[i]===e.id))hit('m',titleOf(id)+' · '+id,'m:'+id+':'+e.id,bk().locations[id])
    for(let x of [...Object.values(bk().interactions),...Object.values(bk().transitions)].filter(t=>bk().owners[t.mapId||t.sourceMapId]===e.id))hit('x',x.id,'x:'+x.id+':'+e.id,x)
    for(let x of d.checks.checks.filter(t=>t.episode===e.id))hit('x',x.label+' · '+x.id,'x:'+x.id+':'+e.id,x)
   }
   hit('e',e.id+' · '+e.title,'e:'+e.id,e)
   if(e.check)hit('f',e.check,'e:'+e.id,d.checks.checks.find(c=>c.id===e.check))
  }
  for(let [k,m] of Object.entries(d.maps)){
   let loc=entry(k)?k:k==='cauldron_hall'?'E5':k==='reagent_hall'?'E10':'E0'
   if(!at.includes(loc))continue
   if(!bk())hit('m',m.title+' · '+k,'m:'+k+':'+loc,[m,entry(k)?.location])
   for(let [id,v] of Object.entries({...d.interactions[k],...d.transitions[k]})){
    hit('x',id+' · '+(v.label||v.map),'m:'+k+':'+loc,v)
    if(v.setFlag||v.require)hit('f',[v.setFlag,v.require].filter(Boolean).join(' → '),'m:'+k+':'+loc,v)
   }
  }
  for(let [i,a] of Object.entries(d.abilities||{}))hit('a',(a.name||a.title||i)+' · '+i,'a:'+i+':'+ep,a)
  return tag(found.length+' совпадений')+found.join('')
 }
 function search(){ $e('nav').innerHTML=query||filter||global?results():tree() }
 function cards(list){
  return list.map(x=>panel(row(b('Открыть','d:'+x.id,'sel')+tag(x.actors.map(actor).join(' · ')))+'<p>'+h(cut(x.title,110))+'</p>'+tag(x.x.options.length+' отв. · '+(issues.some(i=>i.level==='error'&&[x.id,...x.x.options.map(o=>o.id)].includes(i.id))?'Есть ошибки':checked?'Ссылки проверены':'Требуется проверка'))+tag(uniq(x.x.options.flatMap(emits)).join(', ')))).join('')
 }
 function pageContent(){
  let [kind,k,c]=key.split(':'),e=entry(ep),p=['episodes','episodes',E().findIndex(x=>x.id===ep)]
  if(kind==='a')return panel(Object.entries(d.abilities[k]).map(([a,v])=>row(tag(a)+h(typeof v==='string'?v:str(v)))).join(''))
  if(bk()){
   if(kind==='s')return section47(k)
   if(kind==='m')return location47(k)
   if(kind==='x')return event47(k)
   if(kind==='l'&&c==='s')return sections47()
   if(kind==='l'&&c==='m')return locTree(null)
   if(kind==='l'&&c==='x')return events47()||tag('Нет событий')
  }
  if(kind==='e'){
   return (bk()?overview47():'')+(ep==='E0'?panel(tag('Пролог · E0/dialogues.json')):e.draft?field('Название',[...p,'title'])+b('＋ Диалог',newDialog,'go'):field('Название',[...p,'title'])+row(field('Место',[...p,'location'])+field('Настроение',[...p,'mood'],choices(uniq(E().map(x=>x.mood)))))+b('Открыть '+e.choice.id,'d:'+e.choice.id,'go'))+
    '<div class="eaTiles">'+Object.entries({...cats,c:labels.c,d:labels.d,i:labels.i}).map(([x,n],i)=>b(n+'  ·  '+[questList(ep,'main').length,questList(ep,'side').length,actors().length,ds().length,items(ep).length][i],'l:'+ep+':'+x)).join('')+'</div>'+
    (e.check?panel(hd(e.check)+['onSuccess','onFailure'].map(k=>tag(k+' → '+JSON.stringify(d.checks.checks.find(t=>t.id===e.check)[k]))).join('')):'')+hd('Диалоги')+cards(ds().slice(0,4))
  }
  if(kind==='d')return dialogEditor(dlg(k))
  if(kind==='q')return quest(d.quests[k])
  if(kind==='l'&&cats[c])return row(b('＋ Квест',()=>newQuest(c),'go')+tag('Перетащите квест или нажмите Alt + ↑ / ↓'))+questRows(c)+sub('Общий порядок и префикс',listIDs().map(id=>tag(d.quests[id].title+' → '+provisional(d.quests[id]))).join('')+prefixField(),true)
  if(kind==='l'&&c==='d')return row(b('＋ Диалог',newDialog,'go')+b('Проверить связи',()=>preview(true)))+cards(ds())
  if(kind==='l'&&c==='c')return actors().map(id=>panel(b(actor(id),'c:'+id+':'+ep)+tag(d.characters[id]?.role||'Имя из игрового словаря'))).join('')
  if(kind==='c')return (d.characters[k]&&bk()?panel(field('Имя',['characters',k,'name'])+field('Роль',['characters',k,'role'])+field('Биография',['bios',k],'area')+row(Object.keys(d.characters[k].combatStats||{}).filter(x=>['hp','attack','defense'].includes(x)).map(x=>field(x,['characters',k,'combatStats',x],'number')).join(''))+sub('Ресурсы',Object.entries(d.characters[k]).filter(([a])=>/sprite|portrait/i.test(a)).map(([a,v])=>tag(a+' · '+v)).join(''))):panel(tag(k)+'<p>'+h(d.characters[k]?.role||'Говорящий из src/core/state.js')+'</p>'+h(d.bios[k])))+hd('Диалоги · '+ep)+cards(ds().filter(x=>x.actors.includes(k)))+hd('В других эпизодах')+row(dialogs().filter(t=>t.actors.includes(k)&&t.episode!==ep).map(t=>b(t.episode+' · '+t.id,'d:'+t.id)).join(''))
  if(kind==='l'&&c==='i')return (ep==='E0'||e.draft?refs47(base(),'itemIds'):row(b('＋ Из каталога',catalog,'go')+tag('Привязка по ID')))+items(ep).map(t=>panel(row(b(t.name,'i:'+t.id+':'+ep)+tag(links(ep,t.id).join(' · '))+(e.items?.includes(t.id)?b('Снять связь',()=>change({p:[...p,'items'],a:'drop',v:e.items.indexOf(t.id)})):'')))).join('')
  if(kind==='i'){
   let n=I().findIndex(t=>t.id===k),it=I()[n],a=['items','items',n]
   return row(tag(it.id)+tag(it.type)+tag(info.episodes.categories[k]||'—'))+['name','description','text'].filter(f=>f in it).map(f=>field(({name:'Название',text:'Текст',description:'Описание'})[f],[...a,f],f==='name'?'':'area')).join('')+row(['rank','damage','defense','mana','chance','regen','pierce','restore'].filter(f=>f in it).map(f=>field(f,[...a,f],'number')).join(''))+sub('Системные свойства',Object.entries(it).map(([k,v])=>tag(k+'  ·  '+(typeof v==='string'?v:str(v)))).join(''))
  }
  if(kind==='m')return panel(tag(k)+' · '+d.maps[k].w+' × '+d.maps[k].h)+Object.entries({...d.transitions[k],...d.interactions[k]}).map(([id,t])=>panel(hd(t.label||id)+tag(id+' → '+(t.map||t.action)) +tag([t.require,t.setFlag].filter(Boolean).join(' → '))+(t.map?b('Перейти','m:'+t.map+':'+(entry(t.map)?.id||'E0')):''))).join('')
  return ''
 }
 function prefixField(){return field('Префикс новых квестов',[ep],'prefix',null,pre[ep]||listIDs().find(k=>/^[a-z]{3}\d{5}$/.test(k))?.slice(0,3)||info.episodes.prefixes[ep]||'')}
 function catalog(){
  popup('Каталог предметов','<input id="catalogQuery" placeholder="Название или ID"><div id="catalogRows"></div>')
  const draw=()=>{
   let e=entry(ep),s=$('catalogQuery').value.toLowerCase(),a=I().filter(t=>!e.items?.includes(t.id)&&(t.id+' '+t.name+' '+t.category).toLowerCase().includes(s))
   $('catalogRows').innerHTML=a.map((t,i)=>'<p><button data-idx="'+i+'">'+h(t.name+' · '+t.id)+'</button></p>').join('')
   $('catalogRows').onclick=ev=>{let i=ev.target.dataset.idx;if(i!=null){$('modal').close();add(['episodes','episodes',E().indexOf(e),'items'],a[i].id)}}
  }
  $('catalogQuery').oninput=draw;draw()
 }
 function questScenes(id,model,includePhases=true){
  const found=new Map(),add=(k,kind,t)=>found.set(k,{id:k,kind,label:cut(t,42)||k,to:kind+'/'+k})
  const goals=['beer_for_hird','old_men'].includes(id)?(id==='beer_for_hird'?['!acceptBeer','!supply','!unlock_grudo_route','!unlock_herrick_route','!accept_raid','!pay_hillmi','!patrol_market','!fix_all']:['!xand']):[]
  const refs=includePhases?(model.quests[id]?.journalRule?.steps||[]).map(t=>t.event?.dialog):[]
  for(const [k,dia] of Object.entries(model.scenario))if(refs.includes(k)||dia.options.some(o=>goals.includes(o.to)))add(k,'Диалог',dia.lines[0]?.text||dia.options[0]?.label)
  for(const g of model.episodes.branching?.groups||[])if(g.quest===id||refs.includes(g.id))add(g.id,'Ветка',g.title)
  for(const e of model.episodes.episodes)if(refs.includes(e.choice.id))add(e.id,'Эпизод',e.choice.prompt)
  return [...found.values()]
 }
 function inspector(){
  let [type,id]=key.split(':'),linksOut=[],x=type==='d'?dlg(id):null
  if(bk()&&type==='s'){
   let s=meta().sections.find(x=>x.id===id)
   linksOut.push(tag(ep+'/'+ep+'.json · '+id),b(titleOf(s.locationId),'m:'+s.locationId+':'+ep))
   if(s.entrySceneId)linksOut.push(b(s.entrySceneId,'d:'+s.entrySceneId))
   for(let q of s.questIds)linksOut.push(b(d.quests[q]?.title||q,'q:'+q))
   for(let i of s.characterIds)linksOut.push(b(actor(i),'c:'+i+':'+ep))
   for(let i of s.itemIds)linksOut.push(b(i,'i:'+i+':'+ep))
  }
  if(x){
   linksOut.push(sub('Дополнительно',tag('/'+x.path.join('/'))),row(x.actors.map(k=>b(actor(k),'c:'+k+':'+ep)).join('')))
   if(x.type==='g')for(let g of G())for(let o of g.options)if(o.next===x.id)linksOut.push(b('← '+g.id+' · '+cut(o.label,25),'d:'+g.id))
   if(x.x.quest)linksOut.push(b('Квест · '+(d.quests[x.x.quest]?provisional(d.quests[x.x.quest]):x.x.quest),'q:'+x.x.quest))
   x.x.options.forEach((o,i)=>linksOut.push(b((i+1)+' · '+cut(o.label,35),()=>{$e('option'+i)?.scrollIntoView({block:'center'})},'eaResult'),tag(emits(o).join(' → '))))
   linksOut.push(sub('Авторская запись',h('Символ | разделяет части реплики. * означает необязательную тему. [] скрывает указание. Скобки могут обозначать переход. 1), 2) после общей фразы исключают друг друга. Для ->, 1.1 и (A) выберите смысл вручную. Используйте поле текста, прямое продолжение, переход или флаг. Номер варианта не заменяет ID.')))
  }
  if(type==='q'){
   let q=d.quests[id],r=q.journalRule
   linksOut.push(tag(id.startsWith('pending_')?'Новый квест':'/quests/'+id),tag(provisional(q)))
   if(r?.episode)linksOut.push(prefixField(),b('Порядок ↗','l:'+ep+':'+r.category))
   for(const scene of questScenes(id,d,false))linksOut.push(b(scene.kind==='Диалог'?'→ '+scene.id:scene.id,'d:'+scene.id))
   if(r)for(let [n,t] of r.steps.entries()){
    if(t.event?.item)linksOut.push(b('Предмет · '+t.event.item,'i:'+t.event.item+':'+ep))
    if(t.event?.map)linksOut.push(b('Карта · '+t.event.map,'m:'+t.event.map+':'+ep))
    linksOut.push(hd('Фаза '+(n+1)),tag(t.event?.kind||'Флаги'))
    if(t.event?.dialog)linksOut.push(b(t.event.dialog+' → '+t.event.option,'d:'+t.event.dialog))
    linksOut.push(tag((t.when||[]).map(r=>r.join(' + ')).join(' / ')+' → '+(r.steps[n+1]?.text||'Victory_point')))
   }
  }
  if(['d','i','c'].includes(type))for(let q of Q())if(q.journalRule?.steps.some(t=>Object.values(t.event||{}).includes(id)))linksOut.push(b(q.title,'q:'+q.id))
  if(type==='i')for(let [map,entries] of Object.entries(d.interactions))for(let v of Object.values(entries))if(v.id===id||v.item===id)linksOut.push(b(map+' · '+v.label,'m:'+map+':'+(entry(map)?.id||'E0')))
  if(type==='i')for(let e of E())if(e.items?.includes(id))linksOut.push(b(e.id+' · ручная связь','l:'+e.id+':i'))
  if(d.maps[ep])linksOut.push(b('Локация · '+ep,'m:'+ep+':'+ep))
  if(type==='e')linksOut.push(b('＋ Диалог',newDialog))
  if(bk()){
   let refKey={i:'itemIds',c:'characterIds',q:'questIds',d:'sceneIds',m:'locationIds',x:'eventIds'}[type]
   if(refKey){
    for(let a of Object.values(bk().episodes)){
     if(a[refKey]?.includes(id))linksOut.push(b(a.id+' · '+a.title,'e:'+a.id))
     for(let sec of a.sections)if(sec[refKey]?.includes(id)||sec.entrySceneId===id||sec.locationId===id)linksOut.push(b(sec.title,'s:'+sec.id+':'+a.id))
    }
    for(let q of Q())if(q[refKey]?.includes(id))linksOut.push(b(q.title,'q:'+q.id))
    for(let l of Object.values(bk().locations))if(l[refKey]?.includes(id))linksOut.push(b(l.title,'m:'+l.id+':'+bk().owners[l.id]))
   }
  }
  return hd('Связи')+linksOut.join('')+hd('Проверка связей')+b('Проверить проект',()=>preview(true))+tag(checked?'Проверены ссылки и условия':'Изменения требуют проверки')+(issues.length?issues:info.issues).filter(i=>i.level==='error'||i.path.includes(id)).slice(0,8).map(i=>tag(i.path+' · '+i.expected)).join('')+tag('ST-LOCKED · !ancestor_memory')
 }
 function paint(keep=false){
  const scroll=$e('edMain')?.scrollTop||0,left=$e('nav')?.scrollTop||0,opened=keep?[...box.querySelectorAll('#edMain details')].map(e=>e.open):[]
  events=[];bindings=[]
  box.innerHTML='<div class="eaTop">'+b('← Граф',back)+hd('Эпизоды')+tag(ep)+(bk()?b('＋ Эпизод',()=>create47('episode')):'')+'<span id="draft">'+(ops.length?'● Черновик':'Сохранено')+'</span>'+b('↶ Отменить',()=>undoIt(false))+b('↷ Вернуть',()=>undoIt(true))+b('Сравнить и сохранить',()=>preview(false),'go')+b('◧',()=>box.classList.toggle('eaFold'))+'</div><div id="tabs">'+tabs.map(tab).join('')+'</div><div class="eaGrid"><div class="eaLeft"><input id="find46" placeholder="Найти по тексту, ID или флагу" value="'+h(query)+'"><div class="eaRow"><select id="filter46">'+opts({'':'Все категории',...labels},filter)+'</select><label class="eaCheck"><input id="global46" type="checkbox" '+(global?'checked':'')+'>Проект</label></div><div id="nav"></div></div><div data-resize="left"></div><div id="edMain">'+row(tag(entry(ep).title))+hd(getTitle(key))+pageContent()+'</div><div data-resize="right"></div><div class="eaRight">'+inspector()+'</div></div><div id="edStatus">'+h(cut(getTitle(key),54))+'　·　Ctrl + S для просмотра изменений</div>'
  SpeechDesk.episodeBar(box,eps(),ep,go)
  search()
  $e('find46').oninput=e=>{query=e.target.value;search()}
  $e('filter46').onchange=e=>{filter=e.target.value;search()}
  $e('global46').onchange=e=>{global=e.target.checked;search()}
  $e('nav').scrollTop=left
  if(keep){
   box.querySelectorAll('#edMain details').forEach((el,i)=>{if(opened[i]!=null)el.open=opened[i]})
   $e('edMain').scrollTop=scroll
  }
  $e('tabs').querySelector('.current')?.scrollIntoView({block:'nearest',inline:'nearest'})
  flag()
 }
 function args(){return {revision:R.revision,stamp:info.stamp}}
 async function run(fn){
  if(busy)return
  busy=true
  try{let res=fn();if(res?.then){box.inert=true;await res}}catch(err){say(err.message,true);if($('modal').open)$('modal').close();popup('Операция остановлена','<p>'+h(err.message)+'</p>')}
  finally{box.inert=false;busy=false}
 }
 async function preview(check){
  const job={type:'episodes',changes:ops.flatMap(o=>o.commands).filter(x=>!['order','prefix'].includes(x.a)),order,prefix:pre}
  $e('edStatus').textContent='Проверяю связи и изменения…'
  const r=await api('qmPreview',{...args(),ops:[job]})
  issues=r.issues;checked=!issues.some(i=>i.level==='error')
  const ids=r.plan.ids||{},hits=r.plan.refs||[]
  paint(true)
  let data=hd('Проверка связей')+tag('Анализ флагов и маршрутов не заменяет прохождение. Результаты проверок ресурсов рассматриваются в обоих направлениях.')+
   (checked?'<p>Ошибок связей не обнаружено.</p>':'')+issues.map(i=>'<p class="'+(i.level==='error'?'bad':'')+'">'+h(i.path)+' · '+h(i.expected)+' '+h(i.found===i.id?'':str(i.found))+'</p>').join('')
  if(Object.keys(ids).length)data+=hd('ID новых квестов')+tag('Внешние сохранения игроков не изменяются. Храните их вместе с соответствующей версией проекта.')+'<table><tr><th>Текущий ID</th><th>Новый ID</th></tr>'+Object.entries(ids).map(([k,v])=>'<tr><td>'+h(k.startsWith('pending_')?'Новый · '+d.quests[k].title:k)+'</td><td>'+h(v)+'</td></tr>').join('')+'</table>'+hd('Связанные поля')+hits.map(x=>'<p>'+h(x.path+' · '+x.id+' → '+ids[x.id])+'</p>').join('')
  data+=hd('Изменения · '+r.diff.length)+r.diff.map(x=>'<p><b>'+h(x.path)+'</b></p><pre>'+h(str(x.before))+' → '+h(str(x.after))+'</pre>').join('')
  popup(check?'Проверка проекта':'Предпросмотр записи',data,!check&&r.token?[['Подтверждаю запись и резервную копию',()=>run(async()=>{
   $('modal').close()
   say('Проверка сборки и запись…')
   const result=await api('qmCommit',{...args(),token:r.token,confirm:true})
   await reload(ids,result.backup)
  })]]:[])
 }
 async function reload(ids,backup){
  const re=t=>t?.startsWith('q:')?'q:'+(ids[t.slice(2)]||t.slice(2)):t
  const old=tabs.map(re),t=re(key),at=ep
  externalDirty=false;await refresh();await open(null,{old,t,at});say('Записано · резервная копия '+backup)
 }
 async function undoIt(fwd){
  let a=fwd?redoOps:ops,z=fwd?ops:redoOps
  if(a.length){z.push(a.pop());rebuild();return}
  if(ops.length||redoOps.length&&fwd)return
  if(confirm((fwd?'Вернуть':'Отменить')+' последнюю запись проекта с резервной копией?')){
   const r=await api(fwd?'qmRedo':'qmUndo',{...args(),confirm:true});await reload({},r.backup)
  }
 }
 async function back(){
  if(!ops.length||confirm('Вернуться к графу и сбросить несохранённый черновик?')){const [kind,id]=key.split(':')
   const t=kind==='d'?dlg(id):null
   const dest=t?.type==='e'?'Эпизод/'+t.episode:t?.type==='g'?'Ветка/'+id:t?'Диалог/'+id:kind==='q'?'Квест/'+id:kind==='e'?'Эпизод/'+id:''
   externalDirty=false;await QuestDesk.open(false,dest);flag()}
 }
 async function open(t,last){
  info=await api('qmInfo')
  d=clone(state.data);pre={};tabs=last?.old||[];view={};order={};ops=[];redoOps=[];tabScroll={};key=null;externalDirty=false;ep=last?.at||E()[0].id
  box=document.createElement('section');box.className='qdesk ea';root.replaceChildren(box)
  cleanTabs();mark();go(t||(tabs.includes(last?.t)?last.t:'e:'+ep))
  box.onclick=e=>{
   let btn=e.target.closest('button')
   if(btn)run(()=>btn.dataset.nav?go(btn.dataset.nav):events[btn.dataset.fn]?.())
  }
  function input(e){
   let el=e.target,{p,type,custom}=bindings[el.dataset.input]||{}
   if(!p)return
   const instant=type==='bool'||typeof type==='object'
   if((e.type==='change')!==instant)return
   let val=type==='bool'?el.checked:type==='number'?el.value===''?null:Number(el.value):type==='flags'?el.value.split(/[,;\s]+/).filter(Boolean):el.value
   if(custom)return custom(val)
   if(type==='prefix'){val=val.trim().toLowerCase()}
   let commands=[]
   if(p.at(-2)==='effects'&&!V(p.slice(0,-1)))commands.push({p:p.slice(0,-1),v:{}})
   commands.push({p,v:val,a:type==='prefix'?'prefix':'set'})
   change(commands,instant,!instant&&type!=='number'?str(p):false)
  }
  box.oninput=input;box.onchange=input
  box.onkeydown=e=>{
   let el=e.target.closest('[data-q]')
   if(el&&e.altKey&&['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault();let k=el.dataset.q,a=listIDs();move(k,a[a.indexOf(k)+(e.key==='ArrowDown'?1:-1)]);box.querySelector('[data-q="'+k+'"] button')?.focus()
   }
  }
  box.ondragstart=e=>{let item=e.target.closest('[data-q]');if(item)e.dataTransfer.setData('text/plain',item.dataset.q)}
  box.ondragover=e=>{if(e.target.closest('[data-q]'))e.preventDefault()}
  box.ondrop=e=>{let item=e.target.closest('[data-q]');if(item){e.preventDefault();move(e.dataTransfer.getData('text/plain'),item.dataset.q)}}
  box.onpointerdown=e=>{
   let k=e.target.dataset.resize
   if(!k)return
   let rect=box.getBoundingClientRect();box.setPointerCapture(e.pointerId)
   box.onpointermove=t=>box.style.setProperty('--'+k,Math.min(rect.width*.34,Math.max(180,k==='left'?t.clientX-rect.left:rect.right-t.clientX))+'px')
   box.onpointerup=box.onpointercancel=()=>{box.onpointermove=null}
  }
 }
 window.addEventListener('keydown',e=>{
  if(!box?.isConnected||!e.ctrlKey||$('modal').open)return
  if(e.code==='KeyF'){e.stopImmediatePropagation();e.preventDefault();$e('find46').select();return}
  if(e.code==='KeyS'||(['KeyZ','KeyY'].includes(e.code)&&!e.target.matches('input,textarea'))){
   e.stopImmediatePropagation();e.preventDefault();run(()=>e.code==='KeyS'?preview(false):undoIt(e.code==='KeyY'))
  }
 },true)
 return {open,questScenes}
})()
