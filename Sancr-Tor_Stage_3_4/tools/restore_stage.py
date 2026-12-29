"""Restore a checked project folder, regenerating its HTML from its own sources."""
from pathlib import Path
from hashlib import sha256
import argparse,zipfile,subprocess,sys
base=Path(__file__).resolve().parents[1]
store=base/'docs'/'restore'
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('stage',choices=[x.stem for x in sorted(store.glob('*.sha256'))])
cli.add_argument('directory',type=Path,help='A new, non-existing output folder outside the original project')
opt=cli.parse_args()
out=opt.directory.resolve()
if out==base or base in out.parents:cli.error('Specify a separate folder')
def digest(p):return sha256(p.read_bytes()).hexdigest()
files={digest(p):p for p in base.rglob('*') if p.is_file()}
index=store/(opt.stage+'.sha256')
out.mkdir(parents=True,exist_ok=False)
(out/'SHA256SUMS').write_bytes(index.read_bytes())
with zipfile.ZipFile(store/'versions.zip') as versions:
 for item in index.read_text(encoding='utf8').splitlines():
  sha,k=item.split('  ',1)
  dest=(out/k).resolve()
  if out not in dest.parents:raise ValueError(k)
  if k=='index.html':
   html=sha
   continue
  dest.parent.mkdir(exist_ok=True,parents=True)
  content=files[sha].read_bytes() if sha in files else versions.read(sha)
  if sha256(content).hexdigest()!=sha:raise ValueError(k)
  dest.write_bytes(content)
subprocess.run([sys.executable,'tools/build.py'],cwd=out,check=True)
if digest(out/'index.html')!=html:raise ValueError('index.html')
print(opt.stage,html,'OK')
