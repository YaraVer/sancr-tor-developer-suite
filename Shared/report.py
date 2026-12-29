from core import *
def formats(r):
 m=r['manifest'];s=['# Диагностика проекта · '+str(m.get('projectId','?'))+' '+str(m.get('projectVersion','?')),'',r['status']+' · '+r['date'],'','SHA-256 '+r['revision'],'','Запись доступна для '+(', '.join(r['writable']) or '0 доменов'),'Заблокировано — '+(', '.join(r['blocked']) or 'нет'),'Закрытые домены защищены от записи. Перед изменениями сохраняется архив.','',*r['next'],'','## Операции','',*[k+' — '+('доступно' if v else 'нет') for k,v in r['operations'].items()],'','## Наблюдения']
 for i in r['issues']:
  s+=['',f"### {i['code']} · {i['level']} · {i['tool']}",'',i['file'],i['found'],'Ожидалось — '+i['expected'],i['impact'],i['safe'],i['action'],'Уверенность — '+i['confidence']+' · автоисправление '+('да' if i['automatic'] else 'нет')]
 s+=['','## Не проверено','',*r['untested'],'','## Данные проверки','','```json',enc(r).decode(),'```']
 md='\n'.join(s)
 page='<!doctype html><html lang="ru"><meta charset="utf-8"><title>Санкр-Тор · Диагностика</title><style>body{max-width:960px;margin:40px auto;background:#131b22;color:#e6e4dd;font:16px/1.55 Segoe UI,sans-serif;padding:24px;overflow-wrap:anywhere}h1,h2,h3{color:#edcb91}pre{white-space:pre-wrap;color:#a8cbd3}</style>'+''.join('<h2>'+html.escape(t.strip('# '))+'</h2>' if t.startswith('#') else '<div>'+html.escape(t)+'</div>' for t in s[:s.index('```json')])+'<details><summary>Технические сведения</summary><pre>'+html.escape(enc(r).decode())+'</pre></details></html>'
 return {'html':page.encode(),'md':md.encode(),'json':enc(r)}
def export(r):
 root=LOG/'diagnostics';root.mkdir(parents=True,exist_ok=True)
 name=r['date']+'-'+r['revision'][:10]
 for k,v in formats(r).items():atomic(root/(name+'.'+k),v)
 return name
