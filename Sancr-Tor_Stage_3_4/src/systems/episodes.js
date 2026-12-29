const episode=()=>D.episodes.episodes[S.episodeIndex]
const option=(id,label,to=id,why='')=>({id,label,to:'!'+to,why})
function fork(){
 enter('fork');S.objective='Выберите, за кем идти.'
 if(study)return campaign('chapter')
 present('fork','charles',[{speaker:'narrator',text:'Шарль — путь к выходу и битва за Санкр-Тор. Селестина — зачистка катакомб и преследование Зерекса.'}],[option('chapter','Селестина · В катакомбы'),option('charles','Шарль · К выходу'),option('return','Вернуться в Приют')])
}
// Optional authoring extension. The ordinary episode choice still follows the added scene.
function branchTest(rows,flags){
 return !rows?.length||rows.some(row=>row.every(k=>k.startsWith('!')?!flags[k.slice(1)]:!!flags[k]))
}
function branchView(e,advance=false){
 const state=S.story.branches||{},flags=S.story.flags,extra=[]
 let next=S.episodeIndex+1
 for(const g of D.episodes.branching?.groups||[]){
  const picks=state[g.id]||[],chosen=g.options.filter(o=>picks.includes(o.id))
  for(const o of chosen){
   const later=o.later
   if(later?.episode===e.id&&branchTest(later.when,flags))extra.push({speaker:'narrator',text:later.text})
   if(e.id===g.episode&&o.target&&branchTest(o.jumpIf,flags))next=D.episodes.episodes.findIndex(x=>x.id===o.target)
  }
  const parents=(D.episodes.branching?.groups||[]).filter(p=>p.options.some(o=>o.next===g.id))
  if(parents.length&&!parents.some(p=>p.options.some(o=>o.next===g.id&&state[p.id]?.includes(o.id))))continue
  if(advance||g.episode!==e.id||!picks.length&&!branchTest(g.when,flags))continue
  if(!g.options.length){extra.push(...g.lines);continue}
  const out=picks.map(k=>chosen.find(o=>o.id===k)).filter(Boolean).flatMap(o=>[...(o.outcome?[{speaker:'narrator',text:o.outcome}]:[]),...(o.reply||[]).map(l=>({speaker:l.speaker,text:l.text}))])
  if(!picks.includes('skip_topic')&&!chosen.some(o=>!o.optional)){
   const options=g.options.filter(o=>!picks.includes(o.id)&&branchTest(o.when,flags))
   if(options.length){
    if(options.every(o=>o.optional))options.push({id:'skip_topic',label:'Продолжить'})
    return {...e,group:g.id,beats:[...extra,...g.lines,...out],choice:{prompt:g.title,options}}
   }
  }
  extra.push(...out)
 }
 return advance?next:extra.length?{...e,beats:[...extra,...e.beats]}:e
}
function branchPick(v,id){
 const o=v.choice.options.find(x=>x.id===id)
 if(!o)return
 const b=S.story.branches??={},p=b[v.group]??=[]
 if(p.includes(id))return
 p.push(id)
 for(const k of o.flags||[])S.story.flags[k]=true
 for(const line of o.reply||[])for(const k of line.flags||[])S.story.flags[k]=true
 questStep('dia_npc_name',v.group,id)
 changeResources(o.effects)
 const c=D.episodes.branching.groups.find(g=>g.id===v.group).checkpoint
 if(c&&!o.optional&&id!=='skip_topic')b['@'+v.group]??=[id,...c.flags.map(k=>!!S.story.flags[k]),...c.resources.map(k=>S.resources[k]||0)]
 showEpisode()
}
function showEpisode(){
 const e=branchView(episode()),opts=e.choice.options.map((o,i)=>({...option(o.id,o.label,'episode'),index:i}))
 S.currentEpisode=e.id;S.objective=e.title
 if(S.activeCharacter!=='celestina')Party.lead('celestina')
 S.activeCharacter='celestina'
 if(study&&!e.group)rotateOrders(opts)
 present(e.id,e.beats.some(b=>b.speaker==='zereks')?'zereks':e.beats.at(-1)?.speaker||'narrator',e.beats,opts,false,e.choice.prompt)
}
function changeResources(delta){
 const r=S.resources
 for(const [k,v] of Object.entries(delta||{})){
  const key=({cohesion:'unity',warmth:'frost'})[k]||k
  let value=(r[key]||0)+(k==='warmth'?-v:v)
  r[key]=['faith','unity','frost'].includes(key)?Math.max(0,Math.min(10,value)):value
 }
}
function resolveEpisode(index){
 const ep=episode(),o=ep.choice.options[index],flags=S.story.flags
 S.story.tags[o.tag]++;changeResources(o.effects)
 if(o.flag)flags[o.flag]=true
 for(const key of o.flags||[])flags[key]=true
 for(const test of o.flagsIf||[])if(flags[test.hasFlag])for(const key of test.flags)flags[key]=true
 const text=o.outcomeIf?.find(t=>flags[t.hasFlag])?.outcome||o.outcome
 const out=[{speaker:'narrator',text}]
 if(ep.check){
  const c=D.checks.checks.find(c=>c.id===ep.check),key=['E4','E9'].includes(ep.id)?'faith':'unity',passed=S.resources[key]>=1
  const result=passed?c.onSuccess:c.onFailure
  changeResources(result.effects);for(const k of result.flags)flags[k]=true
  S.lastCheck={key,passed,episode:ep.id}
  if(!study)out.push({speaker:'',text:(key==='unity'?'Сплочённость':'Вера')+' ≥ 1 · '+(passed?'успех':'неудача')})
 }
 S.story[ep.id]=o.id
 questStep('dia_npc_name',ep.choice.id,o.id)
 present('outcome','celestina',out,[option('next',ep.encounter?'В бой':'Продолжить')],true)
}
function nextEpisode(){
 S.done.push(episode().id);S.episodeIndex=branchView(episode(),true)
 if(episode()){
  enter(episode().id);S.currentEpisode=episode().id;S.objective=episode().location+' · подойдите к отметке.'
  if(study)showEpisode()
 }else present('final','bronn',[],D.finale.map(o=>option(o.id,o.label,'final')),false,'Зерекс в плену. Как поступить?')
}
function campaign(a,o){
 switch(a){
 case 'return':S.activeCharacter='charles';enter('hall_1f');S.objective='Пять встреч завершены. В зале таверны нажмите «В катакомбы».';return
 case 'charles':
  if(study)return campaign('chapter')
  S.story.charlesAtExit=true;S.activeCharacter='charles'
  return present('exit','charles',[{speaker:'narrator',text:'Путь Шарля ведёт к выходу. Здесь заканчивается доступный текст этой линии. Битва за Санкр-Тор в сценарии пока не описана.'}],[option('chapter','Перейти к Селестине'),option('return','Вернуться в Приют')])
 case 'chapter':if(!study&&!S.beforeCampaign){S.beforeCampaign=clone(S);S.beforeCampaign.talk=null}S.activeCharacter='celestina';S.party=['celestina','tan','bronn','pyrokar'];S.flags.campaignStarted=true;S.tracked='';enter('E1');return showEpisode()
 case 'episode':{const v=branchView(episode());return v.group?branchPick(v,o.id):resolveEpisode(o.index)}
 case 'next':{
  const battle={'battle-cauldron':'cauldron_hall','battle-reagent':'reagent_hall'}[episode().encounter]
  if(battle)return startBattle(battle)
  return nextEpisode()
 }
 case 'final':{
  S.story.finalChoice=o.id;const t=S.story.tags,score=t.D*2+t.G
  const e=D.endings.endings.find(e=>e.min<=score&&score<=e.max)
  S.story.ending=e.id;S.story.losses=e.losses.filter(l=>!l.requiresFlag||S.story.flags[l.requiresFlag]).map(l=>l.text)
  S.flags.chapterComplete=true;S.phase='ending';return
 }
 }
}
function endingScreen(){
 const e=D.endings.endings.find(e=>e.id===S.story.ending)
 page(e.title,'<p>'+esc(D.finale.find(o=>o.id===S.story.finalChoice).text)+'</p><p>'+rich(e.text)+'</p>'+(S.story.losses.length?'<p>Потери · '+esc(S.story.losses.join(', '))+'</p>':'')+line+'<h3>Письмо Бронна</h3><p style="white-space:pre-line">'+esc(D.endings.letters.mixed)+'</p>',study?btn('post','Завершить исследование')+btn('abort','Прервать'):btn('menu','В главное меню')+btn('replay','Заново с развилки')+btn('slots','Сохранения'),'Глава I　·　Конец похода')
}
function replayChapter(){
 const checkpoint=S.beforeCampaign
 if(!study&&checkpoint){S=Object.assign(new GameState(),clone(checkpoint));fork()}
}
