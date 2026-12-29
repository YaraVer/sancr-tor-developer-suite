"""SancrGodot. Inventory, deterministic preview, three-way update, isolated verification."""
from core import *
import migrate,difflib,collections
RULES=HERE/'sync_rules.json'
SKIP={'.git','.godot','node_modules','__pycache__','.venv','.import'}
def paths(root):
 if not root.exists():return
 for a,ds,fs in os.walk(root):
  ds[:]=[x for x in ds if x not in SKIP]
  for x in ds+fs:
   f=Path(a)/x
   require(not f.is_symlink() and f.resolve().is_relative_to(root.resolve()),'Ссылка за пределы проекта '+x)
  for n in fs:
   if not n.endswith(('.pyc','.tmp')):
    yield (Path(a)/n).relative_to(root).as_posix()
def digest(folder):return {k:sha((folder/k).read_bytes()) for k in sorted(paths(folder))}
def fingerprint(obj):return sha(json.dumps(obj,sort_keys=True,ensure_ascii=False).encode())
def output(p,name=''):
 folder=Path(name).resolve() if name else migrate.OUT/('Workspace-'+sha(str(p.resolve()).encode())[:12])
 require(not folder.is_relative_to(p) and not p.is_relative_to(folder) and not HERE.is_relative_to(folder) and not folder.is_relative_to(HERE),'Выберите отдельный проект Godot')
 if folder.exists() and any(folder.iterdir()):
  require((folder/'project.godot').is_file() and (folder/'migration.json').is_file(),'Укажите результат SancrGodot с migration.json или пустой каталог')
 return folder
def inventory(p,info,hashes,changed,previous):
 rules=load(RULES)
 mapping={r['file']:r for r in info['mapping']}
 rows=[];producers={};code={}
 for k in hashes:
  if k.startswith('src/') and k.endswith(('.js','.ts','.mjs')):
   code[k]=read(p/k)
   for name in re.findall(r'(?m)^(?:export\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)',code[k]):producers[name]=k
 for k,value in hashes.items():
  ext=Path(k).suffix.lower();kind=ext[1:];dest=mapping.get(k,{}).get('target','')
  use=[];deps=[];logic=[];test='SHA-256';method='Точное копирование';purpose=Path(k).stem
  status='обнаружено';limit=''
  if k.startswith('data/episode-files/'):
   purpose='Авторский файл · '+Path(k).name
   method='Проверка схемы и проекция episode_tree'
   dest={'map':'data/maps.json','location':'data/maps.json','transitions':'data/transitions.json','interactions':'data/interactions.json','checks':'data/checks.json','dialogues':'data/scenario.json' if '/E0/' in k else 'data/episodes.json'}.get(Path(k).stem,'data/episodes.json')
   if '/E0/E0.' in k:dest='data/intro.json'
   deps=['data/schemas/'];test='episode_tree.verify'
   status='требуется преобразование' if k in changed else 'обнаружено'
   if any(int(i)>10 for i in re.findall(r'/E(\d+)/',k)):limit='Авторский черновик. Публикация эпизода отключена.'
  elif k.startswith('data/schemas/'):
   purpose='Контракт CP47';method='Проверка до проекции';test='episode_tree.validate_contracts';dest='Валидатор'
  elif k.startswith('data/') and dest:
   purpose='Игровые данные · '+purpose
   if k=='data/quests.json':method='runtime_quests · фильтр авторских черновиков'
   if ext=='.json':
    src=read(p/k)
    use=sorted(set(re.findall(r'"(flagsIf|outcomeIf|setFlag|require|choice|options|when|conditions|effects|interaction|action|trigger|spawn|journalRule)"\s*:',src)))
  elif k.startswith('assets/'):
   purpose=('Анимация' if any(z in k for z in ('walk','anim','idle','attack')) else 'Ресурс')+' · '+kind
  elif k.startswith(('tests/','docs/','art/','tools/')) or k.endswith(('.md','.txt','.py','.ps1','.bat')) or k=='SHA256SUMS':
   purpose='Исходные материалы и сборка';method='Остаётся в проекте HTML';dest='—';test='Инвентаризация'
  elif ext in ('.js','.ts','.mjs','.tsx','.jsx','.html','.css','.cjs'):
   method='Нативный адаптер и ручная сверка';test='Визуальная приёмка'
   if k in code:
    src=code[k];words=set(re.findall(r'[A-Za-z_$][\w$]*',src))
    logic=sorted(n for n,v in producers.items() if v==k)
    deps=sorted({producers[n] for n in words&producers.keys() if producers[n]!=k})
    deps+=re.findall(r"""(?:from\s+|require\(|import\s+)['"]([^'"]+)""",src)
    use=sorted(set(re.findall(r'\b[DS]\.[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?',src)))
    deps.extend('data/'+v.split('.')[1]+'.json' for v in use if v.startswith('D.') and 'data/'+v.split('.')[1]+'.json' in hashes)
   if k in rules['modules']:purpose,dest,test=rules['modules'][k]
   elif k=='index.html':
    dest='project.godot';purpose='Собранный HTML';method='Источник сравнения';test='compare48';deps=['src/','styles/','data/','assets/']
   elif ext in ('.html','.css'):dest='ui/desk.gd';purpose='Вёрстка и оформление'
   if not dest or not (migrate.T/dest).exists():
    status='не поддерживается';limit='Назначить нативный компонент и тест в sync_rules.json'
   elif k!='index.html':
    status='требуется адаптация'
    limit=('Изменён исходный модуль. ' if k in previous and k in changed else '')+'Сверить '+(', '.join(logic[:8]) or purpose)+' с '+dest+' и выполнить '+test
  elif ext in ('.json','.toml','.cfg','.ini','.yml','.yaml'):
   purpose='Конфигурация';dest='project.godot';method='Сопоставление конфигурации';test='Паспорт и версия'
   if k!='sancr-project.json':status='требуется адаптация';limit='Проверить настройки вручную'
  else:status='не поддерживается';method='Без преобразования';limit='Нет правила для этого типа';test='—'
  if dest and dest in info['generated'] and ext not in ('.js','.html','.css','.ts') and not limit and dest==k:
   status='требуется преобразование'
  rows.append(dict(file=k,sha256=value,type=kind,purpose=purpose,logic=logic,dependencies=sorted(set(deps)),uses=use,target=dest,method=method,check=test,status=status,limit=limit,result='Нет протокола'))
 affected=set(changed)
 for dest,patterns in rules['derivatives'].items():
  if any(k==prefix or prefix.endswith('/') and k.startswith(prefix) for k in changed for prefix in patterns):affected.add(dest)
 while True:
  extra={r['file'] for r in rows if any(dep in affected for dep in r['dependencies'])}-affected
  if not extra:break
  affected.update(extra)
 for r in rows:r['affected']=r['file'] in affected
 return rows,sorted(affected-set(changed))
def compare(a,b):return {k:('добавлен' if k not in a else 'удалён' if k not in b else 'изменён') for k in sorted(a.keys()|b.keys()) if a.get(k)!=b.get(k)}
def logdir(t):return LOG/'SancrGodot'/sha(str(t).encode())[:16]
def preview(p,t,candidate):
 source=digest(p);existing=digest(t)
 old=load(t/'migration.json') if 'migration.json' in existing else {}
 prior=old.get('generated',{});previous=old.get('sync',{}).get('sources',{})
 require(not old or prior and old.get('project',{}).get('projectId')==load(p/'sancr-project.json')['projectId'],'Чужая миграция')
 diff=compare(previous,source)
 migrate.generate(p,candidate)
 info=load(candidate/'migration.json');new=info['generated']
 changes={};conflicts=[];manual=[];details={}
 for k in sorted((prior.keys()|new.keys()|existing.keys())-{'migration.json'}):
  a,b,c=prior.get(k),existing.get(k),new.get(k)
  if b==c:continue
  if a!=b:
   manual.append(k)
   if a!=c:conflicts.append(k)
  else:changes[k]='добавить' if b is None else 'удалить' if c is None else 'заменить'
  if k in conflicts or (b and c and Path(k).suffix in ('.gd','.json','.tscn','.godot','.cfg')):
   if len(details)<40 and (not b or under(t,k).stat().st_size<2000000) and (not c or under(candidate,k).stat().st_size<2000000):
    try:
     left=read(under(t,k)).splitlines() if b else []
     right=read(under(candidate,k)).splitlines() if c else []
     details[k]='\n'.join(difflib.unified_diff(left,right,'Локально','Генератор',n=2))[:10000]
    except UnicodeError:details[k]=[b,c]
 rows,dependent=inventory(p,info,source,diff,previous)
 require(source==digest(p) and existing==digest(t),'Проект изменился во время анализа')
 sync=dict(version=1,sources=source,rules=sha(RULES.read_bytes()))
 info['sync']=sync
 token=fingerprint([str(t),sync,existing,info['templateRevision'],new])
 report=logdir(t)/'test.json'
 tested=load(report) if report.exists() else {}
 if tested.get('snapshot')!=fingerprint(existing) or diff:tested={}
 for r in rows:
  k=r['target']
  if k in conflicts:r['status']='конфликт'
  elif k in manual:r['limit']+=' Локальная версия сохранена.';r['status']='требуется адаптация'
  elif r['status']=='требуется преобразование' and k in new and existing.get(k)==new[k] and r['file'] not in diff:
   r['status']='автоматически перенесено'
   if tested.get('ok') and r['file']==k and new[k]==source[k]:r.update(status='перенесено и проверено',result='Совпадение SHA-256 и успешный запуск набора')
  if r['check'] in tested.get('tests',{}):
   r['result']=tested['tests'][r['check']][:450]
   if r['result'].startswith('ERROR'):r['status']='ошибка'
 plan=dict(folder=str(t),source=str(p),sourceDiff=diff,dependent=dependent,changes=changes,manual=manual,conflicts=conflicts,details=details,token=token,rows=rows,tests=tested,warnings=info["warnings"],exchange=info.get("questContract")==1,previous=bool(prior),legacy=bool(prior and not previous),metadata=info!=old,report=str(logdir(t)))
 return plan,info
def archive(t,existing):
 base=logdir(t);base.mkdir(exist_ok=True,parents=True)
 z=base/(now()+'.zip')
 with zipfile.ZipFile(z,'x',zipfile.ZIP_DEFLATED,compresslevel=1) as w:
  for k in existing:w.write(under(t,k),k)
 with zipfile.ZipFile(z) as w:require({k:sha(w.read(k)) for k in w.namelist()}==existing,'Повреждена резервная копия')
 return z
def restore(t,q):
 path=logdir(t)/'undo.json';require(path.is_file(),'Нет сохранённой операции')
 undo=load(path);now_files=digest(t)
 require(q.get('confirm') and undo['after']==fingerprint(now_files),'После операции проект изменён. Сохраните ручные изменения отдельно.')
 z=under(path.parent,undo['name'])
 require(sha(z.read_bytes())==undo['sha'],'Архив повреждён')
 with zipfile.ZipFile(z) as w:
  target={k:w.read(k) for k in w.namelist()}
  require(fingerprint({k:sha(b) for k,b in target.items()})==undo['before'],'Не совпадает состав')
  archive(t,now_files)
  require(digest(t)==now_files,'Проект изменён')
  write_many(t,{k:target.get(k) for k in target.keys()|now_files.keys()})
 require(undo['before']==fingerprint(digest(t)),'Сверьте восстановление')
 path.unlink()
 return dict(message='Восстановление проверено',folder=str(t))
def verify(p,t,exe,full):
 require(exe and run(t,[exe,'--version']).startswith('4.8.'),'Укажите Godot 4.8')
 before=digest(t);src=digest(p)
 require(load(t/'migration.json').get('sync',{}).get('sources')==src,'Сначала синхронизируйте актуальную ревизию')
 tests={};record=dict(snapshot=fingerprint(before),tests=tests,ok=True)
 with tempfile.TemporaryDirectory() as d:
  clone=Path(d)/'native';shutil.copytree(t,clone,ignore=shutil.ignore_patterns(*SKIP))
  cfg=clone/'project.godot'
  cfg.write_text(read(cfg).replace('[application]','[application]\nconfig/use_custom_user_dir=true\nconfig/custom_user_dir_name="SancrTests/'+uuid.uuid4().hex+'"',1),encoding='utf-8')
  def gd(*args):return run(clone,[exe,'--headless','--path',clone,*args],240)
  def check(name,fn,marker):
   try:
    text=fn()
    require('ERROR:' not in text and marker in text,text[-1300:] or 'Нет маркера '+marker)
    tests[name]=text[-950:]
    return text
   except Exception as e:
    tests[name]='ERROR '+str(e)[-1400:];record['ok']=False;return ''
  def cross():
   def data(text):return json.loads(next(x[7:] for x in text.splitlines() if x.startswith('SYNC48 ')))
   a=data(run(p,['node','tests/launch.cjs',HOME/'tests/compare48.js']))
   result=gd('--script','res://tests/compare48.gd')
   require('ERROR:' not in result,result[-1000:])
   b=data(result)
   if len(a[-1])==1 and "tr.closed" not in read(p/"src/systems/world.js"):b[-1]=b[-1][:1]
   require(a==b,'HTML ' +str(a)+' Godot ' +str(b))
   return 'MATCH '+json.dumps(a,ensure_ascii=False)
  check('compare48',cross,'MATCH')
  if full:
   check('import',lambda:gd('--import'),'Godot Engine')
   for k,marker in dict(smoke='GODOT',campaign='CAMPAIGN',quests='QUEST',branches='BRANCH',protection='PROTECTION',equipment='EQUIPMENT',features='FEATURES',grid_input='GRID_INPUT').items():
    if k=='grid_input' and not load(t/'migration.json').get('questContract'):
     tests[k]='ERROR Нет контракта обмена HTML. Сопоставьте активные исходники.';record['ok']=False;continue
    check(k,lambda:gd('--script','res://tests/'+k+'.gd'),'ST_'+marker+'_OK')
   if migrate.verified_inputs(p):
    check('HTML direction',lambda:run(p,['node','tests/launch.cjs',HOME/'tests/direction48.js']),'PASS HTML remapped')
    check('Godot direction',lambda:gd('--script','res://tests/direction48.gd'),'PASS Godot direction')
   check('combat',lambda:run(p,['python',HOME/'tests/combat_parity.py',clone,'--live',p,exe],300),'states match actual HTML')
 require(before==digest(t) and src==digest(p),'Результаты устарели во время проверки')
 atomic(logdir(t)/'test.json',enc(record))
 return record
def action(p,q,exe):
 op=q['job'];t=output(p,q.get('folder'))
 with lock(t):
  if op=='syncUndo':return restore(t,q)
  if op in ['syncTest','syncFull','syncOpen','syncExport']:
   require((t/'migration.json').is_file() and exe and q.get('confirm'),'Подтвердите запуск доверенной версии')
   if op=='syncOpen':return subprocess.Popen([exe,'--editor','--path',str(t)]).pid
   if op=='syncExport':
    require(load(t/'migration.json').get('sync',{}).get('sources')==digest(p),'Операция требует актуальной синхронизации')
    with tempfile.TemporaryDirectory() as tmp:
     z=Path(tmp)/'export';shutil.copytree(t,z,ignore=shutil.ignore_patterns(*SKIP))
     require('ERROR:' not in run(z,[exe,'--headless','--path',z,'--import'],360),'Ошибка импорта')
     return migrate.windows_export(z,exe)
   return verify(p,t,exe,op=='syncFull')
  with tempfile.TemporaryDirectory() as temp:
   z=Path(temp)/'candidate'
   try:plan,info=preview(p,t,z)
   except Exception as err:
    atomic(logdir(t)/'error.json',enc(dict(source=str(p),status='ошибка',reason=str(err))))
    raise
   if op=='syncPlan':
    atomic(logdir(t)/'analysis.json',enc(plan));return plan
   require(op=='syncApply' and q.get('confirm') and plan['token']==q.get('token'),'Сначала новый анализ. Изменились файлы или нет подтверждения.')
   require(not plan['conflicts'],'Конфликт ручных правок. Сравните файлы до записи.')
   if not plan['metadata'] and not plan['changes']:return dict(folder=str(t),message='Нет изменений')
   require(inspect(p)[0]['operations']['Preview'],'Соберите актуальный HTML до применения')
   existing=digest(t);t.mkdir(parents=True,exist_ok=True)
   require(fingerprint([str(t),info['sync'],existing,info['templateRevision'],info['generated']])==plan['token'],'Конфликт назначения')
   backup=archive(t,existing)
   files={k:under(z,k).read_bytes() if k in info['generated'] else None for k in plan['changes']}
   files['migration.json']=enc(info)
   require(digest(t)==existing and digest(p)==info['sync']['sources'],'Повторите анализ')
   write_many(t,files)
   undo=dict(after=fingerprint(digest(t)),before=fingerprint(existing),name=backup.name,sha=sha(backup.read_bytes()))
   atomic(logdir(t)/'undo.json',enc(undo))
   return dict(folder=str(t),message='Записано файлов '+str(len(files))+'. Ручные изменения сохранены.',backup=str(backup))
