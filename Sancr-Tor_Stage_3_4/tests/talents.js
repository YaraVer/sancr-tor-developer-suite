{
 fresh();enter('charles_room');redraw()
 const hero=S.activeCharacter,abi=()=>Loadout.get(hero)
 handler('bio:'+hero);assert(abi().every(k=>k===null))
 assert($('modal').innerHTML.includes(S.characters[hero].status))
 handler('path:'+hero+'/tactics');handler('choose:'+hero+'/heavy');assert.equal(abi()[0],'heavy')
 handler('slot:'+hero+'/0');handler('choose:'+hero+'/guard');assert.equal(abi()[0],'guard')
 assert(!Loadout.set(hero,0,'heal'));assert(!Loadout.set(hero,5,'fire'))
 handler('path:'+hero+'/support');handler('choose:'+hero+'/heal');assert.equal(abi()[5],'heal')
 for(const i of [5,0]){handler('slot:'+hero+'/'+i);handler('clear:'+hero)}
 assert(abi().every(k=>k===null))
 handler('close');console.log('Skills and spells OK')
}
