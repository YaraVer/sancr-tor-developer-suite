"""One reversible adapter between episode files and the Stage 3.4 runtime.
No project code is loaded by the editor. Only UTF-8 data with canonical paths.
"""
import json,re,hashlib,copy,os
from pathlib import Path
from typing import TypedDict,Literal

class Destination(TypedDict,total=False):
 type:Literal['scene','episode','exit','action','continue']
 id:str
class Location(TypedDict,total=False):
 id:str
 parentId:str
 type:Literal['container','playable']
 mapFile:str
 title:str
class Episode(TypedDict):
 id:str
 title:str
 order:int
 rootLocationId:str
 entrySceneId:str
 sections:list
BASE='data/episode-files/'
INDEX='index.json'
OUT=('intro','scenario','maps','episodes','transitions','interactions','checks')
CACHE='generated/manifest.json'
def need(ok,path):
 if not ok:raise ValueError('QuestMaker · '+str(path))
def read(p):
 def pairs(items):
  x={}
  for k,v in items:
   need(k not in x,str(p)+' · повтор ключа '+k);x[k]=v
  return x
 return json.loads(p.read_text(encoding='utf-8-sig'),object_pairs_hook=pairs)
def enc(x):return (json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode()
def digest(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,allow_nan=False).encode()).hexdigest()
def without(x,*keys):return {k:v for k,v in x.items() if k not in keys}
def identity(x):
 need(isinstance(x,str) and re.fullmatch('[a-zA-Z_][a-zA-Z_0-9-]{0,80}',x) and x not in ('__proto__','constructor','prototype') and not re.fullmatch('(?i:con|prn|aux|nul|com[0-9]|lpt[0-9])',x),'ID '+str(x))
 return x
def enabled(p):return (p/BASE/INDEX).is_file()
def sources(p,light=False):
 root=p/BASE
 need(enabled(p),'Отсутствует index.json')
 files={INDEX:read(root/INDEX)}
 for f in sorted(root.rglob('*.json')):
  name=f.relative_to(root).as_posix()
  if name!=INDEX and (name==CACHE or re.fullmatch(r'E[0-9]+/(?:E[0-9]+|dialogues|transitions|interactions|checks|(?:locations/[^/]+/)+(?:location|map))\.json',name)):
   need(not f.is_symlink() and root.resolve() in f.resolve().parents,name)
   if not light or not name.endswith('/map.json'):files[name]=read(f)
 return files

def scene(k,x,kind,lines=None):
 s=dict(x,id=k,type=kind,lines=x.get('lines',[]) if lines is None else lines,options=[])
 for o in x['options']:
  a=copy.deepcopy(o)
  target:Destination={'type':'continue'}
  if kind=='scenario':
   t=a.pop('to')
   target=dict(type='exit' if t=='!close' else 'action' if t.startswith('!') else 'scene',id=t.lstrip('!'))
  elif kind=='group':
   if a.get('target'):target=dict(type='episode',id=a.pop('target'))
   elif a.get('next'):target=dict(type='scene',id=a.pop('next'))
  if kind=='group' and o.get('target')=='':target['emptyEpisode']=True;a.pop('target',None)
  a['target']=target;s['options'].append(a)
 return s

def unpack(s):
 x=copy.deepcopy(s);kind=x.pop('type')
 if kind=='scenario':x.pop('id')
 if kind=='choice':x.pop('lines')
 for o in x['options']:
  dest=o.pop('target');typ=dest['type'];key=dest.get('id')
  if typ!='continue':identity(key)
  if kind=='group' and dest.get('emptyEpisode'):o['target']=''
  if kind=='scenario':
   need(typ in ['action','scene','exit'] and (typ!='exit' or key=='close'),s['id']+' / target')
   o['to']=('' if typ=='scene' else '!')+key
  elif typ=='episode' and kind=='group':o['target']=key
  elif typ=='scene' and kind=='group':o['next']=key
  else:need(typ=='continue',s['id']+' · неподдерживаемый тип перехода')
 return x

def row(e):
 k=e['id']
 return {**{x:e[x] for x in ('id','title','order','type','rootLocationId','entrySceneId')},'file':k+'/'+k+'.json','dialoguesFile':k+'/dialogues.json'}
def section(k,title,where,start=''):
 return dict(id=k,title=title,locationId=where,entrySceneId=start,description='',objective='',when=[],completion=[],questIds=[],eventIds=[],itemIds=[],characterIds=[],nextSectionIds=[])
def template(k,title,root,entry=''):
 return dict(schemaVersion=1,id=k,order=int(k[1:]),type='prologue' if k=='E0' else 'episode',title=title,subtitle='',summary='',rootLocationId=root,entrySceneId=entry,sections=[],characterIds=[],itemIds=[],sceneIds=[],questIds=[],locationIds=[],mapIds=[],eventIds=[],transitionIds=[],checkIds=[])
def location(k,title,parent=None,play=False):
 loc:Location=dict(schemaVersion=1,id=k,parentId=parent,title=title,description='',type='playable' if play else 'container',when=[],unlock=[],questIds=[],eventIds=[],sceneIds=[])
 if play:loc.update(mapFile='map.json',spawnId='default')
 return loc
def route(src,key,t):
 r=dict(id='tr_'+src+'_'+key,sourceLocationId=src,sourceMapId=src,trigger=key,**without(t,'source','trigger','map'))
 if 'map' in t:r.update(targetLocationId=t['map'],targetMapId=t['map'],targetSpawnId='in_'+src+'_'+key)
 return r
def event(src,key,x):return dict(id='ev_'+src+'_'+key,locationId=src,mapId=src,objectId=key,interaction=x)
def owner(k,eps):
 return k if k in eps else {'cauldron_hall':'E5','reagent_hall':'E10'}.get(k,'E0')
def seed(d):
 intro=d['intro'];eps=d['episodes']['episodes'];b=dict(episodes={},locations={},owners={},transitions={},interactions={})
 e=template('E0','Пролог','outskirts','awake');b['episodes']['E0']=e
 for i,s in enumerate(intro['scenes']):
  a=section(s['id'],s['title'],s['map'],['awake','sleep',''][i])
  a.update(without(s,'map'));a['completion']=[['prologue%dComplete'%(i+1)]]
  if i!=1 and 'description' not in s:a.pop('description')
  e['sections'].append(a)
 e['intro']=without(intro,'scenes')
 for x in eps:
  k=x['id'];a=template(k,x['title'],k,x['choice']['id']);a['sections']=[section(k+'_main',x['location'],k,x['choice']['id'])]
  b['episodes'][k]=a
 b['locations']['outskirts']=location('outskirts','Окраины');b['owners']['outskirts']='E0'
 for k,x in d['maps'].items():
  ep=owner(k,b['episodes']);parent=None if k==ep else b['episodes'][ep]['rootLocationId']
  if k in ('charles_room','celestina_room','katarina_room'):parent='corridor_2f'
  if k in ('cellar','kitchen','corridor_2f'):parent='hall_1f'
  if k=='patrol_road_battle':parent='patrol_road'
  b['locations'][k]=location(k,x['title'],parent,True);b['owners'][k]=ep
 for key,fn in [('transitions',route),('interactions',event)]:
  for src,objects in d[key].items():
   for trigger,x in objects.items():
    a=fn(src,trigger,x);b[key][a['id']]=a
 return b

def questmeta(qs):
 for n,q in enumerate(qs.values(),1):
  ep=q.get('journalRule',{}).get('episode')
  q.setdefault('episodeIds',[ep] if ep else ['E0'] if q['id'] in ['old_men','beer_for_hird'] else [])
  q.setdefault('order',n)
  if not ep:q.setdefault('category','side')
def locpath(b,k):
 ids=[];ep=b['owners'][k]
 while k is not None:
  need(k not in ids and b['owners'].get(k)==ep,'Цикл или родитель '+str(k))
  ids.insert(0,identity(k));k=b['locations'][k]['parentId']
 need(ids[0]==b['episodes'][ep]['rootLocationId'],ids[0]+' · корневая локация')
 return ep+'/locations/'+'/locations/'.join(ids)+'/'
def render(d,b,old):
 """Reconcile edited records. Keep envelope extensions and opaque fields intact."""
 book=copy.deepcopy(b);E=book['episodes'];epdata=d['episodes'];native={x['id']:x for x in epdata['episodes']}
 questmeta(d['quests'])
 previous=old.get(INDEX,{});prior={x['id']:x for x in previous.get('episodes',[])}
 campaign=dict(previous.get('campaign',dict(id='sancr-tor',title='Санкр-Тор',startEpisodeId='E0')),campaignOrder=[k for k in native if not E[k].get('draft')])
 hdr=without(epdata,'episodes','branching')
 if 'branching' in epdata:hdr['branching']=without(epdata['branching'],'groups')
 idx=dict(previous,schemaVersion=1,campaign=campaign,episodes=[],chapter=hdr,checks=without(d['checks'],'checks'))
 files={INDEX:idx}
 for k,mp in d['maps'].items():
  if k not in book['locations']:
   book['owners'][k]='E0';book['locations'][k]=location(k,mp['title'],E['E0']['rootLocationId'],True)
 for k,loc in book['locations'].items():
  path=locpath(book,k)
  files[path+'location.json']=loc
  if loc['type']=='playable':
   need(k in d['maps'],'Отсутствует карта '+k+' · сначала проверьте зависимости в QuestMaker')
   files[path+'map.json']=d['maps'][k]
 for k,a in E.items():
  if k=='E0':
   a['intro']=without(d['intro'],'scenes')
   for i,x in enumerate(d['intro']['scenes'][:3]):
    y=a['sections'][i];need(y['id']==x['id'],'Порядок частей пролога')
    y.update(without(x,'map'));y['locationId']=x['map']
   scenes=[scene(key,x,'scenario') for key,x in d['scenario'].items()]
  else:
   x=native[k];a['title']=x['title'];a['game']=without(x,'draft','beats','choice','id','title','order')
   scenes=[] if a.get('draft') else [scene(x['choice']['id'],x['choice'],'choice',x['beats'])]
   for i,g in enumerate(epdata.get('branching',{}).get('groups',[])):
    if g['episode']==k:scenes.append(dict(scene(g['id'],g,'group'),sequence=i))
   if a.get('draft') and not a['entrySceneId'] and scenes:a['entrySceneId']=scenes[0]['id']
  # A typed destination can have future annotations. They belong to the same answer.
  priorScenes={s['id']:s for s in old.get(k+'/dialogues.json',{}).get('scenes',[])}
  for s in scenes:
   options=priorScenes.get(s['id'],{}).get('options',[])
   for i,o in enumerate(s['options']):
    oldOption=options[i] if i<len(options) and options[i]['id']==o['id'] else next((a for a in options if a['id']==o['id']),{})
    if oldOption:
     attrs=without(oldOption['target'],'id','type','emptyEpisode')
     o['target']={**attrs,**o['target']}
  def collection(name,values,field):
   path=k+'/'+name+'.json'
   if values or path in old:files[path]=dict(old.get(path,{}),schemaVersion=1,**{field:values})
   return [v['id'] for v in values]
  a['sceneIds']=collection('dialogues',scenes,'scenes')
  if not scenes:files[k+'/dialogues.json']=dict(schemaVersion=1,scenes=[],**without(old.get(k+'/dialogues.json',{}),'schemaVersion','scenes'))
  owned=[i for i in book['owners'] if book['owners'][i]==k]
  a['locationIds']=[i for i in a['locationIds'] if i in owned]+[i for i in owned if i not in a['locationIds']]
  a['mapIds']=[i for i in a['locationIds'] if i in d['maps']]
  a['checkIds']=collection('checks',[x for x in d['checks']['checks'] if x['episode']==k],'checks')
  for key,link in [('transitions','transitionIds'),('interactions','eventIds')]:
   a[link]=collection(key,[v for v in book[key].values() if v.get('sourceMapId',v.get('mapId')) in a['mapIds']],key)
  a['questIds']=[i for i,q in d['quests'].items() if k in q['episodeIds'] or not q['episodeIds']]
  a['castIds']=sorted({l['speaker'] for s in scenes for l in s['lines']+[z for o in s['options'] for z in o.get('reply',[])] if l.get('speaker') in d['characters']}|{s['speaker'] for s in scenes if s.get('speaker') in d['characters']}|{o['id'] for m in a['mapIds'] for o in d['maps'][m]['objects'] if o['id'] in d['characters']})
  r=row(a);idx['episodes'].append({**prior.get(k,{}),**r});files[r['file']]=a
 return files

def load(files,editor=False,light=False):
 idx=files[INDEX];b=dict(episodes={},locations={},owners={},transitions={},interactions={})
 d=dict(scenario={},maps={},transitions={},interactions={},episodes=copy.deepcopy(idx['chapter']),checks=dict(idx['checks'],checks=[]))
 eps=d['episodes']['episodes']=[];gs=[];used={INDEX,CACHE};seen=set();published=[]
 def take(path):
  used.add(path);val=files[path];need(val.get('schemaVersion')==1,path+' · версия схемы')
  return copy.deepcopy(val)
 take(INDEX)
 for r in idx['episodes']:
  k=identity(r['id'])
  need(k=='E'+str(r['order']) and k not in b['episodes'] and 0<=r['order']<=999 and r['file']==k+'/'+k+'.json' and r['dialoguesFile']==k+'/dialogues.json',k+' · index')
  e=take(r['file']);need(all(r.get(n)==v for n,v in row(e).items()),k+' · index ≠ эпизод')
  b['episodes'][k]=e;sc=take(r['dialoguesFile'])['scenes']
  live=not e.get('draft')
  if live:published.append(k)
  need(e['sceneIds']==[s['id'] for s in sc] and (e['entrySceneId'] in e['sceneIds'] or not live and not sc),k+' · вход в сцену')
  if k=='E0':
   intro=d['intro']=copy.deepcopy(e['intro'])
   intro['scenes']=[dict(without(s,'entrySceneId','locationId','when','completion','itemIds','eventIds','characterIds','questIds','nextSectionIds'),map=s['locationId']) for s in e['sections']]
  elif live or editor:
   x=dict(e['game'],id=k,order=e['order'],title=e['title'])
   if not live:x.update(choice=dict(id='draft_'+k,prompt='',options=[]),beats=[],draft=True)
   eps.append(x)
  for s in sc:
   sid=identity(s['id']);need(sid not in seen,k+' · дубль '+sid);seen.add(sid)
   if not (live or editor):continue
   if s['type']=='scenario' and k=='E0':d['scenario'][sid]=unpack(s)
   elif s['type']=='choice' and k!='E0':
    need('choice' not in x and e['entrySceneId']==sid,k+' · повторный выбор');x.update(choice=unpack(s),beats=s['lines'])
   elif s['type']=='group' and s['episode']==k:gs.append((s.pop('sequence'),unpack(s)))
   else:raise ValueError(k+' · неизвестный тип сцены')
  for path in files:
   if path.startswith(k+'/locations/') and path.endswith('/location.json'):
    loc=take(path);mid=identity(loc['id']);need(mid not in b['owners'],mid)
    b['owners'][mid]=k;b['locations'][mid]=loc
    pathmap=path[:-13]+'map.json'
    if loc['type']=='playable':
     need(loc['mapFile']=='map.json',pathmap)
     if not light:
      used.add(pathmap);mp=files[pathmap];need(mp['id']==mid,pathmap);d['maps'][mid]=mp
    else:need(loc['type']=='container' and 'mapFile' not in loc and pathmap not in files,path)
  for name in ['transitions','interactions','checks']:
   path=k+'/'+name+'.json'
   ref={'checks':'checkIds','interactions':'eventIds','transitions':'transitionIds'}[name]
   rows=take(path)[name] if path in files else []
   need(e[ref]==[item['id'] for item in rows],k+'/'+ref)
   for a in rows:
    i=identity(a['id'])
    if name=='checks':
     need(a['episode']==k,i);d['checks']['checks'].append(a);continue
    need(i not in b[name],i);b[name][i]=a
    if name=='transitions':
     src=a['sourceMapId'];t=a['trigger']
     val=dict(without(a,'id','sourceLocationId','sourceMapId','targetMapId','targetLocationId','targetSpawnId'),source=src)
     if 'targetMapId' in a:val.update(map=a['targetMapId'])
    else:src=a['mapId'];t=a['objectId'];val=a['interaction']
    need(src in e['mapIds'] and t not in d[name].setdefault(src,{}),i);d[name][src][t]=val
  owned=[i for i in b['owners'] if b['owners'][i]==k]
  need(sorted(e['locationIds'])==sorted(owned) and sorted(e['mapIds'])==sorted(i for i in owned if b['locations'][i]['type']=='playable'),k+' · состав локаций')
  for i in owned:
   path=locpath(b,i)+'location.json'
   need(files[path]['id']==i,path+' · родитель')
 need(idx['campaign']['startEpisodeId']=='E0' and published==['E0']+idx['campaign']['campaignOrder'],INDEX+' · порядок')
 need(not set(files)-used,'Неучтённые файлы '+str(set(files)-used))
 if gs or 'branching' in d['episodes']:d['episodes'].setdefault('branching',dict(version=1))['groups']=[g for _,g in sorted(gs,key=lambda pair:pair[0])]
 if not light:d['maps']={m:d['maps'][m] for e in b['episodes'].values() for m in e['mapIds']}
 return d,b

def verify(d,b,actions):
 alerts=[];eps=b['episodes'];locations=b['locations'];maps=d['maps'];items={x['id'] for x in d['items']['items']}
 def warn(k,path,reason):alerts.append(dict(id=k,path=path,level='warning',found=reason,expected='Проверьте ссылку CP46',risk='Объект не будет найден на карте',fix='Сверьте ID в MapEditor'))
 for k,sc in d['scenario'].items():
  for o in sc['options']:
   t=o['to'];locked=k=='balin' and o['id']=='ancestor_memory' and o.get('condition')=='ancestor_reputation_high' and t=='!ancestor_memory'
   need(t in d['scenario'] or t.startswith('!') and (t[1:] in actions or locked),k+' → '+t)
 need(any(o['to']=='!ancestor_memory' for o in d['scenario']['balin']['options']),'ST-LOCKED')
 for name in ('transitions','interactions'):
  points=set()
  for k,a in b[name].items():
   isroute=name=='transitions'
   mid=a['sourceMapId' if isroute else 'mapId'];trigger=a['trigger' if isroute else 'objectId']
   need(mid in maps and mid==a['sourceLocationId' if isroute else 'locationId'],k+' · карта')
   if not any(o.get('id')==trigger for o in maps[mid]['objects']):
    need(not isroute and (mid,trigger) in [('corridor_2f','attic_door'),('celestina_room','celestina_bed')],k+' · нет '+trigger)
    warn(k,name+'/'+mid+'/'+trigger,'Нет объекта '+trigger)
   if isroute:
    if a.get('action')=='room_unavailable':need('targetMapId' not in a,k);continue
    dest=a['targetMapId'];sp=a['spawn'];point=(dest,identity(a['targetSpawnId']))
    need(point not in points and dest in maps and dest==a['targetLocationId'] and len(sp)==3 and 0<=sp[0]<maps[dest]['w'] and 0<=sp[1]<maps[dest]['h'] and sp[2] in range(4),k+' · точка назначения')
    points.add(point)
   elif a['interaction']['action']=='transition' and trigger not in d['transitions'].get(mid,{}):warn(k,name+'/'+mid+'/'+trigger,'Нет маршрута '+trigger)
 def refs(a,path,ep=None):
  for key,cat in [('questIds',d['quests']),('itemIds',items),('eventIds',b['interactions']),('characterIds',d['characters']),('sceneIds',eps[ep]['sceneIds'] if ep else [s for x in eps.values() for s in x['sceneIds']]),('locationIds',locations),('episodeIds',eps)]:
   arr=a.get(key,[])
   need(len(arr)==len(set(arr)) and all(i in cat for i in arr),path+'/'+key+' '+str(arr))
  for key in ('when','completion','unlock'):
   for row in a.get(key,[]):
    need(type(row)==list and row and all(identity(f.removeprefix('!')) and '!'+f not in row for f in row),path+'/'+key)
 for k,q in d['quests'].items():
  refs(q,k);need(type(q['order'])==int and q['order']>0 and q['id']==k,k+' · order')
 for k,x in locations.items():refs(x,k,b['owners'][k])
 for k,e in eps.items():
  refs(e,k,k)
  need(set(e['questIds'])=={i for i,q in d['quests'].items() if not q['episodeIds'] or k in q['episodeIds']},k+' · связи с квестами')
  need(all(i in d['characters'] for i in e['castIds']),k+' · персонажи')
  ids=[identity(s['id']) for s in e['sections']]
  need(len(set(ids))==len(ids),k+' · повтор секции')
  for s in e['sections']:
   refs(s,k+'/'+s['id'],k)
   need(s['title'].strip() and s['locationId'] in e['locationIds'] and (not s['entrySceneId'] or s['entrySceneId'] in e['sceneIds']) and all(i in ids for i in s['nextSectionIds']),k+'/'+s['id']+' · ссылка секции')
 return alerts
def registry(p):
 return set(re.findall(r"""case\s+['"]([^'"]+)""",''.join((p/'src/systems'/f).read_text(encoding='utf8') for f in ['dialogue.js','quests.js'])))
def manifest(d):return dict(schemaVersion=1,hashes={k:digest(d[k]) for k in OUT})
def check_cache(p,files):
 for k,h in files[CACHE]['hashes'].items():
  need(k in OUT,k)
  f=p/'data'/(k+'.json')
  need(not f.exists() or digest(read(f))==h,'Внешнее изменение '+str(f)+' · сохраните копию и сверьте с авторскими файлами')
def editor(p,d,files=None):
 f=sources(p) if files is None else files
 check_cache(p,f)
 data,b=load(f,True);d.update(data,book=b)
 return verify(d,b,registry(p))
def project(p,src,globals):
 validate_contracts(p,src,globals['quests'])
 d,b=load(src);d.update({k:globals[k] for k in ['quests','items','characters']})
 verify(d,b,registry(p));src[CACHE]=manifest(d)
 return {k:d[k] for k in OUT}
def delta(p,before,after,flat):
 files={BASE+k:enc(v) for k,v in after.items() if before.get(k)!=v}
 for k in before.keys()-after.keys():files[BASE+k]=None
 for k,v in flat.items():
  f='data/'+k+'.json'
  if not (p/f).exists() or read(p/f)!=v:files[f]=enc(v)
 return files
def edit_locations(d,b,parents):
 """MapEditor draft. Strings are CP48 new maps. Existing nodes always use the episode command."""
 from episode_work import editbook
 def command(k,field,v):
  path=['book','locations',identity(k)]
  if field:path.append(field)
  cmd=dict(p=path,v=v,a='set' if field else 'container')
  need(editbook(dict(d,book=b),cmd,'/'.join(path)),k+' · неизвестная команда')
 pending={};edits={}
 for k,v in parents.items():
  identity(k)
  if isinstance(v,str):
   need(k not in b['locations'] and k in d['maps'],k+' · ожидается новая карта')
   pending[k]=identity(v)
  else:
   need(type(v)==dict and v,k+' · пустая правка')
   if 'create' in v:
    need(set(v)=={'create','title'} and k not in b['locations'] and k not in d['maps'],k+' · занятый ID')
    pending[k]=identity(v['create'])
   else:
    need(k in b['locations'] and set(v)<={'parentId','title'},k+' · локация')
    edits[k]=v
 # A new room can belong to a group created in the same unsaved draft.
 while pending:
  ready=[k for k,parent in pending.items() if parent in b['locations']]
  need(ready,'Цикл или отсутствующий родитель · '+', '.join(pending))
  for k in ready:
   parent=pending.pop(k)
   if k in d['maps']:
    b['owners'][k]=b['owners'][parent]
    b['locations'][k]=location(k,d['maps'][k]['title'],parent,True)
   else:command(k,None,dict(title=parents[k]['title'],parent=parent))
 for k,v in edits.items():
  if 'parentId' in v:
   parent=identity(v['parentId'])
   need(parent in b['locations'],k+' · отсутствует родитель '+parent)
   need(b['owners'][parent]==b['owners'][k],k+' · перенос в другой эпизод запрещён')
   command(k,'parentId',parent)
  if 'title' in v:
   need(k not in d['maps'] or d['maps'][k]['title']==v['title'],k+' · проверьте название карты')
   command(k,'title',v['title'])
 for k in b['locations']:locpath(b,k)
 need(len(set(k.casefold() for k in b['locations']))==len(b['locations']),'Совпадают ID с разным регистром')

def sync(p,d,changed,parents=None):
 old=sources(p);check_cache(p,old)
 data,b=load(old,True);combined={**d,**data}
 for k in changed:
  if k in OUT:combined[k]=d[k]
 if 'episodes' in changed:
  for x in data['episodes']['episodes']:
   if x.get('draft'):combined['episodes']['episodes'].append(x)
  for g in data['episodes'].get('branching',{}).get('groups',[]):
   if b['episodes'][g['episode']].get('draft'):combined['episodes'].setdefault('branching',dict(version=1,groups=[]))['groups'].append(g)
 if 'maps' in changed:
  for mid in set(data['maps'])-set(d['maps']):
   oldmap=data['maps'][mid]
   need(oldmap.get('editorMeta',{}).get('created') is True,mid+' · системная карта')
   loc=b['locations'][mid]
   need(loc==location(mid,oldmap['title'],loc['parentId'],True),mid+' · есть данные локации')
   del b['locations'][mid];del b['owners'][mid]
 if parents:edit_locations(combined,b,parents)
 if 'transitions' in changed:
  by={(x['sourceMapId'],x['trigger']):x for x in b['transitions'].values()}
  for src,ts in d['transitions'].items():
   for key,t in ts.items():
    if data['transitions'].get(src,{}).get(key)==t:continue
    a=route(src,key,t)
    if (src,key) in by:
     prior=by[src,key]
     a.update(id=prior['id'],targetSpawnId=prior['targetSpawnId'])
    else:need(a['id'] not in b['transitions'],'Занятый ID '+a['id'])
    b['transitions'][a['id']]=a
 if 'interactions' in changed:
  for a in b['interactions'].values():a['interaction']=d['interactions'][a['mapId']][a['objectId']]
 src=render(combined,b,old);flat=project(p,src,d)
 files=delta(p,old,src,flat)
 if parents:
  # Moving an untouched map must not round unknown numbers or change its formatting.
  prior={v['id']:name for name,v in old.items() if name.endswith('/map.json')}
  for name,v in src.items():
   if name.endswith('/map.json') and BASE+name in files:
    origin=prior.get(v['id'])
    if origin and old[origin]==v:files[BASE+name]=(p/BASE/origin).read_bytes()
 return files
def build(p):
 files=sources(p);check_cache(p,files)
 data=project(p,files,{k:read(p/'data'/(k+'.json')) for k in ('quests','items','characters')})
 for name,v in {**{'data/'+k+'.json':a for k,a in data.items()},BASE+CACHE:files[CACHE]}.items():
  f=p/name
  if not f.exists() or read(f)!=v:
   content=enc(v)
   if name=='data/maps.json':
    raw={x['id']:(p/BASE/path).read_text(encoding='utf-8-sig').strip() for path,x in files.items() if path.endswith('/map.json')}
    content=('{'+','.join(json.dumps(k)+':'+raw[k] for k in v)+'}').encode()
   tmp=f.with_suffix('.%s.tmp'%os.getpid());tmp.write_bytes(content);tmp.replace(f)

def runtime_quests(d):
 """Draft episodes retain their journal rules in the author catalogue only."""
 ids={'E0',*[x['id'] for x in d['episodes']['episodes'] if not x.get('draft')]}
 return {k:q for k,q in d['quests'].items() if not q.get('episodeIds') or set(q['episodeIds'])&ids}
def navigation(p):
 files=sources(p,True);model,book=load(files,True,True)
 model['book']=book
 for domain in ['characters','bios','items','abilities','quests','equipment']:
  path=p/'data'/(domain+'.json')
  if path.exists():model[domain]=read(path)
 model['maps']={i:dict(id=i,title=loc['title'],objects=[]) for i,loc in book['locations'].items() if loc['type']=='playable'}
 return model
def validate_contracts(p,files,quests):
 """Offline checks for the fixed 2020-12 subset used here, without executing project patterns."""
 schema_dir=p/'data/schemas'
 schemas={k:read(schema_dir/(k+'.schema.json')) for k in ('index','episode','dialogue','quest','location','map','transition','interaction')} if schema_dir.is_dir() else {}
 # A standalone conversion can run before the contracts are installed.
 if not schemas:return
 types={'integer':(int,),'number':(int,float),'object':(dict,),'array':(list,),'boolean':(bool,),'null':(type(None),),'string':(str,)}
 def visit(x,rule,path):
  if 'type' in rule:need(type(x) in types[rule['type']],path+' · тип '+rule['type'])
  if 'const' in rule:need(x==rule['const'],path+' · ожидается '+str(rule['const']))
  if 'enum' in rule:need(x in rule['enum'],path+' · недопустимое значение')
  if 'anyOf' in rule or 'oneOf' in rule:
   matches=0
   for variant in rule.get('anyOf',rule.get('oneOf')):
    try:visit(x,variant,path)
    except ValueError:continue
    matches+=1
   need(matches==1 if 'oneOf' in rule else matches>0,path+' · варианты схемы')
  if type(x)==dict:
   for name in rule.get('required',[]):need(name in x,path+'/'+name+' · отсутствует')
   for k,v in x.items():
    spec=rule.get('properties',{}).get(k,rule.get('additionalProperties'))
    if type(spec)==dict:visit(v,spec,path+'/'+k)
  elif type(x)==list:
   need(rule.get('minItems',0)<=len(x)<=rule.get('maxItems',len(x)),path+' · длина списка')
   if rule.get('uniqueItems'):need(len(set(x))==len(x),path+' · повтор')
   if 'items' in rule:
    for i,v in enumerate(x):visit(v,rule['items'],path+'/'+str(i))
  elif type(x)==str:
   if rule.get('pattern')=='^[a-zA-Z_][a-zA-Z0-9_-]{0,80}$':identity(x)
   need(len(x)>=rule.get('minLength',0),path+' · пустая строка')
  elif type(x) in (float,int):need(rule.get('minimum',x)<=x<=rule.get('maximum',x),path+' · вне диапазона')
 visit(quests,schemas['quest'],'quests.json')
 for path,x in files.items():
  name=Path(path).stem
  key='episode' if re.fullmatch('E[0-9]+',name) else name.rstrip('s')
  if key in schemas:visit(x,schemas[key],path)
