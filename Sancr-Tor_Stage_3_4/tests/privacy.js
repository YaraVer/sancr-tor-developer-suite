fresh('research');startStudy();study.answers=Array(10).fill(1);prologue();fork();campaignTest('G')
const files=[]
download=(name,payload)=>files.push({name,payload})
post();$('self').value='4';$('first').value='Да';$('confirm').checked=false;confirmRecord();assert.equal(files.length,0)
$('confirm').checked=true;confirmRecord();assert.equal(files.length,1);assert.equal(study,null);assert.equal(S,null)
const payload=files[0].payload
assert.equal(payload.A.length,10);assert.equal(payload.answers.length,10)
assert.equal(payload.score.distress,6);assert.equal(payload.score.coping,4);assert.equal(payload.score.total,18)
assert(!/"(date|idParticipant|timestamp|device|ip|user|name|time|actions|log|offset|story)"/.test(JSON.stringify(payload)))
assert.equal(JSON.stringify([...storage]),previous)
console.log('Consent and export OK')
