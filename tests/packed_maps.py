"""Compare a shipped PCK directly to the unchanged, playable Stage 3.4."""
import json,subprocess,shutil,sys
from pathlib import Path
home=Path(__file__).resolve().parents[1]
project=home/'Sancr-Tor_Stage_3_4'
gd=next((home/'Builds/Godot').glob('Sancr-Tor-*'))
pack=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else sorted((home/'Builds/Windows').glob('*/SancrTor.pck'))[-1]
exe=sys.argv[2] if len(sys.argv)>2 else shutil.which('godot4') or 'godot'
res=subprocess.run([exe,'--headless','--main-pack',str(pack),'--script',str(gd/'tests/maps.gd')],capture_output=True,encoding='utf8',timeout=80,check=True)
assert 'ERROR:' not in res.stdout+res.stderr,res.stderr
grid=json.loads(subprocess.check_output(['node','-e',"""let run=require('./tests/launch.cjs')
console.log(JSON.stringify(run(`fresh();Object.fromEntries(Object.entries(D.maps).map(([id,m])=>{
 let cells=[]
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)
 if(m.objects.some(o=>visible(o)&&o.solid!==false&&Iso.occupied(o,x,y)))cells.push([x,y])
 return [id,cells]
}))`)))"""],cwd=project,encoding='utf8').splitlines()[-1])
maps=json.loads((project/'data/maps.json').read_bytes())
rows=[json.loads(l[11:]) for l in res.stdout.splitlines() if l.startswith('MAP_RESULT ')]
assert len(rows)==len(maps)==len(grid)==24
assert json.loads(next(l[12:] for l in res.stdout.splitlines() if l.startswith('TRANSITIONS ')))==json.loads((project/'data/transitions.json').read_bytes())
for row in rows:
 k=row['id'];m=maps[k]
 assert m==row['data'] and row['spawn']==m['spawn'][:2] and sorted(grid[k])==sorted(row['blocked']),k
 for field,kind in [('walls','wall'),('objects','object')]:
  visuals=[v for v in row['visual'] if v['kind']==kind]
  assert len(visuals)==len(m[field]) and all(all(v.get(key)==value for key,value in orig.items()) for v,orig in zip(visuals,m[field])),k
print('PASS PCK vs actual HTML on all 24 maps:',sum(m['w']*m['h'] for m in maps.values()),'cells. Full dictionaries, walls, objects, spawn, transitions, initial collision grid.')
