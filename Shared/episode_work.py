"""Native episode mutations. Paths refer to the current draft. Do not merge client objects over source records."""
from core import *
from collections import defaultdict
LEGACY={'beer_for_hird','old_men'}
ACTIONS={'Put_an_object':('decoy_keg','barrels_hidden','kegsSwapped'),
         'Use_an_object_on':('healing_potion','bed_charles','charlesRecovered')}
ALIASES={'lars':'Ларс','pyrok':'Пирокар','hirdmen':'Хирдмены'}
def prefix(s):
 table=dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя',"a b v g d e yo zh z i y k l m n o p r s t u f kh ts ch sh shch - y - e yu ya".split()))
 return re.sub('[^a-z]','',''.join(table.get(c,c) for c in s.lower()))[:3]
def groups(d):return d['episodes'].get('branching',{}).get('groups',[])
def entries(d):return {'E0':dict(order=0,title='Пролог'),**{e['id']:e for e in d['episodes']['episodes']}}
def rule(q):return q.get('journalRule',{})
def inventory(p,d):
 cats={}
 for f in (p/'data/items').glob('*/index.json'):
  for i in load(f):cats[i]=f.parent.name.split(' ')[0].split('_')[0]
 return dict(prefixes={k:prefix(v['title']) for k,v in entries(d).items()},categories=cats,actions=ACTIONS,aliases=ALIASES)
def refs(p,d,m,ids,kind):
 # References are resolved simultaneously. Never replace substrings or infer unknown contracts.
 found=[];blocked=[]
 if not ids:return found
 pattern=re.compile(r'(?<![\w-])('+ '|'.join(map(re.escape,ids))+r')(?![\w-])')
 def scan(x,path):
  if isinstance(x,dict):
   for k,v in x.items():
    if pattern.search(k) and not (kind=='q' and path=='quests' and k in ids):blocked.append(path+'/'+k)
    scan(v,path+'/'+k)
  elif isinstance(x,list):
   for j,v in enumerate(x):scan(v,path+'/'+str(j))
  elif isinstance(x,str) and pattern.search(x):
   if kind=='q' and path=='quests/'+x+'/id':return
   if x in ids and kind=='q' and re.fullmatch(r'episodes/branching/groups/\d+/quest',path):
    found.append(dict(path=path,id=x))
   else:blocked.append(path+' → '+x[:88])
 for k,v in d.items():
  if k=='book':
   v=dict(v,episodes={ep:{key:value for key,value in e.items() if key not in ('sceneIds','questIds')} for ep,e in v['episodes'].items()})
  scan(v,k)
 scan(m,'ledger')
 for f in sources(p):
  rel=f.relative_to(p)
  if rel.parts[:2]==('data','episode-files'):continue
  if rel.parts[0]=='assets' or rel.parts[0]=='data' and len(rel.parts)==2 and f.stem in d:continue
  if f.suffix.lower() in ['.js','.gd','.py','.ts','.json','.html','.css','.txt','.mjs']:
   for j,line in enumerate(read(f).splitlines()):
    if pattern.search(line):blocked.append(str(rel)+'#'+str(j+1))
 require(not blocked,'Небезопасные зависимости. Операция остановлена. '+' · '.join(blocked[:40]))
 return found

def allocate(p,d,m,orders,manual):
 eps=entries(d);qs=d['quests'];ids={};hits=[]
 for ep,order in orders.items():
  expected=[k for k,q in qs.items() if (rule(q).get('episode') or (q.get('episodeIds') or [None])[0])==ep or k in LEGACY and ep=='E0']
  require(ep in eps and sorted(expected)==sorted(order) and len(order)<=99,'Порядок не соответствует квестам эпизода')
  taken={int(k[-2:]) for k in qs if re.fullmatch('[a-z]{3}%03d[0-9]{2}'%eps[ep]['order'],k)}
  pre=manual.get(ep) or next((k[:3] for k in expected if re.fullmatch('[a-z]{3}[0-9]{5}',k)),prefix(eps[ep]['title']))
  for i,key in enumerate(order,1):
   qs[key]['order']=i
   if not key.startswith('pending_'):continue
   require(re.fullmatch('[a-z]{3}',pre),'Выберите три латинские буквы для '+ep)
   index=next(j for j in range(1,100) if j not in taken);taken.add(index)
   ids[key]=pre+('%03d%02d'%(eps[ep]['order'],index))
 def resolve(v,path):
  if isinstance(v,list):
   for j,x in enumerate(v):
    if path.endswith('/questIds') and x in ids:hits.append(dict(id=x,path=path));v[j]=ids[x]
    else:resolve(x,path+'/'+str(j))
  elif isinstance(v,dict):
   for k,x in v.items():
    if k=='quest' and isinstance(x,str) and x in ids:hits.append(dict(id=x,path=path));v[k]=ids[x]
    else:resolve(x,path+'/'+k)
 for k,n in ids.items():
  require(n not in qs,'Коллизия ID');qs[n]=qs.pop(k);qs[n]['id']=n
 if ids:resolve(d,'')
 return dict(ids=ids,refs=hits)

def editbook(d,cmd,loc):
 import episode_tree as tree
 from questwork import text,check_id
 a=cmd.get('a','set');path=cmd['p'];v=cmd.get('v');key=path[-1]
 if a in ('episode','section','container'):
  b=d['book'];k=tree.identity(key);title=v['title'];text(title,k)
  if a=='episode':
   require(path==['book','episodes',k] and k=='E'+str(max(x['order'] for x in entries(d).values())+1) and int(k[1:])<=999,'Номер эпизода')
   root=k+'_root';require(root not in b['locations'],'Занята корневая локация')
   b['episodes'][k]=dict(tree.template(k,title,root),draft=True)
   d['episodes']['episodes'].append(dict(id=k,order=int(k[1:]),title=title,location='',mood='',beats=[],choice=dict(id='draft_'+k,prompt='',options=[]),draft=True))
   b['locations'][root]=tree.location(root,title);b['owners'][root]=k
  elif a=='section':
   e=b['episodes'][path[2]];require(path==['book','episodes',e['id'],'sections',k],'Секция')
   e['sections'].append(tree.section(k,title,e['rootLocationId']))
  else:
   parent=v['parent'];require(path==['book','locations',k] and k not in b['locations'],'ID локации занят')
   b['locations'][k]=tree.location(k,title,parent);b['owners'][k]=b['owners'][parent]
  return True
 if a!='set':return False
 B='book/episodes/[^/]+';S=B+'/sections/#';L='book/locations/[^/]+';Q='quests/[^/]+'
 def ok(*patterns):return any(re.fullmatch(x,loc) for x in patterns)
 if ok(B+'/(subtitle|summary|entrySceneId)',S+'/(title|description|objective|entrySceneId|locationId)',L+'/(title|description)','characters/[^/]+/(name|role)','bios/[^/]+','intro/opening/#','book/interactions/[^/]+/interaction/label','checks/checks/#/label','book/transitions/[^/]+/label'):
  require(type(v)==str and len(v)<=80000,'Текст')
  if key in ['title','name','label'] or path[0]=='intro' or v:text(v,loc)
 elif ok('characters/[^/]+/combatStats/(hp|attack|defense)'):
  require(type(v)==int and (1 if key=='hp' else 0)<=v<=9999,'Характеристика')
 elif ok(S+'/(when|completion)',L+'/(when|unlock)'):
  require(type(v)==list and all(type(r)==list and r for r in v),'ИЛИ групп И')
  for row in v:
   for flag in row:check_id(flag.removeprefix('!'))
 elif ok(B+'/(characterIds|itemIds)',S+'/(characterIds|itemIds|eventIds|questIds|nextSectionIds)',L+'/(eventIds|questIds|sceneIds)',Q+'/(characterIds|itemIds|locationIds|sceneIds|eventIds)'):
  require(type(v)==list,'Ссылки')
  for i in v:check_id(i)
 elif ok(L+'/parentId'):
  check_id(v);b=d['book'];mid=path[2]
  require(b['locations'][mid]['parentId'] is not None,'Корень')
  if b['owners'][mid]!=b['owners'][v]:
   require(mapguard.created(d['maps'][mid]) and not any(l['parentId']==mid for l in b['locations'].values()),'Можно перенести только отдельную новую карту MapEditor')
   require(not any(mid in d[t] for t in ['transitions','interactions']),'Сначала проверьте маршруты и события')
   require(not any(mid in q.get('locationIds',[]) or any(step.get('event',{}).get('map')==mid for step in rule(q).get('steps',[])) for q in d['quests'].values()),'Есть квест на исходной карте')
   b['owners'][mid]=b['owners'][v]
 elif ok('book/transitions/[^/]+/targetMapId'):
  require(v in d['maps'],'Карта назначения')
  t=d['book']['transitions'][path[2]];require('targetMapId' in t,'Дверь закрыта')
  t.update(targetLocationId=v,spawn=d['maps'][v]['spawn'][:])
 elif ok('book/transitions/[^/]+/spawn/#'):
  require(type(v)==int and key in range(3),'Координата')
 else:return False
 root=d
 for k in path[:-1]:root=root[k]
 root[key]=v
 if loc.startswith('book/episodes/E0/sections/') and path[4]<3 and key in ('title','description','objective','locationId'):
  d['intro']['scenes'][path[4]]['map' if key=='locationId' else key]=v
 return True

def apply(p,d,m,job):
 from questwork import safe,text,check_id
 safe(job);orders=job.get('order',{});deleted=[]
 for cmd in job['changes']:
  path=cmd['p'];v=cmd.get('v');a=cmd.get('a','set')
  require(type(path)==list and all(type(k) in (str,int) and (type(k)!=int or k>=0) and '/' not in str(k) for k in path),'Путь')
  loc='/'.join(str(k) if type(k)==str else '#' for k in path)
  if editbook(d,cmd,loc):continue
  if a=='new':
   key=path[-1];check_id(key)
   require(not any(key in cat for cat in [d['quests'],d['scenario'],{g['id'] for g in groups(d)},{e['choice']['id'] for e in d['episodes']['episodes']}]),'Занятый ID '+key)
   if path==['quests',key]:
    require(v['episode'] in orders and v['category'] in ['main','side'] and key.startswith('pending_'),'Нужен порядок квестов')
    d['quests'][key]=dict(id=key,title='',description='',journalRule=dict(episode=v['episode'],category=v['category'],start=[],finish=[],fail=[],steps=[]))
   elif path==['dialog',key]:
    require(v in entries(d) and re.fullmatch('dia%03d[0-9]{2}'%entries(d)[v]['order'],key),'Номер диалога')
    if v=='E0':
     d['scenario'][key]=dict(speaker='celestina',lines=[dict(speaker='celestina',text='')],options=[])
    else:
     d['episodes'].setdefault('branching',dict(version=1,groups=[]))['groups'].append(dict(id=key,title='',episode=v,mode='single',lines=[],options=[]))
   else:raise ValueError(loc)
   continue
  if a=='delete':
   k=path[-1]
   if path==['quests',k]:
    require(k not in LEGACY and rule(d['quests'][k]).get('episode') in orders,'Системный квест или глобальная запись')
    del d['quests'][k]
   elif path==['dialog',k]:
    require(re.fullmatch('dia[0-9]{5}',k),'Системный диалог')
    if k in d['scenario']:del d['scenario'][k]
    else:
     target=next(x for x in groups(d) if x['id']==k)
     require(not any(o.get('next') for o in target['options']),'Сначала явно переназначьте исходящие переходы диалога')
     groups(d).remove(target)
   else:raise ValueError('Защищённый объект')
   deleted.append(k);continue
  root=d
  for k in path[:-1]:root=root[k]
  key=path[-1]
  E='episodes/episodes/#';G='episodes/branching/groups/#';S='scenario/[^/]+';Q='quests/[^/]+'
  def ok(*expressions):return any(re.fullmatch(expr,loc) for expr in expressions)
  if a in ['add','drop','move']:
   require(ok(E+'/(beats|items)',G+'/(lines|options|options/#/reply)',S+'/(lines|options)',Q+'/journalRule/steps',E+'/choice/options/#/(flagsIf|outcomeIf)'),loc)
   if a=='add' and key not in root:root[key]=[]
   arr=root[key]
   if a=='add':
    if key=='steps':arr.append(dict(text='',optional=False,when=[]))
    elif key=='items':
     require(v not in arr and any(t['id']==v for t in d['items']['items']),'Ссылка на предмет');arr.append(v)
    elif key in ('lines','reply','beats'):arr.append(dict(speaker='narrator',text=''))
    elif key=='options':
     check_id(v)
     require(not any(v==o['id'] for s in d['scenario'].values() for o in s['options']),'ID ответа занят')
     arr.append(dict(id=v,label='',optional=False,**(dict(to='!close') if path[0]=='scenario' else dict(flags=[],reply=[]))))
    elif key=='flagsIf':arr.append(dict(hasFlag='',flags=[]))
    elif key=='outcomeIf':arr.append(dict(hasFlag='',outcome=''))
   else:
    require(type(v)==int and 0<=v<len(arr),'Индекс')
    if path[0]=='scenario' and key=='options':
     o=arr[v];require(o['to']!='!ancestor_memory' and (a=='move' or o['id'].startswith('answer46_')),'Системная реплика защищена')
    if a=='move':
     n=cmd['to'];require(type(n)==int and 0<=n<len(arr),'Позиция');arr.insert(n,arr.pop(v))
    else:
     if key=='options':require(not arr[v].get('next'),'Проверьте продолжение перед удалением ответа')
     arr.pop(v)
   continue
  require(a=='set',loc)
  O=E+'/choice/options/#';B=G+'/options/#';A=S+'/options/#';T=Q+'/journalRule/steps/#'
  if ok(A+'/.*'):require(root.get('to')!='!ancestor_memory','ST-LOCKED')
  if ok(B+'/(outcome|later/text)'):
   require(key in root and isinstance(root[key],str),'Отсутствующее свойство')
   text(v,loc)
  elif ok(E+'/(title|location|mood|choice/prompt|beats/#/text)',O+'/(label|hint|outcome|outcomeIf/#/outcome)',G+'/(title|lines/#/text)',B+'/(label|reply/#/text)',S+'/lines/#/text',A+'/label',Q+'/(title|description|branches/(raid|herrick)/(title|steps/#))',T+'/text','items/items/#/(name|description|text)'):
   text(v,loc)
   if path[0]=='items':require(key in root,'Отсутствующее свойство')
  elif ok('items/items/#/(damage|defense|mana|chance|regen|pierce|restore|rank)'):
   require(type(root.get(key))==type(v)==int and 0<=v<=9999,'Числовая характеристика')
  elif ok(G+'/quest',B+'/next',O+'/flag'):
   if not v:root.pop(key,None);continue
   check_id(v)
  elif ok(E+'/beats/#/speaker',G+'/lines/#/speaker',B+'/reply/#/speaker',S+'/(speaker|lines/#/speaker)'):
   require(v in [*d['characters'],'narrator'] or path[0]=='episodes' and path[1]=='episodes' and v in ALIASES,'Неизвестный персонаж')
  elif ok(O+'/tag'):require(v in ['C','G','D'],'Метка')
  elif ok(A+'/to'):
   require((v in d['scenario'] or v in ['!'+x for x in actions(p)]) and (not root['to'].startswith('!') or root['to']=='!close'),'Системный переход')
  elif ok(B+'/optional',A+'/optional',T+'/optional'):require(type(v)==bool,loc)
  elif ok(Q+'/journalRule/category'):require(v in ['main','side'],loc)
  elif ok(G+'/when',B+'/when',T+'/when',Q+'/journalRule/(start|finish|fail)'):
   require(type(v)==list and all(type(row)==list and all(type(x)==str for x in row) for row in v),loc)
  elif ok(A+'/condition'):
   require(v in {'','katarina_joined','alone','kegs_swapped','ready','pyro','bronn','market_info','heardDelain','heardAncestors','afterBeer','heardDeath'},'Неизвестное условие')
  elif ok(A+'/flags',O+'/(flags|flagsIf/#/flags)',B+'/(flags|reply/#/flags)'):
   require(type(v)==list,loc)
   for f in v:
    check_id(f)
    if f not in root.get(key,[]):
     require(not re.fullmatch(r'(?:talked[A-Z].*|prologue[123]Complete|[a-z]+Route|entered_.*|ancestor_reputation_high)',f),'Системный флаг '+f)
     require(not any(re.search(r'\b(?:f|flags)\.'+re.escape(f)+r'\b',read(src)) for src in (p/'src').rglob('*.js')),'Системный флаг '+f)
     require(not any(f==opt['id'] for e in d['episodes']['episodes'] for opt in e['choice']['options']),'Флаг совпадает с ID выбора')
  elif ok(O+'/(outcomeIf|flagsIf)/#/hasFlag'):check_id(v)
  elif ok(O+'/effects/(cohesion|faith|warmth|time|insight)',B+'/effects/(unity|faith|frost|time|insight)'):
   if v is None:root.pop(key,None);continue
   require(type(v)==int and abs(v)<=100,loc)
  elif ok(B+'/effects'):
   require(v=={} and key not in root,loc)
  elif ok(T+'/event'):
   if not v:root.pop(key,None);continue
   require(type(v)==dict and all(k in ['kind','npc','dialog','option','item','target','map'] and type(x)==str for k,x in v.items()),loc)
   v={**root.get(key,{}),**v}
   for k in ['npc','dialog','option','item','target','map']:
    if k not in cmd['v']:v.pop(k,None)
  else:raise ValueError('Защищённый путь '+loc)
  root[key]=v
 for key in deleted:
  require(not refs(p,d,m,[key],'del'),'Есть ссылки на удаляемый ID')
 return allocate(p,d,m,orders,job.get('prefix',{}))

def test(rows,f):
 return not rows or any(all((x.lstrip('!') in f)!=x.startswith('!') for x in row) for row in rows)
def writes(o):
 return set(o.get('flags',[]))|({o['flag']} if o.get('flag') else set())|{k for l in o.get('reply',[]) for k in l.get('flags',[])}
def paths(d,errors):
 """Forward exploration in the same order as branchView. Project flags to the set of actual readers."""
 gs=groups(d);eps=d['episodes']['episodes'];epids=[e['id'] for e in eps]
 incoming=defaultdict(set);used=set();reached=set()
 def collect(obj):
  if isinstance(obj,dict):
   for k,v in obj.items():
    if k in ['when','jumpIf','start','finish','fail'] and type(v)==list:used.update(x.lstrip('!') for r in v for x in r)
    if k=='hasFlag':used.add(v)
    collect(v)
  if isinstance(obj,list):
   for x in obj:collect(x)
 collect(d['episodes']);collect(d['quests'])
 checks={c['id']:c for c in d['checks']['checks']}
 for g in gs:
  for o in g['options']:
   if o.get('next'):incoming[o['next']].add(o['id'])
 watched={t['event']['option'] for q in d['quests'].values() for t in rule(q).get('steps',[]) if t.get('event',{}).get('kind')=='dia_npc_name'}
 selected=set().union(*incoming.values(),watched)
 # A state is (flags, chosen answers, jump, episode trail). Preserve decision order for quest checks.
 states=defaultdict(set)
 # No arbitrary combinations inside a single answer. World gates are checked in the game.
 seeds={frozenset()}
 for scene in d['scenario'].values():
  opts=[writes(o)&used for o in scene['options'] if o.get('flags')]
  if not opts:continue
  seeds.update(f|v for f in list(seeds) for v in opts)
  require(len(seeds)<4096,'Слишком много сочетаний условий пролога')
 for f in seeds:states[0].add((f,(),None,(('E0','',f),)))
 samples=set();limit=30000
 for index,e in enumerate(eps):
  active={(f,b,None,trail+((e['id'],'in',f),)) for f,b,j,trail in states[index]}
  for g in gs:
   if g['episode']!=e['id']:continue
   todo=[(*s,frozenset()) for s in active];active=set();seen=set()
   while todo:
    state=todo.pop()
    if state in seen:continue
    seen.add(state)
    require(len(seen)<limit,'Environment Check · превышен предел анализа, упростите развилку')
    f,b,j,trail,picked=state
    allowed=(not incoming[g['id']] or incoming[g['id']].intersection(b)) and (picked or test(g.get('when'),f))
    opts=[o for o in g['options'] if o['id'] not in picked and test(o.get('when'),f)] if allowed else []
    if not opts or all(o.get('optional') for o in opts):active.add((f,b,j,trail))
    if not allowed:continue
    reached.add(g['id'])
    for o in opts:
     key=o['id'];reached.add(key)
     nf=f|(writes(o)&used);nb=b+((key,) if key in selected else ())
     trace=trail+((e['id'],key if key in watched else '',nf),)
     t=(nf,nb,o['target'] if o.get('target') in epids and test(o.get('jumpIf'),nf) else j,trace)
     samples.add(trace)
     if o.get('optional'):todo.append((*t,picked|{key}))
     else:active.add(t)
  for f,b,j,trail in active:
   for o in (e['choice']['options'] if not e.get('draft') else [dict(id='draft_'+e['id'])]):
    nf=f|(writes(o)&used);nb=b+((o['id'],) if o['id'] in watched else ())
    for z in o.get('flagsIf',[]):
     if z['hasFlag'] in nf:nf=nf|(set(z['flags'])&used)
    c=checks.get(e.get('check'))
    for side in ['onSuccess','onFailure'] if c else ['']:
     ff=nf|(set(c[side]['flags'])&used) if c else nf
     trace=trail+((e['id'],o['id'] if o['id'] in watched else '',ff),(e['id'],'out',ff))
     states[epids.index(j) if j else index+1].add((ff,nb,None,trace))
     samples.add(trace)
     require(len(samples)<limit,'Environment Check · граф превышает предел анализа')
 for g in gs:
  for key in [g['id'],*[o['id'] for o in g['options']]]:
   if key not in reached:errors(key,'Нет пути к реплике','error')
 return samples
def environment(d,reg):
 from questwork import text,check_id
 issues=[]
 def issue(k,msg,level='error'):
  issues.append(dict(id=k,path=k,level=level,found=k,expected=msg,risk='Проверьте назначение и условия',fix='Откройте источник'))
 eps=entries(d);gs=groups(d);items={i['id'] for i in d['items']['items']}
 dialogs={k:(s,'E0',s['lines']) for k,s in d['scenario'].items()}
 for ep,e in list(eps.items())[1:]:
  c=e['choice'];dialogs[c['id']]=(c,ep,e['beats'])
  for item in e.get('items',[]):
   if item not in items:issue(ep,item+' · нет в каталоге')
  if not e['beats'] and not e.get('draft'):issue(ep,'Нужно повествование')
  for o in c['options']:
   for x in o.get('flagsIf',[])+o.get('outcomeIf',[]):
    if not reg.get(x['hasFlag'],{}).get('write'):issue(o['id'],'Нет источника '+x['hasFlag'])
    if 'flags' in x and not x['flags']:issue(o['id'],'Нет результата flagsIf')
    if 'outcome' in x:text(x['outcome'],o['id'])
 for i,g in enumerate(gs):
  k=g['id']
  if k in dialogs:issue(k,'ID диалога занят')
  dialogs[k]=(g,g['episode'],g['lines'])
  if re.fullmatch(r'dia\d{5}',k) and not g['options']:issue(k,'Не задан выход')
  for o in g['options']:
   if o.get('next') and (o.get('optional') or not any(y['id']==o['next'] and y['episode']==g['episode'] and not y.get('when') for y in gs[i+1:])):
    issue(o['id'],'Продолжение должно вести к более поздней безусловной группе в этом эпизоде')
   if (re.fullmatch(r'dia\d{5}',k) or 'reply' in o) and not (o.get('reply') or o.get('outcome')):issue(o['id'],'Нет ответа для варианта')
   for l in o.get('reply',[]):
    text(l['text'],o['id'])
    if l['speaker'] not in [*d['characters'],'narrator']:issue(k,'Нет говорящего')
 graph=d['scenario']
 reachable={k for k in graph if not re.fullmatch(r'dia\d{5}',k)}
 for _ in graph:reachable.update(o['to'] for k in list(reachable) for o in graph[k]['options'] if o['to'] in graph and o['to']!='!ancestor_memory')
 exits=set()
 for _ in graph:
  for k,s in graph.items():
   if any(o['to'] in exits or (o['to'].startswith('!') and o['to']!='!ancestor_memory') for o in s['options']):exits.add(k)
 for k,s in graph.items():
  if re.fullmatch(r'dia\d{5}',k) and not any(not o.get('condition') for o in s['options']):issue(k,'Нужен доступный выход при невыполнении условий')
  if (not s['lines'] and re.fullmatch(r'dia\d{5}',k)) or not s['options'] or k not in reachable or k not in exits:issue(k,'Проверьте вход, реплики и выход')
  for o in s['options']:
   if not o['to'].startswith('!') and o['to'] not in graph:issue(k,'Нет перехода '+o['to'])
 samples=paths(d,issue)
 for k,q in d['quests'].items():
  r=rule(q);ep=r.get('episode')
  if not ep:continue
  if ep not in eps or r.get('category') not in ('main','side'):issue(k,'Нет эпизода или категории');continue
  text(q['title'],k);text(q['description'],k)
  if not r['steps']:issue(k,'Добавьте фазу')
  if not r.get('finish') and not any(not step.get('optional') for step in r['steps']):issue(k,'Нужна обязательная фаза или условие Victory_point')
  if not r.get('fail'):issue(k,'Loose_point отключён. Провал не предусмотрен.','warning')
  last=eps[ep]['order']
  for i,t in enumerate(r['steps']):
   ev=t.get('event');p=k+'/steps/'+str(i)
   if not ev:continue
   kind=ev['kind']
   if kind=='dia_npc_name':
    key=ev.get('dialog');o=ev.get('option');npc=ev.get('npc')
    if key not in dialogs:issue(p,'Нет диалога');continue
    g,at,lines=dialogs[key];answer=next((x for x in g['options'] if x['id']==o),None)
    if not answer or answer.get('to')=='!ancestor_memory':issue(p,'Ответ отсутствует или ST-LOCKED');continue
    actors={g.get('speaker'),*[l['speaker'] for l in lines+answer.get('reply',[])]}
    if npc not in d['characters'] or npc not in actors:issue(p,'NPC не участвует в этой ветви')
    if not t.get('optional'):
     if eps[at]['order']<last:issue(p,'Предыдущий эпизод уже завершён')
     last=eps[at]['order']
   elif kind in ACTIONS:
    item,target,flag=ACTIONS[kind]
    if ev.get('item')!=item or item not in items or ev.get('target')!=target or not any(target in row for row in d['interactions'].values()):issue(p,'Нет обработчика сочетания предмета и цели')
    if last:issue(p,'Это действие доступно только до начала главы')
   elif kind=='Have_an_objects':
    if ev.get('item') not in items:issue(p,'Нет предмета')
   elif kind in ['Get_in_location','Get_out_from_location']:
    where=ev.get('map')
    if where not in d['maps']:issue(p,'Нет локации')
    elif where in eps:
     if last>eps[where]['order']:issue(p,'Нарушена последовательность карт')
     last=eps[where]['order']
    elif last and where not in ['cauldron_hall','reagent_hall']:issue(p,'Карта пролога после начала главы')
   else:issue(p,'Нет обработчика '+kind)
  win=lose=overlap=False
  # Replay ordered phases on each trace. An event cannot complete two successive mandatory steps.
  for trail in samples:
   started=False;pos=0;must=[t for t in r['steps'] if not t.get('optional')]
   for here,answer,f in trail:
    started=started or (ep=='E0' or ep==here) and test(r['start'],f)
    if not started:continue
    fail=bool(r.get('fail') and test(r['fail'],f))
    spent=False
    while pos<len(must):
     t=must[pos];ev=t.get('event',{});kind=ev.get('kind')
     if not test(t['when'],f):break
     if kind=='dia_npc_name':
      if ev.get('dialog') in graph:
       if here!='E0':break
      elif spent or answer!=ev.get('option'):break
      else:spent=True
     elif kind in ACTIONS and here!='E0':break
     elif kind in ['Get_in_location','Get_out_from_location']:
      dest=ev.get('map')
      if dest in eps:
       if spent or here!=dest or answer!=('in' if kind=='Get_in_location' else 'out'):break
       spent=True
      elif dest not in ['cauldron_hall','reagent_hall'] and here!='E0':break
     pos+=1
    ok=pos==len(must) and test(r['finish'],f)
    win|=ok and not fail;lose|=fail;overlap|=ok and fail
    if ok or fail:break
  if not win:issue(k,'Нет пути к Victory_point с такой последовательностью и условиями')
  if r.get('fail') and not lose:issue(k,'Нет пути к Loose_point')
  if overlap:issue(k,'Условия победы и провала пересекаются')
  if win and not overlap:issue(k,'Найден путь по вариантам и флагам. Инвентарь, передвижение и результаты боёв требуют игрового прогона.','info')
 return issues
