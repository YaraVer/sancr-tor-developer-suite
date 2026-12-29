for(const [k,v] of Object.entries({title:'environment/title.webp',tile:'tiles/iso_tiles.png',stone:'atlas/terrain1.webp',oak:'atlas/terrain0.webp',rock:'atlas/terrain2.webp',snow:'atlas/terrain3.webp'}))document.documentElement.style.setProperty('--'+k,'url("'+img(v)+'")')
menu()
