// Run from project root, node tools/pack.mjs <art directory>. ImageMagick 6.
import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync,existsSync} from 'node:fs'
const root=process.argv[2]+'/',out='assets/',px=out+'characters/pixel/'
const ids='bronn herrick pyrokar xand celestina charles katarina tan'.split(' ')
const cv=(...a)=>execFileSync('convert',a.map(String),{maxBuffer:32e6})
function split(file,n=4){
 const [w,h]=cv(file,'-format','%w %h','info:').toString().split(' ').map(Number)
 const alpha=cv(file,'-alpha','extract','-depth',8,'gray:-')
 const rows=Array(h).fill(0)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(alpha[y*w+x]>95)rows[y]++
 function near(arr,i){
  const k=Math.round(i)
  if(!k||k===arr.length)return k
  let best=k,cost=Infinity
  for(let j=k-38;j<=k+38;j++){let v=arr[j]+arr[j-1]+Math.abs(j-k)*.15;if(v<cost){best=j;cost=v}}
  return best
 }
 const cells=[]
 for(let i=0;i<n;i++){
  const y=near(rows,h*i/n),end=near(rows,h*(i+1)/n),cols=Array(w).fill(0)
  for(let j=y;j<end;j++)for(let x=0;x<w;x++)if(alpha[j*w+x]>95)cols[x]++
  for(let c=0;c<4;c++){
   const x=near(cols,w*c/4),r=near(cols,w*(c+1)/4)
   cells.push((r-x)+'x'+(end-y)+'+'+x+'+'+y)
  }
 }
 return cells
}
if(existsSync(root+'env.png')){
 const f=root+'env.png'
 split(f).forEach((geom,i)=>cv(f,'-crop',geom,'+repage','-channel','A','-threshold','38%','+channel','-trim','+repage','-resize','220x220','-quality',92,out+'atlas/'+i+'.png'))
 ids.forEach((id,i)=>cv(root+'faces.png','-crop','436x436+'+(Math.round(i%4*443.5)+4)+'+'+(i>3?447:4),'+repage','-resize','240x240',out+'portraits/'+id+'.png'))
}
for(const [offset,key] of [[0,'b'],[4,'c']]){
 if(!existsSync(root+key+'3.png'))continue
 const files=[0,1,2,3].map(i=>root+key+i+'.png'),cuts=files.map(f=>split(f))
 for(let i=0;i<4;i++){
  const id=ids[i+offset],height=[80,77,93,91,96,98,95,80][i+offset],frames=[],idle=[]
  for(let d=0;d<4;d++){
   const row=[]
   for(let p=0;p<4;p++){
    const frame=['(',files[p],'-gravity','NorthWest','-crop',cuts[p][i*4+d],'+repage','-channel','A','-threshold','48%','+channel','-trim','+repage','-resize','78x'+(height+p%2),'-background','none','-gravity','South','-extent','80x112','-roll','+0-6',')']
    row.push(...frame)
    if(p===1)idle.push(...frame)
   }
   frames.push('(',...row,'+append',')')
  }
  cv(...frames,'-append',px+id+'_walk.png');cv(...idle,'-append',px+id+'_idle.png')
 }
}
if(existsSync(root+'guard.png')){
 const f=root+'guard.png',cells=split(f),atlas=[],rest=[]
 for(let d=0;d<4;d++){
  const row=[]
  for(let i=0;i<4;i++){
   const p=['(',f,'-gravity','NorthWest','-crop',cells[4*d+i],'+repage','-channel','A','-threshold','52%','+channel','-trim','+repage','-resize','74x89','-background','none','-gravity','South','-extent','80x112','-roll','+0-6',')']
   row.push(...p)
   if(i===1)rest.push(...p)
  }
  atlas.push('(',...row,'+append',')')
 }
 cv(...atlas,'-append',px+'pale_guard_walk.png')
 cv(...rest,'-append',px+'pale_guard_idle.png')
}
