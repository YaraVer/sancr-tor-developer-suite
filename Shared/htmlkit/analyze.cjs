// Static inspection only. No imports, plugins or code from the project are executed.
'use strict'
const parser=require('./parser.cjs')
const parts=JSON.parse(require('fs').readFileSync(0,'utf8'))
function scan({code,ts,jsx,json,game}){
 let tree=json?parser.parseExpression(code):parser.parse(code,{sourceType:'unambiguous',plugins:[...(ts?['typescript']:[]),...(jsx?['jsx']:[])]}).program
 const out={entities:[],functions:[],handlers:[],imports:[],calls:[],generators:[],storage:[],flags:[],types:{},events:[]}
 const src=n=>n?code.slice(n.start,n.end).slice(0,170):''
 const vals=n=>n?.elements||[], prop=(n,k)=>n?.properties?.find(p=>(p.key?.name||p.key?.value)===k)?.value
 const literal=n=>['StringLiteral','NumericLiteral','BooleanLiteral'].includes(n?.type)
 function card(group,name,n,fields,ctx=''){
  const f={}
  for(const [key,p] of Object.entries(fields)){
   let [v,min,max]=Array.isArray(p)?p:[p]
   if(literal(v)&&String(v.value).length<25000&&(typeof v.value!=='number'||Number.isFinite(v.value))&&!/[\ud800-\udfff]/u.test(String(v.value)))
    f[key]={value:v.value,range:[v.start,v.end],min,max}
  }
  if(Object.keys(f).length&&out.entities.length<10000)out.entities.push({group,name:String(name).slice(0,100),line:n.loc.start.line,fields:f,context:ctx})
 }
 const pos=(n,d=289.99)=>[n,0,d]
 function spatial(n,title){
  const [type,x,z,w]=vals(n)
  if(type?.type==='StringLiteral')card('map',title+' · '+type.value,n,{X:pos(x,30),Z:pos(z,30),'Размер':[w,.01,20]},'Локальные координаты от угла помещения')
 }
 function settings(name,n){
  if(name==='defs')vals(n).forEach((a,i)=>{
   let [title,hp,dmg,skin,cloth,hair,kind,size,x,y]=vals(a)
   if(title)card('actors',title.value,a,{'Имя':title,'Здоровье':[hp,1,10000],'Урон':[dmg,0,10000],'Кожа':skin,'Одежда':cloth,'Волосы':hair,'Рост':[size,.2,3],X:pos(x),'Z до смещения':pos(y,21)},'defs['+i+'] · в игре Z + 8')
  })
  if(name==='AB')vals(n).forEach((h,i)=>vals(h).forEach(a=>{let [s,,v]=vals(a);if(s)card('skills',s.value,a,{'Приём':s,'Сила':[v,0,1000]},'AB['+i+']')}))
  if(name==='CH')card('map','Сундук отряда',n,{X:pos(prop(n,'x')),Z:pos(prop(n,'y'),29.99)},'CH · три части модели и точка взаимодействия. Условие победы и метка задания отдельные.')
  if(['HALL','BEDROOM'].includes(name))vals(n).forEach(a=>spatial(a,name))
  if(name==='ROOMS')vals(n).forEach(r=>{
   let title=prop(r,'name')?.value
   if(!title)return
   card('rooms',title,r,{'Название':prop(r,'name'),'Высота':[prop(r,'height'),.5,6]},'ROOMS · '+src(prop(r,'at')))
   vals(prop(r,'items')).forEach(a=>spatial(a,title))
  })
  if(name==='WN'||name==='SK')vals(n).forEach((t,i)=>card(name==='WN'?'items':'skills',t?.value,t,{'Название':t},name+'['+i+']'))
 }
 function walk(n,parent,scope,owner,ctx,path){
  if(!n?.type)return
  let k=n.type, nm=src(n.id)||src(parent?.id)||src(parent?.left)||src(parent?.key)
  out.types[k]=(out.types[k]||0)+1
  if(k==='VariableDeclarator'){
   if(game)settings(nm,n.init)
   if(!game&&literal(n.init)&&!['undefined','NaN'].includes(nm))card('values',nm,n,{'Значение':n.init},scope)
  }
  if(/Function|Method|ClassDeclaration/.test(k)){
   owner={name:nm||'(анонимная)',scope,line:n.loc.start.line,end:n.loc.end.line,calls:[]}
   out.functions.push(owner)
   if(nm)scope=nm
  }
  if(k==='AssignmentExpression'&&/(^|\.)on[a-z]+$/.test(src(n.left)))out.handlers.push([src(n.left),n.loc.start.line])
  if(k==='ImportDeclaration'||k==='ExportNamedDeclaration'&&n.source||k==='ExportAllDeclaration')out.imports.push(n.source.value)
  if(k==='CallExpression'||k==='NewExpression'){
   let c=src(n.callee),a=n.arguments,l=n.loc.start.line
   if(owner&&!owner.calls.includes(c)&&owner.calls.length<100)owner.calls.push(c)
   if(/addEventListener$/.test(c))out.handlers.push([src(a[0]),l])
   if(['require','import'].includes(c)&&a[0]?.type==='StringLiteral')out.imports.push(a[0].value)
   if(/localStorage|sessionStorage|indexedDB/.test(c))out.storage.push([c,src(a[0]),l])
   if(/^(THREE\.|pic$|sprite$|shade$|detail$|tex$|stock$|AudioContext|.*\.createOscillator)/.test(c))out.generators.push([c,l,scope])
   if(['once','talk','talkAt','log','say','notice','quests','quests2','narrate','alert'].includes(c))ctx=c
   if(c==='once')out.events.push([src(a[0]),src(a[1]),l])
   if(game&&c==='item'){
    const [title,slot,damage,armor,health]=a
    if(title?.type==='StringLiteral')card('items',title.value,n,{'Название':title,'Урон':[damage,0,5000],'Броня':[armor,0,5000],'Здоровье':[health,0,5000]},scope+' · '+src(slot)+' · '+src(n))
   }
   if(game&&c==='prop'&&literal(a[0])&&literal(a[1]))card('map',src(a[2]),n,{X:pos(a[0]),Z:pos(a[1],29.99),'Размер':[a[3],.01,8]},'prop · '+scope)
   if(game&&c==='box'&&a.length===4&&a.every(literal))card('geometry','Пол '+src(n),n,{X1:pos(a[0],289),Z1:pos(a[1],29),X2:pos(a[2],289),Z2:pos(a[3],29)},'box · '+scope+' · включительные границы')
  }
  if(k==='MemberExpression'&&src(n.object)==='flags')out.flags.push([src(n.property),n.loc.start.line,!!n.computed])
  if(k==='StringLiteral'&&/^#[a-f\d]{6}$/i.test(n.value)&&game&&['ArrayExpression','CallExpression','VariableDeclarator'].includes(parent?.type)&&!path.includes('defs/'))
   card('colors',scope+' · '+n.value,n,{'Цвет':n},src(parent))
  if(k==='StringLiteral'&&n.value.length>1&&/[а-яёa-z]/i.test(n.value)&&!/[<>]/.test(n.value)&&!json){
   let quest=['quests','quests2','groveQ','mainQ'].includes(scope)
   let text=parent?.type==='ObjectProperty'&&parent.value===n&&/^(text|title|description|label|dialogue|message|subtitle)$/.test(src(parent.key))
   if(quest&&/[а-яё]/i.test(n.value)&&parent?.type==='ArrayExpression')card('quests',n.value,n,{'Текст':n},scope+' · условия и награды только для чтения')
   else if(text||(['talk','talkAt','say','log','narrate','notice','alert'].includes(ctx)&&/[а-яё]| /i.test(n.value)&&['ArrayExpression','ConditionalExpression','CallExpression'].includes(parent?.type)))
    card('texts',n.value,n,{'Текст':n},scope+' · '+ctx)
  }
  if(json&&literal(n))card('values',path.slice(-95),n,{'Значение':n},'JSON')
  if(k==='ObjectProperty'&&literal(n.value)&&!game&&!json&&/^(name|hp|health|damage|armor|power|description|text|title|value|size|color|x|y|z|count|qty)$/i.test(src(n.key))&&!/^(description|text|title)$/.test(src(n.key)))card('values',path.slice(-64)+' '+src(n.key),n,{'Значение':n.value},scope)
  for(const [field,ch]of Object.entries(n)){
   if(['loc','extra','tokens','comments','leadingComments','trailingComments','innerComments','errors'].includes(field))continue
   let key=k==='ObjectProperty'?src(n.key):k==='VariableDeclarator'?nm:''
   if(k==='ObjectProperty'&&field==='key')continue
   let next=key?path+key+'/':path
   if(Array.isArray(ch))ch.forEach((v,i)=>walk(v,n,scope,owner,ctx,next+i+'/'))
   else if(ch?.type)walk(ch,n,scope,owner,ctx,next)
  }
 }
 walk(tree,null,'script',null,'','')
 if(game)require('./world.cjs')(tree.body,code,out,card)
 return out
}
process.stdout.write(JSON.stringify(parts.map(p=>{try{return scan(p)}catch(e){return {error:e.message.slice(0,200)}}})))
