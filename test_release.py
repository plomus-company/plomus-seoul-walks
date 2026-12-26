import json
from pathlib import Path as P
from html.parser import HTMLParser
class Links(HTMLParser):
 def __init__(self):
  super().__init__();self.targets=set()
 def handle_starttag(self,name,attrs):
  if name=='a':self.targets.add(dict(attrs).get('href'))
p=Links()
p.feed(P('web/korea/index.html').read_text())
assert len(p.targets)==17 and all(t.startswith('https://') for t in p.targets)
for folder in ['.','nam','han']:
 d=json.loads((P(folder)/'city.json').read_text())
 assert len(d['via'])==5 and all(i in d['path'] for i in d['via'])
for fname in ['pass.json','tour.json','extra.json']:
 assert all(len(values)==4 for values in json.loads(P(fname).read_text()).values())
assert 'plomus-seoul-walks' in p.targets.__repr__()
assert '<script>' in P('web/index.html').read_text()
print('Seoul static checks passed')
