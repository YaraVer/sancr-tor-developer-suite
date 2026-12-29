"""Native v1. Protect opaque extensions and retain server-side numeric precision."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,math
def owned(meta):return type(meta)==dict and meta.get('schema')=='sancr.location' and meta.get('version')==1
def created(m):return owned(m.get('editorMeta')) and m['editorMeta'].get('created') is True
TOP={'wallHeight','w','h','title','style','tile','spawn','walls','objects'}
OBJ={'height','asset','width','x','y','z','flip','dir','depthOffset','solid','angle','pivotX','pivotY','cells','label'}
WALL={'height','pivotX','pivotY','flip','asset','side','n','x','y','z','width','depthOffset','angle','label'}
EXTRA={'id','carpet','allies','foes'}
def same(a,b):
 if isinstance(a,bool) or isinstance(b,bool):return a is b
 if type(a) in (int,float) and type(b) in (int,float):return a==b
 if type(a)!=type(b):return False
 if type(a)==dict:return a.keys()==b.keys() and all(same(v,b[k]) for k,v in a.items())
 if type(a)==list:return len(a)==len(b) and all(same(x,y) for x,y in zip(a,b))
 return a==b
def js_equal(a,b):
 if same(a,b):return True
 if type(a)==int and abs(a)>9007199254740991 and type(b) in (int,float):
  return float(a)==float(b)
 if type(a)==dict and type(b)==dict and a.keys()==b.keys():return all(js_equal(v,b[k]) for k,v in a.items())
 if type(a)==list and type(b)==list and len(a)==len(b):return all(js_equal(x,y) for x,y in zip(a,b))
 return False
def protect(a,b,fields,ptr):
 if not isinstance(b,dict):raise ValueError(ptr+' · структура неизвестна')
 for key in (set(a)|set(b))-fields:
  if key not in a or key not in b or not js_equal(a[key],b[key]):
   raise ValueError('ST-MAP-OPAQUE · '+ptr+'/'+key+' · изменение неизвестного или служебного поля запрещено. Возможна потеря данных. Загрузите исходную карту.')
  b[key]=deepcopy(a[key])
META_GROUPS={'planningMarkers','roomNotes','spawns'}
META_KEYS=META_GROUPS|{'schema','version','created','containers','floor','passages','wallTextures','authored'}
MARKER_KEYS={'id','x','y','objectId','kind','title','description','event','note','codeRef','tags','status'}
def protect_metadata(old,new,ptr):
 # Compare stable marker IDs even when the author changes draw order.
 protect(old,new,META_KEYS,ptr)
 for group in META_GROUPS:
  left={v['id']:v for v in old.get(group,[])}
  right={v['id']:v for v in new.get(group,[])}
  for key in left.keys()|right.keys():
   protect(left.get(key,{}),right.get(key,{}),MARKER_KEYS,ptr+'/'+group+'/'+key)
 # Container entries have no stable row ID in v1. Keep lists containing
 # unknown entry data intact until a type-aware adapter can move them.
 a=old.get('containers',{});b=new.get('containers',{})
 for key in a.keys()|b.keys():
  if any(set(item)-{'itemId','qty'} for item in a.get(key,[])+b.get(key,[])):
   protect({key:a.get(key)},{key:b.get(key)},set(),ptr+'/containers')
   if key in a:b[key]=deepcopy(a[key])
def merge(old,new,correspondence=None):
 if not isinstance(new,dict) or not new:raise ValueError('ST-MAP-ID · набор карт изменился')
 for k in old.keys()-new.keys():
  if not created(old[k]) or set(old[k])-TOP-{'id','editorMeta'}:raise ValueError('ST-MAP-ID · нельзя удалить связанную или неизвестную карту '+k)
  protect_metadata(old[k]['editorMeta'],{},'data/maps.json#/'+k+'/editorMeta')
  for group,allowed in [('objects',OBJ),('walls',WALL)]:
   for j,row in enumerate(old[k][group]):protect(row,{},allowed|{'id'},'data/maps.json#/'+k+'/'+group+'/'+str(j))
 clean={}
 for mid,b in new.items():
  ptr='data/maps.json#/'+mid
  if mid not in old:
   if not created(b) or set(b)-TOP-{'id','editorMeta'}:raise ValueError('ST-MAP-ID · новая карта требует проверенного адаптера '+mid)
   a={'id':mid,'objects':[],'walls':[]}
  else:a=old[mid]
  if js_equal(a,b):clean[mid]=deepcopy(a);continue
  if any(a.get(f,1)!=1 or b.get(f,1)!=1 for f in ('schemaVersion','mapSchemaVersion')):raise ValueError('ST-MAP-VERSION · '+ptr+' · только чтение')
  hasmeta=owned(b.get('editorMeta')) and ('editorMeta' not in a or owned(a.get('editorMeta')))
  protect(a,b,TOP|({'editorMeta'} if hasmeta else set()),ptr)
  if hasmeta:protect_metadata(a.get('editorMeta',{}),b['editorMeta'],ptr+'/editorMeta')
  added=set(b['editorMeta'].get('authored',[])) if hasmeta else set()
  retired=set(a['editorMeta'].get('authored',[])) if hasmeta and 'editorMeta' in a else set()
  if (added-retired)&{row.get('id') for g in ('objects','walls') for row in a[g]}:
   raise ValueError('ST-MAP-ID · '+ptr+'/editorMeta/authored · исходные ID защищены от перепривязки')
  for g,fields in [('objects',OBJ),('walls',WALL)]:
   rows=a[g];used=set()
   for j,o in enumerate(b[g]):
    sub=ptr+'/'+g+'/'+str(j)
    choices=[i for i,v in enumerate(rows) if i not in used and v.get('id','')==o.get('id','')]
    match=next((i for i in choices if js_equal(rows[i],o)),None)
    if match is None:
     candidates=[]
     for i in choices:
      try:protect(rows[i],deepcopy(o),fields,sub)
      except ValueError:continue
      candidates.append(i)
     if candidates:match=j if j in candidates else candidates[0]
    if match is None:
     if set(o)-fields-{'id'} or (o.get('id') and o['id'] not in added):raise ValueError('ST-MAP-OPAQUE · '+sub+' · изменено неизвестное поле или ID')
    else:
     if correspondence is not None:correspondence[mid,g,j]=match
     used.add(match);protect(rows[match],o,fields,sub)
   for i,v in enumerate(rows):
    if i not in used and (set(v)-fields-{'id'} or v.get('id') and v['id'] not in retired):
     raise ValueError('ST-MAP-OPAQUE · '+ptr+'/'+g+'/'+str(i)+' · нельзя удалить запись с непрозрачными полями. Нужен адаптер.')
  clean[mid]=b
 return clean
def audit(ms,issue):
 if type(ms)!=dict or ('cols' in ms and 'layers' in ms):
  issue('maps','MAP-FORMAT','data/maps.json#','Legacy Tilemap или другой тип корня','Словарь Native','Не смешивайте форматы. Откройте отдельно в Legacy.');return
 def check(o,path,spec,known):
  if type(o)!=dict:
   issue('maps','MAP-SHAPE',path,type(o).__name__,'объект с именованными полями','Не записывайте до установки адаптера.');return
  for k,t in spec.items():
   if type(o.get(k)) not in t:issue('maps','MAP-FIELD',path+'/'+k,'нет поля' if k not in o else type(o[k]).__name__,','.join(a.__name__ for a in t),'Сопоставьте поле с версией схемы. Иначе геометрия или связи потеряются.')
  for k in ['schemaVersion','mapSchemaVersion']:
   if k in o and o[k]!=1:issue('maps','MAP-VERSION',path+'/'+k,o[k],'Native v1','Подключите адаптер этой схемы. Запись старой моделью может потерять поля.')
  for k in sorted(set(o)-known-{'schemaVersion','mapSchemaVersion'}):
   issue('maps','MAP-EXTRA',path+'/'+k,'Дополнительное поле · '+type(o[k]).__name__,'Не входит в перечень полей адаптера','Значение сохраняется как есть. Для его изменения нужен адаптер.','Информация')
 for mid,m in ms.items():
  ptr='data/maps.json#/'+mid
  check(m,ptr,{'id':(str,),'title':(str,),'w':(int,),'h':(int,),'spawn':(list,),'style':(str,),'tile':(int,),'objects':(list,),'walls':(list,)},TOP|EXTRA|({'editorMeta'} if type(m)==dict and owned(m.get('editorMeta')) else set()))
  if type(m)!=dict:continue
  for group,fields in [('objects',OBJ),('walls',WALL)]:
   rows=m.get(group)
   if not isinstance(rows,list):continue
   for j,o in enumerate(rows):
    spec={'asset':(str,),'width':(float,int)}
    if group=='objects':spec.update(x=(int,float),y=(int,float))
    else:spec.update(n=(int,float),side=(str,))
    if type(o)==dict:
     for k in ('height','z','depthOffset','dir','angle','pivotX','pivotY'):
      if k in o:spec[k]=(int,float)
     for k,t in [('id',str),('label',str),('flip',bool),('solid',bool),('cells',list)]:
      if k in o:spec[k]=(t,)
    check(o,ptr+'/'+group+'/'+str(j),spec,fields|{'id','when','until'})

# Keep the exact number lexemes of every untouched subtree, including opaque
# metadata. JSON.parse in the GUI and float in the engine are display models.
from decimal import Decimal
def precise(raw):
 class Pairs(list):pass
 def walk(node,path):
  if isinstance(node,Pairs):
   out={}
   for k,v in node:
    key=path+'/'+k.replace('~','~0').replace('/','~1')
    if k in out:raise ValueError('Повтор ключа '+key)
    out[k]=walk(v,key)
   return out
  if isinstance(node,list):return [walk(v,path+'/'+str(i)) for i,v in enumerate(node)]
  if isinstance(node,(int,Decimal)) and not math.isfinite(float(node)):
   raise ValueError('Число вне диапазона предпросмотра '+path)
  return node
 return walk(json.loads(raw,object_pairs_hook=Pairs,parse_float=Decimal,parse_constant=Decimal),'data/maps.json#')
def encode_native(raw,updated,mid=None,sources=None):
 old=json.loads(raw)
 exact=precise(raw)
 matches={}
 safe=merge(old,deepcopy(updated),matches)
 for key,source in (sources or {}).items():
  if key in old or key not in safe:continue
  obj=json.loads(source);prec=precise(source)
  if obj.get('id')!=key:raise ValueError('ST-MAP-ID · '+key)
  old[key]=obj;exact[key]=prec
  for g in ['objects','walls']:
   for j,row in enumerate(safe[key][g]):
    for i,prev in enumerate(obj[g]):
     if js_equal(prev,row) or row.get('id') and prev.get('id')==row['id']:matches[key,g,j]=i;break
 def recover(a,b,v,path):
  if js_equal(a,b):return v
  if type(a)==type(b)==dict:
   return {k:recover(a[k],item,v[k],path+(k,)) if k in a else item for k,item in b.items()}
  if type(a)==type(b)==list:
   rows=len(path)==2 and path[1] in ('walls','objects')
   out=[]
   for i,item in enumerate(b):
    key=path+(i,)
    j=matches.get(key) if rows else i
    if len(path)==3 and path[1]=='editorMeta' and path[2] in META_GROUPS:
     j=next((q for q,prev in enumerate(a) if prev.get('id')==item.get('id')),None)
    out.append(recover(a[j],item,v[j],key) if j is not None and j<len(a) else item)
   return out
  return b
 def dump(o,depth=0):
  if isinstance(o,Decimal):return str(o)
  if isinstance(o,(dict,list)):
   obj=isinstance(o,dict)
   left,right=('{','}') if obj else ('[',']')
   if not o:return left+right
   pad='  '*depth
   parts=[(json.dumps(k,ensure_ascii=False)+': ' if obj else '')+dump(v,depth+1) for k,v in (o.items() if obj else enumerate(o))]
   return left+'\n'+pad+'  '+(',\n'+pad+'  ').join(parts)+'\n'+pad+right
  return json.dumps(o,allow_nan=False,ensure_ascii=False)
 obj=recover(old,safe,exact,())
 target=obj if mid is None else obj[mid]
 result=(dump(target)+'\n').encode()
 if not same(json.loads(result),safe if mid is None else safe[mid]):raise ValueError('ST-MAP-ROUNDTRIP · потеря данных')
 return result
