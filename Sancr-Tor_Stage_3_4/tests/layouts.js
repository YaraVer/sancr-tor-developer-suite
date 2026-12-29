(()=>{
 window.seq=(window.seq||0)+1
 const testBox=(key)=>{const a=document.querySelector(key);if(!a)return 'no '+key;const b=a.getBoundingClientRect();return [key,b.left,b.top,b.right,b.bottom,a.scrollWidth-a.clientWidth].join(' ')}
 if(seq===1){handler('play');handler('awaken');return testBox('.conversation')}
 if(seq===3)return 'snap-1.png'
 if(seq===6){fresh();S.flags.prologue2Complete=true;S.flags.charlesRecovered=true;enter('katarina_room');redraw(true);return testBox('.bar')}
 if(seq===8)return 'snap-2.png'
 if(seq===11){give('bread',2);give('honey');give('wormwood');give('juniper');handler('inventory');return testBox('[data-window]')}
 if(seq===13)return 'snap-3.png'
 if(seq===16){handler('close');S.flags.campaignStarted=true;enter('E4');redraw(true);return testBox('.bar')}
 if(seq===18)return 'snap-4.png'
 if(seq===21){startBattle('cauldron_hall');redraw(true);return testBox('.bar')}
 if(seq===23)return 'snap-5.png'
 if(seq===27)return 'DONE'
 return 'wait'
})()
