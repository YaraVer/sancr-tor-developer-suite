// Run from project root, node tools/pack.mjs <art directory>. ImageMagick 6.
import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync,existsSync} from 'node:fs'
const root='art/source/',out='assets/',px=out+'characters/pixel/'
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
if(existsSync(root+'patrol34.png')){
 const f=root+'patrol34.png',cells=split(f),atlas=[],rest=[]
 for(let d=0;d<4;d++){
  const row=[]
  for(let i=0;i<4;i++){
   const p=['(',f,'-gravity','NorthWest','-crop',cells[4*d+i],'+repage','-channel','A','-threshold','52%','+channel','-trim','+repage','-resize','73x77','-background','none','-gravity','South','-extent','80x112','-roll','+0-6',')']
   row.push(...p)
   if(i===1)rest.push(...p)
  }
  atlas.push('(',...row,'+append',')')
 }
 cv(...atlas,'-append',px+'patrol_guard_walk.png')
 cv(...rest,'-append',px+'patrol_guard_idle.png')
}
for(const [i,name] of ['oak_flight','stairwell','stone_flight','beer_cart'].entries()){
 cv(root+'steps34.png','-crop','627x627+'+627*(i%2)+'+'+627*Math.floor(i/2),'+repage','-channel','A','-threshold','44%','+channel','-trim','+repage','-resize','255x255','-strip','PNG32:assets/atlas/room/'+name+'.png')
}
