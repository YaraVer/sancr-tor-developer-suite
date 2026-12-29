"""One write boundary for both manuscript workspaces. No raw file paths or arbitrary document patches."""
from core import *
import episode_tree as tree
import manuscript,secrets,episode_work
LEDGER='.questmaker/ledger.json'
DOMAINS=('episodes','scenario','quests','items','characters','bios')
def meta(p):
 f=under(p,LEDGER)
 return load(f) if f.exists() else dict(version=1,sources={},notes={},drafts={})
def stamp(p):
 return sha((revision(p)+sha(enc(meta(p)))+sha((p/'index.html').read_bytes())).encode())
def check_id(k):
 require(isinstance(k,str) and re.fullmatch('[a-zA-Z_][a-zA-Z_0-9-]{0,80}',k) and k not in ('constructor','prototype','__proto__','toString','valueOf','hasOwnProperty'),'Неверный ID '+str(k))
def safe(v):
 if isinstance(v,dict):
  for k,o in v.items():
   require(k not in ['__proto__','prototype','constructor'],'Запрещённое имя ключа');safe(o)
 if isinstance(v,list):
  for o in v:safe(o)
def text(v,path):
 require(type(v)==str and v.strip() and not re.search(r'[\[\]]|СЦЕНА ЗАВЕРШЕНА|<script',v,re.I),path+' · нужен текст без инструкций')
def diff(a,b,path=''):
 if type(a)==type(b) and a==b:return []
 if isinstance(a,dict) and isinstance(b,dict):
  return [v for k in sorted(set(a)|set(b)) for v in diff(a.get(k),b.get(k),path+'/'+k)]
 if isinstance(a,list) and isinstance(b,list):
  return [v for i in range(max(len(a),len(b))) for v in diff(a[i] if i<len(a) else None,b[i] if i<len(b) else None,path+'/'+str(i))]
 return [dict(path=path,before=a,after=b)]
def flags(d):
 out={}
 def add(f,i,t):out.setdefault(f,dict(write=[],read=[]))[t].append(i)
 for e in d['episodes']['episodes']:
  for o in e['choice']['options']:
   s=e['id']+'/'+o['id']
   for f in o.get('flags',[])+([o['flag']] if o.get('flag') else []):add(f,s,'write')
   for r in o.get('flagsIf',[])+o.get('outcomeIf',[]):
    add(r['hasFlag'],s,'read')
    for f in r.get('flags',[]):add(f,s,'write')
 for k,s in d['scenario'].items():
  for o in s['options']:
   for f in o.get('flags',[]):check_id(f);add(f,k+'/'+o['id'],'write')
 for c in d['checks']['checks']:
  for t in ('onFailure','onSuccess'):
   for f in c[t].get('flags',[]):add(f,c['id']+'/'+t,'write')
 return out
def validate(d):
 issues=[];reg=flags(d);eps=d['episodes']['episodes'];ids=[e['id'] for e in eps];taken={'skip_topic',*[o['id'] for e in eps for o in e['choice']['options']]}
 group=d['episodes'].get('branching',{'version':1,'groups':[]})
 require(group.get('version')==1,'Неизвестная версия branching')
 reads=[];jumps={}
 def err(path,found,want,risk='Ветка недоступна',level='error'):
  issues.append(dict(level=level,id=path.split('/')[0],path='episodes/branching/'+path,found=found,expected=want,risk=risk,fix='Проверьте поле в инспекторе и повторите проверку'))
 def unique(k,path):
  check_id(k)
  if k in taken:err(path,k,'Уникальный ID')
  taken.add(k)
 def cond(c,p):
  require(isinstance(c,list) and all(isinstance(z,list) and z for z in c),p+' · ИЛИ групп И')
  for row in c:
   for x in row:
    f=x.removeprefix('!');check_id(f);reads.append((p,f))
    if ('!'+x in row) or x.startswith('!') and f in row:err(p,row,'Нет противоречий')
 for g in group['groups']:
  for field in set(g)-set('id episode title mode lines options when quest checkpoint'.split()):err(g.get('id','?')+'/'+field,field,'Согласованный ключ v1','Неизвестное поле сохранится без интерпретации','warning')
  if g.get('title'):text(g['title'],g['id'])
  k=g['id'];unique(k,k);ep=g['episode']
  if ep not in ids:err(k,ep,'Существующий эпизод');continue
  if g.get('mode')!='single':err(k,g.get('mode'),'single')
  cond(g.get('when',[]),k+'/when')
  for f in g.get('checkpoint',{}).get('flags',[]):reads.append((k+'/checkpoint',f))
  for f in g.get('checkpoint',{}).get('resources',[]):
   if f not in ('faith','unity','frost','time','insight'):err(k,f,'Поддерживаемый ресурс')
  if g.get('checkpoint') and not any(not o.get('optional') for o in g['options']):err(k,'checkpoint','Нужен основной ответ для фиксации')
  if g.get('quest') and g['quest'] not in d['quests']:err(k,g['quest'],'ID квеста')
  for line in g['lines']:
   text(line['text'],k)
   if line['speaker'] not in [*d['characters'],'narrator']:err(k,line['speaker'],'Персонаж')
  if not g['options'] and not g['lines']:err(k,'∅','Текст или варианты')
  if g['options'] and not any(not o.get('optional') and not o.get('when') for o in g['options']):
   err(k,'условные ответы','Оставьте безусловный вариант или проверьте пропуск группы','При отсутствии доступных ответов группа пропускается','warning')
  for o in g['options']:
   for field in set(o)-set('id label optional flags when target jumpIf effects outcome later handler reply next'.split()):err(k+'/'+field,field,'Согласованный ключ v1','Неизвестное поле сохранится без интерпретации','warning')
   p=k+'/'+o['id'];unique(o['id'],p);text(o['label'],p)
   if o.get('outcome'):text(o['outcome'],p)
   for f in episode_work.writes(o):
    require(f not in {'campaignStarted','chapterComplete','finalChoice','beerStarted','beerTurnedIn','oldMenStarted','ancestor_reputation_high'} and not re.fullmatch(r'(?:talked[A-Z].*|prologue[123]Complete|[a-z]+Route)',f),'Флаг зарезервирован '+f)
    check_id(f);reg.setdefault(f,dict(write=[],read=[]))['write'].append(p)
   for t in ('when','jumpIf'):cond(o.get(t,[]),p+'/'+t)
   for a,v in o.get('effects',{}).items():
    if a not in ['faith','unity','frost','time','insight'] or type(v)!=int or abs(v)>100:err(p,v,'Ресурс и целое число от −100 до 100')
   if o.get('jumpIf') and not o.get('target'):err(p,'jumpIf','Укажите цель или уберите условие перехода')
   if o.get('target'):
    to=o['target'];start=ids.index(ep)
    if to not in ids or ids.index(to)<=start or any(e.get('encounter') for e in eps[start:ids.index(to)]):err(p,to,'Будущий эпизод без пропуска боя')
    if ep in jumps and jumps[ep]!=k:err(p,ep,'Только одна направляющая группа на эпизод')
    if o.get('optional'):err(p,to,'Переход только у основного ответа')
    jumps[ep]=k
   if o.get('later'):
    v=o['later'];text(v['text'],p+'/later')
    if v['episode'] not in ids or ids.index(v['episode'])<=ids.index(ep):err(p,v['episode'],'Будущий эпизод')
    cond(v.get('when',[]),p+'/later')
   if o.get('handler'):err(p,o['handler'],'handler_required · Требуется реализация в игровом движке')
 for k,quest in d['quests'].items():
  rule=quest.get('journalRule')
  if rule:
   for name in ['start','finish','fail']:cond(rule.get(name,[]),k+'/'+name)
   for step in rule['steps']:
    text(step['text'],k);cond(step['when'],k+'/step')
    if not step['when'] and not step.get('event'):err(k,'','Каждой цели нужен флаг завершения')
   if not rule['finish'] and not rule.get('episode'):err(k,'','Квесту нужен флаг завершения')
 for p,f in reads:
  if not reg.get(f,{}).get('write'):err(p,f,'Определённый флаг с местом записи')
  else:reg[f]['read'].append(p)
 for g in group['groups']:
  for o in g['options']:
   for f in o['flags']:
    if f in taken:err(g['id'],f,'Флаг не должен совпадать с ID')
 if not any(x["level"]=="error" for x in issues):issues.extend(episode_work.environment(d,reg))
 return issues,reg
def text_targets(d):
 targets={k:v for k,v in catalog(d).items() if k.startswith(('/quests/','/episodes/episodes/','/items/items/','/characters/','/bios/')) and '/beats/' not in k}
 for k,ep in d.get('book',{}).get('episodes',{}).items():
  for i,s in enumerate(ep['sections']):
   for prop in ['title','description','objective']:
    if prop in s:targets[f'/book/episodes/{k}/sections/{i}/{prop}']=s[prop]
 for k,q in d['quests'].items():
  for i,t in enumerate(q.get('journalRule',{}).get('steps',[])):targets[f'/quests/{k}/journalRule/steps/{i}/text']=t['text']
 return targets
def stage(d,m,q,doc):
 safe(q)
 inserts={};replaced=set()
 E=d['episodes'];gs=E.get('branching',{}).get('groups',[])
 def attach(g):
  if 'branching' not in E:E['branching']=dict(version=1,groups=gs)
  gs.append(g)
 for op in q:
  k=op['id'];check_id(k);action=op['type']
  if action=='draft':
   m['drafts'][k]=op['value'];continue
  if action=='group':
   old=next((x for x in gs if x['id']==k),None)
   if op.get('delete'):
    require(old,'Нет такой группы');gs.remove(old);continue
   g=op['value'];require(g['id']==k,'Стабильный ID')
   if old:
    require(op.get('existing'),'Занятый ID группы')
    if 'checkpoint' not in g:old.pop('checkpoint',None)
    old.update(g)
   else:attach(g)
   continue
  if action=='dialog':
   parent=d['scenario'].get(op['parent'])
   require(parent and op['target'] in d['scenario'] and op['parent']!=op['target'],'Выберите разные существующие диалоги')
   text(op['label'],k);dest=op['target']
   if op.get('scene'):
    dest=op['scene'];check_id(dest);require(dest not in d['scenario'],'Занятый ID сцены')
    text(op['text'],dest);require(op['speaker'] in [*d['characters'],'narrator'],'Нужен персонаж')
    text(op['forward'],dest)
    d['scenario'][dest]=dict(speaker=op['speaker'],lines=[dict(speaker=op['speaker'],text=op['text'])],options=[dict(id=k+'_next',label=op['forward'],to=op['target'])])
   require(all(o['id']!=k for scene in d['scenario'].values() for o in scene['options']),'Занятый ID ответа')
   parent['options'].append(dict(id=k,label=op['label'],to=dest,optional=op['optional']))
   continue
  if action=='quest':
   require((k in d['quests'])==bool(op.get('existing')),'Занятый ID квеста')
   t=d['quests'].setdefault(k,dict(id=k));v=op['value']
   if not op.get('existing') and 'episodeId' in v:
    ep=v['episodeId'];require(ep in episode_work.entries(d) and re.fullmatch('[a-z]{3}%03d[0-9]{2}'%int(ep[1:]),k) and not k.endswith('00'),'ID нового квеста')
    require(not any(j!=k and j.endswith(k[3:]) for j in d['quests']),'Повтор номера')
    t.update(episodeIds=[ep],order=1+max([q.get('order',0) for q in d['quests'].values() if ep in q.get('episodeIds',[])]+[0]),category='side')
   for name in ['title','description']:
    text(v[name],k+'/'+name);t[name]=v[name]
   if k=='beer_for_hird':
    require(set(v['branches'])=={'raid','herrick'} and all(len(r['steps'])==4 for r in v['branches'].values()),'Штатный квест требует raid и herrick, по четыре шага')
   require(not t.get('journalRule',{}).get('episode') or not (v.get('disableRule') or 'journalRule' in v),'Правила фаз открываются в Эпизодах')
   if v.get('disableRule'):t.pop('journalRule',None)
   if 'journalRule' in v:
    require(k not in ['old_men','beer_for_hird'],'Штатный обработчик квеста')
    t['journalRule']=v['journalRule']
   for b,r in v.get('branches',{}).items():
    check_id(b);text(r['title'],k)
    for s in r['steps']:text(s,k)
    t.setdefault('branches',{}).setdefault(b,{}).update(title=r['title'],steps=r['steps'])
   m['notes'][k]=op.get('notes','');continue
  require(action=='line' and doc and k in doc['index'],'Откройте исходный документ повторно')
  b=doc['index'][k];mode=op['mode'];scene=op['scene']
  require(k not in m['sources'],'Повторная вставка абзаца '+str(b['paragraph']))
  require(b['kind']!='Синтаксис' and op.get('reviewed'),'Проверьте привязку абзаца '+str(b['paragraph']))
  m['sources'][k]=dict(file=doc['file'],sha256=doc['sha256'],block=b,target=op)
  if mode=='draft':m['drafts'][k]=dict(op,raw=b['raw'],hidden=b['hidden'],status='handler_required');continue
  if mode=='field':
   key=op['path'];require(key in text_targets(d),'Выберите штатный текст эпизода или квеста')
   require(key not in replaced,'Повторная замена '+key);replaced.add(key)
   target,i=locate(d,key)
   v=op['text'].replace('|','\\n');text(v,key)
   require(isinstance(target[i],str),'Тип целевого поля')
   target[i]=v
   if key.startswith('/book/episodes/E0/sections/'):
    n=int(key.split('/')[5])
    if n<3:d['intro']['scenes'][n][i]=v
   continue
  ep=next((e for e in E['episodes'] if e['id']==scene),None)
  require(ep or scene in d['scenario'],'Нет сцены '+scene)
  if mode=='checkpoint':
   g=next((x for x in gs if x['id']==op['group'] and x['episode']==scene),None)
   require(g,'Привяжите завершение к существующей группе или вставьте после её вариантов')
   g['checkpoint']=dict(flags=op['flags'],resources=op.get('resources',[]))
   continue
  if mode=='reply':
   require(not ep and op['to'] in d['scenario'] and op['to']!=scene,'Назначьте исходный и целевой диалоги')
   text(op['text'],k)
   d['scenario'][scene]['options'].append(dict(id='reply_'+k,label=op['text'],to=op['to'],optional=op['optional']))
   continue
  v=op['text'].replace('|','\n');text(v,k)
  role=op['speaker'];require(role in [*d['characters'],'narrator'],'Укажите персонажа')
  line=dict(speaker=role,text=v,sourceId=k)
  if mode in ('group','answer'):
   require(ep,'Для группы выберите эпизод')
   gid=op['group'];check_id(gid)
   g=next((x for x in gs if x['id']==gid),None)
   if not g:g=dict(id=gid,title='',episode=scene,mode='single',lines=[],options=[],when=[]);attach(g)
   require(g['episode']==scene,'Группа относится к другому эпизоду')
   if mode=='group':g['lines'].append(line)
   else:
    require(not op.get('direct') or op.get('target'),'Укажите целевой эпизод')
    g['options'].append(dict(id='opt_'+k,label=v,optional=op['optional'],target=op['target'],flags=op['flags'],when=op.get('when',[]),later=op.get('later'),outcome=op.get('outcome','')))
   continue
  require(mode in ('insert','replace'),'Неизвестная операция')
  arr=ep['beats'] if ep else d['scenario'][scene]['lines'];i=op['at']
  if mode=='replace':
   require((scene,i) not in replaced,'Две замены одной позиции')
   replaced.add((scene,i))
   i+=sum(pos<=i for pos in inserts.get(scene,[]))
   require(0<=i<len(arr),'Позиция замены')
   require(not arr[i].get('plainTerms') or arr[i]['text']==line['text'],'Есть точечные исключения глоссария. Используйте SancrText для их привязки.')
   arr[i].update(line)
  else:
   require(-1<=i<=len(arr),'Позиция вставки')
   require(not any(manuscript.norm(row['text'])==manuscript.norm(v) and row['speaker']==role for row in arr),'Уже существует в '+scene)
   if i>=0:
    prev=inserts.setdefault(scene,[])
    j=i+sum(pos<=i for pos in prev);prev.append(i)
    require(j<=len(arr),'Проверьте исходную позицию вставки')
    arr.insert(j,line)
   else:arr.append(line)
def current(p):
 out={**{k:load(p/('data/'+k+'.json')) for k in DOMAINS},'ledger':meta(p)}
 if tree.enabled(p):out['episode-files']=tree.sources(p)
 return out
def history(p):
 return BACK/('quest-'+sha(str(p.resolve()).encode())[:18]+'.json')
def handle(session,p,q):
 op=q['op'];require(session.app in ('SancrText','QuestMaker_ST'),'Авторский раздел')
 if op=='qmFocus':return getattr(session,'focus','')
 if op=='qmParse':
  import migrate
  d=inspect(p)[1]
  if tree.enabled(p):tree.editor(p,d)
  doc=manuscript.parse(Path(q['name']).name,base64.b64decode(q['data'],validate=True),d,meta(p))
  terms=migrate.glossary(p,d)['terms']
  index={};reg=flags(d)
  doc['fields']=text_targets(d)
  for key,val in doc['fields'].items():index.setdefault(manuscript.norm(val),[]).append(key)
  for b in doc['blocks']:
   b['terms']=[k for k in terms if k in b['text'].lower()]
   b['textTargets']=index.get(manuscript.norm(b['text']),[])
   b['suggestions']=[]
   for link in b.get('sectionHints',[]):
    eid,num=link.split('/')
    b['suggestions']+=[k for k in doc['fields'] if k.startswith('/book/episodes/'+eid+'/sections/'+num+'/')]
   for i,x in enumerate(d['items']['items']):
    if x['id'] in b.get('itemHints',[]):b['suggestions'].append(f'/items/items/{i}/name')
   for k in b['relatedQuests']:b['suggestions'].append('/quests/'+k+'/title')
   for k in b['relatedPeople']:b['suggestions'].append('/characters/'+k+'/name')
   b['relatedFlags']=[key for key in reg if key in b['raw']]
   if b['textTargets']:
    b['known']=True;b['why'].append('Совпадение со штатным полем')
    b['confidence']='высокая' if len(b['textTargets'])==1 else 'средняя'
  session.doc=dict(file=doc['file'],sha256=doc['sha256'],index={x['id']:x for x in doc['blocks']})
  return doc
 if op=='qmInfo':
  if session.app=='QuestMaker_ST' and tree.enabled(p):
   d=tree.navigation(p);warn=[]
  else:
   d=inspect(p)[1];warn=tree.editor(p,d) if tree.enabled(p) else []
  issues,reg=validate(d);issues.extend(warn);m=meta(p)
  return dict(episodes=episode_work.inventory(p,d) if session.app=='QuestMaker_ST' else {},issues=issues,flags=reg,notes=m['notes'],drafts=m['drafts'],stamp=stamp(p),sources=len(m['sources']),focus=getattr(session,'focus',''))
 with lock(p):
  h=history(p);hist=load(h) if h.exists() else {'undo':[],'redo':[]}
  st=stamp(p);r,d,_=inspect(p);base=current(p);m=copy.deepcopy(base['ledger'])
  require(m['version']==1 and r['manifest']['projectVersion']=='3.4' and all(k in r['writable'] for k in DOMAINS),'Запись только для Native Stage 3.4 с известной схемой')
  require(r['revision']==q['revision'] and st==q['stamp'],'Проект изменился. Обновите перед записью.')
  if op=='qmPreview':
   require(d['episodes'].get('branching',{}).get('version',1)==1,'Неизвестная версия расширения')
   require('function branchView(' in read(p/'src/systems/episodes.js') or not any(a['type']=='group' or a.get('value',{}).get('journalRule') or a.get('mode') in ('group','answer','checkpoint') for a in q['ops']),'Нужен runtime CP45. Открыта исходная CP44.')
   if tree.enabled(p):tree.editor(p,d,base['episode-files'])
   plan={}
   session.pending=None
   if q['ops'] and q['ops'][0].get('type')=='episodes':
    require(session.app=='QuestMaker_ST' and len(q['ops'])==1,'Только QuestMaker_ST')
    require('function questStep(' in read(p/'src/systems/quests.js'),'Откройте проект с обработчиками CP46')
    plan=episode_work.apply(p,d,m,q['ops'][0])
   else:stage(d,m,q['ops'],getattr(session,'doc',None))
   issues,reg=validate(d);after={k:d[k] for k in DOMAINS};after['ledger']=m
   if tree.enabled(p):
    src=tree.render(d,d['book'],base['episode-files'])
    flat=tree.project(p,src,d);norm,book=tree.load(src,True)
    issues.extend(tree.verify({**d,**norm},book,tree.registry(p)))
    after.update(episodes=flat['episodes'],scenario=flat['scenario'],**{'episode-files':src})
   changes=diff(base,after);token=secrets.token_hex(18)
   session.pending=(token,st,after,changes) if changes and not any(i['level']=='error' for i in issues) else None
   return dict(plan=plan,token=token if session.pending else None,diff=changes,issues=issues,flags=reg)
  require(q.get('confirm') is True,'Требуется подтверждение')
  if op=='qmCommit':
   job=getattr(session,'pending',None)
   require(job and job[0]==q['token'] and job[1]==st,'Обновите предпросмотр');_,_,after,changes=job
   if hist.get('stamp')!=st:hist={'undo':[],'redo':[]}
   stack='undo';hist['redo']=[]
  else:
   require(op in ['qmUndo','qmRedo'],'Операция')
   key=op[2:].lower();stack='redo' if key=='undo' else 'undo'
   require(hist.get('stamp')==st and hist[key],'Нет безопасной отмены для этой ревизии')
   source=under(BACK,hist[key].pop());require(sha(source.read_bytes())==read(source.with_suffix('.sha256')),'Хеш ZIP')
   with zipfile.ZipFile(source) as a:
    after={k:json.loads(a.read('data/'+k+'.json')) for k in DOMAINS}
    if tree.enabled(p):
     after['episode-files']={name[len(tree.BASE):]:json.loads(a.read(name)) for name in a.namelist() if name.startswith(tree.BASE) and name.endswith('.json') and (name[len(tree.BASE):] in base['episode-files'] or name.endswith(('/location.json','/map.json','/dialogues.json','/checks.json','/interactions.json','/transitions.json')) or re.fullmatch(r'E[0-9]+/E[0-9]+\.json',name[len(tree.BASE):]))}
    after['ledger']=json.loads(a.read(LEDGER)) if LEDGER in a.namelist() else dict(version=1,sources={},notes={},drafts={})
   changes=diff(base,after)
  files={'data/'+k+'.json':enc(after[k]) for k in DOMAINS if base[k]!=after[k]}
  if tree.enabled(p):
   src=after['episode-files'];flat=tree.project(p,src,after)
   files.update(tree.delta(p,base['episode-files'],src,flat))
   # Moving a playable location preserves the exact original map payload.
   prior={mp['id']:(name,mp) for name,mp in base['episode-files'].items() if name.endswith('/map.json')}
   for name,mp in src.items():
    if name.endswith('/map.json') and tree.BASE+name in files and mp['id'] in prior:
     oldname,oldmap=prior[mp['id']]
     require(mp==oldmap,'Геометрию меняет MapEditor')
     files[tree.BASE+name]=(p/tree.BASE/oldname).read_bytes()
  if after['ledger']!=base['ledger']:files[LEDGER]=enc(after['ledger'])
  if any(k.startswith('data/') for k in files):
   r['manifest']['revision']+=1;files['sancr-project.json']=enc(r['manifest'])
   with tempfile.TemporaryDirectory() as tmp:
    t=Path(tmp)
    for f in sources(p):
     dest=t/f.relative_to(p);dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,dest)
    write_many(t,files);run(t,['python','tools/build.py'])
    rr,dd,_=inspect(t)
    require(rr['operations']['Preview'] and not set(rr['blocked'])-set(r['blocked']),'Проверка сборки не пройдена')
    if tree.enabled(t):dd['quests']=tree.runtime_quests(dd)
    errors=[i for i in validate(dd)[0] if i['level']=='error']
    require(not errors,'Некорректный игровой граф '+str(errors[:2]))
    files['index.html']=(t/'index.html').read_bytes()
  z=backup(p);require(stamp(p)==st,'Внешнее изменение во время сборки')
  hist[stack].append(z.name)
  previous={k:(p/k).read_bytes() if (p/k).exists() else None for k in files}
  try:
   write_many(p,files);actual=diff(base,current(p));require(actual==changes,'Записанные данные не совпадают с diff')
   hist['stamp']=stamp(p);atomic(h,enc(hist))
  except Exception:
   write_many(p,{k:b for k,b in previous.items() if b is not None})
   for k,b in previous.items():
    if b is None:under(p,k).unlink(missing_ok=True)
   raise
  session.pending=None
  return dict(diff=actual,backup=z.name,stamp=hist['stamp'])
