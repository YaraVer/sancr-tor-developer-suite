"""Postprocess hand-authored maps. Also called after generating rooms."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'data'
maps=json.loads((root/'maps.json').read_text(encoding='utf8'))
for name,m in maps.items():
 for w in m['walls']:
  if w['asset']=='wall_sconce':
   w.update(x=w['n'] if w['side']=='r' else -.5,y=w['n'] if w['side']=='l' else -.5,z=1.86,width=32 if name=='corridor_2f' else 35,depthOffset=-7)
 for o in m['objects']:
  if o['asset']=='floor_candlestick':o.update(depthOffset=1)
  if o['asset']=='#11':
   if o['id']=='stairs_up':o.update(asset='oak_flight',width=105,flip=True)
   elif o['id'] in ['stairs_down','stairs_cellar']:o.update(asset='stairwell',width=128)
   elif m['style']!='winter':o.update(asset='stone_flight',width=108)
  if o['id']=='wagon':o.update(asset='beer_cart',width=133)
 if name=='patrol_road_battle' and not any(o['asset']=='beer_cart' for o in m['objects']):
  m['objects'].append(dict(x=1,y=4,z=0,width=95,solid=True,asset='beer_cart',label='',id='',flip=False))
 if name=='reagent_hall' and not any(o['asset']=='reagents34' for o in m['objects']):
  m['objects'].append(dict(x=5,y=4,z=0,width=44,solid=True,asset='reagents34',label='',id='',flip=False))
(root/'maps.json').write_text(json.dumps(maps,ensure_ascii=False,indent=1),encoding='utf8')
