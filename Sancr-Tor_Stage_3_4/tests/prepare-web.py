from pathlib import Path
import json
for k,f in [('gearFixtures','gear'),('legacyFixture','save32')]:
 print('window.'+k+'='+json.dumps(json.loads(Path('tests/'+f+'.json').read_text(encoding='utf8')),ensure_ascii=False)+';')
print(Path('tests/rpg-web.js').read_text(encoding='utf8'))
