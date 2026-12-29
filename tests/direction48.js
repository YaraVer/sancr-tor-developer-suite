handler('play');handler('awaken')
let vis48={dataset:{hero:'celestina'},isConnected:true,style:{setProperty(){}},querySelector(){return {}},classList:{toggle(){}}}
D.studio.clips['celestina.walk']={asset:'characters/pixel/celestina_walk.png',mode:'loop',frames:[{x:80,y:112,w:80,h:112,dir:0,dx:0,dy:0,px:40,py:105,ms:280}]}
globalThis.performance={now:()=>1}
globalThis.requestAnimationFrame=()=>{}
stride(vis48,0,true)
assert.equal(+vis48.dataset.dir,1);assert.equal(+vis48.dataset.frame,2)
console.log('PASS HTML remapped walking direction 0 uses body row 1 and attachment 2')
