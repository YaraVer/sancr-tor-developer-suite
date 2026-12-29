(()=>{
 window.checkBed=(window.checkBed||0)+1
 try{
  if(checkBed===1){handler('play');handler('awaken');return 'awake'}
  if(checkBed===3)return 'snap-entrance.png'
  if(checkBed===5){
   while(document.querySelector('.nextText'))document.querySelector('.nextText').click()
   handler('pick:0');S.zoom=2.4;frameCamera(true)
   return document.querySelector('.patient')?'zoom':'FAIL missing patient'
  }
  if(checkBed===7)return 'snap-bed.png'
  if(checkBed===9){window.anchor=document.querySelector('.fitted').getBoundingClientRect().top;window.foldStart=getComputedStyle(document.querySelector('.fold')).transform}
  if(checkBed===13){
   if(anchor!==document.querySelector('.fitted').getBoundingClientRect().top||foldStart===getComputedStyle(document.querySelector('.fold')).transform)return 'FAIL motion'
   S.flags.charlesRecovered=true;redraw()
   return document.querySelector('.patient,.fitted,.bedpost,.fold')?'FAIL after recovery':'DONE bed'
  }
 }catch(e){return 'FAIL '+e}
 return 'waiting'
})()
