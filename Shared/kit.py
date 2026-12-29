from core import *
def verify(p):
 import migrate
 r,d,a=inspect(p)
 details={'project':str(p),'source':r['revision'],'status':r['status'],'issues':r['issues'],'blocked':r['blocked'],'tools':{},'files':{},'godot':{}}
 for app in VER['tools']:
  path=(HOME/'Manager.exe' if app=='Manager' else HOME/'Tools'/app/(app+'.exe'))
  js=HOME/('Manager' if app=='Manager' else 'Tools/'+app)/'app/app.js'
  details['tools'][app]={'exe':sha(path.read_bytes()) if path.is_file() else None,'ui':sha(js.read_bytes()) if js.is_file() else None}
 for k in ['index.html','sancr-project.json','data/maps.json','data/studio.json','data/scenario.json']:
  f=under(p,k);details['files'][k]=sha(f.read_bytes()) if f.is_file() else None
 for k in ['Shared/studio_io.py','Tools/SancrAssetStudio/app/workspace.js','Tools/SancrAssetStudio/app/workspace.css']:
  f=HOME/k
  details['tools']['SancrAssetStudio'][k]=sha(f.read_bytes()) if f.is_file() else None
 for app in ('HTMLRed','MapEditor','SancrText','SancrAssetStudio'):
  for k in ['Shared/ui/viewport.js','Shared/domains.py']+([] if app=='SancrAssetStudio' else ['Tools/'+app+'/app/editor.css'])+(['Tools/'+app+'/app/preview.js'] if app in ('SancrText','HTMLRed') else []):
   f=HOME/k
   details['tools'][app][k]=sha(f.read_bytes()) if f.is_file() else None
 details['separateEditors']=details['tools']['HTMLRed']['ui']!=details['tools']['MapEditor']['ui']
 details['markers']=[dict(map=key,id=v.get('id'),title=v.get('title'),status=v.get('status'),codeRef=v.get('codeRef')) for key,m in d.get('maps',{}).items() if isinstance(m,dict) and mapguard.owned(m.get('editorMeta')) for v in m['editorMeta'].get('planningMarkers',[]) if isinstance(v,dict)] if 'maps' in r['writable'] else []
 details['missing']=[app for app,pieces in details['tools'].items() if not all(pieces.values())]
 if not details['separateEditors']:details['missing'].extend(['HTMLRed','MapEditor'])
 details['windows']=[]
 for z in sorted((HOME/'Builds/Windows').glob('SancrTor-*')):
  if not z.is_dir():continue
  row={'folder':z.name,'verified':False,'nativeRun':False}
  try:
   expected={line.split('  ',1)[1]:line.split('  ',1)[0] for line in read(z/'SHA256SUMS.txt').splitlines()}
   row['verified']=set(expected)=={'SancrTor.exe','SancrTor.pck'} and all(sha((z/k).read_bytes())==v for k,v in expected.items())
   row['sourceMatch']=load(z/'build.json')['project']==migrate.target(r['revision']).name
  except (OSError,ValueError,IndexError,KeyError):row['issue']='Проверка экспорта не завершена'
  details['windows'].append(row)
 gd=migrate.target(r['revision'])
 details['godot']['expected']=gd.name
 if (gd/'migration.json').is_file():
  plan=load(gd/'migration.json')
  files=plan.get('generated',{})
  changed=[k for k,v in files.items() if not under(gd,k).is_file() or sha(under(gd,k).read_bytes())!=v]
  details['godot'].update(count=len(files),changed=changed,verified=bool(files) and not changed and plan.get('revision')==r['revision'] and plan.get('templateRevision')==migrate.template_revision())
 else:details['godot']['verified']=False
 details['preview']=r['operations']['Preview']
 details['scope']='Проверка комплектности и контрольных сумм. Запуск Windows проверяется отдельно.'
 path=LOG/(now()+'-suite.json')
 atomic(path,enc(details))
 return str(path)+'\n'+enc(details).decode()

def legacy(p,q,cmd):
 a=Path(q['path']).resolve();b=Path(q['second']).resolve() if q.get('second') else None
 kind=detect(a)
 require(cmd in ('split','roundtrip','check','pack','refs','api','find','info','diff','pull-data','vscode','dev'),'Неизвестная команда')
 require(kind==('legacy-html' if cmd in ['split','roundtrip','diff'] else 'legacy-folder'),'Для этой команды нужен отдельный legacy-формат. Обнаружено '+kind)
 if cmd in ('diff','pull-data'):require(b and detect(b)=='legacy-html','Выберите второй legacy HTML')
 dest=HOME/'Builds/Legacy'/now();dest.mkdir(parents=True)
 # Keep untrusted inputs and generated files separate, even for pull-data and pack.
 shutil.copyfile(HOME/'legacy/5.py',dest/'sancrkit.py')
 if kind=='legacy-html':
  shutil.copyfile(a,dest/'input.html');name='input.html'
 else:
  require(not dest.is_relative_to(a),'Укажите корень legacy-проекта')
  shutil.copytree(a,dest/'project');name='project'
 args=[cmd,name]
 if cmd in ['pull-data','diff']:
  shutil.copyfile(b,dest/'next.html');args+=['next.html']
  if cmd=='pull-data':args+=['--all-data','--yes']
 if cmd=='split':args+=['project']
 if cmd=='find':args+=[q.get('query','')]
 if cmd=='vscode':args=['vscode','--project','project']
 if cmd=='dev':
  args+=['--port','0']
  subprocess.Popen([str(HERE/'runtime/python.exe') if WIN else sys.executable,'-u','-X','utf8','sancrkit.py',*args],cwd=dest,creationflags=subprocess.CREATE_NEW_CONSOLE if WIN else 0,stdout=(dest/'dev.log').open('w'),stderr=subprocess.STDOUT)
  return str(dest/'dev.log')
 return str(dest)+'\n'+run(dest,['python','sancrkit.py',*args])
def action(p,q):
 c=q['command'];query=q.get('query','')
 if c=='verify':return verify(p)
 from kit_worker import source
 if c=='formats':
  from kit_worker import supported_formats
  return supported_formats(q.get('path',''))
 if c=='detect':return source(q['path'])
 if c.startswith('legacy:'):return legacy(p,q,c[7:])
 r,d,a=inspect(p)
 require(r['operations']['Сборка'],'Нужен поддерживаемый проект')
 jobs={'tests':['node tests/all.cjs','python tests/validate.py','python tests/art.py'],'catalog':['python tools/catalog.py','python tools/export_ui.py'],'roundtrip':['python tools/build.py','python tools/build.py']}
 require(c in jobs,'Команда недоступна')
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)/'project';shutil.copytree(p,t)
  out=[];ok=True;before=sha((p/'index.html').read_bytes())
  for job in jobs[c]:
   try:
    s=run(t,job.split());out.append(job+' · OK\n'+s)
    if c=='roundtrip':
     digest=sha((t/'index.html').read_bytes());out.append(digest);ok&=before==digest
   except Exception as e:ok=False;out.append(job+' · ОШИБКА\n'+str(e))
  if c=='catalog' and ok:
   dest=HOME/'Builds'/('Catalog-'+now());shutil.copytree(t/'export',dest)
   for f in t.rglob('*.csv'):shutil.copyfile(f,dest/f.name)
   out.append(str(dest))
  result=('ПРОЙДЕНО' if ok else 'ЕСТЬ РАСХОЖДЕНИЯ')+'\n'+'\n'.join(out)
  atomic(LOG/(now()+'-'+c+'.log'),result.encode());return result
