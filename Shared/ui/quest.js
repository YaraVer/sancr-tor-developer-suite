'use strict'
const QuestDesk=(()=>{
 let earlier=[],again=[],box,info,doc,idx=0,mode='Граф',sel,layout={},phase=0,items,ops=[],pending,busy=false,dirtyQ=false,focusOnce=true,qt=false,queryQ='',lastAction,lastForm
 const el=(s,t=box)=>t.querySelector(s),els=(s,t=box)=>[...t.querySelectorAll(s)],data=()=>state.data,eps=()=>data().episodes.episodes,groups=()=>data().episodes.branching?.groups||[],role=()=>Object.fromEntries([['','Укажите персонажа'],['narrator','Повествователь'],...Object.entries(data().characters).map(([k,v])=>[k,v.name+' · '+k])])
 const fresh=()=>crypto.randomUUID().slice(0,8),episodes=()=>Object.fromEntries(eps().map(e=>[e.id,e.id+' · '+e.title])),scenes=()=>({...episodes(),...Object.fromEntries(Object.entries(data().scenario).filter(([k,s])=>s.lines?.length).map(([k,s])=>[k,k+' · '+s.lines[0].text.slice(0,36)]))})
 const B=(t,k,c='',off=false)=>'<button type="button" class="'+c+'" data-act="'+h(k)+'" '+(off?'disabled':'')+'>'+h(t)+'</button>',F=(l,key,v='',type='input')=>'<label>'+h(l)+(type==='area'?'<textarea rows="3" data-key="'+key+'">'+h(v)+'</textarea>':type==='check'?'<input type="checkbox" data-key="'+key+'" '+(v?'checked':'')+'>':typeof type==='object'?'<select data-key="'+key+'">'+Object.entries(type).map(([k,t])=>'<option value="'+h(k)+'" '+(v===k?'selected':'')+'>'+h(t)+'</option>').join('')+'</select>':'<input data-key="'+key+'" value="'+h(v)+'">')+'</label>'
 const vals=(s=box)=>Object.fromEntries(els('[data-key]',s).map(x=>[x.dataset.key,x.type==='checkbox'?x.checked:x.value]))
 const words=x=>x.split(/[,\s]+/).filter(Boolean),brief=v=>JSON.stringify(v).slice(0,600),expr=a=>(a||[]).map(r=>r.join(' И ')).join(' ИЛИ ')||'Всегда',banner=t=>{let v=el('.qwarn');if(v)v.textContent=t;else say(t,true)}
 const current=()=>items?.find(i=>i.key===sel),mt=(t)=>'<small>'+h(t)+'</small>',card=t=>'<div class="card">'+t+'</div>',title=t=>'<h3>'+h(t)+'</h3>'
 function list(){
  items=[]
  const add=(kind,id,name,v,path,ep='')=>items.push({kind,id,name,v,path,ep,key:kind+'/'+id})
  eps().forEach((e,i)=>{
   add('Эпизод',e.id,e.title,e,'/episodes/episodes/'+i+'/choice/prompt',e.id)
   groups().forEach((g,j)=>{if(g.episode===e.id)add('Ветка',g.id,g.title||g.id,g,'/episodes/branching/groups/'+j+'/title',e.id)})
  })
  for(const [k,q] of Object.entries(data().quests))add('Квест',k,q.title,q,'/quests/'+k+'/title')
  for(const [k,s] of Object.entries(data().scenario))add('Диалог',k,s.lines?.[0]?.text.slice(0,34)||k,s,'/scenario/'+k+'/lines/0/text')
  for(const [k,v] of Object.entries(info.drafts))add('Черновик',k,k,v,'')
  if(!current())sel=items[0].key
 }
 async function open(wiz=false,returnTo=null){
  if(!state.path)return
  qt=state.app==='SancrText'
  if(!qt){box?._sizeWatch?.disconnect();SpeechDesk.reset()}
  if(qt){
   if(wiz&&dirty())return say('Сначала сохраните изменения SancrText.',true)
   if($('modal').open)return
   $('modal').classList.add('qoverlay');$('content').replaceChildren()
   $('modal').onclose=()=>{$('modal').oncancel=null;$('modal').classList.remove('qoverlay');$('modal').onclose=null;box=null;phase=0;dirtyQ=false}
   $('modal').oncancel=e=>{if(busy||dirtyQ&&!confirm('Закрыть без записи?'))e.preventDefault()}
   $('modal').showModal()
  }
  box=document.createElement('div');box.className='qdesk';(qt?$('content'):root).replaceChildren(box)
  box.innerHTML='<div class="qbar">Чтение проекта…</div>'
  box.onclick=ev=>{let b=ev.target.closest('[data-act]');if(b){ev.preventDefault();act(b.dataset.act,b).catch(e=>banner(e.message))}}
  box.oninput=e=>{if(e.target.dataset.key){dirtyQ=true;if(!qt)externalDirty=true}}
  ;[info,layout]=await Promise.all([api('qmInfo'),api('qmLayout')])
  list()
  if((focusOnce||qt)&&info.focus){
   const known={branch:'Ветка',episode:'Эпизод',dialog:'Диалог',quest:'Квест'}
   let i=items.find(i=>i.key===info.focus.replace(/^[a-z]+/,t=>known[t]||t)||info.focus===i.path||info.focus.startsWith(i.path.split('/lines/')[0]+'/'))
   if(i)sel=i.key
  }
  if(qt&&!wiz&&typeof textKey!=='undefined'){let linked=items.find(i=>i.path===textKey||i.path&&textKey.startsWith(i.path.split('/lines/')[0]+'/lines/')||i.kind==='Ветка'&&textKey.startsWith(i.path.slice(0,-5)));if(linked)sel=linked.key}
  if(!qt&&returnTo){
   mode='Граф'
   if(items.some(t=>t.key===returnTo)){sel=returnTo;queryQ=''}
  }
  focusOnce=false;phase=wiz?1:0;dirtyQ=false;doc=null;pending=null
  paint()
  if(wiz)el('#qfile').click()
 }
 function paint(){
  box._sizeWatch?.disconnect()
  box.innerHTML='<nav class="qbar">'+(qt?B('← SancrText','exit'):'')+'<strong>'+(phase?'Импорт рукописи':'Сюжетные развилки')+'</strong><span class="qfill"></span>'+(!phase?(qt?'':B('Эпизоды','episodes','sel'))+B('Импорт DOCX','import','go')+B('＋ Квест','newquest')+B('＋ Сцена / ветка','newgroup')+B('↶ Отменить','undo')+B('↷ Вернуть','redo')+B('Флаги','flags')+B('Проверить','validate')+B(qt?'В QuestMaker_ST ↗':'В SancrText ↗','launch'):B('Отмена','cancel'))+'</nav><div class="qwarn" role="alert"></div><div class="stage"></div><div class="qgrid"><aside class="qrail"><div></div></aside><div class="split" data-size="side"></div><section class="qmain"></section><div class="split" data-size="ins"></div><aside class="qright"><div></div></aside></div><div class="split horiz" data-size="bottom"></div><div class="qfoot"></div>'
  for(let k of ['side','ins','bottom'])if(layout[k]!==undefined&&(!phase||layout[k]))resize(k,layout[k])
  for(const grip of els('.split'))grip.onpointerdown=e=>{
   let r=box.getBoundingClientRect(),k=grip.dataset.size
   drag(e,t=>resize(k,k==='side'?t.clientX-r.left:k==='ins'?r.right-t.clientX:r.bottom-t.clientY))
  }
  if(phase)wizard()
  else{
   el('.stage').innerHTML=B('☰','left')+['Граф','Дерево','Таблица','Игрок'].map(t=>B(t,'mode:'+t,mode===t?'sel':'')).join('')+'<span class="qfill"></span>'+B('Диагностика','bottom')+B('Инспектор ◧','right')
   rail().innerHTML='<input id="qfind" placeholder="Поиск по ID, флагу, тексту…" value="'+h(queryQ)+'"><div id="qtree"></div>'
   el('#qfind').oninput=e=>{queryQ=e.target.value;tree()};tree();draw()
  }
 }
 const rail=()=>el('.qrail>div'),main=()=>el('.qmain'),right=()=>el('.qright>div'),foot=()=>el('.qfoot')
 function resize(k,v){let x=Math.max(0,Math.min(v,k==='bottom'?box.clientHeight*.42:box.clientWidth*.35));layout[k]=x;box.style.setProperty('--'+k,x+'px')}
 function saveLayout(){api('qmLayout',{value:layout}).catch(fail)}
 function drag(e,fn){e.preventDefault();let move=t=>fn(t);window.addEventListener('pointermove',move);window.addEventListener('pointerup',()=>{window.removeEventListener('pointermove',move);saveLayout()},{once:true})}
 function tree(){
  let prev=''
  el('#qtree').innerHTML=items.filter(i=>JSON.stringify(i).toLocaleLowerCase().includes(queryQ.toLocaleLowerCase())).map(i=>{
   let heading=i.kind==='Ветка'?'Эпизод':i.kind,first=prev!==heading;prev=heading
   return (first?'<p><b>'+h(prev)+'</b></p>':'')+B((i.kind==='Ветка'?'　↳ ':'')+(qt?i.id+' · '+i.name:SpeechDesk.caption(i,info)),'sel:'+i.key,sel===i.key?'sel':'')
  }).join('')
 }
 function draw(){
  let i=current(),v=i.v
  if(!qt){
   if(!el('.wbTop'))SpeechDesk.toolbar({box,items,current:i,act,phase,mode,info})
   else el('.wbTop select').value=i.ep||'E0'
   el('#wbZoom').hidden=mode!=='Граф'
  }
  dirtyQ=false;if(!qt)externalDirty=false
  right().innerHTML=title(i.name)+mt(i.kind+' / '+i.id)+card(i.kind==='Эпизод'?h(v.choice.prompt):i.kind==='Ветка'?h(expr(v.when)):h(v.description||i.name))
  if(i.path)right().innerHTML+=B(qt?'Связанный текст ↗':'В SancrText','launch')
  if(i.kind==='Квест')questForm(v,true)
  else if(i.kind==='Ветка')groupForm(v,true)
  else if(i.kind==='Эпизод')right().innerHTML+=B('Добавить ветку','newgroup')+'<p>Штатные варианты</p>'+v.choice.options.map((o,n)=>'<details><summary>'+h(o.id)+'</summary>'+h(o.label)+card(h(o.outcome))+'<pre>'+h(str({flags:o.flags,flag:o.flag,flagsIf:o.flagsIf,outcomeIf:o.outcomeIf,effects:o.effects}))+'</pre></details>').join('')
  else if(i.kind==='Диалог')right().innerHTML+=B('＋ Ответ / переход','dialog')+'<pre>'+h(str(v))+'</pre>'
  else right().innerHTML+='<pre>'+h(str(v))+'</pre>'
  let rows=v.beats||v.lines||[],answers=v.choice?.options||v.options||Object.entries(v.branches||{}).map(([id,b])=>({id,label:b.title,outcome:b.steps.join('\n')}))
  let cols=answers.map(a=>[a.label||a.text||a.id,expr(a.when)+(a.condition?' · '+a.condition:''),[a.flag,...(a.flags||[]),...(a.flagsIf||[]).map(r=>r.hasFlag+' → '+r.flags)].filter(Boolean).join(', '),a.target||a.to||'По порядку',a.later?.episode||'',a.outcome||a.later?.text||a.outcomeIf?.map(r=>r.outcome).join(' · ')||''])
  if(mode==='Граф'&&!qt&&i.kind!=='Черновик'){
   SpeechDesk.graph({i,answers,rows,info,layout,box,saveLayout,act,allow,expr,groups:groups(),eps:eps(),update:n=>{dirtyQ=externalDirty=!!n;flag()}})
  }else if(mode==='Граф')graph(i,answers,rows)
  else if(mode==='Игрок'){
   simulator(i)
  }else if(mode==='Дерево')main().innerHTML='<div class="pad">'+title(i.name)+rows.map(r=>card(h(r.speaker)+' · '+h(r.text))).join('')+answers.map(a=>'<details open><summary>'+h(a.id+' · '+(a.label||a.text||''))+'</summary><pre>'+h(str(a))+'</pre></details>').join('')+'</div>'
  else main().innerHTML='<div class="pad"><table><tr>'+['Ответ','Условия','Флаги','Цель','Позже','Исход'].map(k=>'<th>'+k+'</th>').join('')+'</tr>'+cols.map(row=>'<tr>'+row.map(x=>'<td>'+h(x)+'</td>').join('')+'</tr>').join('')+'</table></div>'
  if(!qt){
   if(mode!=='Граф'&&i.kind==='Диалог'){
    let raw=el('pre',right());if(raw)right().append(Workbench.advanced(raw))
   }
   foot().innerHTML='<b>Связи</b>　Вариантов · '+answers.length+'　 Привязок · '+info.sources+'　'+B('Дополнительно','wbInfo')
   return
  }
  foot().innerHTML='<b>Связи</b>　'+h(i.path)+'　·　'+answers.length+' вариантов　·　'+info.sources+' привязок документа'+mt(R.issues.map(x=>x.code+' '+x.found).join(' • '))+(info.issues.length?h(str(info.issues)):'')
 }
 function simulator(i){
  let flags=new Set(),picks=new Map(),route='',history=[],episode=null,epStart=i.ep,currentNode=i.v
  const test=c=>!c?.length||c.some(row=>row.every(k=>k.startsWith('!')?!flags.has(k.slice(1)):flags.has(k)))
  const panes=x=>x.map(r=>card((data().characters[r.speaker]?'<b>'+h(data().characters[r.speaker].name)+'</b>　':'')+h(r.text))).join('')
  function offer(text,options){
   main().innerHTML='<div class="pad">'+text+options.map(([label,fn],n)=>'<p>'+B(label,'sim:'+n)+'</p>').join('')+'<hr>'+B('Сначала','simReset')+'</div>'
   for(let b of els('[data-act^="sim:"]'))b.onclick=e=>{e.stopPropagation();options[Number(b.dataset.act.slice(4))][1]()}
   el('[data-act="simReset"]').onclick=e=>{e.stopPropagation();reset()}
   main().scrollTop=0
  }
  function dialogue(v){
   offer(panes(v.lines||[]),(v.options||[]).filter(o=>!o.condition&&o.to!=='!ancestor_memory').map(o=>[o.label,()=>{const dest=data().scenario[o.to];if(dest)dialogue(dest);else offer(card(h(o.label)),[])}]))
  }
  function go(id,from=''){
   episode=eps().find(e=>e.id===id);if(!episode)return
   let extra=[],skip=!!from
   for(let g of groups()){
    let chosen=picks.get(g.id)||[]
    for(let o of chosen)if(o.later?.episode===id&&test(o.later.when))extra.push({text:o.later.text})
    if(g.id===from)skip=false
    const parents=groups().filter(p=>p.options.some(o=>o.next===g.id))
    if(parents.length&&!parents.some(p=>picks.get(p.id)?.some(o=>o.next===g.id)))continue
    if(skip||g.episode!==id||!chosen.length&&!test(g.when))continue
    if(!g.options.length){extra.push(...g.lines);continue}
    const outcomes=chosen.flatMap(o=>[...(o.outcome?[{text:o.outcome}]:[]),...o.reply||[]])
    const active=g.options.filter(o=>!chosen.includes(o)&&test(o.when))
    if(active.length&&!chosen.some(o=>!o.optional)){
     const actions=active.map(o=>[o.label,()=>{picks.set(g.id,[...chosen,o]);for(let f of [...o.flags,...(o.reply||[]).flatMap(l=>l.flags||[])])flags.add(f);go(id,from)}])
     if(active.every(o=>o.optional))actions.push(['Продолжить',()=>{picks.set(g.id,[...chosen,{}]);go(id,from)}])
     offer(panes([...extra,...g.lines,...outcomes])+title(g.title),actions);return
    }
    extra.push(...outcomes)
   }
   offer(panes([...extra,...episode.beats])+title(episode.choice.prompt),episode.choice.options.map(o=>[o.label,()=>{
    if(o.flag)flags.add(o.flag)
    for(let f of o.flags||[])flags.add(f)
    for(let r of o.flagsIf||[])if(flags.has(r.hasFlag))for(let k of r.flags)flags.add(k)
    const result=o.outcomeIf?.find(r=>flags.has(r.hasFlag))?.outcome||o.outcome
    let dest=eps()[eps().indexOf(episode)+1]?.id
    for(let g of groups().filter(g=>g.episode===episode.id))for(let a of picks.get(g.id)||[])if(a.target&&test(a.jumpIf))dest=a.target
    offer(card(h(result)),dest&&!episode.encounter?[['Продолжить',()=>go(dest)]]:[])
   }]))
  }
  function reset(){
   flags=new Set(els('#simflags input:checked').map(b=>b.value));picks.clear()
   if(epStart)go(epStart,i.kind==='Ветка'?i.id:'')
   else if(i.kind==='Диалог')dialogue(currentNode)
   else if(i.kind==='Квест')offer(title(i.name)+card(h(currentNode.description)),Object.values(currentNode.branches||{}).map(b=>[b.title,()=>offer(panes(b.steps.map(text=>({text}))),[])]))
   else offer('',[])
  }
  right().innerHTML=title('Условия просмотра')+mt('Симуляция текста и флагов до первого боя. Проверки ресурсов и действия NPC проверяйте в игре. Настройки не записываются.')+'<div id="simflags">'+Object.keys(info.flags).map(k=>'<label><input type="checkbox" value="'+h(k)+'"> '+h(k)+'</label>').join('')+'</div>'
  el('#simflags').onchange=reset;reset()
 }
 function graph(i,answers,rows){
  main().innerHTML='<div id="qcanvas"><div id="qworld"><svg></svg></div></div><nav class="zoom">'+B('−','minus')+B('100%','one')+B('+','plus')+B('Вписать','fit')+B('Разложить','arrange')+'<small id="pct"></small></nav>'
  const canvas=el('#qcanvas'),world=el('#qworld'),svg=el('svg',world),nodes=[],lines=[],v=i.v,places=(layout.positions??={})[i.key]??={}
  function node(k,top,txt,x,y,kind='',parent=null,link=''){
   let n=document.createElement('button');n.className='qnode '+kind;n.innerHTML=mt(top)+'<span>'+h(txt)+'</span>';n.title=top+'\n'+txt
   world.append(n)
   const obj={n,k,x:places[k]?.x??x,y:places[k]?.y??y}
   nodes.push(obj);if(parent)lines.push([parent,obj,kind])
   n.onpointerdown=e=>{e.stopPropagation();let a=obj.x,b=obj.y;drag(e,t=>{obj.x=a+(t.clientX-e.clientX)/z;obj.y=b+(t.clientY-e.clientY)/z;places[k]={x:obj.x,y:obj.y};paintLines()})}
   n.onclick=()=>{
    n.focus()
    const pos=answers.findIndex(a=>a.id===k)
    const source=i.kind==='Эпизод'?v.choice?.id:i.kind==='Ветка'||i.kind==='Диалог'?i.id:''
    foot().innerHTML='<b>'+h(top)+'</b>　'+h(txt)+(link?B('Открыть','sel:'+link):'')+(!qt&&source&&pos>=0?B('Поля выбора ↗','fields:'+pos+':'+source):'')
   }
   n.ondblclick=()=>{if(link)act('sel:'+link);else editFocus()}
   return obj
  }
  let mid=Math.max(0,(answers.length-1)*91)
  const begin=node('begin',i.id,i.name,0,mid),ask=node('ask','Общая реплика',rows.map(x=>x.text).join(' ')||v.description||v.title,268,mid,'',begin)
  answers.forEach((a,j)=>{
   const y=j*182,k=a.id||String(j)
   const b=node(k,k+(a.optional?' · необяз.':'')+' · '+expr(a.when),a.label||a.text||a.id,536,y,'answer',ask)
   const end=node(k+'-out',([a.flag,...a.flags||[],...(a.reply||[]).flatMap(l=>l.flags||[])].filter(Boolean).join(', ')||'Исход')+' → '+(a.next||a.target||a.to||'далее'),[a.outcome,...(a.reply||[]).map(l=>l.text)].filter(Boolean).join(' → ')||a.to||'Продолжить',804,y,'',b,a.next?'Ветка/'+a.next:a.target?'Эпизод/'+a.target:a.to&&data().scenario[a.to]?'Диалог/'+a.to:'')
   if(a.later)node(k+'-later',a.later.episode+' · '+expr(a.later.when),a.later.text,1072,y,'later',end,'Эпизод/'+a.later.episode)
   for(const r of a.outcomeIf||[])node(k+'-if',r.hasFlag,r.outcome,1072,y,'later',end)
  })
  if(i.kind==='Эпизод')groups().filter(g=>g.episode===i.id).forEach((g,j)=>node('g'+j,'До основного выбора',g.title,0,j*136,'later',begin,'Ветка/'+g.id))
  function paintLines(){
   for(let {n,x,y} of nodes){n.style.left=x+'px';n.style.top=y+'px'}
   svg.innerHTML=lines.map(([a,b,k])=>{let x=a.x+220,y=a.y+a.n.offsetHeight/2,t=b.y+b.n.offsetHeight/2;return '<path d="M'+x+' '+y+' C '+(x+32)+' '+y+' '+(b.x-32)+' '+t+' '+b.x+' '+t+'" fill="none" stroke="'+(k==='later'?'#d3ad69':'#5f9b9e')+'" stroke-width="2" '+(k==='later'?'stroke-dasharray="6 4"':'')+'/>'}).join('')
  }
  let x=0,y=0,z=1
  function move(){world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';el('#pct').textContent=Math.round(z*100)+'%'}
  function fit(){
   const l=Math.min(...nodes.map(n=>n.x)),t=Math.min(...nodes.map(n=>n.y)),w=Math.max(...nodes.map(n=>n.x+220))-l,r=Math.max(...nodes.map(n=>n.y+n.n.offsetHeight))-t
   z=Math.max(.12,Math.min(1.1,(canvas.clientWidth-48)/w,(canvas.clientHeight-70)/r));x=(canvas.clientWidth-w*z)/2-l*z;y=(canvas.clientHeight-46-r*z)/2-t*z;move()
  }
  function zoom(a,b,c){let old=z;z=Math.max(.1,Math.min(z*a,3));x=b-(b-x)*z/old;y=c-(c-y)*z/old;move()}
  canvas.onwheel=e=>{e.preventDefault();let r=canvas.getBoundingClientRect();zoom(e.deltaY>0?.88:1/.88,e.clientX-r.left,e.clientY-r.top)}
  canvas.onpointerdown=e=>{let a=x,b=y;drag(e,t=>{x=a+t.clientX-e.clientX;y=b+t.clientY-e.clientY;move()})}
  for(let b of els('.zoom button'))b.onclick=e=>{e.stopPropagation();const k=b.dataset.act;if(k==='arrange'){delete layout.positions[i.key];saveLayout();draw()}else if(k==='fit')fit();else zoom(k==='one'?1/z:k==='plus'?1.2:.83,canvas.clientWidth/2,canvas.clientHeight/2)}
  paintLines();fit()
 }
 function condition(name,key,rows=[]){
  const flags=Object.keys(info.flags)
  return '<details class="conds" data-cond="'+key+'"><summary>'+h(name)+' · <code>'+h(expr(rows))+'</code></summary><div>'+rows.map(r=>conditionRow(r)).join('')+'</div>'+B('＋ ИЛИ','or')+'<datalist id="flags-'+key+'">'+flags.map(f=>'<option>'+h(f)+'</option>').join('')+'</datalist></details>'
 }
 function conditionRow(row){return '<div class="qand">'+row.map(clause).join('')+B('＋ И','and')+'</div>'}
 function clause(f){return '<div class="qrow"><select style="width:80px"><option value="">Есть</option><option value="!" '+(f.startsWith('!')?'selected':'')+'>НЕТ</option></select><input placeholder="ID флага" value="'+h(f.replace(/^!/,''))+'">'+B('×','uncheck')+'</div>'}
 function conditions(t){
  let a={}
  for(let d of els('.conds',t)){
   a[d.dataset.cond]=els('.qand',d).map(row=>els('.qrow',row).map(v=>el('select',v).value+el('input',v).value.trim())).filter(r=>r.length)
   el('code',d).textContent=expr(a[d.dataset.cond])
  }
  return a
 }
 const identifier=field=>qt?field:'<details class="wbAdvanced"><summary>Дополнительно</summary>'+field+'</details>'
 const newOption=()=>({id:'answer_'+fresh(),label:'',flags:[]})
 function optionForm(o,n){
  return '<details class="answerForm card" data-n="'+n+'" '+(!o.label?'open':'')+'><summary>'+h(o.label||'Новый ответ')+'</summary>'+identifier(F('ID варианта','id',o.id))+F('Ответ игрока','label',o.label,'area')+F('Необязательная тема ','optional',o.optional,'check')+F('Установить флаги через пробел','flags',(o.flags||[]).join(' '))+condition('Условие показа','when',o.when)+F('Результат','outcome',o.outcome,'area')+F('Прямой маршрут','target',o.target||'',{'':'По порядку',...episodes()})+condition('Условие перехода','jumpIf',o.jumpIf)+F('Отложить до','future',o.later?.episode||'',{'':'Нет',...episodes()})+F('Будущее последствие','delayed',o.later?.text,'area')+condition('Условие события','laterIf',o.later?.when)+'<details><summary>Изменения ресурсов</summary>'+['unity','frost','faith','time','insight'].map(k=>F(k,'ef_'+k,o.effects?.[k]??'')).join('')+'</details><nav>'+B('↑','up')+B('↓','down')+B('Удалить','remove')+'</nav></details>'
 }
 function beatForm(r,n){return '<div class="beatForm card" data-n="'+n+'">'+F('Говорящий','speaker',r.speaker,role())+F('Общая реплика','text',r.text,'area')+B('↑','up')+B('↓','down')+B('×','remove')+'</div>'}
 function groupForm(g,existing){
  lastForm={g,existing}
  let t=right()
  t.innerHTML=title(existing?'Сюжетная ветка':'Новая сцена')+mt('Один основной ответ. Дополнительные темы можно пропустить.')+'<div id="baseForm">'+identifier((existing?mt(g.id):F('ID','id',g.id)))+F('Вопрос игроку','title',g.title)+F('Флаги чекпоинта','record',(g.checkpoint?.flags||[]).join(' '))+F('Ресурсы чекпоинта','recordRes',(g.checkpoint?.resources||[]).join(' '))+F('Эпизод','episode',g.episode,episodes())+F('Связанный квест','quest',g.quest||'',{'':'Нет',...Object.fromEntries(Object.entries(data().quests).map(([k,v])=>[k,v.title]))})+condition('Доступность','when',g.when)+'</div><div id="beats">'+g.lines.map(beatForm).join('')+'</div>'+B('＋ Реплика','beat')+'<div id="answers">'+g.options.map(optionForm).join('')+'</div>'+B('＋ Ответ','answer')+'<hr><nav>'+B('Проверить и сохранить','savegroup','go')+(existing?B('Удалить ветку','delete'):'')+'</nav>'
  wireConditions(t)
  t.parentNode.scrollTop=0
 }
 function wireConditions(t){
  for(let d of els('.conds',t)){
   let list=el('datalist',d);list.id='fl_'+fresh()
   for(let a of els('input',d))a.setAttribute('list',list.id)
   d.oninput=()=>{conditions(d.parentNode);dirtyQ=true}
  }
 }
 function groupOp(){
  let {g,existing}=lastForm,t=el('#baseForm'),v={...g,...vals(t),...conditions(t)}
  if(v.record||v.recordRes)v.checkpoint={flags:words(v.record),resources:words(v.recordRes)}
  else delete v.checkpoint
  delete v.record;delete v.recordRes
  v.lines=els('.beatForm').map(b=>({...g.lines[b.dataset.n],...vals(b)}))
  v.options=els('.answerForm').map(b=>{
   let z=vals(b),cond=conditions(b),prev=g.options[b.dataset.n],o={...prev,id:z.id,label:z.label,optional:z.optional,flags:words(z.flags),outcome:z.outcome,when:cond.when,target:z.target,jumpIf:cond.jumpIf,effects:{}}
   for(let k in z)if(k.startsWith('ef_')&&z[k]!=='')o.effects[k.slice(3)]=Number(z[k])
   if(z.future)o.later={...prev?.later,episode:z.future,text:z.delayed,when:cond.laterIf}
   else delete o.later
   return o
  })
  return {type:'group',id:v.id,value:v,existing}
 }
 const dialogs=()=>Object.fromEntries(Object.entries(scenes()).filter(([k])=>data().scenario[k]))
 function dialogForm(){
  right().innerHTML=title(qt?'Ответ · '+current().id:'Новый ответ')+'<div id="dlg">'+identifier(F('ID ответа','id','link_'+fresh()))+F('Ответ игрока','label','', 'area')+F('Необязательный ','optional',false,'check')+F('Целевой диалог','target','',{'':'Назначьте цель',...dialogs()})+'<details><summary>Промежуточная сцена</summary>'+F('ID новой сцены · пусто для прямой связи','scene')+F('Говорящий','speaker','narrator',role())+F('Текст','text','','area')+F('Кнопка продолжения','forward')+'</details></div>'+B('Проверить и сохранить','savedialog','go')
 }
 function goal(v={}){
  return '<div class="goal card">'+F('Цель','text',v.text)+F('Необязательная ','optional',v.optional,'check')+condition('Выполнена','when',v.when)+B('Убрать цель','delgoal')+'</div>'
 }
 function journalForm(v){
  if(['beer_for_hird','old_men'].includes(v.id))return ''
  let r=v.journalRule||{}
  return '<details id="qjournal"><summary>Игровой журнал</summary>'+F('Включить по флагам ','enable',!!v.journalRule,'check')+mt('Флаги устанавливаются в ответах веток. После последней обязательной цели применяется условие завершения.')+'<div id="rules">'+condition('Доступность','start',r.start)+condition('Завершение','finish',r.finish)+'</div><div id="goals">'+(r.steps||[]).map(goal).join('')+'</div>'+B('＋ Цель','goal')+'</details>'
 }
 function routeForm(id,b){return '<div class="questRoute card">'+identifier(F('ID маршрута','id',id))+F('Название','title',b.title)+F('Цели по строкам','steps',b.steps.join('\n'),'area')+'</div>'}
 function questForm(v,existing){
  if(v.journalRule?.episode){
   right().innerHTML=title(v.title)+mt(v.description)+(qt?mt('Фазы доступны в QuestMaker_ST'):B('Открыть в Эпизодах','episodequest:'+v.id,'go'));return
  }
  lastForm={v,existing}
  const draft=info.drafts[v.id]||{}
  right().innerHTML=title(existing?'Карточка квеста':'Новый квест')+'<div id="questForm">'+identifier((existing?mt(v.id):F('ID','id',v.id)))+F('Название','title',v.title)+F('Описание','description',v.description,'area')+F('Авторская заметка','notes',info.notes[v.id]||'','area')+'</div>'+journalForm(v)+'<div id="routes">'+Object.entries(v.branches||{}).map(([k,r])=>routeForm(k,r)).join('')+'</div>'+B('＋ Маршрут','addroute')+(v.secretEnding?card(h(v.secretEnding.title)+mt(v.secretEnding.requires)):'')+'<details id="plan"><summary>Сценарный план · черновик</summary><p class="warn">Требуется реализация в игровом движке. Эти поля не меняют игровые события.</p>'+Object.entries({start:'Эпизод и сцена старта',goals:'Обязательные этапы',optional:'Дополнительные цели',locks:'Исключающие пути',flags:'Флаги начала, этапов, завершения',requires:'Условия доступности и завершения',items:'Предметы и расходы',npc:'NPC, отношения и диалоги',after:'Бои и события после завершения'}).map(([k,l])=>F(l,k,draft[k]||'','area')).join('')+'</details>'+mt('Штатные маршруты исполняются обработчиками проекта. Для новых квестов настройте условия журнала. Новые маршруты без привязки к событиям остаются описаниями.')+'<nav>'+B('Проверить и сохранить','savequest','go')+'</nav>'
  wireConditions(right());right().parentNode.scrollTop=0
 }
 function questOps(){
  let {v,existing}=lastForm,{id=v.id,title,description,notes}=vals(el('#questForm')),branches={}
  for(let b of els('.questRoute')){
   let r=vals(b);if(Object.hasOwn(branches,r.id)||['__proto__','constructor'].includes(r.id))throw Error('Повтор ID маршрута')
   branches[r.id]={title:r.title,steps:r.steps.split('\n').filter(Boolean)}
  }
  const ops=[{type:'quest',id,existing,value:{title,description,branches},notes}]
  if(v.episodeId&&!existing)ops[0].value.episodeId=v.episodeId
  if(el('#qjournal')&&vals(el('#qjournal')).enable)ops[0].value.journalRule={...conditions(el('#rules')),steps:els('.goal').map(b=>({...vals(b),...conditions(b)}))}
  else if(v.journalRule)ops[0].value.disableRule=true
  let plan=vals(el('#plan'));if(Object.values(plan).some(Boolean)||info.drafts[id])ops.push({type:'draft',id,value:plan})
  return ops
 }
 function setPhase(n){phase=n;paint()}
 async function loadFile(f){
  if(!f)return
  if(f.size>12000000)throw Error('Файл больше 12 МБ')
  banner('Читаю абзацы и сверяю с проектом…')
  const s=await new Promise((ok,no)=>{const a=new FileReader();a.onload=()=>ok(a.result.split(',')[1]);a.onerror=no;a.readAsDataURL(f)})
  doc=await api('qmParse',{name:f.name,data:s})
  earlier=[];again=[]
  idx=doc.blocks.findIndex(b=>b.kind!=='Синтаксис');if(idx<0)idx=0
  for(let b of doc.blocks){
   b.op={id:b.id,type:'line',path:b.textTargets.length===1?b.textTargets[0]:'',text:b.text,mode:b.kind==='Вариант'?'answer':['Диалог','Повествование'].includes(b.kind)&&!b.known?'insert':'draft',scene:b.scene,speaker:b.speaker,at:-1,optional:b.optional,direct:b.direct,group:b.group||'scene_'+b.id.slice(2,12),target:b.goals.at(-1)||'',flags:b.flags.join(' '),reviewed:false,when:[]}
  }
  setPhase(2)
 }
 function wizard(){
  el('.stage').innerHTML=['Документ','Анализ','Сопоставление','Предпросмотр','Подтверждение'].map((l,i)=>'<span class="'+(phase===i+1?'current':'')+'">'+(i+1)+'　'+l+'</span>').join('')
  if(phase===1){
   rail().innerHTML=title('Источник')+mt('DOCX · TXT · MD')
   main().innerHTML='<div class="pad">'+title('Открыть рукопись')+card('Выберите локальный документ. До подтверждения проект не меняется.')+'<input id="qfile" type="file" accept=".docx,.txt,.md"></div>'
   right().innerHTML=title('Перед записью')+mt('Проверьте персонажей, цели, условия и скрытые указания. Неразобранные инструкции можно оставить в черновике.')
   el('#qfile').onchange=e=>loadFile(e.target.files[0]).catch(e=>banner(e.message))
   foot().innerHTML=mt('Документ обрабатывается локально. Предел 12 МБ.')
   return
  }
  if(phase>=4){receipt();return}
  rail().innerHTML='<input id="qsearch" placeholder="Поиск по абзацам…"><div id="paragraphs"></div>'
  el('#qsearch').oninput=paragraphs
  paragraphs()
  if(phase===2){
   main().innerHTML='<div class="pad">'+title(doc.file)+mt(doc.paragraphs+' абзацев · SHA-256 '+doc.sha256)+doc.warnings.map(x=>card(h(x))).join('')+Object.entries(doc.counts).map(([k,n])=>card('<b>'+n+'</b>　'+h(k))).join('')+'</div>'
   right().innerHTML=title('Требуют проверки')+card(doc.blocks.filter(b=>!b.scene).length+' без однозначной сцены')+card(doc.blocks.filter(b=>b.known).length+' уже в проекте')+card(doc.blocks.filter(b=>b.duplicate).length+' ранее импортированы')+B('Сопоставление →','map','go')+B('Скачать анализ','analysis')
   foot().innerHTML=mt('Служебное вступление исключено из импорта. Откройте любой абзац слева для точной привязки.')
  }else mapping()
 }
 function paragraphs(){
  let q=el('#qsearch').value.toLowerCase(),prev=el('#paragraphs').parentNode.parentNode.scrollTop
  el('#paragraphs').innerHTML=doc.blocks.map((b,n)=>b.kind==='Синтаксис'||!(b.raw+' '+b.kind).toLowerCase().includes(q)?'':B((b.op.reviewed?'✓ ':'')+'§'+b.paragraph+' · '+b.kind+'　'+b.raw.slice(0,51),'para:'+n,n===idx?'sel':'',b.duplicate)).join('')
  el('#paragraphs').parentNode.parentNode.scrollTop=prev
 }
 function mapping(){
  const b=doc.blocks[idx],o=b.op
  main().innerHTML='<div class="pad">'+title('§ '+b.paragraph+'　'+b.kind)+mt(b.section+' · '+b.style+' '+b.table+' '+b.number)+card(h(b.raw))+'<b>Сопоставление · '+h(b.confidence)+'</b>'+mt(b.why.join(' • '))+mt([...b.relatedPeople,...b.itemHints||[],b.episodeHint||'',...b.sectionHints||[],...b.relatedQuests,...b.relatedFlags,...b.textTargets,...b.breaks||[]].join(' · '))+(b.segments.length>1?'<details open><summary>Части одной реплики</summary>'+b.segments.map((x,j)=>'<div>'+B('Скрыть '+(j+1),'hidepart:'+j)+' '+h(x)+'</div>').join('')+'</details>':'')+(b.terms.length?mt('Словарь · '+b.terms.join(', ')):'')+b.candidates.map(c=>card(h(c.scene+' / '+c.at+' · '+c.sample))).join('')+(b.hidden.length?title('Скрытые указания')+b.hidden.map(v=>card(h(v.kind+' · '+v.text))).join('')+mt('Не исполняются автоматически. Проверьте логику в ветке.'):'')+'<div id="adjacent"></div></div>'
  right().innerHTML=title('Размещение')+mt(b.duplicate?'Повторная вставка заблокирована':b.known?'Этот текст найден в проекте':'Выбор подтверждается для каждого абзаца')+F('Действие','mode',o.mode,{insert:'Вставить реплику',replace:'Заменить реплику',field:'Поле раздела или каталога',group:'Общий текст ветки',answer:'Ответ ветки',reply:'Переход между диалогами',checkpoint:'Чекпоинт группы',draft:'Черновик • только автору'})+F('Сцена / эпизод','scene',o.scene,{'':'Выберите…',...scenes()})+F('Говорящий','speaker',o.speaker,role())+F('Видимый текст · | означает разрыв','text',o.text,'area')+'<div id="targetField"></div><div id="replyDest">'+F('Следующий диалог','to',o.to||'',{'':'Выберите…',...dialogs()})+'</div><div id="qcheck">'+F('Фиксировать ресурсы','resources',o.resources||'')+mt('faith · unity · frost · time · insight')+'</div><div id="qpos">'+F('Индекс с 0 · −1 в конец','at',o.at)+'</div><div id="qgroup">'+F('ID группы','group',o.group)+'<div id="qanswer">'+F('Необязательный ','optional',o.optional,'check')+F('Прямой переход ','direct',o.direct,'check')+F('Назначение','target',o.target,{'':'По порядку',...episodes()})+F('Флаги через пробел','flags',o.flags)+F('Результат','outcome',o.outcome,'area')+condition('Условие ответа','when',o.when)+F('Последствие в','future',o.future||'',{'':'Нет',...episodes()})+F('Текст последствия','delayed',o.delayed,'area')+'</div></div><nav>'+B(o.reviewed?'Исключить':'Проверил · включить','select','go',b.duplicate||b.kind==='Синтаксис')+B('↑','earlier')+B('↓','later')+'</nav>'
  wireConditions(right())
  function update(e){
   if(e)rememberDoc()
   if(el('[data-key="mode"]').value==='field'&&!el('#targetField select')){
    const fields=Object.entries(doc.fields||state.text).sort(([a],[c])=>Number(b.suggestions?.includes(c))-Number(b.suggestions?.includes(a)))
    el('#targetField').innerHTML=F('Штатный путь','path',o.path,{'':'Выберите поле…',...Object.fromEntries(fields.map(([k,v])=>[k,(b.suggestions?.includes(k)?'★ ':'')+k+' · '+v.slice(0,40)]))})
   }
   Object.assign(o,vals(right()),{when:conditions(right()).when})
   el('#targetField').hidden=o.mode!=='field'
   el('[data-key="scene"]').parentNode.hidden=o.mode==='field'
   el('[data-key="speaker"]').parentNode.hidden=!['insert','replace','group'].includes(o.mode)
   el('#replyDest').hidden=o.mode!=='reply';el('#qcheck').hidden=o.mode!=='checkpoint';el('[data-key="text"]').parentNode.hidden=o.mode==='checkpoint';el('#qgroup').hidden=!['group','answer','checkpoint','reply'].includes(o.mode);el('#qanswer').hidden=o.mode==='group'
   for(let field of els('#qanswer>label,#qanswer>details'))field.hidden=o.mode!=='answer'&&!((o.mode==='checkpoint'&&el('[data-key="flags"]',field))||(o.mode==='reply'&&el('[data-key="optional"]',field)))
   el('[data-key="group"]').parentNode.hidden=o.mode==='reply'
   el('#qpos').hidden=!['insert','replace'].includes(o.mode)
   const arr=eps().find(e=>e.id===o.scene)?.beats||data().scenario[o.scene]?.lines||[],at=+o.at===-1?arr.length:+o.at
   if(o.mode==='field'){el('#adjacent').innerHTML=mt(o.path)+card('<div class="old">'+h((doc.fields||state.text)[o.path])+'</div><div class="new">'+h(o.text)+'</div>');return}
   el('#adjacent').innerHTML='<hr>'+mt(o.mode==='draft'?'Только в .questmaker':(episodes()[o.scene]?'episodes/':'scenario/')+o.scene+' / '+(o.mode==='answer'||o.mode==='group'?o.group:at))+card(mt(arr[at-1]?.text||'Начало')+'<div class="new">'+h(['draft','checkpoint'].includes(o.mode)?'Скрыто от игрока':o.text.replaceAll('|','\n'))+'</div>'+mt(arr[at+(o.mode==='replace'?1:0)]?.text||'Конец'))
  }
  right().oninput=update;update()
  foot().innerHTML='<nav>'+B('← Анализ','backanalysis')+B('↶','localUndo')+B('↷','localRedo')+B('‹','prev','',idx===0)+B('›','next','',idx>=doc.blocks.length-1)+'<span>Выбрано '+doc.blocks.filter(x=>x.op.reviewed).length+'</span><span class="qfill"></span>'+B('Предпросмотр и diff','preview','go')+'</nav>'
 }
 function recordDoc(){return {idx,state:doc.blocks.map(b=>[b.id,clone(b.op)])}}
 function rememberDoc(){
  earlier.push(recordDoc());if(earlier.length>20)earlier.shift();again=[]
 }
 function rewindDoc(redo){
  const from=redo?again:earlier,to=redo?earlier:again
  if(!from.length)return
  to.push(recordDoc())
  const frame=from.pop(),by=new Map(doc.blocks.map(b=>[b.id,b]))
  doc.blocks=frame.state.map(([k,o])=>{let b=by.get(k);b.op=o;return b})
  idx=frame.idx;paragraphs();mapping()
 }
 function collect(){
  const arr=doc.blocks.filter(b=>b.op.reviewed).map(b=>{let v=clone(b.op);v.flags=words(v.flags);v.resources=words(v.resources||'');v.at=Number(v.at);if(v.future)v.later={episode:v.future,text:v.delayed};return v})
  if(!arr.length)throw Error('Включите хотя бы один проверенный абзац')
  return arr
 }
 const auth=()=>({revision:R.revision,stamp:info.stamp})
 function printDiff(d){
  return d.map(x=>'<details open><summary>'+h(x.path)+'</summary><div class="old">− '+h(str(x.before))+'</div><div class="new">+ '+h(str(x.after))+'</div></details>').join('')
 }
 async function preview(next){
  if(qt&&dirty())throw Error('Сначала сохраните открытые изменения SancrText. Рукопись пока не записана.')
  ops=clone(next)
  const res=await api('qmPreview',{...auth(),ops})
  if(!res.token){banner(res.issues.length?str(res.issues):'Изменений нет');return}
  lastAction=phase===3?'doc':'form'
  lastForm={...lastForm,main:main().innerHTML}
  pending=res;setPhase(4)
 }
 function receipt(){
  let done=phase===6
  rail().innerHTML=title(done?'Записано':phase===4?'Предпросмотр':'Подтверждение')+card(ops.length+' операций\n'+pending.diff.length+' изменений')+ops.map(a=>mt(a.type==='episodes'?'Изменено полей · '+a.changes.length:a.id+' → '+(a.scene||a.type))).join('')+B('Скачать diff','diff')
  main().innerHTML='<div class="pad">'+(lastAction==='doc'?title('Видимый текст')+ops.filter(a=>!['draft','checkpoint'].includes(a.mode)).map(a=>card(h(a.text.replaceAll('|','\n')))).join(''):'')+title(done?'Фактические изменения':'Изменения проекта')+printDiff(pending.diff)+'</div>'
  right().innerHTML=title('Диагностика')+(pending.issues?.length?'<pre>'+h(str(pending.issues))+'</pre>':card('Блокирующих ошибок нет'))+(done?card('Копия · '+h(pending.backup))+B('К проекту','finish','go')+B('Отменить запись','undo'):phase===4?B('К подтверждению','confirm','go'):F('Согласовано. Создать ZIP и записать изменения ','ok',false,'check')+B('Применить','commit','go'))+'<p>Для Godot после записи потребуется новая генерация проекта.</p>'
  foot().innerHTML=done?mt('Сохранено. Проверьте проект и сохраните резервную копию.'):B('Назад','back')+mt('До применения открытые файлы не изменяются.')
 }
 async function commit(k){
  if(qt&&dirty())throw Error('Есть несохранённые изменения SancrText.')
  if(k==='commit'&&(phase!==5||!vals(right()).ok))throw Error('Отметьте согласование после просмотра diff.')
  if(k!=='commit'&&!confirm(k==='undo'?'Отменить предыдущую запись с созданием копии?':'Вернуть предыдущую запись с созданием копии?'))return
  busy=true;banner('Сборка, проверка и резервная копия…')
  try{
   const result=await api(k==='commit'?'qmCommit':k==='undo'?'qmUndo':'qmRedo',{...auth(),confirm:true,token:pending?.token})
   const opened=ops.find(a=>a.type==='group'||a.mode==='group'||a.mode==='answer')
   if(opened)sel='Ветка/'+(opened.group||opened.id)
   const keep=box,oldDoc=doc,action=lastAction
   dirtyQ=false;externalDirty=false
   await refresh()
   if(qt){box=keep;info=await api('qmInfo');list()}
   doc=oldDoc;lastAction=k==='commit'?action:'form';pending=result;setPhase(6)
  }finally{busy=false}
 }
 function editFocus(){
  const fields=els('input,textarea,select',right())
  const field=qt?fields[0]:fields.find(e=>e.getClientRects().length)
  field?.focus()
 }
 function allow(){
  if(dirtyQ&&!confirm('Оставить несохранённую форму?'))return false
  if(!qt){SpeechDesk.reset();dirtyQ=externalDirty=false;flag()}
  return true
 }
 async function act(k,b){
  if(!qt&&!phase){
   if(k==='wbInfo')return report('Дополнительно',{поле:current().path,связи:info.issues,диагностика:R.issues})
   if(k==='wbSave'){
    if(SpeechDesk.count)return preview(SpeechDesk.job())
    const t=el('#dlg')?'savedialog':el('#baseForm')?'savegroup':el('#questForm')?'savequest':''
    return t?act(t):banner('Изменений нет')
   }
   if((k==='undo'||k==='redo')&&SpeechDesk.historyActive){
    SpeechDesk.history(k==='redo');draw();return
   }
   if(k==='validate'&&SpeechDesk.count){
    const res=await api('qmPreview',{...auth(),ops:SpeechDesk.job()})
    return banner(res.issues.length?str(res.issues):'Черновик прошёл проверку.')
   }
   if(['flags','dialog','delete'].includes(k)&&SpeechDesk.count)return banner('Сначала сохраните или отмените правки реплик.')
   if((k==='dialog'||k==='newgroup'||k==='newquest')&&getComputedStyle(box).getPropertyValue('--ins').trim()==='0px')resize('ins',320)
   if(['savegroup','savequest','savedialog'].includes(k)&&SpeechDesk.count)return banner('Сначала сохраните изменённые реплики через верхнее меню.')
  }
  if(!qt&&!phase&&SpeechDesk.count&&['goal','delgoal','addroute','addbeat','addanswer','or','and','drop','delete'].includes(k))return banner('Сначала завершите изменения реплик.')
  if(k.startsWith('episodequest:')&&!qt&&allow())return Episodes46.open('q:'+k.slice(13))
  if(k.startsWith('fields:')&&!qt&&allow()){
   const [,pos,id]=k.split(':')
   await Episodes46.open('d:'+id)
   document.getElementById('option'+pos)?.scrollIntoView({block:'start'})
   return
  }
  if(k==='episodes'&&!qt&&allow())return Episodes46.open(current()?.kind==='Диалог'?'d:'+current().id:current()?.kind==='Квест'?'q:'+current().id:current()?.ep?'e:'+current().ep:null)
  if(busy)return
  banner('')
  let parts=k.split(':'),a=parts[0],x=parts.slice(1).join(':')
  if(['exit','cancel','sel','mode','newquest','newgroup','import','undo','redo'].includes(a)&&!(phase===3&&['undo','redo'].includes(a))&&!allow())return
  if(a==='exit')return $('modal').close()
  if(a==='sel'){sel=x;tree();if(qt)draw();else paint();return}
  if(a==='mode'){mode=x;paint();return}
  if(a==='left'||a==='right'||a==='bottom'){
   let n={left:'side',right:'ins',bottom:'bottom'}[a];resize(n,parseFloat(getComputedStyle(box).getPropertyValue('--'+n))?0:({side:238,ins:336,bottom:95})[n]);saveLayout();return
  }
  if(a==='launch'){
   if(dirtyQ||qt&&dirty())throw Error('Сохраните изменения перед переходом. Открытая форма сохранена на экране.')
   const focus=qt?current().key.replace(/^Ветка\//,'branch/').replace(/^Эпизод\//,'episode/').replace(/^Диалог\//,'dialog/').replace(/^Квест\//,'quest/'):current().path
   await api('qmLaunch',{focus});foot().textContent='Открыто в отдельном окне. После внешних изменений обновите проект.';return
  }
  if(a==='flags'||a==='validate'){
   if(a==='validate'){const r=await api('qmPreview',{...auth(),ops:el('#baseForm')?[groupOp()]:el('#questForm')?questOps():[]});banner(r.issues.length?str(r.issues):'Граф прошёл проверку · '+groups().length+' групп. ST-LOCKED сохраняется.');return}
   main().innerHTML='<div class="pad">'+title('Словарь флагов')+Object.entries(info.flags).map(([k,v])=>card('<b>'+h(k)+'</b>'+mt('Запись · '+v.write.join(', '))+mt('Чтение · '+v.read.join(', ')))).join('')+'</div>';return
  }
  if(a==='dialog'){if(!qt&&dirtyQ&&!allow())return;return dialogForm()}
  if(a==='savedialog')return preview([{type:'dialog',parent:current().id,...vals(el('#dlg'))}])
  if(a==='goal'){el('#goals').insertAdjacentHTML('beforeend',goal());wireConditions(right());dirtyQ=true;return}
  if(a==='delgoal'){b.closest('.goal').remove();dirtyQ=true;return}
  if(a==='newgroup'||a==='newquest'){
   if(layout.ins===0)resize('ins',350)
   if(a==='newgroup')groupForm({id:'group_'+fresh(),title:'',episode:current()?.ep||'E1',quest:current()?.kind==='Квест'?current().id:'',mode:'single',lines:[],options:[newOption(),newOption()]},false)
   else if(!qt&&data().book){
    const episodeId=current()?.ep||'E0',prefix=info.episodes.prefixes[episodeId],num=episodeId.slice(1).padStart(3,'0')
    let j=1;while(j<100&&Object.keys(data().quests).some(i=>i.endsWith(num+String(j).padStart(2,'0'))))j++
    if(j>=100)throw Error('Заняты все номера квестов')
    questForm({id:prefix+num+String(j).padStart(2,'0'),episodeId,title:'',description:''},false)
   }else questForm({id:'quest_'+fresh(),title:'',description:''},false)
   editFocus();return
  }
  if(a==='savegroup'||a==='savequest')return preview(a==='savegroup'?[groupOp()]:questOps())
  if(a==='delete'){
   let i=current();if(i.kind!=='Ветка')return
   if(confirm('Удалить '+i.id+' и '+i.v.options.length+' ответов? Зависимости будут проверены перед записью.'))return preview([{type:'group',id:i.id,delete:true}])
   return
  }
  if(['or','and','uncheck','remove','up','down','answer','beat','addroute'].includes(a)){
   let row=b.closest('.answerForm,.beatForm')
   if(a==='or')b.previousElementSibling.insertAdjacentHTML('beforeend',conditionRow(['']))
   if(a==='and')b.insertAdjacentHTML('beforebegin',clause(''))
   if(a==='uncheck')b.closest('.qrow').remove()
   if(a==='remove'&&confirm('Убрать из формы?'))row.remove()
   if(a==='up'&&row.previousElementSibling)row.previousElementSibling.before(row)
   if(a==='down'&&row.nextElementSibling)row.nextElementSibling.after(row)
   if(a==='answer')el('#answers').insertAdjacentHTML('beforeend',optionForm(newOption(),-1))
   if(a==='beat')el('#beats').insertAdjacentHTML('beforeend',beatForm({speaker:'narrator',text:''},-1))
   if(a==='addroute')el('#routes').insertAdjacentHTML('beforeend',routeForm('path_'+fresh(),{title:'',steps:[]}))
   wireConditions(right());conditions(right());dirtyQ=true;if(!qt)externalDirty=true;return
  }
  if(a==='import'){if(qt&&dirty())throw Error('Сначала сохраните изменения SancrText.');doc=null;setPhase(1);el('#qfile').click();return}
  if(a==='cancel'||a==='finish'){
   if(!qt&&a==='cancel'&&ops[0]?.type==='episodes'&&phase>=4&&phase<6)return setPhase(0)
   if(!qt)externalDirty=false
   dirtyQ=false;doc=null;pending=null
   if(qt&&a==='finish'){ $('modal').close();return }
   return setPhase(0)
  }
  if(a==='analysis')return download('analysis.json',doc)
  if(a==='diff')return download('diff.json',pending)
  if(a==='backanalysis')return setPhase(2)
  if(a==='para'||a==='map'||a==='prev'||a==='next'){
   if(a==='para')idx=+x
   if(a==='prev'||a==='next'){let n=a==='prev'?-1:1,p=idx+n;while(doc.blocks[p]?.kind==='Синтаксис')p+=n;if(!doc.blocks[p])return;idx=p}
   if(phase!==3)return setPhase(3)
   paragraphs();mapping();right().parentNode.scrollTop=0;main().scrollTop=0;return
  }
  if(a==='localUndo'||a==='localRedo'||phase===3&&['undo','redo'].includes(a))return rewindDoc(a==='localRedo'||a==='redo')
  if(a==='hidepart'){
   rememberDoc();let op=doc.blocks[idx].op,parts=op.text.split('|');if(+x>=parts.length)throw Error('Проверьте изменённое разбиение')
   parts[+x]='';op.text=parts.join('|');mapping();return
  }
  if(a==='earlier'||a==='later'){
   let to=idx+(a==='later'?1:-1);if(!doc.blocks[to]||doc.blocks[to].kind==='Синтаксис')return
   rememberDoc();doc.blocks.splice(to,0,doc.blocks.splice(idx,1)[0]);idx=to;paragraphs();mapping();return
  }
  if(a==='select'){
   let b=doc.blocks[idx],o=b.op
   if(!o.reviewed&&o.mode!=='draft'&&(o.mode==='field'?!o.path:!o.scene||o.mode!=='checkpoint'&&(!o.speaker||!o.text.trim())))throw Error('Проверьте сцену, говорящего и текст')
   rememberDoc();o.reviewed=!o.reviewed;dirtyQ=true;paragraphs();mapping();return
  }
  if(a==='preview')return preview(collect())
  if(a==='confirm')return setPhase(5)
  if(a==='back'){
   if(phase===5)return setPhase(4)
   if(!qt&&ops[0]?.type==='episodes')return setPhase(0)
   if(lastAction==='doc')return setPhase(3)
   setPhase(0)
   if(ops[0].type==='group'&&!ops[0].delete)groupForm(ops[0].value,ops[0].existing)
   if(ops[0].type==='quest'){
    questForm({id:ops[0].id,...ops[0].value},ops[0].existing)
    el('[data-key="notes"]').value=ops[0].notes
    if(ops[1])for(let f of els('#plan [data-key]'))f.value=ops[1].value[f.dataset.key]||''
   }
   if(ops[0].type==='dialog'){dialogForm();for(let x of els('#dlg [data-key]'))x[x.type==='checkbox'?'checked':'value']=ops[0][x.dataset.key]}
   dirtyQ=true;return
  }
  if(['undo','redo','commit'].includes(a))return commit(a)
 }
 window.addEventListener('keydown',e=>{
  if(!box?.isConnected||qt&&!$('modal').open||!qt&&$('modal').open)return
  const editing=e.target.matches('input,textarea,select,[contenteditable=true]')
  if(!qt&&!phase&&e.ctrlKey&&e.code==='KeyS'){e.stopImmediatePropagation();e.preventDefault();act('wbSave').catch(e=>banner(e.message));return}
  if(!qt&&!phase&&e.key==='F2'&&e.target.closest('#qworld .qnode'))return
  if(editing){if(e.ctrlKey&&['KeyS','Enter','KeyZ','KeyY'].includes(e.code))e.stopImmediatePropagation();return}
  if(phase&&phase!==3&&e.ctrlKey&&['KeyZ','KeyY'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();return}
  if(!phase&&e.target.closest('#qtree,#qworld')&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)){
   let a=els(e.target.closest('#qtree')?'#qtree button':'#qworld button'),j=a.indexOf(e.target)
   if(j>=0){e.stopImmediatePropagation();e.preventDefault();a[Math.max(0,Math.min(a.length-1,j+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1)))].focus()}
   return
  }
  let k=e.ctrlKey?({KeyS:phase===3?'preview':!phase?(el('#questForm')?'savequest':el('#baseForm')?'savegroup':'validate'):null,KeyZ:'undo',KeyY:'redo',KeyF:'find',Enter:phase===5?'commit':phase===3?'preview':null})[e.code]:({F2:'rename',Delete:!phase?'delete':null,Enter:e.target.tagName!=='BUTTON'?'rename':null})[e.code]
  if(!k)return
  e.stopImmediatePropagation();e.preventDefault()
  if(k==='find'&&!qt&&!phase&&el('.qrail').clientWidth<30)resize('side',241)
  if(k==='find')el('#qfind,#qsearch')?.focus()
  else if(k==='rename')editFocus()
  else act(k).catch(e=>banner(e.message))
 },true)
 return {open}
})()
if(document.body.classList.contains('SancrText')){
 const nativeStart=start
 let once=true
 start=async()=>{
  await nativeStart()
  const side=$('textSide')
  if(!side)return
  const nav=document.createElement('nav');nav.className='qshort'
  for(const [label,wiz] of [['Импорт DOCX',true],['Сюжетные развилки',false]]){
   let btn=document.createElement('button');btn.textContent=label;if(!wiz)btn.title='Редактор сюжетных развилок';btn.onclick=()=>QuestDesk.open(wiz).catch(fail);nav.append(btn)
  }
  side.firstElementChild.after(nav)
  if(once){
   once=false
   const ref=await api('qmFocus')
   if(ref&&keys.includes(ref)){view=ref.split('/')[1];$('section').value=view;textKey=ref;showText();listText()}
  }
 }
}
