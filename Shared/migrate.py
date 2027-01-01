from core import *
T=HOME/'Tools/SancrGodot/templates'
OUT=HOME/'Builds/Godot'
def template_revision():
 files=sorted((f for f in T.rglob('*') if f.is_file() and not {'.godot','__pycache__'}.intersection(f.parts)),key=lambda f:f.as_posix())+[HOME/'legacy/map_editor/load_map.gd',Path(__file__).resolve()]
 return sha(enc([(f.relative_to(HOME).as_posix(),sha(f.read_bytes())) for f in files]))
def target(rev):
 return OUT/('Sancr-Tor-'+rev[:10]+'-'+template_revision()[:8])
def audit(p):
 r,d,a=inspect(p)
 require(r['operations']['Godot'],'Генерация заблокирована. Проверьте структуру данных и паспорт.')
 links=[]
 for f in sources(p):
  k=f.relative_to(p).as_posix()
  if k.startswith(('data/episode-files/','data/schemas/')):continue
  if f.suffix in ('.js','.css','.html'):
   s=read(f)
   name=Path(k).stem
   dest='scripts/model.gd' if '/systems/' in k or name in ['state','iso'] else 'scripts/world.gd'
   if name in ['opponents','combat','magic','priest','progression']:dest='scripts/combat.gd'
   if name in ('stock51','transfer51'):dest='scripts/stock51.gd'
   if name=='store':dest='scripts/storage.gd'
   if name in ('view','input','windows','conversation','party','episodes','study','tooltip','profile'):dest='scripts/game.gd'
   if name=='windows':dest='ui/desk.gd'
   if name in ('enchant','magic'):dest='scripts/progression.gd'
   if name in ('bag','abilities'):dest='ui/player_pack.gd'
   if name=='wardrobe':dest='scripts/wardrobe.gd'
   if name in ('disciplines','loadout'):dest='scripts/paths.gd'
   if name in ('grid','draughts','research'):dest='scripts/'+{'grid':'grid','draughts':'stones','research':'study'}[name]+'.gd'
   links.append(dict(file=k,target=dest,status='ручная сверка',dependencies={term:s.count(term) for term in ['document','S.','D.','localStorage','animate(','@keyframes','Audio','innerHTML'] if term in s}))
  elif k.startswith(('data/','assets/')):links.append(dict(file=k,target=k,status='копирование',sha256=sha(f.read_bytes())))
 result=dict(templateRevision=template_revision(),revision=r['revision'],project=r['manifest'],target='4.8',maps={k:dict(objects=len(v['objects']),walls=len(v['walls']),spawn=v['spawn']) for k,v in d['maps'].items()},sourceFiles={f:sum(1 for x in (p/f).rglob('*') if x.is_file()) for f in ['src','assets','styles','data','tests','docs']},html=sha((p/'index.html').read_bytes()),mapping=links,remaining=['Проверить больше игровых маршрутов с разными начальными условиями и сочетаниями боевых эффектов','Доработать подробности профиля, анимации, эффекты и редкие состояния интерфейса','Проверить смену снаряжения между боями и длинные продолжения в HTML после вытеснения журнала','Проверить новую сборку игры в Windows'],warnings=['Native сохраняется без изменения. Визуальный слой стен, пола, кровати и костюмов воспроизведён частично. Переходы с неперенесёнными условиями могут отличаться.','Тайл Legacy загружается отдельным скриптом.'])
 if 'stock51' in d:
  result['warnings'].append('Предметы v1 · частичный перенос. Подбор и остатки в обычной локации, текст и простой рецепт. Выдача внутри боя и обмен изменёнными остатками в эпизодах не подтверждены.')
  result['itemsContract']=1
 return result
def glossary(p,d):
 # Stage 3.4 literal only. Never execute code from a selected project.
 import ast
 source=read(p/'src/ui/view.js')
 try:
  body=next(x for x in source.splitlines() if x.startswith('const glossary=')).split('=',1)[1]
  values=ast.literal_eval(body)
  if not isinstance(values,dict) or not all(isinstance(k,str) and isinstance(v,str) for k,v in values.items()):raise ValueError('glossary')
  for cid,c in d['characters'].items():values['Тан' if cid=='tan' else c['name'].split(' ')[0]]=c['role']
  keys='|'.join(re.escape(k) for k in values if k)
  return dict(terms={k.lower():v for k,v in values.items()},pattern='(*UCP)(?i)(?<![а-яё])('+keys+')[а-яё]*(?![а-яё])')
 except (ValueError,SyntaxError,KeyError,StopIteration,AssertionError,TypeError) as err:
  raise ValueError('SancrGodot · src/ui/view.js и data/characters.json · ожидается словарь Stage 3.4. Генерация остановлена, проверьте формат glossary и адаптер.') from err
def convert(p,t):
 r,d,assets=inspect(p)
 out={}
 for k,m in d['maps'].items():
  rows=[]
  for group in ['walls','objects']:
   for i,o in enumerate(m[group]):
    v=dict(o);v['kind']='wall' if group=='walls' else 'object'
    if group=='walls':
     if 'x' not in v:v['x'],v['y']=(-.5,v['n']) if v['side']=='l' else (v['n'],-.5)
    a=o.get('asset','');key=visual(a,assets)
    if a.startswith('@'):key=map_assets.actor_path(d['characters'][a[1:]])
    v['path']='res://assets/'+d['studio']['images'].get(key,key) if key else ''
    rows.append(v)
  out[k]=rows
 atomic(t/'data/visual-map.json',enc(out))
 atomic(t/'compat/glossary.json',enc(glossary(p,d)))
def verified_inputs(p):
 for name,digest in load(HERE/'contract48.json').items():
  f=under(p/'src',name)
  if not f.is_file():return False
  b=f.read_bytes()
  # Ignore trailing, inert author annotations only. Keep scripts, includes and markup exact.
  if name=='layout.html':b=re.sub(rb'(?:\n<!-- [A-Za-z0-9_ ]{1,72} -->\n)+\Z',b'',b)
  if sha(b)!=digest:return False
 return True
def generate(p,destination=None):
 info=audit(p)
 import episode_tree as tree
 game=inspect(p)[1]
 if tree.enabled(p):
  game['quests']=tree.runtime_quests(game)
  for link in info['mapping']:
   if link['file']=='data/quests.json':link['sha256']=sha(enc(game['quests']))
 if (verified_inputs(p) or sha(b''.join(hashlib.sha256(f.read_bytes()).digest() for f in sorted((p/'src').rglob('*')) if f.is_file())) in ('e09ec6981152e4981872838491d10ce3b1d4c04befdbf972dca0f279ce3791f9','8e8afebf8a81811037b773f2b1545248809bdfe0ce90f6b90755e23f6eae4138','06929894ac4d708c3b7f3d97031bc3207cf2a81413d54aea5ba4e9061b257ba7')) and info['project']['projectVersion']=='3.4':
  import questwork
  issues,_=questwork.validate(game)
  require(not any(v['level']=='error' for v in issues),'Ошибки графа '+str(issues))
  info['questContract']=1
 else:
  info['warnings'].append('Нет проверенного контракта активных модулей. Обмен сохранениями отключён, требуется адаптация.')
 OUT.mkdir(parents=True,exist_ok=True)
 t=destination or target(info['revision'])
 if t.exists():
  check=load(t/'migration.json')
  require(check['revision']==info['revision'] and all((t/k).is_file() and sha((t/k).read_bytes())==v for k,v in check['generated'].items()),'Результат менялся вручную. Скопируйте его и освободите каталог генерации.')
  return t
 with tempfile.TemporaryDirectory(dir=t.parent) as tmp:
  z=Path(tmp)/'new';shutil.copytree(T,z)
  for folder in ['assets','data']:shutil.copytree(p/folder,z/folder,ignore=shutil.ignore_patterns('episode-files','schemas') if folder=='data' else None)
  shutil.copyfile(HOME/'legacy/map_editor/load_map.gd',z/'scripts/legacy_tile.gd')
  if tree.enabled(p):atomic(z/'data/quests.json',enc(game['quests']))
  convert(p,z)
  info['generated']={f.relative_to(z).as_posix():sha(f.read_bytes()) for f in z.rglob('*') if f.is_file()}
  for f in info['mapping']:
   if f.get('sha256'):require(info['generated'][f['target']]==f['sha256'],f['target'])
  require(revision(p)==info['revision'],'Проект изменился в ходе импорта')
  atomic(z/'migration.json',enc(info))
  z.rename(t)
 return t
def action(p,q,exe):
 op=q['job']
 if op.startswith('sync'):
  import resync
  return resync.action(p,q,exe)
 if op=='audit':return audit(p)
 require(q.get('revision')==revision(p),'Проект изменился')
 if op=='generate':return str(generate(p))
 t=target(revision(p))
 require((t/'project.godot').exists(),'Сначала выполните генерацию этой ревизии.')
 require(exe,'Укажите установленный Godot 4.8.')
 if op in ('story','windows'):
  require(run(t,[exe,'--version']).startswith('4.8.'),'Нужен Godot 4.8')
  require(generate(p)==t,'Ревизия изменилась')
  result=run(t,[exe,'--headless','--path',t,'--import'],360)
  require('ERROR:' not in result,'Ошибка импорта. Проверьте лог Godot.')
  if op=='windows':return windows_export(t,exe)
  out=[]
  for mode in ['normal','study']:
   value=run(t,[exe,'--headless','--path',t,'--script','res://tests/story_e2e.gd','--','--'+mode],160)
   atomic(LOG/(now()+'-story-'+mode+'.log'),value.encode())
   require('ST_STORY_OK' in value and 'ERROR:' not in value,'Сценарий не завершён. Откройте журнал story-'+mode)
   out.extend(l for l in value.splitlines() if l.startswith(('ST_STORY_OK','WON ','RESUME ')))
  return '\n'.join(out)
 if op=='combat':
  require(inspect(p)[0]['operations']['Preview'],'Сначала соберите актуальный HTML')
  result=run(t,[exe,'--headless','--path',t,'--import'])
  require('ERROR:' not in result,'Ошибка импорта данных')
  output=run(p,['python',HOME/'tests/combat_parity.py',t,'--live',p,exe])
  require('states match actual HTML' in output,'Сравнение не завершилось')
  atomic(LOG/(now()+'-combat-parity.log'),output.encode())
  return output
 if op=='open':return subprocess.Popen([exe,'--editor','--path',str(t)]).pid
 require(op=='test','Команда')
 version=run(t,[exe,'--version'])
 result=version+'\n'
 for keys in [['--import']]+[['--script','res://tests/'+n+'.gd'] for n in ['smoke','campaign','quests','branches','protection','equipment','features','grid_input']]:
  result+=run(t,[exe,'--headless','--path',t,*keys],150)
 atomic(LOG/(now()+'-godot-run.log'),result.encode())
 require(all(code in result for code in ['ST_GODOT_OK','ST_CAMPAIGN_OK','ST_QUEST_OK','ST_BRANCH_OK','ST_PROTECTION_OK','ST_EQUIPMENT_OK','ST_CLIP_OK','ST_FEATURES_OK','ST_GRID_INPUT_OK']) and 'ERROR:' not in result,'Откройте Shared/logs/godot-run.log')
 return version+'\n'+result.split('ST_GODOT_OK')[-1]

def windows_export(t,exe):
 import struct
 dest=HOME/'Builds'/'Windows'
 dest.mkdir(parents=True,exist_ok=True)
 name='SancrTor-'+now()
 log=LOG/(name+'-windows.log')
 with tempfile.TemporaryDirectory(dir=dest) as td:
  folder=Path(td)/'release'
  folder.mkdir()
  pe=folder/'SancrTor.exe';pack=folder/'SancrTor.pck'
  info=run(t,[exe,'--headless','--path',t,'--export-release','Windows Desktop',pe],600)
  atomic(log,info.encode())
  require('ERROR:' not in info and pe.is_file() and pack.is_file(),'Проверьте шаблоны экспорта и '+str(log))
  data=pe.read_bytes()
  h=struct.unpack_from('<I',data,60)[0]
  require(data[:2]==b'MZ' and data[h:h+6]==b'PE\0\0\x64\x86' and struct.unpack_from('<H',data,h+24)[0]==0x20b,'Отсутствует PE32+ x64')
  check=run(folder,[exe,'--headless','--main-pack',pack,'--script',t/'tests/package.gd'],100)
  atomic(log,(info+'\n'+check).encode())
  require('ERROR:' not in check and 'ST_PACKAGE_OK' in check,'Пакет не прошёл проверку. См. '+str(log))
  for f in ['Godot-LICENSE.txt','accept_game.ps1']:
   shutil.copyfile(T.parent/f,folder/f)
  atomic(folder/'SHA256SUMS.txt',''.join(sha(f.read_bytes())+'  '+f.name+'\n' for f in [pe,pack]).encode())
  atomic(folder/'build.json',enc(dict(project=t.name,engine=run(t,[exe,'--version']).strip(),tested=sys.platform,windowsAcceptance=False)))
  folder.rename(dest/name)
 return str(dest/name)+'\n'+check+'\nСформировано для Windows x64. Запуск EXE требуется проверить на Windows.'
