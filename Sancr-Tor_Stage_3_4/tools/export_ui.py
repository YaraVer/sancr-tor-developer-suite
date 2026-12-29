"""Extract the integrated UI blocks after tools/build.py. No code duplication."""
import sys
from pathlib import Path
from shutil import copyfile
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'export'
out.mkdir(parents=True,exist_ok=True)
page=(root/'index.html').read_text(encoding='utf8')
start='<script id="rpg-ui-bridge">'
assert page.count(start)==1
script=page.split(start,1)[1].split('</script>',1)[0]
for path in ('src/ui/rpg-panels.html','styles/rpg-ui.css'):
 assert (root/path).read_text(encoding='utf8') in page
 copyfile(root/path,out/Path(path).name)
(out/'rpg-ui-bridge.js').write_bytes(script.encode())
(out/'rpg-ui-bridge.html').write_bytes((start+script+'</script>').encode())
