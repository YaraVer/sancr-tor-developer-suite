"""Cross-process browser acceptance on copies. Pass a prepared grid3d folder as argv[1].
Run with Python, Playwright and optional CHROMIUM=/path/to/chromium. No EXE required."""
import hashlib,json,os,shutil,subprocess,sys,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def digest(root):
 return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
def run(temp,browser):
 settings=temp/'manager'
 web=temp/'Проекты с ё'/'Побег из темницы'
 shutil.copytree(Path(sys.argv[1]),web)
 game=json.loads((web/'devsuite.project.json').read_text('utf8'))
 name=game['name'];original=digest(web);stage=digest(ROOT/'Sancr-Tor_Stage_3_4')
 processes=[];pages={};errors=[]
 def start(app,key=None):
  kid=subprocess.Popen([sys.executable,'-B','Shared/host.py',app,'--headless'],cwd=ROOT,stdout=subprocess.PIPE,text=True,env=dict(os.environ,SANCR_TEST_SETTINGS=str(settings)))
  processes.append(kid)
  p=browser.new_page(viewport={'width':1366,'height':768})
  p.set_default_timeout(32000)
  pages[key or app]=p
  p.on('pageerror',lambda e:errors.append((app,str(e)[:120])))
  p.on('console',lambda e:errors.append((app,e.text[:140]))if e.type=='error' else None)
  url=kid.stdout.readline().strip()
  assert url.startswith('http://127.0.0.1:')
  p.goto(url)
  return p
 def click(p,label):p.get_by_role('button',name=label,exact=True).first.click()
 def loaded(p,n=name):
  p.wait_for_function("n=>document.querySelector('#name')?.textContent===n && !!document.querySelector('#list button')",arg=n)
 def openProject(p,root):
  p.locator('#folderPath').fill(str(root));p.locator('#openReady').click()
 def changeProject(p,root):
  p.locator('#file').click();click(p,'Открыть проект');openProject(p,root)
 try:
  kit=start('SancrKit');manager=start('Manager');mp=start('MapEditor')
  draft=start('MapEditor','draft')
  draft.locator('#mapList').wait_for()
  click(draft,'Размеры')
  draft.locator('#roomTitle').fill('Черновик комнаты')
  click(draft,'Применить')
  assert 'Черновик' in draft.locator('#mapList').inner_text()
  assert 'Шарля' in mp.locator('#mapList').inner_text()
  click(mp,'Файл ▾')
  manager.locator('#path').wait_for()
  click(kit,'Открыть HTML-проект')
  openProject(kit,web)
  for page in [kit,mp,manager]:loaded(page)
  assert mp.locator('#tool').input_value()=='MapEditor'
  assert manager.locator('#right button').first.inner_text()=='Открыть MapEditor'
  assert not (settings/'config.json').exists()
  marker=settings/'active-html.json'
  assert json.loads(marker.read_text())['root']==str(web)
  draft.locator('#suiteSwitch').wait_for()
  assert 'Черновик' in draft.locator('#mapList').inner_text()
  click(draft,'Отменить');loaded(draft)
  print('PASS native -> HTML, File open, Manager, clean and dirty maps, undo',flush=True)
  draft.close();del pages['draft']
  for app,group in [('SancrText','texts'),('QuestMaker_ST','quests'),('HTMLRed','geometry'),('SancrAssetStudio','colors'),('SancrGodot','files'),('SancrKit','actors')]:
   p=start(app,'new'+app);loaded(p)
   assert p.locator('#name').get_attribute('title')==str(web)
   assert p.locator('#tool').input_value()==app
   assert group in p.locator('#group option').evaluate_all('(x)=>x.map(o=>o.value)')
   p.locator('#group').select_option(group)
   p.locator('#list button').first.click()
   p.locator('#modal').wait_for()
   if app!='SancrGodot':assert p.get_by_role('button',name='Применить',exact=True).count()>0
   else:assert p.get_by_role('button',name='Применить',exact=True).count()==0
   p.locator('#close').click()
   print('PASS',app,group,p.locator('#count').inner_text(),flush=True)
   if app!='SancrText':p.close();del pages['new'+app]
  assert digest(web)==original
  text=pages['newSancrText']
  text.locator('#list button').first.click()
  t=text.locator('#f0');t.fill(t.input_value()+' Тест')
  click(text,'Применить')
  assert text.locator('#changed').inner_text()
  # A second folder with the same project ID still has a separate patch and backups.
  second=temp/'Другая копия'
  shutil.copytree(web,second)
  changeProject(kit,second)
  for page in [kit,mp,manager]:
   page.wait_for_function("path=>document.querySelector('#name')?.title===path",arg=str(second))
  text.locator('#suiteSwitch').wait_for()
  assert text.locator('#name').get_attribute('title')==str(web)
  text.locator('#save').click();click(text,'Подтвердить запись')
  text.wait_for_function("path=>document.querySelector('#name')?.title===path",arg=str(second))
  assert digest(second)==original and (web/'changes.json').read_bytes()!=(second/'changes.json').read_bytes()
  assert list((web/'backups').glob('*.zip')) and digest(web/'source')==digest(second/'source')
  print('PASS same ID / separate paths, save prior draft, backup and switch',flush=True)
  click(manager,'Вернуться к Native')
  manager.locator('#path').wait_for()
  mp.locator('#mapList').wait_for()
  assert 'Шарля' in mp.locator('#mapList').inner_text()
  assert not marker.exists()
  manager.locator('#path').fill(str(second));manager.locator('#attach').click()
  loaded(manager);loaded(mp)
  assert mp.locator('#name').get_attribute('title')==str(second)
  print('PASS return to Native and Manager direct connect',flush=True)
  click(manager,'Вернуться к Native')
  manager.locator('#path').wait_for()
  raw=temp/'Только HTML';raw.mkdir()
  (raw/'index.html').write_text('<title>Исходник</title>Окно')
  manager.locator('#path').fill(str(raw));manager.locator('#attach').click()
  assert manager.locator('#input').input_value()==str(raw)
  assert not marker.exists() and not (raw/'devsuite.project.json').exists()
  manager.locator('#parent').fill(str(temp));manager.locator('#folder').fill('Вторая игра')
  click(manager,'Анализировать');manager.locator('#commit button').wait_for()
  assert not marker.exists()
  click(manager,'Создать и открыть')
  loaded(manager,'Исходник');loaded(mp,'Исходник')
  assert mp.locator('#tool').input_value()=='MapEditor'
  print('PASS raw folder, analysis without switch, confirmed import and switch',flush=True)
  assert stage==digest(ROOT/'Sancr-Tor_Stage_3_4')
  assert not errors,errors
  print('PASS Native hashes, no JS/console errors',flush=True)
 except Exception:
  print(errors)
  for k,p in pages.items():
   try:print(k,p.title(),p.locator('body').inner_text(timeout=1200)[:200],p.locator('body').inner_text(timeout=1200)[-165:])
   except Exception:pass
  raise
 finally:
  for kid in processes:kid.terminate()
  for kid in processes:kid.wait()
if __name__=='__main__':
 with tempfile.TemporaryDirectory() as t,sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking'])
  try:run(Path(t),br)
  finally:br.close()
