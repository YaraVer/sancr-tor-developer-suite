// Static projection of the two authored grid builders. Only inspect literals.
module.exports=function world(body,code,out,card){
 const vars=Object.create(null),ops=[],rooms=[],slices={},characters=[]
 const raw=n=>n?code.slice(n.start,n.end):''
 const prop=(n,k)=>n?.properties?.find(p=>p.key?.name===k)?.value
 const list=n=>n?.elements||[]
 const decl=n=>{if(n.type==='VariableDeclaration')for(const v of n.declarations)vars[v.id.name]=v.init}
 body.forEach(decl)
 const val=(n,e={})=>n?.type==='Identifier'?e[n.name]:n?.value
 const array=n=>list(n).map(x=>val(x))
 const XY=(x,z)=>Object.fromEntries([['X',[x,0,289.99]],['Z',[z,0,29.99]]])
 const index=new Map()
 for(const a of out.entities)for(const f of Object.values(a.fields))index.set(f.range[0],a)
 function rect(level,r,entity){
  const [x,y,a,b,t='.']=r
  if(![x,y,a,b].every(Number.isInteger)||x<0||x>a||a>289||y<0||y>b||b>29||typeof t!=='string')return
  if(entity?.group==='geometry')entity.operation=ops.length
  ops.push([level,x,y,a,b,t])
 }
 const limits={left:30000}
 function emit(n,e,level){
  if(!n||--limits.left<0)return
  if(n.type==='BlockStatement'){n.body.forEach(x=>emit(x,e,level));return}
  if(n.type==='ForOfStatement'){
   const k=n.left.declarations?.[0]?.id
   if(!k)return
   for(const a of list(vars[n.right.name]||n.right)){
    if(limits.left<1)break
    const ctx={...e}
    if(k.name)ctx[k.name]=a.type==='ArrayExpression'?array(a):val(a)
    else list(k).forEach((id,i)=>ctx[id.name]=val(list(a)[i]))
    emit(n.body,ctx,level)
   }
   return
  }
  const f=n.expression
  if(f?.type==='AssignmentExpression'&&raw(f.left)==='map[y][x]')rect(level,[e.x,e.y,e.x,e.y,val(f.right)])
  if(f?.type!=='CallExpression')return
  const name=f.callee.name,args=f.arguments
  if(name==='box'){
   let a=args.flatMap(x=>x.type==='SpreadElement'?val(x.argument,e)||[]:[val(x,e)])
   rect(level,a,index.get(args[0].start))
  }
  if(name==='carveRooms')for(const r of rooms){
   if(r.open)continue
   const [x,z]=r.at,[w,h]=r.size
   rect(1,[x,z,x+w-1,z+h-1])
   for(const [a,b,c,d]of r.walls)rect(1,[x+a,z+b,x+a+c-1,z+b+d-1,'#'])
   for(const [a,b]of r.doors)rect(1,[x+a,z+b,x+a,z+b])
  }
  if(name==='npc'&&args.slice(0,2).every(t=>t.type==='NumericLiteral')){
   card('npc','Житель '+raw(args[0])+' / '+raw(args[1]),f,XY(...args),'npc · '+level)
  }
 }
 for(const r of list(vars.ROOMS)){
  const get=k=>prop(r,k)||r.properties.some(p=>p.argument?.name==='PLAN')&&prop(vars.PLAN,k)
  const at=array(get('at')),size=array(get('size'))
  if(at.length!==2||size.length!==2)return
  rooms.push({at,size,title:val(get('name')),open:!!val(get('open')),walls:list(get('walls')).map(array),doors:list(get('doors')).map(array),shared:list(get('items')).filter(x=>x.type==='SpreadElement').map(x=>x.argument.name)})
 }
 for(const a of list(vars.defs))characters.push(array(a)[6])
 for(const n of body){
  emit(n,{},0)
  if(n.type!=='FunctionDeclaration')continue
  if(['sprite','shade','detail'].includes(n.id.name))slices[n.id.name]=[n.start,n.end]
  if(n.id.name==='startLevel2')n.body.body.forEach(v=>emit(v,{},1))
  if(['reset','startLevel2'].includes(n.id.name)){
   const level=+(n.id.name==='startLevel2')
   function enemies(a){
    if(!a?.type)return
    if(a.type==='CallExpression'){
     const [first,second,third]=a.arguments
     let title,points=[]
     if(a.callee.name==='orc'&&[first,second].every(k=>k?.type==='NumericLiteral')){
      title=third?.value;points=[[first,second]]
     }
     if(a.callee.name==='F2'){title=second?.value;points=list(first).map(arrayNode=>list(arrayNode))}
     if(a.callee.property?.name==='map'&&first?.body?.type==='CallExpression'&&['orc','dark'].includes(first.body.callee.name)){
      title=first.body.arguments.find(t=>t.type==='StringLiteral')?.value
      points=list(a.callee.object).map(v=>list(v))
     }
     if(title)for(const [x,z] of points)if([x,z].every(t=>t?.type==='NumericLiteral'))card('enemies',title,a,XY(x,z),'Враг · '+level+' · '+title)
    }
    for(const [k,v]of Object.entries(a))if(!['loc','extra'].includes(k)){if(Array.isArray(v))v.forEach(enemies);else if(v?.type)enemies(v)}
   }
   enemies(n.body)
  }
  if(['quests','quests2','mainQ','groveQ'].includes(n.id.name)){
   const rows=list(n.body.body.flatMap(v=>v.declarations||[]).find(d=>d.id.name==='list')?.init)
   const visit=q=>{
    if(!q||!q.type)return
    if(q.type==='ArrayExpression'&&q.elements.length>=3){
     const [a,b,t,x,z]=q.elements
     function bind(text){
      if(text?.type==='ConditionalExpression'){bind(text.consequent);bind(text.alternate);return}
      if(t?.type==='ConditionalExpression'&&text?.type==='StringLiteral'&&!index.has(text.start)){
       card('quests',text.value,text,{'Текст':text},n.id.name+' · развилка · '+raw(t.test))
       index.set(text.start,out.entities.at(-1))
      }
      const item=index.get(text?.start)
      if(item?.group!=='quests')return
      item.rule={when:raw(a).slice(0,250),done:raw(b).slice(0,250),area:+(n.id.name!=='quests'),at:[val(x),val(z)]}
      if(t.type==='ConditionalExpression')item.rule.branch=(t.consequent===text?'':'!')+raw(t.test)
      if(index.get(t?.start)===item||t?.consequent===text){
       const flag=(key,expr)=>{
        if(expr?.type==='MemberExpression'&&!expr.computed&&expr.object.name==='flags'&&expr.property.type==='Identifier'){
         item.fields[key]={value:expr.property.name,range:[expr.property.start,expr.property.end],identifier:true}
        }
       }
       flag('Флаг появления',a);flag('Флаг завершения',b)
       const xp=n.id.name==='quests'?list(vars.XPQ)[rows.indexOf(q)]:null
       if(xp?.type==='NumericLiteral')item.fields['Опыт']={value:xp.value,min:0,max:10000,range:[xp.start,xp.end]}
      }
      if([x,z].every(f=>f?.type==='NumericLiteral')){
       const other=index.get(t.start)
       if(other===item||t.consequent===text){
        Object.assign(item.fields,{X:{value:x.value,range:[x.start,x.end],min:0,max:289},Z:{value:z.value,range:[z.start,z.end],min:0,max:29}})
       }
      }
     }
     bind(t)
    }
    for(const [k,v]of Object.entries(q))if(!['loc','extra'].includes(k)){if(Array.isArray(v))v.forEach(visit);else if(v?.type)visit(v)}
   }
   visit(n.body)
  }
 }
 if(ops.length&&rooms.length)out.world={ops,rooms,characters,slices}
}

