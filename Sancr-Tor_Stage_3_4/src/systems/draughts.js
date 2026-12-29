// Камешки. Positive pieces belong to the player. A king has absolute value 2.
const Stones={
 start(){
  const cells=Array.from({length:64},(_,i)=>(i%8+(i>>3))%2?(i<24?-1:i>=40?1:0):0)
  return {cells,side:1,captured:[],chain:null,history:[],quiet:0,result:''}
 },
 rays:[[-1,-1],[1,-1],[-1,1],[1,1]],
 options(g){
  const steps=[],jumps=[]
  for(let i=0;i<64;i++){
   const v=g.cells[i],king=Math.abs(v)===2
   if(Math.sign(v)!==g.side||g.chain!==null&&i!==g.chain)continue
   for(const [dx,dy] of this.rays){
    let victim=null
    for(let n=1;n<8;n++){
     const x=i%8+dx*n,y=(i>>3)+dy*n,to=y*8+x
     if(x<0||x>7||y<0||y>7||g.captured.includes(to))break
     if(g.cells[to]){
      if(victim!==null||Math.sign(g.cells[to])===g.side)break
      victim=to;continue
     }
     if(victim!==null)jumps.push({i,to,victim})
     else if(g.chain===null&&(king||dy===-g.side))steps.push({i,to,victim})
     if(!king)break
    }
   }
  }
  return g.chain===null?[...jumps,...steps]:jumps
 },
 apply(g,m){
  const v=g.cells[m.i]
  g.cells[m.to]=(g.side===1?m.to<8:m.to>=56)?2*g.side:v
  g.cells[m.i]=0
  if(m.victim!==null){
   g.captured.push(m.victim);g.chain=m.to
   if(this.options(g).length)return
  }
  g.quiet=g.captured.length||Math.abs(v)===1?0:g.quiet+1
  for(const i of g.captured)g.cells[i]=0
  g.chain=null;g.captured=[];g.side*=-1
  const hash=g.cells.join(',')+'/'+g.side
  g.history.push(hash)
  if(!this.options(g).length)g.result=g.side===1?'Катарина выиграла':'Вы выиграли'
  else if(g.quiet>=30||g.history.filter(p=>p===hash).length>=3)g.result='Ничья'
 },
 score(g,depth,lo=-Infinity,hi=Infinity){
  if(g.result)return g.result==='Ничья'?0:g.side*(1000+depth)
  if(depth===0)return g.cells.reduce((s,v,i)=>s-Math.sign(v)*(Math.abs(v)===2?32:10+(v<0?i>>3:7-(i>>3))*.45),0)
  let score=g.side<0?-Infinity:Infinity
  for(const move of this.options(g)){
   const h=clone(g);this.apply(h,move)
   const z=this.score(h,depth-1,lo,hi)
   if(g.side<0){score=Math.max(z,score);lo=Math.max(lo,score)}
   else{score=Math.min(z,score);hi=Math.min(hi,score)}
   if(lo>=hi)break
  }
  return score
 },
 respond(g){
  while(g.side===-1&&!g.result){
   let best=-Infinity,choice
   for(const m of this.options(g)){
    const h=clone(g);this.apply(h,m)
    const v=this.score(h,2)
    if(v>best){best=v;choice=m}
   }
   this.apply(g,choice)
  }
 }
}
