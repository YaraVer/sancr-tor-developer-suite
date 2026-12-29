// The inventory ledger is the sole authority. When a baked outfit conflicts with
// a major wearable use its articulated field variant, never two weapons at once.
function costume(id){
 if(!D.anchors[id]||!S?.pack)return null
 const slots=Object.fromEntries(Bags.worn(id).map(o=>[o.slot,Bags.item(o.id)]))
 const named=slots.armor?.suit===id
 const baked=named&&!['right','left','head','belt','feet','cloak'].some(k=>slots[k])
 return {id,named,baked,slots,fit:D.anchors[id]}
}
const kitImage=k=>img('characters/fittings/'+k+'.png')
function rigPose(c,d=0,f=0,pose='idle'){
 const cfg=c.fit,dir=cfg.directions[d],p=dir.frames[f],s=c.slots
 const back=d>=2,side=[1,-1,-1,1][d],out=back?1:-1
 const kind=s.right?.visual||(s.right?.hands===2?'greatsword':'sword')
 const grip=D.grips[kind]||D.grips.sword
 const reach=cfg.weapon,angle=(grip[pose]??grip.rest)+[0,3,0,-3,0][f]
 const rotation=angle*(grip.second?side:out)
 const points={...p,...(c.baked?p.outfit:{})}
 const two=s.right?.hands===2&&!!grip.second
 if(two){
  const [x,y]=p.belt,t=rotation*Math.PI/180
  const shift=side*(cfg.broad?8:6)
  points.right=[x+shift,y-2]
  points.left=[x+shift-grip.second*Math.sin(t)*reach,y-2+grip.second*Math.cos(t)*reach]
  for(const [k,v] of [['ring1','right'],['ring2','left']])points[k]=[points[v][0],points[v][1]+1]
 }
 return {cfg,p:points,span:dir.span,back,side,out,grip,kind,rotation,two,reach}
}
function wearableLayers(c,d=0,f=0,pose='idle'){
 if(!c)return ''
 const s=c.slots,{cfg,p,span,back,side,out,grip,kind,rotation,two,reach}=rigPose(c,d,f,pose)
 const [cx,cy]=p.chest,[bx,by]=p.belt,[nx,ny]=p.neck
 const trim=D.tailoring[c.id],parts=[]
 // Align the breastplate with the chest-to-waist axis in each body frame.
 const lean=Math.atan2(cx-bx,by-cy)*180/Math.PI
 const shoulderWidth=Math.abs(p.shoulders[1][0]-p.shoulders[0][0])
 const mantle=Math.round((span+10)*trim.capeWidth)
 const hipLine=Math.round(Math.min(...p.knees.map(pt=>pt[1]))-by)
 const toMetal=name=>({pearl:'saturate(.65) brightness(1.35) sepia(.24)',silver:'saturate(.38) brightness(1.23)',gunmetal:'saturate(.53) hue-rotate(175deg)',bronze:'sepia(.5) contrast(1.16)',ash:'saturate(.3)',copper:'sepia(.25) saturate(1.4)'}[name])
 
 // Clip the original relaxed arms below their elbows when both hands are on one grip.
 if(two){
  const [le,re]=back?[p.elbows[1],p.elbows[0]]:p.elbows
  const w=Math.round(cfg.belt*.375)
  const half=cfg.broad?10:8
  const [a,b]=[p.shoes[0][0],p.shoes[1][0]]
  const path=[[0,0],[80,0],[80,re[1]],[re[0]+2,re[1]+2],[bx+w,re[1]+3],[bx+w,by+9],[bx+half,by+13],[Math.max(b+6,bx+half),by+20],[80,112],[0,112],[Math.min(a-6,bx-half),by+20],[bx-half,by+13],[bx-w,by+9],[bx-w,le[1]+3],[le[0]-2,le[1]+2],[0,le[1]]]
  parts.push('<i class="base-fit articulated" style="clip-path:polygon('+path.map(([x,y])=>x+'px '+y+'px').join(',')+')"></i>')
 }
 // Position the physical origin of each part at the socket, then rotate around that pivot.
 function piece(slot,key,[x,y],w,h,z,ax=.5,ay=.5,angle=0,flip=1,extra=''){
  const src=key?`src="${kitImage(key)}" alt="" draggable="false"`:''
  const css=`left:${x-w*ax}px;top:${y-h*ay}px;width:${w}px;height:${h}px;z-index:${z};transform-origin:${ax*100}% ${ay*100}%;transform:rotate(${angle}deg) scaleX(${flip});${extra}`
  parts.push(`<${key?'img':'i'} class="gear34 ${slot}" ${src} data-anchor="${x},${y}" style="${css}">${key?'':'</i>'}`)
 }
 if(!two)parts.push('<i class="base-fit"></i>')
 if(!c.baked){
  const cape=s.cloak||c.named||c.id==='celestina'
  if(cape){
   const shade={ivory:'grayscale(1) brightness(2.85) sepia(.27)',wine:'grayscale(1) sepia(1) saturate(4) hue-rotate(-46deg) brightness(1.2)',navy:'saturate(.69)',ember:'grayscale(1) sepia(1) saturate(3.5) hue-rotate(-25deg) brightness(1.2)',umber:'sepia(.86) brightness(1.38)',peat:'sepia(.74) brightness(.84)'}[trim.cloth]
   const swing=[0,-2,0,2,0][f]
   const capeTop=[(p.shoulders[0][0]+p.shoulders[1][0])/2-side*3,cy+1]
   const fabric="url('"+kitImage('cloak')+"')"
   const silk=trim.cloth==='ivory'
   const material=silk?'background:'+fabric+' center/100% 100% no-repeat,'+(s.cloak?'#a89985':'#ab9f90')+';background-blend-mode:screen;mask:'+fabric+' center/100% 100% no-repeat;filter:contrast(1.24) saturate(.65)':'filter:'+shade
   piece('cloak '+trim.cloth,silk?null:'cloak' ,capeTop,mantle,cfg.cape*trim.hem,back?6:-1,.5,0,side*3+swing,side,material+(s.cloak?' brightness(1.08)':''))
  }
  if(s.feet)for(const [i,foot] of p.shoes.entries()){
   const knee=p.knees[i],calf=Math.hypot(foot[0]-knee[0],foot[1]-knee[1])
   const tilt=Math.atan2(knee[0]-foot[0],foot[1]-knee[1])*180/Math.PI
   piece('feet',back?'bootRear':'boot',[foot[0],foot[1]+1],cfg.shoe-(back?2:0),Math.min(cfg.broad?16:20,calf+1),i===0?1:2,.5,1,tilt,side)
  }
  if(s.armor){
   const plate=(cfg.broad?'broad':'steel')+(back?'Back':'Front')
   const cut=cfg.broad?'44% 0,46% 7%,60% 16%,72% 17%,72% 8%,67% 0':'32% 0,35% 6%,52% 14%,70% 17%,73% 10%,66% 0'
   const collar=back?'':'clip-path:polygon(0 0,'+cut+',100% 0,100% 100%,0 100%);'
   const width=(shoulderWidth+span*.25+3)*trim.plate
   piece('armor '+trim.metal,plate,[cx,cy-1],width,by-cy+8,3,.5,0,lean,back?-side:side,collar+'filter:'+toMetal(trim.metal))
   if(c.named&&!back){
    // Isolate the original tunic decoration without copying its hands or weapons.
    const [x,y,w,h]=trim.inset
    const emblem='background-image:url('+img(art(c.id+'_idle'))+');background-size:80px 448px;background-position:'+(-(x-Math.floor(w/2)))+'px '+(-y)+'px;clip-path:polygon('+trim.cut+');'
    piece('surcoat '+trim.cloth,null,[bx+side,by+1],w,Math.min(hipLine-2,trim.skirt),3,.5,0,lean,side,emblem)
    piece('cuirass '+trim.cloth,null,[cx+side*2,cy+5],w,Math.min(h,by-cy-4),3,.5,0,lean,side,emblem)
   }
  }
  if(s.belt)piece('belt','belt',[bx,by],cfg.belt+2,6,4,.5,.5,side*3,side,back?'filter:brightness(.61)':'')
  if(s.head)piece('head',back?'helmRear':'helm',[p.head[0],p.head[1]-2],cfg.head+2,cfg.head,9,.5,.5,0,side,back?'':'clip-path:polygon(0 0,100% 0,100% 42%,89% 46%,91% 69%,85% 70%,80% 47%,62% 48%,48% 58%,42% 100%,0 100%)')
 }
 if(s.neck){
  const scale=cfg.chain-1
  piece('neck chain',null,[nx,ny],scale,back?3:7,7,.5,0,side*5,1,back?'opacity:.65':'')
  if(!back)piece('neck gem',null,[nx+side,ny+7],3,4,8,.5,.5,45,1,s.neck.source?'background:#a63825':'')
 }
 if(two){
  for(const [i,k] of ['right','left'].entries()){
   const [x,y]=p.elbows[i],dx=p[k][0]-x,dy=p[k][1]-y
   piece('bracer',null,[x,y],Math.hypot(dx,dy)+2,cfg.fist,back?-1:8,.04,.5,Math.atan2(dy,dx)*180/Math.PI)
  }
 }
 if(s.right){
  const [u,v]=grip.pivot
  piece('right',kind,p.right,grip.width*reach,grip.height*reach,two&&back?-1:9,u,v,rotation)
  for(const k of two?['right','left']:['right'])piece('knuckles '+k+'-fist',null,p[k],cfg.fist+1,cfg.fist+1,two&&back?-1:10,.5,.5,k==='right'?rotation*.4:0)
 }
 if(s.left){
  const g=D.grips.shield
  piece('left','shield',p.left,(cfg.broad?26:22)*reach,g.height*reach,11,.5,.48,-out*g[pose==='idle'?'rest':pose==='attack'?'attack':'guard'],1)
 }
 for(const k of ['ring1','ring2'])if(s[k]){
  const near=k==='ring1'?out:-out
  const behind=two&&back||k==='ring2'&&s.left
  piece(k+' band',null,p[k],3,2,behind?-1:12,.5,.5,near*12,1,s[k].id==='bandFit'?'--stone-ring:#ff7052':'')
 }
 const layers={}
 for(const v of Object.values(D.studio?.profiles||{})){
  if(v.hero!==c.id||v.pose!=='*'&&v.pose!==pose||v.dir>=0&&v.dir!==d||v.frame>=0&&v.frame!==f)continue
  const rank=(v.pose!=='*'?1:0)+(v.dir>=0?2:0)+(v.frame>=0?4:0)
  if((layers[v.slot]?.rank??-1)<=rank)layers[v.slot]={rank,v}
 }
 for(const {v} of Object.values(layers)){
  const point=p[v.slot];if(!point||typeof point[0]!=='number')continue
  parts.push(`<img class="gear34 studio-fit" data-slot="${esc(v.slot)}" src="${img(v.asset)}" style="left:${point[0]+v.x}px;top:${point[1]+v.y}px;width:${v.width}px;z-index:${v.z};opacity:${v.opacity};transform-origin:${100*v.px}% ${100*v.py}%;transform:translate(${-100*v.px}%,${-100*v.py}%) rotate(${v.angle}deg) scaleX(${v.flip?-1:1})">`)
 }
 return parts.join('')
}
function paperDoll(id,d=0){
 const c=costume(id)
 return c?'<div class="doll34">'+actor(id,d)+'</div>':'<img src="'+img(art(id))+'" alt="'+esc(nameOf(id))+'">'
}
function outfitDefense(id){
 const g=gearStats(id),p=rules.heroes[id]
 if(!p)return ''
 const entry=(icon,label,value,reason)=>`<span data-tip="${esc(label+' · '+reason)}"><img alt="" src="${img(icon)}">${label} ${value}</span>`
 const source=g.sources.join(', ')||'без экипировки'
 return '<div class="def34">'+entry('ui/gear/armor.png','Броня',p.armor+g.armor,'Рубящий, дробящий и колющий урон. Основа '+p.armor+' · '+source)+
 entry('ui/spells/fire.png','Огонь',Math.min(80,(p.resist?.fire||0)+(g.resist.fire||0))+'%',source)+
 entry('ui/spells/ward.png','Магия',g.resist.arcane||0,'Арканная защита · '+source)+
 (g.weapon?entry(g.weapon.image,'Оружие',g.weapon.damage,g.weapon.name+' · '+rules.families[g.weapon.family]):'')+
 (g.chance?entry('ui/gear/ring1.png','Шанс','+'+g.chance+'%',source+' · мана +'+g.mana+' · восстановление +'+g.regen):'')+
 (g.drain?entry('ui/spells/lesson.png','Урон за раунд',g.drain,source):'')+'</div>'
}
