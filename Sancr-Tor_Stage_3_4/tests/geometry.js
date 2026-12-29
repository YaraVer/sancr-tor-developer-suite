for(const m of Object.values(D.maps)){
 const [x,y]=m.spawn
 assert(Iso.inside(m,x,y)&&!m.objects.some(o=>o.solid&&Iso.occupied(o,x,y)),m.id)
 for(const o of m.objects)if(o.id)assert(Iso.route(m,{x,y},o,m.objects,o.solid!==false),m.id+' '+o.id)
 for(let i=0;i<m.w;i++)for(let j=0;j<m.h;j++)for(let z of [0,.5,2])assert.equal(Iso.inverse(...Iso.project(i,j,z),z).join(),[i,j].join())
}
console.log('Geometry',Object.keys(D.maps).length)
