"""Write scopes for the desktop editors. Untrusted browser patches are rechecked here."""
import re,json,copy
import mapguard
from pathlib import Path
BASE={'op','confirm','revision','build'}
SCOPES={'SancrKit':{'text'},'MapEditor':{'stock51','parents','routes','maps','mapId','items','images','nativeSources'},
        'HTMLRed':{'maps','mapId'},'SancrText':{'text','lines','captions'},
        'SancrAssetStudio':{'studio','images'}}
GEO={'x','y','n','z','angle','width','height','pivotX','pivotY','depthOffset','flip','solid','cells','asset','dir'}
def check(ok,path):
 if not ok:raise ValueError('ST-SCOPE · '+path+' · запись заблокирована, возможна потеря данных или связей.')
def equal(a,b):return mapguard.js_equal(a,b)
def scope(app,q):
 extra=set(q)-BASE-SCOPES.get(app,set())
 check(not extra,app+' '+str(sorted(extra)))
 if app=='SancrText':
  for k in q.get('text',{}):
   check(not k.startswith(('/maps/','/items/')) and '/editorMeta/' not in k,k+' · используйте MapEditor')
def geo(old,new):
 check(old.keys()==new.keys(),'HTMLRed /maps')
 for k,m in new.items():
  a=old[k]
  if equal(a,m):continue
  path='/maps/'+k+'/'
  mapguard.protect(a,m,{'objects','walls','w','h','wallHeight'},path)
  for g in ['walls','objects']:
   check(len(a[g])==len(m[g]),path+g)
   for i,(u,v) in enumerate(zip(a[g],m[g])):
    mapguard.protect(u,v,GEO,path+g+'/'+str(i))
    if u['asset'].startswith('@') or v['asset'].startswith('@') or not u['asset']:
     check(u['asset']==v['asset'],path+g+'/asset')
def ident(k):return isinstance(k,str) and re.fullmatch('[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,95}',k) and k not in ('constructor','prototype','__proto__')
def metadata(m,old,assets,items):
 path='data/maps.json#/'+m['id']+'/'
 if 'wallHeight' in m:check(type(m['wallHeight']) in (int,float) and 8<=m['wallHeight']<=2048,path+'wallHeight')
 a=old.get('editorMeta',{});b=m.get('editorMeta',{})
 if equal(a,b) and not mapguard.owned(b):return
 if not b and 'editorMeta' not in old:return
 check(mapguard.owned(b) and ('editorMeta' not in old or mapguard.owned(a)),path+'editorMeta/version')
 if old:check(a.get('created')==b.get('created'),path+'created')
 refs={o.get('id') for g in ['objects','walls'] for o in m[g] if o.get('id')}
 for field in ['authored','passages']:
  for key in b.get(field,[]):check(ident(key) and key in refs,path+field+'/'+str(key))
 def point(x,y):return type(x) is int and type(y) is int and 0<=x<m['w'] and 0<=y<m['h']
 for group in ['planningMarkers','roomNotes','spawns']:
  rows=b.get(group,[]);seen=set()
  for obj in rows:
   key=obj['id'];check(ident(key) and key not in seen,path+group+'/id');seen.add(key)
   check(point(obj['x'],obj['y']) and (not obj.get('objectId') or obj['objectId'] in refs),path+group+'/'+key)
   check(all(type(v) is str for f,v in obj.items() if f in ['title','kind','status','description','event','codeRef','note']),path+group+'/text')
 for key,rows in b.get('containers',{}).items():
  check(key in refs,path+'containers/'+key)
  for v in rows:check(v['itemId'] in items and type(v['qty']) is int and 0<v['qty']<=99999,path+'containers/'+key+'/itemId,qty')
 for key,resource in b.get('floor',{}).items():
  check(point(*map(int,key.split(','))) and resource in assets,path+'floor/'+key)
 for side,resource in b.get('wallTextures',{}).items():check(side in ['l','r'] and resource in assets,path+'wallTextures/'+side)
def item_patch(p,old,changes,assets,files):
 fields={'name','image','description','icon','category','stackable'}
 rows=old['items'];lookup={v['id']:v for v in rows}
 indexes={d.parent.name:(d,json.loads(d.read_bytes())) for d in (p/'data/items').glob('*/index.json')}
 for key,patch in changes.items():
  check(ident(key) and set(patch)<=fields and key!='gold','items/'+key)
  it=lookup.get(key)
  if it is None:
   it={'id':key,'initial':0,'type':'item','imageFit':'contain'};rows.append(it)
  it.update(patch)
  check(it['name'].strip() and it['image'].removeprefix('assets/') in assets and it['category'] in indexes and type(it.get('stackable',False)) is bool and all(type(v) is str for k,v in patch.items() if k!='stackable'),'items/'+key)
  for category,(f,ids) in indexes.items():
   if category==it['category'] and key not in ids:ids.append(key)
   elif category!=it['category'] and key in ids:ids.remove(key)
 for f,ids in indexes.values():
  if ids!=json.loads(f.read_bytes()):files[f.relative_to(p).as_posix()]=(json.dumps(ids,ensure_ascii=False,indent=2)+'\n').encode()
def captions(d,q):
 for path,fields in q.items():
  check(re.fullmatch(r'/(scenario/[^/]+/lines|episodes/episodes/\d+/beats)/\d+/text',path),path)
  row=d
  for a in path.split('/')[1:-1]:row=row[int(a)] if type(row)==list else row[a]
  check('speaker' in row and set(fields)<={'speakerDisplay','plainTerms','speaker'},path)
  for k,v in fields.items():
   if k=='speaker':check(v=='narrator' and fields.get('speakerDisplay')=='',path+'/speaker')
   elif k=='speakerDisplay':check(type(v) is str and len(v)<=250,path)
   else:
    text=row['text'].encode('utf-16-le')
    check(type(v) is list,path+'/plainTerms')
    seen=set()
    for entry in v:
     check(type(entry)==dict and type(entry.get('at')) is int and entry['at']>=0 and type(entry.get('word')) is str and 0<len(entry['word'])<=350,path+'/plainTerms')
     off=2*entry['at'];word=entry['word'].encode('utf-16-le')
     check(text[off:off+len(word)]==word and off not in seen,path+'/plainTerms · неверное положение слова')
     seen.add(off)
    def extra(entries):
     return [{k:x for k,x in e.items() if k!='at'} for e in entries if set(e)-{'at','word'}]
    check(extra(row.get(k,[]))==extra(v),path+'/plainTerms · неизвестные поля связи защищены, нужен адаптер')
   row[k]=v


def check_passage(data,source,key):
 event=data['interactions'].get(source,{}).get(key)
 action=event.get('action') if isinstance(event,dict) else None
 route=data['transitions'].get(source,{}).get(key,{})
 check((event is None or action=='transition') and not route.get('action'),
       source+'/'+key+' · переход может заменить сюжетное действие '+str(action or route.get('action') or 'неизвестного типа'))

def added_passages(data,maps):
 for mid,row in maps.items():
  before=data['maps'].get(mid,{}).get('editorMeta',{})
  after=row.get('editorMeta',{})
  if not mapguard.owned(after):continue
  for key in after.get('passages',[]):
   if key not in before.get('passages',[]):check_passage(data,mid,key)

def doors(data,changes):
 """Allow edits only to explicit door properties. Preserve script conditions and opaque fields."""
 import hashlib
 for source,rows in changes.items():
  m=data['maps'][source]
  for key,r in rows.items():
   path=source+'/'+key
   check(ident(key) and any(o.get('id')==key for o in m['objects']),path+' · нет объекта перехода')
   check_passage(data,source,key)
   t=data['transitions'].setdefault(source,{}).setdefault(key,dict(source=source,trigger=key))
   check(not t.get('action') and set(r)=={'closed','map','spawn','lock'} and type(r['closed']) is bool,path)
   target=data['maps'][r['map']]
   x,y,face=r['spawn']
   check(all(type(n)==int for n in (x,y,face)) and 0<=x<target['w'] and 0<=y<target['h'] and face in range(4),path+'/spawn')
   blocked={tuple(c) for o in target['objects'] if o.get('solid',True) for c in o.get('cells',[[o['x'],o['y']]])}
   check((x,y) not in blocked and any(0<=a<target['w'] and 0<=b<target['h'] and (a,b) not in blocked for a,b in [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]),path+' · клетка занята или изолирована')
   t.update(map=r['map'],spawn=r['spawn'])
   if r['closed'] or 'closed' in t:t.update(closed=r['closed'])
   v=r['lock'];prior=t.get('lock') or {}
   if v is None:
    check(not (set(prior)-{'consume','keep','item','text','stateId'}),path+' · у замка есть расширения')
    t.pop('lock',None)
   else:
    check(not r['closed'] and set(v)=={'consume','keep','item','text'} and v['item'] in {i['id'] for i in data['items']['items']} and type(v['keep'])==type(v['consume'])==bool and isinstance(v['text'],str) and v['text'].strip(),path+'/lock')
    if any(v[k]!=prior.get(k) for k in v):
     t['lock']={**prior,**v,'stateId':'door_'+hashlib.sha256((path+'/'+v['item']).encode()).hexdigest()[:20]}
