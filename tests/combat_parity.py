"""Capture commands from the HTML build, replay only commands in GDScript and compare every actor."""
import tempfile,json,sys,subprocess,shutil
from pathlib import Path
home=Path(__file__).resolve().parents[1]
gd=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else next((home/'Builds/Godot').glob('Sancr-Tor-*'))
project=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else home/'Sancr-Tor_Stage_3_4'
exe=sys.argv[4] if len(sys.argv)>4 else shutil.which('godot4') or 'godot'
if len(sys.argv)>2 and sys.argv[2]!='--live':
 trace=Path(sys.argv[2]).read_text()
else:
 trace=subprocess.check_output(['node','tests/launch.cjs',str(home/'tests/combat_trace.js')],cwd=project,text=True,encoding='utf8')
samples=[json.loads(l[6:]) for l in trace.splitlines() if l.startswith('TRACE ')]
assert len(samples)==6
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp)/'commands.json'
 p.write_text(json.dumps([dict(id=v['id'],commands=[f['command'] for f in v['frames']]) for v in samples]),encoding='utf8')
 run=subprocess.run([exe,'--headless','--script','res://tests/replay.gd','--',p],capture_output=True,cwd=gd,encoding='utf8',timeout=40)
 if run.stderr:print(run.stderr[:1200])
 seen=0
 states=[json.loads(l[6:]) for l in run.stdout.splitlines() if l.startswith('STATE ')]
 for v in samples:
  for i,expected in enumerate(v['frames']):
   if seen>=len(states):raise ValueError(run.stdout[-380:])
   actual=states[seen];seen+=1
   if actual!=expected:
    print(v['id'],v['variant'],i,expected['command'])
    for k in expected:
     if k=='units':
      for e,a in zip(expected[k],actual[k]):
       if e!=a:print('HTML',e,'Godot',a)
     elif expected[k]!=actual[k]:print(k,expected[k],actual[k])
    raise AssertionError('Combat diverged')
  print('PASS',v['id'],v['variant'],len(v['frames']),'states, round',expected['turn'])
 assert not run.returncode and 'ERROR:' not in run.stderr and seen==len(states)
 print('PASS',seen,'states match actual HTML (position, direction, HP, AP, steps, reaction, guard, mana, statuses, turn, seq, seed, win, loss, secured)')

