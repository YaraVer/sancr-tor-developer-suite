const playable=Object.keys(D.characters).filter(k=>D.characters[k].spriteKey)
assert.equal(playable.length,9)
for(const ch of playable)for(let dir=0;dir<4;dir++){
 fresh();enter('charles_room');S.activeCharacter=ch;S.player.dir=dir;drawMap(true)
 const part=ground.innerHTML.split('id="hero"').at(-1)
 assert(part.includes(img(art(ch+'_walk')))&&part.includes(img(art(ch+'_idle'))))
 assert(part.includes('--sy:'+(-112*dir)+'px'))
}
for(const [id,m] of Object.entries(D.maps)){
 fresh();enter(id)
 if(m.allies)startBattle(id)
 redraw(true)
 for(const node of ['field','hud','story'])assert(!/src="undefined"|url\(['"]?undefined/.test($(node).innerHTML),id)
}
for(const node of Object.keys(D.scenario)){
 fresh();enter('hall_1f');talk(node);showTalk()
 assert(!/src="undefined"|\[Доступна|\[Сцена|\[недоступно/.test($('story').innerHTML),node)
}
for(const e of D.episodes.episodes.filter(o=>o.check)){
 fresh();S.episodeIndex=e.order-1
 const key=['E4','E9'].includes(e.id)?'faith':'unity'
 const idx=e.choice.options.findIndex(o=>!(o.effects[key]||o.effects.cohesion))
 for(const v of [0,1]){
  fresh();S.episodeIndex=e.order-1;S.resources[key]=v;showEpisode()
  let o=e.choice.options.findIndex(o=>(o.effects[key]??(key==='unity'?o.effects.cohesion:0)??0)===0)
  if(o<0){o=e.choice.options.findIndex(o=>(o.effects.cohesion||0)<0);S.resources[key]=v+Math.abs(e.choice.options[o].effects.cohesion)}
  pick(o);assert.equal(S.lastCheck.passed,v>=1,e.id)
 }
}
for(const k of ['PS','CF','SC','SS','ER','AV']){
 const n=Object.values(D.codebook.episodes).filter(r=>r.includes(k)).length
 assert.equal(n,{PS:6,CF:5,SC:4,SS:4,ER:5,AV:4}[k])
}
console.log('Coverage OK')
