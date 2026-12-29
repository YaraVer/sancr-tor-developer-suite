// Coordinates are measured on each 80x112 base, not on the inventory preview.
// Order SE, SW, NW, NE. Each row describes head, neck, shoulder line (cx,y,width),
// belt center, screen-left and screen-right grips, and both planted soles.
import fs from 'node:fs'
import {execFileSync as exec} from 'node:child_process'
const joints={
 celestina:[
 [41,18,41,27,40,28,24,42,52,32,64,54,64,38,105,46,102],
 [38,18,38,27,39,28,24,39,52,26,64,47,63,34,102,43,105],
 [38,18,39,27,40,28,24,41,51,27,64,51,61,35,105,46,103],
 [41,18,40,27,39,28,24,39,51,28,61,53,64,33,103,44,105]],
 charles:[
 [41,16,40,25,38,26,26,38,53,30,64,55,63,34,105,46,102],
 [37,16,38,25,40,26,27,39,53,24,63,50,64,31,102,43,105],
 [38,16,39,25,40,26,27,40,51,26,64,53,63,33,105,46,103],
 [40,16,40,25,39,26,27,39,51,26,63,55,64,32,103,46,105]],
 katarina:[
 [42,18,41,27,40,28,23,41,52,33,65,55,64,39,105,48,102],
 [37,19,38,27,39,28,23,38,52,25,64,46,65,33,102,42,105],
 [37,18,38,27,39,28,23,39,51,26,64,51,62,34,105,46,103],
 [42,18,41,27,40,28,23,40,51,29,62,54,65,34,103,44,105]],
 pyrokar:[
 [41,21,41,30,39,28,31,41,53,29,65,56,64,34,105,46,102],
 [39,21,38,30,40,28,31,39,53,24,64,51,65,31,102,44,105],
 [39,20,39,29,40,29,32,39,53,24,64,54,62,32,105,46,103],
 [41,20,41,29,39,29,32,40,53,26,62,55,65,32,103,46,105]],
 tan:[
 [42,34,42,44,40,40,35,42,66,28,75,58,69,40,105,46,100],
 [37,34,37,44,39,40,35,37,66,23,69,52,75,32,100,39,105],
 [37,34,38,44,39,41,36,39,66,22,74,55,71,35,105,46,102],
 [42,34,41,44,40,41,36,41,66,23,71,58,74,33,102,42,105]],
 bronn:[
 [42,35,42,45,40,43,31,41,68,28,77,57,70,37,105,46,102],
 [37,35,37,45,39,43,31,38,68,23,70,53,77,33,102,42,105],
 [37,35,38,44,39,44,32,39,68,22,77,55,74,35,105,45,103],
 [42,35,41,44,40,44,32,41,68,25,74,57,77,34,103,44,105]]
}
// width of crown, belt, boots, fingers, cloak length, relative blade length, neck chain width
const sizes={celestina:[18,17,12,5,62,.94,13],charles:[19,20,13,6,66,1.04,14],
 katarina:[18,16,12,5,60,.93,12],pyrokar:[20,24,13,6,62,.96,16],
 tan:[20,27,14,7,49,.92,18],bronn:[19,24,13,6,47,.88,16]}
// Alternate attachment coordinates for the existing named outfits, which have different poses.
// The three jewelry points remain on the original costume until a major part is changed.
const ceremonial={
 celestina:[[42,28,37,57,56,52],[37,28,23,53,45,57],[36,26,54,60,24,58],[43,26,58,58,27,60]],
 charles:[[43,25,38,53,56,51],[37,25,23,53,43,58],[36,25,56,60,24,57],[43,25,57,57,25,60]],
 katarina:[[42,26,37,52,55,53],[37,26,24,53,43,56],[37,25,55,59,23,56],[42,25,56,56,25,59]],
 pyrokar:[[42,30,37,62,60,37],[38,30,20,37,44,62],[37,30,53,62,21,36],[42,30,59,36,26,62]],
 tan:[[43,43,27,71,57,63],[37,43,21,70,53,60],[37,41,59,69,24,68],[42,41,58,68,22,65]],
 bronn:[[43,44,29,55,57,70],[36,44,24,69,52,55],[36,44,54,63,23,70],[44,44,57,55,25,66]]
}
const res={}
for(const [id,rows] of Object.entries(joints)){
 let path='assets/characters/wardrobe/'+id
 const read=k=>exec('convert',[path+'_'+k+'.png','-depth','8','rgba:-'])
 let idle=read('idle'),walk=read('walk')
 path='assets/characters/pixel/'+id
 const dress=read('idle'),moving=read('walk')
 const [head,belt,shoe,fist,cape,weapon,chain]=sizes[id]
 res[id]={head,belt,shoe,fist,cape,weapon,chain,broad:id==='tan'||id==='bronn',directions:[]}
 for(const [d,row] of rows.entries()){
  const [hx,hy,nx,ny,x,y,span,bx,by,lx,ly,rx,ry,ax,ay,zx,zy]=row
  // Local patch tracking against the actual sprite sheet, bounded by the stride.
  function shift(px,py,f,range=3){
   let best=Infinity,result
   for(let dy=-range;dy<=range;dy++)for(let dx=-range;dx<=range;dx++){
    let loss=(dx*dx+dy*dy)*3
    for(let i=-4;i<=4;i++)for(let j=-5;j<=3;j++){
     const ix=px+i,iy=py+j
     if(iy+dy>=112||iy+dy<0)continue
     const a=((iy+112*d)*80+ix)*4,b=((iy+dy+112*d)*320+f*80+ix+dx)*4
     for(let c=0;c<4;c++)loss+=Math.abs(idle[a+c]-walk[b+c])
    }
    if(loss<best){best=loss;result=[dx,dy]}
   }
   return result
  }
  const frames=[]
  for(let f=-1;f<4;f++){
   const off=f<0?[0,0]:shift(nx,ny,f),pt=(a,b,[u,v]=off)=>[a+u,b+v]
   const left=pt(lx,ly,f<0?[0,0]:shift(lx,ly,f)),right=pt(rx,ry,f<0?[0,0]:shift(rx,ry,f))
   const gripR=d<2?left:right,gripL=d<2?right:left
   const sole=(a,b)=>{
    if(f<0)return [a,b]
    const stride=[1,0,-1,0][f]*(d<2?1:-1)
    const tx=a+(a===ax?-1:1)*(stride>0?-1:stride<0?5:0)
    for(let sy=105;sy>=93;sy--)for(let xx=tx-2;xx<=tx+2;xx++){
     if(walk[((sy+112*d)*320+f*80+xx)*4+3]>90)return [tx,sy]
    }
    return [tx,b]
   }
   const shoulders=[pt(x-Math.floor(span*.38),y+5),pt(x+Math.floor(span*.38),y+5)]
   const hands=d<2?[left,right]:[right,left]
   const elbows=hands.map(([u,v],k)=>[Math.round((u+shoulders[d<2?k:1-k][0])/2),Math.round((v+y+6+off[1])/2)])
   frames.push({head:pt(hx,hy),neck:pt(nx,ny),shoulders,chest:pt(x,y),belt:pt(bx,by),elbows,
    right:gripR,left:gripL,ring1:[gripR[0],gripR[1]+1],ring2:[gripL[0],gripL[1]+1],
    shoes:[sole(ax,ay),sole(zx,zy)],knees:[pt(ax,Math.round((ay+by)/2)),pt(zx,Math.round((zy+by)/2))]})
  }
  const baseIdle=idle,baseWalk=walk
  idle=dress;walk=moving
  const [nx0,ny0,rx0,ry0,lx0,ly0]=ceremonial[id][d]
  frames.forEach((v,k)=>{
   const at=(x,y)=>{const [dx,dy]=k?shift(x,y,k-1,6):[0,0];return [x+dx,y+dy]}
   v.outfit={neck:at(nx0,ny0),ring1:at(rx0,ry0),ring2:at(lx0,ly0)}
  })
  idle=baseIdle;walk=baseWalk
  res[id].directions.push({span,frames})
 }
}
fs.writeFileSync('data/anchors.json',JSON.stringify(res,null,1))
