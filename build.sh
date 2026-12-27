set -eo pipefail
python3 pack_relief.py main.js | ./node_modules/.bin/esbuild --sourcefile=main.js --bundle --minify --legal-comments=inline --outfile=bundle.js
python3 - <<'PY'
from pathlib import Path as P
src=P('bundle.js').read_text().replace('</script','<\\/script')
P('Seoul_Explorer_06.html').write_text(P('index.html').read_text().replace('/*BUNDLE*/','/*'+P('node_modules/three/LICENSE').read_text()+'*/\n'+src))
PY
python3 pack_web.py
