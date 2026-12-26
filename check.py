from playwright.sync_api import sync_playwright
from pathlib import Path
p=sync_playwright().start()
browser=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME_BIN'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
def page(w=1280,h=800):
 b=browser.new_page(viewport=dict(width=w,height=h),locale='ko-KR',has_touch=True)
 b.on('console',lambda msg:print(msg.type,msg.text[:300]) if msg.type in ['warning','error'] else None)
 b.on('pageerror',lambda msg:print('ERROR',msg))
 return b
if __name__=='__main__':
 b=page();print(b.evaluate('!!document.createElement("canvas").getContext("webgl2")'));browser.close()
