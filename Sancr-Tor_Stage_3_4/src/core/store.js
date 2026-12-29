const Store={
 key:n=>'st:3:'+n,
 read(n='auto'){try{let v=JSON.parse(localStorage.getItem(this.key(n)));if(validSave(v))return v}catch{}},
 write(n='auto'){
  if(!S||S.mode!=='play'||study)return false
  try{localStorage.setItem(this.key(n),JSON.stringify({version:3,state:S,date:new Date().toLocaleString('ru-RU')}));return true}
  catch{notice('Браузер запретил запись. Экспортируйте игру в файл.');return false}
 },
 restore(v){if(study||!validSave(v)||v?.version!==3||v.state?.mode!=='play'||!Object.hasOwn(D.maps,v.state.mapId))return
   S=migrateState(Object.assign(new GameState(),clone(v.state)));if(S.battle)for(const u of S.battle.units)u.state=u.hp?'ready':'shutdown'
   if(S.talk){
    const t=S.talk
    t.page??=0;t.textPage??=0
    const node=D.scenario[t.key]
    if(node)for(const o of t.options){
     const ref=node.options.find(a=>a.id===o.id)
     if(ref)o.condition=ref.condition
     o.why=reason(o)
    }
   }
   volume=S.volume;armed=panel='';emit('restore')}
}
const sound=new Audio();sound.loop=true
function music(key){
 sound.volume=volume
 if(!volume){sound.pause();sound.dataset.wanted=key;return}
 sound.dataset.wanted=key
 if(key!==sound.dataset.key){sound.src=A['audio/'+D.tracks[key]];sound.dataset.key=key}
 if(sound.paused)sound.play().catch(()=>{})
}
function download(file,data){
 const el=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 el.download=file;el.href=url;el.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function validSave(v){
 const s=v?.state
 if(v?.version!==3||s?.mode!=='play'||!Object.hasOwn(D.maps,s.mapId)||!Object.hasOwn(D.characters,s.activeCharacter))return false
 if(!s.flags||!s.characters||!s.inventory||!s.story||!s.resources||!s.player||!Array.isArray(s.party)||!Array.isArray(s.journal)||!Array.isArray(s.log))return false
 if(!s.party.every(k=>Object.hasOwn(D.characters,k))||!Number.isFinite(s.zoom)||!Number.isFinite(s.volume)||s.volume<0||s.volume>1)return false
 if(!Iso.inside(D.maps[s.mapId],s.player.x,s.player.y)||!['intro','world','battle','defeat','ending'].includes(s.phase))return false
 if(s.battle&&!D.battles.maps.some(m=>m.id===s.mapId&&m.id===s.battle.id))return false
 if(s.battle&&!s.battle.units.every(u=>/^[a-z0-9_]+$/.test(u.id)&&[u.x,u.y,u.hp,u.maxHp,u.attack,u.defense,u.dir].every(Number.isFinite)))return false
 if(s.talk&&!Array.isArray(s.talk.options))return false
 return progressValid(s)&&Loadout.valid(s)&&Bags.valid(s)&&!JSON.stringify(s).includes('"__proto__"')
}
