// Run against the built HTML in the Stage 3.4 fixture harness.
handler('play');handler('awaken')
const first48=D.maps.charles_room,door48=D.transitions.charles_room.room_door
const snapshots48=[]
const key48='Key002-Pdvl'
const capture48=()=>snapshots48.push([S.mapId,S.player.x,S.player.y,S.player.dir,S.inventory[key48]||0,!!S.flags.entered_corridor_2f])
S.flags.prologue1Complete=true
interact('room_door');capture48()
if(interact.toString().includes('tr.closed')){
enter('charles_room')
Object.assign(door48,{closed:true,spawn:[1,1,3],lock:{item:key48,keep:false,consume:true,stateId:'trial48',text:'key'}})
give(key48);interact('room_door');capture48()
door48.closed=false;interact('room_door');capture48()
enter('charles_room');interact('room_door');capture48()
door48.lock.keep=true;give(key48);interact('room_door');capture48()
enter('charles_room');interact('room_door');capture48()
}
console.log('SYNC48 '+JSON.stringify([first48.title,first48.objects.find(x=>x.id==='bed_charles').width,D.scenario.awake.lines[0].text,snapshots48]))
