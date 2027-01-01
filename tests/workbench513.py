"""Real grid3d run. Use a trusted prepared game folder on argv[1]. Original kept read-only."""
import sys,os,subprocess,tempfile,shutil,json,hashlib,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def run(t,b):
 p=b.new_page(viewport=dict(width=1366,height=768))
 p.set_default_timeout(37000)
 p.on('dialog',lambda msg:msg.accept())
 errors=[]
 def err(e):errors.append(str(e));print('ERROR',str(e)[:200],flush=True)
 p.on('pageerror',err)
 p.on('console',lambda msg:err(msg.text) if msg.type=='error' else None)
 root=t/'Игра и копия';shutil.copytree(Path(sys.argv[1]),root)
 m=json.loads((root/'devsuite.project.json').read_text('utf8'));original=root/'source'/m['entry']
 src=sha(original)
 def click(name):p.get_by_role('button',name=name,exact=True).first.click()
 def tool(a):p.locator('#tool').select_option(a)
 def edit(key,value):
  row=p.locator('#modal label').filter(has_text=key).first
  row.locator('input,textarea').first.fill(str(value))
 def open_art():
  tool('SancrAssetStudio');click('Открыть персонажей')
  f=p.frame_locator('#artdesk')
  f.locator('#pixels').wait_for()
  p.wait_for_function("document.querySelector('#artdesk').contentWindow.document.getElementById('pixels')?.width>1")
  return f
 def choose():
  p.locator('#folderPath').fill(str(root));p.locator('#openReady').click();p.locator('#list button').first.wait_for()
 proc=subprocess.Popen([sys.executable,'-B','Shared/host.py','SancrKit','--headless'],stdout=subprocess.PIPE,text=True,cwd=ROOT,env=dict(os.environ,SANCR_TEST_SETTINGS=str(t/'user')))
 try:
  url=proc.stdout.readline().strip()
  p.goto(url);click('Открыть HTML-проект');choose()
  p.locator('#searchAll').fill('chestLoot');click('Найти в проекте')
  p.locator('#matches pre').first.wait_for()
  tool('MapEditor');c=p.locator('#atlas');c.wait_for()
  p.locator('#planTools select').select_option('r0')
  p.locator('#planTools select').select_option('0')
  click('Кисть · пол')
  box=c.bounding_box()
  u=min((box['width']-24)/90,(box['height']-20)/30)
  c.click(position={'x':12+u*12.5,'y':box['height']/2+u*(10.5-15)})
  assert p.evaluate("draft.patch['@cells']['0/12/10']==='.'")
  click('Отменить');assert p.evaluate("!draft.patch['@cells']")
  click('Вернуть');click('Выбрать')
  p.locator('#group').select_option('actors');p.locator('#list button').first.click()
  edit('Здоровье',23);click('Применить')
  p.locator('#group').select_option('enemies')
  assert p.locator('#list button').count()==36
  p.locator('#group').select_option('drops');p.locator('#planTools select').wait_for()
  p.locator('#group').select_option('map');p.locator('#list button').first.click()
  edit('X',40.5);click('Применить')
  print('PASS search, plan, floor, undo/redo, actors, objects',flush=True)
  tool('QuestMaker_ST')
  assert p.locator('#chain>div').count()>=17
  p.locator('#chain button').first.click()
  edit('Опыт',13);click('Применить')
  p.locator('#chain>div').nth(1).locator('button').first.click()
  p.locator('#modal select').first.select_option('free');click('Применить')
  tool('SancrText')
  p.locator('#reading button').first.click()
  field=p.locator('#f0');text=field.input_value()+' Тест';field.fill(text);click('Применить')
  print('PASS quest reward, flag binding and dialogue',flush=True)
  f=open_art()
  assert f.locator('#asset option').count()==8
  f.locator('#pixels').click(position={'x':7,'y':7})
  assert p.evaluate('ArtLink.pending()')
  p.locator('#save').click()
  p.get_by_role('button',name='Подтвердить запись',exact=True).wait_for()
  review=p.locator('#modal[open] #content pre').first.inner_text()
  assert 'Рисунок и слои' in review and len(review)<5000
  click('Подтвердить запись')
  p.locator('#modal').wait_for(state='hidden')
  st=json.loads((root/'changes.json').read_text())
  assert '@sprites' in st['patch'] and '@cells' in st['patch']
  assert sha(original)==src and list((root/'backups').glob('*.zip'))
  print('PASS drawing, save, backup, source preserved',flush=True)
  p.goto(url);p.locator('#list button').first.wait_for()
  assert p.evaluate('draft.patch')==st['patch']
  f=open_art();f.locator('#pixels').wait_for()
  p.wait_for_timeout(500)
  assert f.locator('#msg').inner_text().find('расходятся')<0
  tool('HTMLRed');p.locator('#atlas').wait_for();click('Сцена 3D')
  p.locator('#screen').wait_for()
  p.frame_locator('#screen').locator('canvas').first.wait_for(state='attached')
  scene=p.locator('#screen').element_handle().content_frame()
  scene.wait_for_function("typeof H!=='undefined' && H?.[0]?.hp===23 && SPR.size>1")
  assert scene.evaluate("CH.x===40.5 && map[10][12]==='.' && XPQ[0]===13")
  print('PASS reopen and real 3D scene',flush=True)
  tool('SancrGodot');click('Создать проект Godot')
  game=Path(p.locator('#modal[open] #content pre').first.inner_text()).parent
  grid=json.loads((game/'world.json').read_text())
  assert grid['levels'][0][10][12]=='.' and len(grid['levels'])==2
  engine=shutil.which('godot4') or shutil.which('godot')
  if engine:
   r=subprocess.run([engine,'--headless','--path',str(game),'--quit-after','15','--','--test-grid'],capture_output=True,timeout=40,text=True)
   assert r.returncode==0 and r.stdout.count('GRID OK')==2 and 'ERROR' not in r.stderr,(r.stdout,r.stderr)
   print(r.stdout.strip(),flush=True)
  else:print('SKIP no Godot installed')
  p.locator('#close').click();click('Экспорт игры')
  p.get_by_text('Экспорт проверен',exact=True).wait_for()
  gamefile=Path(p.locator('#modal[open] #content pre').first.inner_text())
  pack=Path(p.locator('#modal[open] #content pre').nth(2).inner_text())
  assert zipfile.ZipFile(pack).read('source/'+m['entry'])==original.read_bytes()
  assert text in gamefile.read_text('utf8') and 'flags.free,\'Одолеть стражников\'' in gamefile.read_text('utf8')
  p.goto(gamefile.as_uri())
  p.wait_for_function("typeof H!=='undefined' && H?.length===4")
  data=p.evaluate("""()=>[H[0].hp,CH.x,map[10][12],XPQ[0],Array.from(H[0].img.getContext('2d').getImageData(1,1,1,1).data)]""")
  print('EXPORTED GAME',data,flush=True)
  assert data==[23,40.5,'.',13,[0,0,0,255]]
  assert not errors,errors
  print('PASS',flush=True)
 except Exception:
  print('FAILED',p.locator('body').inner_text(timeout=3000)[-540:],flush=True);raise
 finally:proc.terminate();proc.wait()
if __name__=='__main__':
 with tempfile.TemporaryDirectory() as t,sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--ignore-gpu-blocklist','--in-process-gpu','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking'])
  try:run(Path(t),br)
  finally:br.close()
