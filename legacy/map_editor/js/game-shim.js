// этот код выполняется внутри сохранённой игры
function shim(root){const P=root.WorldScene&&root.WorldScene.prototype;if(!P)return;const L=JSON.parse(document.getElementById('me-assets').textContent);
 const load=P.loadImages;P.loadImages=function(){load.apply(this,arguments);for(const k in L){const i=new Image();i.onload=()=>this.render();i.src=L[k];this.roomAssets[k]=i}};
 const apply=(c,x,y,p,rot)=>{const f=p.flip?-1:1;c.translate(x,y);if(rot)c.rotate(rot*Math.PI/180);c.transform(f,Math.tan((p.tilt||0)*Math.PI/180)*f,0,1,0,0);c.translate(-x,-y)};
 const prop=P.drawProp;P.drawProp=function(p){if(!p.flip&&!p.tilt)return prop.call(this,p);const c=this.ctx,q=this.project(p.x,p.y);c.save();apply(c,q.x,q.y,p,0);try{prop.call(this,p)}finally{c.restore()}};
 // выбранный предмет, запертые двери и предметы с текстом
 let armed=null;const badge=document.createElement('div');badge.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:9999;background:#222;color:#fd6;padding:6px 14px;border:1px solid #fd6;display:none';document.body.append(badge);
 const arm=id=>{armed=id;const it=id&&root.data.items.items.find(i=>i.id===id);badge.textContent=it?'Выбрано: '+it.name+' (Esc — отменить)':'';badge.style.display=it?'block':'none'};
 addEventListener('keydown',e=>{if(e.key==='Escape')arm(null)});
 const read=it=>{const o=document.createElement('div'),b=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:10000;background:#000a;display:flex;align-items:center;justify-content:center';
  b.style.cssText='width:min(90vw,520px);min-height:240px;max-height:80vh;overflow:auto;padding:28px;background:#2b2a24 center/cover;color:#f3ead0;white-space:pre-wrap;border:2px solid #c9a44c;text-shadow:0 1px 3px #000';
  if(it.textBg)b.style.backgroundImage='url("'+it.textBg+'")';b.textContent=it.text;o.append(b);o.onclick=()=>o.remove();document.body.append(o)};
 const hook=()=>{const inv=root.inventory;if(!inv||inv.meHooked)return;inv.meHooked=true;const use=inv.use;inv.use=function(id){const it=root.data.items.items.find(i=>i.id===id);
   const isKey=Object.values(root.data.transitions).some(m=>Object.values(m).some(t=>t.lock&&t.lock.item===id));
   if(isKey){if(armed===id){arm(null);return}arm(id);root.ui.notice('Теперь щёлкните по двери.');return}
   if(!it||!(it.kind||it.text))return use.apply(this,arguments);
   const l=it.kind==='link'&&it.link;if(l){if(!inv.has(l.need,1)){const n=root.data.items.items.find(i=>i.id===l.need);root.ui.notice('Нужен предмет: '+(n?n.name:l.need));return}
    l.remove.forEach(x=>inv.has(x,1)&&inv.remove(x,1));l.give.forEach(x=>inv.add(x,1));if(l.fx)effect(l.fx)}
   if(it.fx)effect(it.fx);if(it.consume&&inv.has(id,1))inv.remove(id,1);if(it.sound)new Audio(it.sound).play().catch(()=>{});if(it.text||it.textBg)read(it);root.ui.render()}};
 // здоровье, мана и выносливость: собственные шкалы 0–100, хранятся в состоянии игры
 const hud=document.createElement('div');hud.style.cssText='position:fixed;left:8px;bottom:8px;z-index:9999;background:#222c;color:#eee;padding:4px 10px;display:none';document.body.append(hud);
 const change=(p,d)=>{const s=root.state.meStats||(root.state.meStats={health:50,mana:50,stamina:50});s[p]=Math.max(0,Math.min(100,s[p]+d));hud.textContent='Здоровье '+s.health+' · Мана '+s.mana+' · Выносливость '+s.stamina;hud.style.display='block'};
 const effect=f=>{const d=f.dir*f.value;if(!f.long){change(f.param,d);return}const state=root.state;let left=f.sec;const t=setInterval(()=>{if(root.state!==state){clearInterval(t);return}change(f.param,d);if(--left<=0)clearInterval(t)},1000)};
 addEventListener('pointerdown',hook,true);
 const exec=P.executeTarget;P.executeTarget=function(t){hook();const p=t&&t.type==='prop'&&t.value,S0=root.state;
  const act=p&&((root.data.interactions[this.map.id]||{})[p.id]?.action||p.action),lock=act==='transition'&&root.data.transitions[this.map.id]?.[p.id]?.lock,open_=p&&'unlock_'+this.map.id+'_'+p.id;
  if(lock&&!S0.flags[open_]){if(!armed){root.ui.notice(lock.text);return}
   if(armed!==lock.item||!root.inventory.has(armed,1)){arm(null);root.ui.notice('Этот предмет здесь не поможет.');return}
   if(lock.consume)root.inventory.remove(armed,1);if(lock.keep)S0.flags[open_]=true;arm(null);return exec.apply(this,arguments)}
  if(armed){arm(null);root.ui.notice('Этот предмет здесь не поможет.');return}
  if(!p||p.action!=='loot'||!p.loot)return exec.apply(this,arguments);
  const S=root.state,key='loot_'+this.map.id+'_'+p.id,L=p.loot;if(L.once&&S.flags[key]){root.ui.notice(L.empty);return}
  const got=[];for(const r of L.items){root.inventory.add(r.id,r.n);const it=root.data.items.items.find(i=>i.id===r.id);got.push((it?it.name:r.id)+' ×'+r.n)}
  if(L.gold){S.gold=(S.gold||0)+L.gold;got.push('золото: '+L.gold)}S.flags[key]=true;root.ui.notice(got.length?'Найдено: '+got.join(', '):L.empty);root.ui.render()};
 const wall=P.drawWallDecor;P.drawWallDecor=function(){const all=this.map.props||[],odd=p=>p.placement==='wall'&&p.asset&&(p.flip||p.tilt||p.rotation),h=this.hoverObject;
  try{this.map.props=all.filter(p=>!odd(p));wall.call(this);this.hoverObject=null;const c=this.ctx,wh=((this.map.walls||{}).height||140)*this.camera.scale;
   for(const p of all.filter(odd)){const q=this.project(p.x,p.y);this.map.props=[p];c.save();apply(c,q.x,q.y-wh*(p.wallY??.58),p,p.rotation);wall.call(this);c.restore()}}
  finally{this.map.props=all;this.hoverObject=h}}}
