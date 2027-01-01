"""Exercise local discovery, multiple variants and isolation after a base edit."""
from pathlib import Path
import tempfile,sys,subprocess
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Shared'))
import inventory51 as stock
from core import DEFAULT,enc,load
d=load(DEFAULT/'data/items.json')
maps=load(DEFAULT/'data/maps.json')
items={a['id']:a for a in d['items'] if a['id']!='gold'}
v=next(a for a in items.values()if a['type']=='weapon')
with tempfile.TemporaryDirectory() as t:
 p=Path(t)
 for k,fields in [('one',dict(name='Индивидуальный')),('two',dict(damage=15))]:
  folder=p/'maps/charles_room/items/weapons'/k
  folder.mkdir(parents=True)
  (folder/'v.json').write_bytes(enc(dict(id='stock_'+k,base=v['id'],**fields)))
 entries=stock.local(p,items,maps,{})
 assert len(entries['rows'])==2 and not entries['issues']
 state={**stock.empty(),'variants':entries['rows']}
 (p/'data').mkdir()
 (p/'data/stock51.json').write_bytes(enc(state))
 v.update(name='Новый шаблон',damage=20)
 st=stock.native(p,d,maps,{})
 assert state==st
 sample=enc(dict(state=st,template=v))
 js=(stock.RUN/'stock51.js').read_text('utf8')+"""
const {state,template}=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
const ui=Stock51.instance({data:()=>state,at:()=>({area:'charles_room'}),base:()=>[template]})
const assert=require('node:assert')
for(let damage of [20,30]){
 template.damage=damage
 const lib=ui.pack()
 assert.equal(lib.length,3)
 const a=lib.find(o=>o.id==='stock_one'),b=lib.find(o=>o.id==='stock_two')
 assert.equal(a.type,'weapon');assert.equal(b.type,'weapon')
 assert.equal(a.name,'Индивидуальный');assert.equal(a.damage,damage)
 assert.equal(b.name,template.name);assert.equal(b.damage,15)
 assert.equal(ui.pack('other').length,1)
}
"""
 subprocess.run(['node','-e',js],input=sample,check=True)
 assert stock.native(p,d,maps,{})==st
 for k in ['invalid','prototype','ancestor_memory']:
  bad={**st,'variants':[{**st['variants'][0],'overrides':{('readFlag' if k!='invalid' else 'mystery'):k}}]}
  try:stock.validate(bad,items,maps,{})
  except ValueError:pass
  else:raise AssertionError(k)
 print('Local variants · inherited type, local overrides, re-read, map isolation, rejection · PASS')
