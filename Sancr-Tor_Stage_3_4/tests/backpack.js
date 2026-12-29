{
 fresh();enter('charles_room');redraw();give('bread',2);give('honey');give('field_notes')
 handler('inventory')
 const before=JSON.stringify(S.pack)
 for(const t of Object.keys(D.interface.tabs)){
  handler('filter:'+t)
  const html=$('modal').innerHTML
  assert(html.includes('Золото　'+S.resources.gold))
  assert.equal(html.includes('data-item="bread"'),['all','#food'].includes(t))
  assert.equal(html.includes('data-item="field_notes"'),['all','#books'].includes(t))
  assert.equal(before,JSON.stringify(S.pack))
 }
 handler('close');console.log('Backpack OK')
}
