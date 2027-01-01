;(()=>{
 document.querySelector('main').hidden=true
 let initial=[CH.x,CH.y],angle=.32,d=1.77,lift=.79,x=initial[0],z=initial[1],area=0
 let light=new THREE.PointLight(0xffe1b4,1.3,5); S.add(light)
 function view(){
   for(const actor of [...PR.filter(e=>!e.solid&&e.img!==torch&&e.img!==scaf&&e.img!==lift&&!flags[e.gone]),...H,...O,...M]){
    if(!actor.img||actor.hp<=0)continue
    const o=sprOf(actor);o.visible=true;o.scale.set(actor.size*.85,actor.size*1.06,1)
    o.position.set(actor.x,floorH(actor.x,actor.y),actor.y)
   }
   if(typeof Field51!=='undefined')Field51.sync()
   R3.setSize(Math.min(innerWidth,1024),Math.min(innerWidth,1024)*innerHeight/innerWidth,false)
   cam.aspect=innerWidth/innerHeight;cam.fov=52;cam.updateProjectionMatrix()
   let y=floorH(x,z)
   cam.position.set(x-Math.sin(angle)*d,lift+y,z+Math.cos(angle)*d)
   cam.lookAt(x,y+.24,z);light.position.copy(cam.position);R3.render(S,cam)
 }
 function focus(key){
   const t=key==='chest'?{x:initial[0],y:initial[1],area:0}:key==='start'?{x:7.5,y:11.9,area:0}:key==='town'?{x:3.5,y:10.4,area:1}:key
   if(!Number.isFinite(t?.x)||!Number.isFinite(t.y))return
   if(area&&!t.area){location.reload();return}
   if(!area&&t.area){startLevel2();area=1;S.add(light)}
   x=t.x;z=t.y;angle=key==='start'?3.26:.32;d=1.77;lift=.79;view()
 }
 focus('chest')
 addEventListener('message',e=>{if(e.source===parent)focus(e.data)})
 let drag
 R3.domElement.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,lift,x,z];R3.domElement.setPointerCapture(e.pointerId)}
 R3.domElement.onpointermove=e=>{if(!drag)return
  let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
  if(e.shiftKey){x=Math.max(.5,Math.min(289.5,drag[4]-.006*dx));z=Math.max(.5,Math.min(29.5,drag[5]-.006*dy))}
  else{angle=drag[2]+dx*.004;lift=Math.max(.2,Math.min(4,drag[3]-dy*.003))}
  view()}
 R3.domElement.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<4){
   const ray=new THREE.Raycaster;ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},cam)
   const hit=ray.intersectObjects(S.children,true).find(h=>h.object.visible)
   if(hit){
    const p=hit.point
    const pt=hit.object.isSprite?hit.object.position:p
    if(!e.altKey&& !area&&Math.abs(p.x-CH.x)<.36&&Math.abs(p.z-CH.y)<.25&&p.y<.46)parent.postMessage('chest','*')
    else if(e.altKey||hit.object.isSprite)parent.postMessage({type:'target',area,x:pt.x,y:pt.z,move:e.altKey,ok:map[pt.z|0]?.[pt.x|0]==='.'},'*')
    else if(p.x>=0&&p.x<290&&p.z>=0&&p.z<30&&!['#','R','H','o'].includes(map[p.z|0][p.x|0]))parent.postMessage({type:'cell',x:Math.floor(p.x)+.5,y:Math.floor(p.z)+.5,area},'*')
   }
  }drag=null}
 R3.domElement.onwheel=e=>{e.preventDefault();d=Math.min(6,Math.max(.5,d*(e.deltaY>0?1.1:.91)));view()}
 addEventListener('resize',view)
 parent.postMessage('ready','*')
})()
