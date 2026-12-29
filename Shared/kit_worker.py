"""Legacy format checks and OS picker."""
from core import HOME, WIN, detect, require
from pathlib import Path
import sys, stat, threading, os, time, subprocess, re, secrets

def pick(folder,p):
 if not WIN:
  # Tk must run on its own main thread. The HTTP worker handles only the pipe.
  script="""from tkinter import Tk,filedialog
import sys
r=Tk();r.withdraw()
v=filedialog.askdirectory(parent=r,initialdir=sys.argv[1],mustexist=True) if sys.argv[2]=='d' else filedialog.askopenfilename(parent=r,initialdir=sys.argv[1],filetypes=[('HTML','*.html *.htm')])
r.destroy()
sys.stdout.buffer.write((v or '').encode('utf-8'))"""
  r=subprocess.run([sys.executable,'-c',script,str(p),'d' if folder else 'f'],stdout=subprocess.PIPE)
  require(not r.returncode,'Не удалось открыть системный диалог. Проверьте графический сеанс.')
  return r.stdout.decode('utf-8')
 r=subprocess.run([str(HOME/'Tools/SancrKit/SancrKit.exe'),'--pick-folder' if folder else '--pick-html',str(p or '')],stdout=subprocess.PIPE,creationflags=0x08000000)
 require(not r.returncode,f'Ошибка системного диалога 0x{r.returncode&0xffffffff:08X}. Укажите путь вручную.')
 return r.stdout.decode('utf-16-le')
FORMATS={'auto':'Авто','native':'Папка Native','legacy-folder':'Папка Legacy','legacy-html':'HTML Legacy'}
def supported_formats(name):
 kind='';note=''
 if name:
  try:kind=source(name)
  except (ValueError,OSError) as exc:note=str(exc)
 return dict(choices=FORMATS,kind=kind,note=note)
def source(name,mode='auto'):
 require(name and str(name).strip(),'Выберите источник')
 f=Path(name).resolve()
 require(f.is_file() or f.is_dir(),'Путь не найден или нет доступа · '+str(f))
 if f.is_file():require(f.suffix.lower() in ('.html','.htm'),'Поддерживаются только файлы HTML')
 k=detect(f)
 require(k in FORMATS and k!='auto','Источник не подходит для сравнения · '+k+'. Нужна папка Native, Legacy с manifest.json или Legacy HTML с data-dialogues.')
 require(mode in ('auto',k),'Выбрано '+mode+', обнаружено '+k+'. Исправьте тип источника.')
 return k
