const Iso={
 project(x,y,z=0){return [(x-y)*48,(x+y)*24-z*48]},
 inverse(u,v,z=0){return [(v+z*48)/48+u/96,(v+z*48)/48-u/96]},
 depth(x,y,z=0){return 1000+Math.round(20*(x+y)+10*z)},
 dir:(dx,dy)=>dx>0?0:dy>0?1:dx<0?2:3,
 steps:[[1,0],[0,1],[-1,0],[0,-1]],
 distance:(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y),
 inside:(m,x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h,
 occupied:(o,x,y)=>(o.cells||[[o.x,o.y]]).some(([a,b])=>x===a&&y===b),
 route(m,p,t,blocks=m.objects,adjacent=false){
  const q=[{x:p.x,y:p.y,path:[]}],seen=new Set([p.x+','+p.y])
  for(const a of q){
   if(adjacent?this.steps.some(([dx,dy])=>this.occupied(t,a.x+dx,a.y+dy)):this.occupied(t,a.x,a.y))return a.path
   for(const [dx,dy] of this.steps){
    const x=a.x+dx,y=a.y+dy,key=x+','+y
    if(!this.inside(m,x,y)||seen.has(key)||blocks.some(o=>o.solid!==false&&this.occupied(o,x,y)))continue
    seen.add(key);q.push({x,y,path:[...a.path,{x,y,dir:this.dir(dx,dy)}]})
   }
  }return null
 }
}
const currentMap=()=>D.maps[S.mapId]
function enter(mapId,spawn=D.maps[mapId].spawn){
 if(!D.maps[mapId])throw Error(mapId)
 if(S.mapId&&mapId!==S.mapId)questStep('Get_out_from_location',S.mapId)
 if(S.mapId)S.positions[S.mapId]={...S.player}
 S.visit=(S.visit||0)+1
 S.mapId=mapId;S.player={x:spawn[0],y:spawn[1],dir:spawn[2]};S.phase='world';S.talk=null
 armed='';questStep('Get_in_location',mapId);emit('enter',mapId)
}
