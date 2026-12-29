function actor(id,dir=1,pose='idle'){
 if(D.characters[id]&&!D.characters[id].spriteKey)return '<img class="still" width="80" src="'+img(D.characters[id].idleSprite)+'">'
 const key=D.characters[id]?.spriteKey||id,c=costume(id)
 const asset=name=>img(c&&!c.baked?'characters/wardrobe/'+key+'_'+name+'.png':art(key+'_'+name))
 const common=`--idle:url('${asset('idle')}');--walk:url('${asset('walk')}');--sy:${-dir*112}px`
 if(!c)return `<i class="actor" data-dir="${dir}" style="${common};background-position-y:var(--sy)"></i>`
 return `<i class="actor fitted-actor" data-hero="${id}" data-dir="${dir}" data-frame="0" data-pose="${pose}" style="${common};--sx:0px"><i class="wearables">${wearableLayers(c,dir,0,pose)}</i></i>`
}
// One render transaction changes the body cell AND every attachment. No independent gear clock.
function applyPose(a,d,f,pose='idle'){
 if(!a)return
 if(a.dataset.hero==null){a.dataset.dir=d;a.style.backgroundPositionY=(-112*d)+'px';a.classList.toggle('walking',!!f);return}
 if(+a.dataset.dir===d&&+a.dataset.frame===f&&a.dataset.pose===pose)return
 const c=costume(a.dataset.hero)
 a.dataset.dir=d;a.dataset.frame=f;a.dataset.pose=pose
 a.style.setProperty('--sy',(-112*d)+'px');a.style.setProperty('--sx',(-80*Math.max(0,f-1))+'px')
 a.classList.toggle('walking',!!f)
 a.querySelector('.wearables').innerHTML=wearableLayers(c,d,f,pose)
}
function stride(a,dir,moving){
 if(!a)return
 if(!moving){
  a.gait=null;if(a.style.translate)a.style.translate='';applyPose(a,dir,0);return
 }
 if(a.gait){a.gait.dir=dir;applyPose(a,dir,+a.dataset.frame||1,'walk');return}
 const run=a.gait={dir,start:performance.now()}
 function tick(now){
  if(!a.isConnected||a.gait!==run)return
  const clip=D.studio.clips[a.dataset.hero+'.walk']
  const frames=clip?.frames?.filter(v=>v.dir===run.dir&&v.w===80&&v.h===112&&v.x%80===0&&v.x<320&&v.y%112===0&&v.y>=0&&v.y<448)
  if(frames?.length&&clip.asset==='characters/pixel/'+a.dataset.hero+'_walk.png'){
   const seq=clip.mode==='ping'?frames.concat(frames.slice(1,-1).reverse()):frames
   const total=seq.reduce((s,v)=>s+v.ms,0)
   let time=clip.mode==='once'?Math.min(total-1,now-run.start):(now-run.start)%total
   const v=seq.find(v=>(time-=v.ms)<0)||seq[0]
   applyPose(a,v.y/112,1+v.x/80,'walk')
   a.style.translate=(v.dx+40-v.px)+'px '+(v.dy+105-v.py)+'px'
  }else applyPose(a,run.dir,Math.floor((now-run.start)/140)%4+1,'walk');requestAnimationFrame(tick)
 }
 tick(run.start)
}
function effect(key,o){
 const el=document.createElement('i')
 el.className='fx';el.style.cssText=at(o.x,o.y,1)+';background-image:url('+img('vfx/'+key+'.png')+')'
 ground.append(el);setTimeout(()=>el.remove(),660)
}
