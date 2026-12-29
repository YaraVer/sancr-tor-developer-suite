// --- новая локация из JSON ---
function toLocation(d,id,name){const items=d.layers.filter(l=>l.on&&l.items).flatMap(l=>l.items),lost=[],r=d.room,meta=r?.meta||{floor:'',tile:'stone',mood:'warm',ambient:'dust'};
 const m={...meta,id,name,width:d.cols,height:d.rows,walls:meta.walls||(r?.wall?{north:r.north,west:r.west,height:r.wall,style:'stone'}:{north:false,west:false,style:'none'}),props:[],npcs:[],playerStart:{},blocked:(d.holes||[]).map(k=>k.split(',').map(Number))};
 items.forEach((o,n)=>{const at={x:o.x,y:o.y};if(o.kind=='start'){m.playerStart[o.title.replace('старт: ','')]=at;return}if(o.kind=='npc'){m.npcs.push({...o.src,...at});return}
  let a=o.asset,width=o.width;
  if(a?.startsWith('game:')){const k=a.slice(5);if(!game.pics[a]){if(d.pics?.[a]&&k.startsWith('me:')){game.stored[k]=game.pics[a]=d.pics[a]}else{lost.push(k);return}}a=k}
  else if(a){if(local&&!files[a]){lost.push(a);return}const k='me:'+a;game.added[k]=a;width=width||img(a).naturalWidth||100;game.pics['game:'+k]=img(a).src;a=k}
  const p={...o.src,id:o.id||o.src?.id||id+'_'+n,type:o.src?.type||a,x:o.x,y:o.y,drawWidth:width||100,rotation:o.rot||0,tilt:o.tilt||0,flip:!!o.flip,label:o.name||'',action:o.action||'',blocks:!!o.solid};if(o.loot)p.loot=o.loot;
  if(a)p.asset=a;if(o.kind=='wall'){p.placement='wall';if(r?.wall)p.wallY=+(o.z/r.wall).toFixed(3)}m.props.push(p)});
 if(!Object.keys(m.playerStart).length)m.playerStart={charles:{x:1,y:1},celestina:{x:2,y:1}};
 return{m,lost,tiles:d.layers.some(l=>l.cells&&Object.keys(l.cells).length)}}
$('ladd').onclick=()=>$('lfile').click();
$('lfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!game)return;let d;try{d=JSON.parse(await f.text());if(!d.layers)throw 0}catch{say('Это не файл карты');return}
 const name=prompt('Название новой локации',f.name.replace(/\.json$/,''));if(!name)return;
 let id=f.name.replace(/\.json$/,'').replace(/[^A-Za-z0-9_]+/g,'_')||'location';while(game.maps[id])id+='_new';
 const{m,lost,tiles}=toLocation(d,id,name);commit();game.fresh.push(id);game.maps[id]=m;$('loc').add(new Option(name,id));$('loc').value=id;openLoc(id);dirty=true;
 const notes=[];if(tiles)notes.push('тайлы не перенесены: игра их не поддерживает');if(lost.length)notes.push('не найдены картинки: '+[...new Set(lost)].join(', '));
 say('Локация добавлена'+(notes.length?' ('+notes.join('; ')+')':'')+'. Сохраните игру')};
