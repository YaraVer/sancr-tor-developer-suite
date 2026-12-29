"""Resolve Stage 3.4 sprite keys by the same rules as world/animation.js.
No fallback to portraits or nearby file names. All returned paths are assets-relative."""
from pathlib import PurePosixPath
def actor_path(c):
 return ('characters/pixel/'+c['spriteKey']+'_idle.png' if c.get('spriteKey') else c.get('idleSprite','').removeprefix('assets/'))
def beds():
 return {'bed_charles':('charles','!charlesRecovered'),'rest':('celestina','prologue2Complete')}
def index(d,assets,issue=None):
 actors={};groups={};notes=[]
 variants=d.get('studio',{}).get('images',{})
 def check(k,location,who,required=True):
  target=variants.get(k,k)
  if target in assets:return True
  actual=next((x for x in assets if x.casefold()==target.casefold()),None)
  found='регистр отличается · '+actual if actual else 'нет файла '+str(target)
  notes.append(dict(path=location,id=who,expected=k,found=found))
  if issue and required:
   issue('maps','SPRITE',location+' · '+who,found,'assets/'+k,'MapEditor · восстановите точный файл и его регистр. Изображение не будет подменено. До исправления доступен просмотр JSON.')
  return False
 for cid,c in d['characters'].items():
  name=c.get('name',cid);k=actor_path(c)
  entry=dict(path=k,name=name,sheet=bool(c.get('spriteKey')),variants={})
  if k:check(k,'data/characters.json#/'+cid,cid,False)
  actors[cid]=entry
  prefix='characters/pixel/'+(c.get('spriteKey') or cid)
  for pose in ('walk','lying','shutdown'):
   path=prefix+'_'+pose+'.png'
   if pose=='walk' and c.get('sprite'):
    path=c['sprite'].removeprefix('assets/')
   if variants.get(path,path) in assets:entry['variants'][pose]=path
   elif pose=='walk' and (c.get('spriteKey') or c.get('sprite')):
    check(path,'data/characters.json#/'+cid+'/sprite',cid,False)
 for mid,m in d['maps'].items():
  for i,o in enumerate(m['objects']):
   ptr=f'data/maps.json#/{mid}/objects/{i}/asset';a=o.get('asset','');key=o.get('id')
   if a.startswith('@') and a[1:] in actors:
    c=actors[a[1:]]
    if check(c['path'],ptr,a) and c['sheet']:
     size=assets[variants.get(c['path'],c['path'])]
     if issue and (size['w'],size['h'])!=(80,448):
      issue('maps','SPRITE-SIZE',ptr+' · '+a,str((size['w'],size['h'])),'80 × 448 · 4 направления','MapEditor · проверьте лист '+c['path']+' и адаптер кадров.')
   if key in beds() and a=='bed':
    cid,condition=beds()[key]
    layers=['atlas/room/bed.png',f'characters/pixel/{cid}_lying.png',f'atlas/room/linen_{cid}.png']
    for path in layers:check(path,ptr,cid+' · '+key)
    groups[mid+'/'+key]=dict(cid=cid,condition=condition,layers=layers)
   if key=='table_potion':check('props/dungeon/flasks_1_1.png',ptr,key)
 slots={}
 for battle in d.get('battles',{}).get('maps',[]):
  mid=battle['id'];m=d['maps'].get(mid,{})
  for g,units in [('allies','playerUnits'),('foes','enemyUnits')]:
   for i,unit in enumerate(battle[units]):
    if i>=len(m.get(g,[])):continue
    cid=unit['id'] if g=='allies' else 'patrol_guard' if unit['id'].startswith('guard_') else 'pale_guard'
    path=actors.get(cid,{}).get('path','characters/pixel/'+cid+'_idle.png')
    check(path,f'data/maps.json#/{mid}/{g}/{i}',cid)
    slots.setdefault(mid,[]).append(dict(group=g,slot=i,id=unit['id'],label=unit['name'],cid=cid,path=path,dir=0 if g=='allies' else 2))
 return dict(actors=actors,beds=groups,slots=slots,notes=notes)

def spawn_roles(root):
 """Stage 3.4 binds the role in state/action code, not in map.spawn[2]."""
 import re
 roles={}
 for key,path,prefix in [('start','src/core/state.js',r'this\.activeCharacter'),('rested','src/systems/dialogue.js',r"""case\s+['"]slept['"]\s*:\s*(?:[^:\n]*?)S\.activeCharacter""")]:
  try:
   text=(root/path).read_text('utf-8-sig')
   m=re.search(prefix+r"""\s*=\s*['"]([\w-]+)['"]""",text)
   if m:roles[key]=m[1]
  except (OSError,UnicodeError):pass
 return roles
