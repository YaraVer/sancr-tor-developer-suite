// The ledger is authoritative. Existing quests read counts of accessible items.
const Bags={
 item:id=>D.items.items.find(v=>v.id===id),
 allowed(id){
  const it=this.item(id)
  if(!it)return []
  if(it.hands===2)return ['right']
  return [...(it.slots||[]).filter(k=>Object.hasOwn(D.interface.slots,k)),...Object.keys(D.equipment).filter(k=>D.equipment[k].items.includes(id))]
 },
 slot(id){return this.allowed(id)[0]},
 locked(owner,key,rows=S.pack.items){
  return key==='left'&&rows.some(o=>o.owner===owner&&o.slot==='right'&&this.item(o.id)?.hands===2)
 },
 roster:()=>S.battle?S.battle.units.filter(o=>!o.enemy).map(o=>o.id):S.party,
 chest:()=>S.mapId==='charles_room'&&S.flags.prologue2Complete,
 worn:owner=>S.pack.items.filter(o=>o.owner===owner&&o.slot),
 find:uid=>S.pack.items.find(o=>o.uid===uid),
 init(){
  if(!S.pack){
   S.pack={next:1,items:[]}
   for(const it of D.items.items)if(it.id!=='gold'){
    for(let i=0;i<S.inventory[it.id];i++)this.add(it.id)
   }
  }
  this.count()
 },
 add(id){S.pack.items.push({id,uid:'it'+S.pack.next++,owner:'shared',slot:''})},
 count(){
  const accessible=this.roster()
  for(const item of D.items.items)S.inventory[item.id]=item.id==='gold'?S.resources.gold:0
  for(const o of S.pack.items){
   if(o.owner==='chest')continue
   if(o.owner!=='shared'&&!S.battle&&!accessible.includes(o.owner)&&!(this.item(o.id).suit&&o.slot)){delete o.cell;o.owner='shared';o.slot=''}
   S.inventory[o.id]++
  }
 },
 change(id,n){
  if(!this.item(id)||id==='gold'||!Number.isInteger(n)||S.inventory[id]+n<0)throw Error(id)
  if(!S.pack)this.init()
  if(n>0)for(let i=0;i<n;i++)this.add(id)
  else for(let i=0;i< -n;i++){
   const candidates=S.pack.items.filter(o=>o.id===id&&o.owner!=='chest')
   const used=candidates.find(o=>o.uid===S.preferredItem)||candidates.find(o=>!o.slot)||candidates[0]
   S.pack.items.splice(S.pack.items.indexOf(used),1)
   if(used.uid===S.preferredItem)S.preferredItem=''
  }
  this.count()
 },
 transfer(uid,owner,slot='',origin){
  const o=this.find(uid)
  if(!o||origin&&o.owner+'/'+o.slot!==origin)return 'Предмет уже перемещён.'
  if(S.talk||S.phase!=='world')return 'Сейчас снаряжение недоступно.'
  if((owner==='chest'||o.owner==='chest')&&!this.chest())return 'Сундук в комнате Шарля.'
  if(!['chest','shared',...this.roster()].includes(owner))return 'Владелец недоступен.'
  if(slot){
   if(!S.party.includes(owner)||!this.allowed(o.id).includes(slot))return 'Эта вещь не подходит к ячейке.'
   const why=fitReason(owner,this.item(o.id));if(why)return why
   if(this.locked(owner,slot))return 'Левая рука занята двуручным оружием.'
   if(this.item(o.id).hands===2&&this.worn(owner).some(i=>i.slot==='left'))return 'Сначала освободите левую руку.'
   if(this.worn(owner).some(i=>i.slot===slot&&i!==o))return 'Сначала освободите ячейку.'
  }
  const prev=o.owner;if(prev!==owner||o.slot!==slot)delete o.cell;o.owner=owner;o.slot=slot;this.count();for(const id of [prev,owner])if(growth(id))growth(id).mana=Math.min(growth(id).mana,maxMana(id));emit('equipmentChanged',{uid,owner,slot});return ''
 },
 valid(s){
  if(!D.items.items.every(o=>o.optional&&s.inventory[o.id]===undefined||Number.isSafeInteger(s.inventory[o.id])&&s.inventory[o.id]>=0&&s.inventory[o.id]<=999))return false
  if(!s.pack)return true
  const p=s.pack,ids=new Set(),slots=new Set(),amount={}
  if(!Number.isSafeInteger(p.next)||p.next<1||!Array.isArray(p.items)||p.items.length>3000)return false
  for(const o of p.items){
   if(!o||!this.item(o.id)||o.id==='gold'||!/^it[1-9]\d*$/.test(o.uid)||Number(o.uid.slice(2))>=p.next||ids.has(o.uid))return false
   if(o.enchant&&(o.id!=='mail34'||o.enchant.armor!==1||o.enchant.recipe!=='reinforce'||!Object.hasOwn(s.characters,o.enchant.source)))return false
   ids.add(o.uid)
   const person=Object.hasOwn(s.characters,o.owner)
   if(!person&&!['chest','shared'].includes(o.owner))return false
   if(o.slot!==''){
    const key=o.owner+'/'+o.slot
    if(!person||fitReason(o.owner,this.item(o.id),s.characters[o.owner]?.progress||null)||!o.slot||!this.allowed(o.id).includes(o.slot)||this.locked(o.owner,o.slot,p.items)||slots.has(key))return false
    slots.add(key)
   }
   if(o.owner!=='chest')amount[o.id]=(amount[o.id]||0)+1
  }
  return Grid34.valid(p.items)&&D.items.items.every(o=>(s.inventory[o.id]??0)===(o.id==='gold'?s.resources.gold:amount[o.id]||0))
 }
}
