(()=>{
 window.ln=(window.ln||0)+1
 try{
  if(ln===1){fresh();enter('charles_room');S.zoom=2.25;redraw(true)}
  if(ln===4)return 'snap-charles.png'
  if(ln===6){S.flags.charlesRecovered=S.flags.prologue2Complete=true;S.activeCharacter='charles';enter('celestina_room');redraw(true)}
  if(ln===8)return 'snap-celestina.png'
  if(ln===10){window.fixed=document.querySelector('.fitted').getBoundingClientRect().top;window.prevFold=getComputedStyle(document.querySelector('.fold')).transform}
  if(ln===13){
   if(document.querySelector('.fitted').getBoundingClientRect().top!==fixed||getComputedStyle(document.querySelector('.fold')).transform===prevFold)return 'FAIL cloth'
   S.zoom=1.2;redraw(true)
  }
  if(ln===16)return 'snap-room.png'
  if(ln===18)return 'DONE linen'
 }catch(e){return 'FAIL '+e}
 return 'waiting'
})()
