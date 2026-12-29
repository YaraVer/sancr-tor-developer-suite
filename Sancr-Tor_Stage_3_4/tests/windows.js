{
 fresh();enter('charles_room');redraw()
 Desk.toggle('profile');assert.equal(panel,'profile');Desk.toggle('bag')
 assert.equal(Desk.open.size,2);handler('dock');assert(Desk.pair())
 handler('dismiss:bag');assert(!Desk.pair());Desk.toggle('bag');assert(Desk.pair())
 handler('dock');assert(!Desk.pair());handler('close');assert(!Desk.open.size)
 console.log('Window transitions OK')
}
