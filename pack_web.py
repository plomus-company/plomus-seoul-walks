from pathlib import Path as P
import json,base64,shutil
target=P('web')
target.mkdir(exist_ok=True)
for icon in ['icon.svg','manifest.webmanifest']:
 shutil.copyfile(P('assets')/icon,target/icon)
images=json.loads(P('assets/icons.json').read_text())
for k in [180,192,512]:
 name=f'icon-{k}.png'
 (target/name).write_bytes(base64.b64decode(images[name],validate=True))
from pathlib import Path as P
import zlib
web=P('web')
metadata='<meta name="seoul-pwa" content="6"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="서울 한 바퀴"><link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon-180.png"><link rel="icon" href="./icon.svg" type="image/svg+xml">'
src=P('Seoul_Explorer_06.html').read_text().replace('<title>',metadata+'<title>',1).replace('content="#102f39"','content="#0a4145"',1)
(web/'index.html').write_text(src)
src=src.replace("</body></html>",P("portal-links.html").read_text()+"</body></html>")
(web/'index.html').write_text(src)
(web/'korea').mkdir(exist_ok=True)
shutil.copyfile('directory/index.html',web/'korea/index.html')
(web/'sw.js').write_text(P('worker.js').read_text().replace('__REVISION__','06-links-'+str(zlib.crc32(src.encode()))))

# Locally packaged artwork for this region, also available offline.
for key,value in json.loads(P('assets/scenery.json').read_text()).items():
 assert key in {f'scenery-{j}.webp' for j in range(4)}
 (target/key).write_bytes(base64.b64decode(value,validate=True))

# Original AI-generated surface atlas, bundled locally. See README for the layout.
atlas=base64.b64decode(P('assets/surfaces.b64').read_text(),validate=True)
assert atlas[8:12]==b'WEBP'
(target/'surfaces.webp').write_bytes(atlas)

# Keep photographs in separate files, independent of the initial JS bundle.
for file,photo in json.loads(P('assets/field.json').read_text()).items():
 assert file in ['field-%d.jpg'%i for i in range(12)]
 (target/file).write_bytes(base64.b64decode(photo,validate=True))
shutil.copyfile('assets/credits.txt',target/'credits.txt')

(target/'view9.jpg').write_bytes(base64.b64decode(P('assets/view9.b64').read_text().strip(),validate=True))
