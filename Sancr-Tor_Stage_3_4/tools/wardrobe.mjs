// Convert independent directional base poses into anchored body and gait sheets.
// Shoulders counter the pelvis. A planted sole stays at y=105, the swing knee flexes.
import {execFileSync} from 'node:child_process'
const cols=[['celestina','charles','katarina','pyrokar'],['tan','bronn']]
const cv=(...a)=>execFileSync('convert',a.map(String))
const W=80,H=112
const target='assets/characters/wardrobe/'
function output(data,w,h,name){
 execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-strip','PNG32:'+target+name+'.png'],{input:data})
}
for(const [group,ids] of cols.entries()){
 const file='art/source/base-'+(group?'dwarf':'human')+'.png'
 const [w,h]=cv(file,'-format','%w %h','info:').toString().split(' ').map(Number)
 for(const [col,id] of ids.entries()){
  const idle=Buffer.alloc(80*448*4),walk=Buffer.alloc(320*448*4)
  const height=[96,98,95,93,80,80][col+group*4]
  for(let d=0;d<4;d++){
   const region=Math.floor(w/ids.length)+'x'+Math.floor(h/4)+'+'+Math.floor(w*col/ids.length)+'+'+Math.floor(h*d/4)
   const frame=cv(file,'-crop',region,'+repage','-channel','A','-threshold','58%','+channel','-trim','+repage','-resize','68x'+height,'-background','none','-gravity','South','-extent','80x112','-roll','+0-6','-depth',8,'rgba:-')
   frame.copy(idle,d*W*H*4)
   const hx=40,hip=group?78:66,sh=group?49:33
   const facing=[1,-1,-1,1][d],down=d<2?1:-1
   for(let f=0;f<4;f++){
    const phase=[1,0,-1,0][f]
    for(let y=0;y<106;y++)for(let x=0;x<80;x++){
     const side=x<hx?-1:1,depth=side*facing*down
     const leg=Math.max(0,Math.min(1,(y-hip)/(105-hip)))
     const knee=Math.sin(leg*Math.PI)
     const lift=(f===1&&depth===1||f===3&&depth===-1)?1:0
     let dx=0,dy=f%2?1:0
     if(y>=hip){
      dx=phase*side*down*leg*(phase*down>0?1:6)-knee*lift*facing*3
      dy=leg*(lift*4+Math.max(0,depth*phase)*2)+(1-leg)*dy
     }else if(y>sh&&Math.abs(x-hx)>(group?13:10)){
      dx=-phase*side*down*(y-sh)/(hip-sh)*2
     }
     const px=x-Math.round(dx),py=y-Math.round(dy)
     if(px<0||px>=W||py<0)continue
     const off=(y*W+x)*4
     if(frame[off+3]<45)continue
     frame.copy(walk,((d*H+py)*320+f*W+px)*4,off,off+4)
     if(y===hip&&f%2)frame.copy(walk,((d*H+py+1)*320+f*W+px)*4,off,off+4)
    }
   }
  }
  for(let d=0;d<4;d++)for(let f=0;f<4;f++){
   const off=y=>4*((d*112+y)*320+80*f)
   let foot=105
   while(foot>0&&!walk.subarray(off(foot),off(foot)+320).some((n,i)=>i%4===3&&n>0))foot--
   for(let y=105;y>=0;y--){
    const src=y-105+foot
    if(src>=0)walk.copy(walk,off(y),off(src),off(src)+320)
    else walk.fill(0,off(y),off(y)+320)
   }
  }
  output(idle,W,448,id+'_idle');output(walk,320,448,id+'_walk')
 }
}
