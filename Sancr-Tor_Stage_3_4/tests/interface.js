{
 fresh();enter('hall_1f');talk('katarina');showTalk()
 const replyCount=()=>($('story').innerHTML.match(/data-a="pick:/g)||[]).length
 while(!replyCount())flipText('passage',1);assert.equal(replyCount(),2);handler('pick:1');assert.equal(S.talk.page,1);while(!replyCount())flipText('passage',1);assert.equal(replyCount(),2)
 assert($('story').innerHTML.includes('pick:2'))
 handler('choices:1');assert.equal(replyCount(),1);handler('choices:-1')
 handler('pick:2');assert.equal(S.talk.key,'god')
 handler('archive');assert(S.talk.history);assert($('story').innerHTML.includes('паладина'))
 const rows=['tan','tan','bronn','tan'].map(speaker=>({speaker,text:'…'}))
 assert.equal(feed(rows).match(/<strong>/g).length,3)
 for(const key in D.scenario){
  talk(key)
  const pages=passages(S.talk)
  assert.equal(pages.flat().map(x=>x.text).join(''),S.log.map(x=>x.text).join(''))
  S.talk.textPage=pages.length-1
  for(let i=0;i<Math.ceil(S.talk.options.length/2);i++){S.talk.page=i;showTalk();assert(replyCount()<=2&&replyCount()>0,key)}
 }
 fresh();enter('hall_1f');board();board(40);assert.equal(selectedStone,40);board(42);assert.equal(selectedStone,42);board(42);assert.equal(selectedStone,null)
 const g=S.stones;g.cells.fill(0);g.cells[33]=g.cells[37]=1;g.cells[26]=g.cells[30]=-1
 board(33);board(37);assert.equal(selectedStone,37);board(33);board(37);assert.equal(selectedStone,37)
 handler('close')
 for(const id in D.maps){
  enter(id);frameCamera(true);const k=camera.k;zoom(1);assert(camera.k>k);zoom(-1);assert(Math.abs(camera.k-k)<.001)
 }
 console.log('Pages, camera, stones OK')
}
