"""Manager folder selection and a bounded read-only root probe."""
from pathlib import Path
import os,json,time,subprocess
from core import HOME,WIN,BASE,adapter,load
REQUIRED=('data/maps.json','src/modules.txt','tools/build.py')
MARKERS=('sancr-project.json','index.html','project.godot','manifest.json',*REQUIRED)
def pick(current,last):
 if WIN:
  # CreateProcessW, no shell and no PowerShell startup. Native dialog runs
  # on its own STA and returns Unicode through an anonymous pipe.
  r=subprocess.run([str(HOME/'Manager.exe'),'--pick-folder',str(current or ''),str(last or '')],
                   stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,creationflags=0x08000000)
  if r.returncode:raise ValueError(f'Manager · IFileOpenDialog · ошибка 0x{r.returncode&0xffffffff:08X}. Проект сохранён. Укажите путь вручную.')
  return r.stdout.decode('utf-16-le')
 from tkinter import filedialog
 return filedialog.askdirectory(initialdir=str(next((Path(p) for p in (current,last) if p and Path(p).is_dir()),Path.home())))
def probe(p):
 found=[];children=[];why='';m={};ok=False;usable=False
 try:
  if not p.is_dir():raise ValueError('Папка не существует или нет доступа')
  found=[k for k in MARKERS if (p/k).is_file()]
  if 'sancr-project.json' in found:
   if (p/'sancr-project.json').stat().st_size>1048576:raise ValueError('Слишком большой паспорт. Проверьте его вручную')
   m=load(p/'sancr-project.json')
   if not isinstance(m,dict) or m.get('projectId')!=BASE['projectId']:raise ValueError('В паспорте отсутствует ожидаемый projectId sancr-tor-web')
   ok=all(k in found for k in REQUIRED)
   if ok:
    try:usable=len(adapter(m))==1 and m.get('paths')==BASE['paths']
    except (ValueError,TypeError,KeyError):usable=False
    why='Паспорт распознан. Для полной сверки выберите «Диагностика проекта».' if usable else 'Нет точного адаптера. Доступны просмотр и диагностика. Запись заблокирована.'
  elif all(k in found for k in (*REQUIRED,'index.html')):
   ok=True;why='Обнаружены исходники без паспорта. Требуется проверка подлинности Stage 3.4 через «Обновить».'
  if not ok:
   why='Выбран не корень проекта. '+('Это проект Godot. ' if 'project.godot' in found else '')
   until=time.monotonic()+.35
   with os.scandir(p) as entries:
    for i,e in enumerate(entries):
     if i>=64 or time.monotonic()>until or len(children)>=5:break
     if e.is_dir(follow_symlinks=False) and (Path(e.path)/'sancr-project.json').is_file():children.append(e.path)
 except (ValueError,OSError) as exc:why=str(exc)
 missing=[k for k in ('sancr-project.json',*REQUIRED) if k not in found]
 if not ok:
  why+=' Найдены маркеры — '+(', '.join(found) or 'нет')+'. Требуются — '+(', '.join(missing) or 'действительный паспорт')+'. Подключение не изменено. Выберите папку исходников или вложенный проект.'
 return dict(ok=ok,path=str(p),found=found,missing=missing,children=children,message=why,manifest=m if isinstance(m,dict) else {},usable=usable)
def quick_status(v):
 valid=v['usable']
 return dict(quick=True,manifest=v['manifest'],revision='',status='Распознан по паспорту' if valid else 'Требуется полная проверка',issues=[],blocked=[] if valid else ['project'],writable=[],operations={'Preview':valid and 'index.html' in v['found'],'Сборка':valid,'Godot':valid,'Регистрация':False})

