// Run node tools/icons.mjs from project root with ImageMagick 6.
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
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
const atlas='art/source/rpg.png'
const files='gear/head gear/neck gear/cloak gear/armor gear/right gear/left gear/ring1 gear/ring2 gear/belt gear/feet skills/strike spells/lesson skills/guard spells/heal spells/fire spells/ward'.split(' ')
split(atlas).forEach((rect,i)=>{
 const path='assets/ui/'+files[i]
 mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true})
 cv(atlas,'-crop',rect,'+repage','-channel','A','-level','22%,86%','+channel','-trim','+repage','-resize','58x58','-gravity','center','-background','none','-extent','64x64','-strip','PNG32:'+path+'.png')
})
