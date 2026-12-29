// Pack transparent source cells at 2x. Keep the original framing for weapon pivots.
import {execFileSync as exec} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const root='assets/characters/fittings/'
mkdirSync(root,{recursive:true})
const cv=(...a)=>exec('convert',a.map(String),{maxBuffer:50e6})
function atlas(name,ids,cols,w,h,top=0){
 for(const [i,key] of ids.entries()){
  const x=i%cols*w,y=Math.floor(i/cols)*h
  const area=(name==='grip'?[0,416,830,1254]:[0,490,1024])
  const low=name==='plate'?y:area[Math.floor(i/cols)],high=name==='plate'?y+h:area[Math.floor(i/cols)+1]
  const region=w+'x'+(high-low)+'+'+x+'+'+low
  cv('art/source/'+name+'Fit.png','-crop',region,'+repage','-channel','A','-threshold','58%','+channel','-trim','+repage','-resize','120x148','-strip','PNG32:'+root+key+'.png')
 }
}
atlas('plate',['steelFront','steelBack','broadFront','broadBack'],2,627,627)
atlas('grip',['sword','greatsword','axe','spear','hammer','dagger','bow','crossbow','shield'],3,418,418)
atlas('kit',['helm','helmRear','boot','cloak','belt','bootRear'],3,512,512)
// Project a 3D cloth mesh to the bed plane. U runs across the mattress, V from collar to foot.
// Height contains two low lateral rolls and shallow local creases, never a global scale.
const sq=x=>x*x,gauss=(x,c,w)=>Math.exp(-sq((x-c)/w))
for(const [i,key] of ['charles','celestina'].entries()){
 const tex=cv('art/source/fabricFit.png','-crop','768x1024+'+i*768+'+0','+repage','-resize','320x420!','-depth',8,'rgb:-')
 const W=700,H=636,field=Buffer.alloc(W*H*4)
 const ease=x=>Math.min(1,Math.max(0,x)),wave=Math.sin
 function point(u,v){
  const center=.48+(i?.035:-.012)+.034*wave(v*5+i)
  const tuck=ease((v-.93)*14),rim=ease((u-.924)*13)
  const a=Math.min(u,.939),b=Math.min(.94,v)
  const cross=a*60,length=(i?80:78)*(1-b/.94)
  const drape=(5+.85*wave(v*28+i))*rim+(4+wave(u*22))*tuck
  const dip=gauss(u,center,.18)*gauss(v,0,.1)*(i?5.8:4.7)
  const body=(i?4.7:5.25)*gauss(u,center,.286)*gauss(v,.22,.52)
  const seam=wave(19*u+7*v+i)+.5*wave(31*u-9*v)
  const fold=(.35*seam+.5*wave(26*v-6*u+i)*gauss(v,.25,.25))*(1-rim)
  const x=17+cross+length-dip+rim*1.6-tuck*.9
  const y=89.8+cross*.5-length*.5-body-fold+drape+dip*.5
  return [x,y,1.26+fold*.16+body*.023-rim*.36-tuck*.32+.06*wave(41*v+4*u)]
 }
 for(let j=0;j<=930;j++){
  const t=j/930
  for(let k=0;k<=760;k++){
   const u=k/760,v=t
   const [x,y,s]=point(u,v)
   const pos=(Math.round(y*4)*W+Math.round(x*4))*4
   const src=3*(Math.round(v*419)*320+Math.round(u*319))
   for(let c=0;c<3;c++)field[pos+c]=Math.min(255,tex[src+c]*s)
   field[pos+3]=255
  }
 }
 exec('convert',['-size',W+'x'+H,'-depth','8','rgba:-','-resize','350x318!','-strip','PNG32:assets/atlas/room/linen_'+key+'.png'],{input:field})
}
