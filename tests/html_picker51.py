"""SancrKit file chooser through the production loopback host.
Optional arguments: a real .html and a folder with devsuite.project.json. No writes to either.
Requires Playwright and a browser. CHROMIUM may point to a local executable.
"""
import json,os,sys,subprocess,tempfile,time,zipfile,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def start(app,settings):
 return subprocess.Popen([sys.executable,'-B','Shared/host.py',app,'--headless'],stdout=subprocess.PIPE,text=True,cwd=ROOT,env=dict(os.environ,SANCR_TEST_SETTINGS=str(settings)))
def check():
 with tempfile.TemporaryDirectory() as t,sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
  folder=Path(t)/'Мои игры ё'
  folder.mkdir()
  source=folder/'Герой 1 (тест).HTML'
  source.write_bytes(Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else '<title>Мой проект</title><script>const text="Утро";</script>'.encode())
  archive=folder/'Зал 2.zip'
  multiplayer={'index.html':b'<title>ZIP</title><script src="main.js"></script>','main.js':b'const hp=22;','img/sample.bin':bytes(range(256))}
  with zipfile.ZipFile(archive,'w')as z:
   for k,v in multiplayer.items():z.writestr('folder/'+k,v)
  p=br.new_page(viewport={'width':1366,'height':768})
  p.set_default_timeout(15000)
  errors=[];webpicks=[];events=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
  def record(req):
   if req.method=='POST' and 'x-sancr-file' not in req.headers and req.post_data_json.get('op')=='webPick':webpicks.append(req.url)
  p.on('request',record);p.on('filechooser',lambda ev:events.append(ev))
  L=p.locator
  def click(label):p.get_by_role('button',name=label,exact=True).first.click()
  def choose(path):
   count=len(events)
   with p.expect_file_chooser(timeout=3000) as ev:
    begin=time.monotonic()
    L('button[onclick^="pickFile"]').click()
   chooser=ev.value
   print('event ms',round(1000*(time.monotonic()-begin)),flush=True)
   assert len(events)==count+1 and not chooser.is_multiple()
   assert chooser.element.get_attribute('accept')=='.html,.htm,.zip'
   chooser.set_files([str(path)] if path else [])
   if path:assert L('#input').input_value()==path.name
   assert not webpicks
  def validate(name):
   L('#parent').fill(str(folder));L('#folder').fill(name)
   click('Анализировать');L('#commit button').wait_for()
   assert not (folder/name).exists()
  def commit(name):
   click('Создать и открыть');L('#work').wait_for()
   assert (folder/name/'devsuite.project.json').exists()
  proc=start('SancrKit',Path(t)/'settings')
  try:
   u=proc.stdout.readline().strip()
   p.goto(u);click('Импортировать HTML или ZIP')
   choose(source);choose(None);assert L('#input').input_value()==source.name
   choose(source);validate('Проект А')
   choose(archive);assert L('#commit').count()==0
   choose(source);validate('Проект А');commit('Проект А')
   assert (folder/'Проект А'/'source'/source.name).read_bytes()==source.read_bytes()
   print('HTML, cancel, repeat and change OK',flush=True)
   click('Обновить из исходника…');choose(source)
   L('#parent').fill(str(folder));L('#folder').fill('Версия 2')
   click('Сравнить версии');click('Создать обновлённую копию')
   L('#modal').wait_for(state='hidden')
   assert (folder/'Версия 2'/'source'/source.name).read_bytes()==source.read_bytes()
   click('Файл ▾');click('Импорт HTML');choose(archive);validate('Проект Б');commit('Проект Б')
   assert all((folder/'Проект Б'/'source'/k).read_bytes()==v for k,v in multiplayer.items())
   print('Update and ZIP OK',flush=True)
   click('Файл ▾');click('Импорт HTML');choose(source)
   L('#input').fill(str(archive));validate('Путь');commit('Путь')
   assert (folder/'Путь'/'source'/'main.js').read_bytes()==multiplayer['main.js']
   print('Manual path overrides selected file OK')
   click('Файл ▾');click('Открыть проект')
   root=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else folder/'Проект А'
   h=sha(root/'changes.json')
   L('#folderPath').fill(str(root));L('#folderPath').press('Enter')
   L('#work').wait_for()
   assert L('#name').inner_text()==json.loads((root/'devsuite.project.json').read_text('utf8'))['name']
   assert h==sha(root/'changes.json')
   print('Open via Enter OK',flush=True)
   # Simulate just the OS response to a folder dialog, never the project reader.
   replies=['',str(root)]
   def dialog(route):
    req=route.request
    if req.method=='POST' and 'x-sancr-file' not in req.headers and req.post_data_json.get('op')=='webPick':
     assert req.post_data_json['folder'] is True
     return route.fulfill(json={'value':replies.pop(0)})
    route.continue_()
   p.route('**/api',dialog)
   click('Файл ▾');click('Открыть проект')
   L('#ways button').first.click()
   p.get_by_text('Выбор папки отменён.',exact=True).wait_for()
   assert L('#folderPath').input_value()==''
   click('Открыть');L('#work').wait_for()
   click('Файл ▾');click('Открыть проект')
   L('#folderPath').fill(str(root));L('#ways button').first.click()
   L('#work').wait_for()
   assert not replies and len(webpicks)==2 and h==sha(root/'changes.json')
   print('Folder cancel, selection (simulated OS) and repeat open OK',flush=True)
   assert not errors,errors
  except Exception:
   print('status',L('#status').inner_text() if L('#status').count() else p.url,errors)
   raise
  finally:proc.terminate();proc.wait()
  br.close()
if __name__=='__main__':check()
