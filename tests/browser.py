"""Run with the optional Python Playwright package and a local build."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import os

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory='dist',**kwargs)
    def log_message(self,*args):pass

server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=b.new_page(viewport={'width':1440,'height':1000})
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('request',lambda r:errors.append(r.url) if not r.url.startswith(base) or r.method!='GET' else None)
    p.set_default_timeout(30000)
    p.on("console",lambda m:print(m.text[:140],flush=True))
    p.goto(base,timeout=60000)
    p.wait_for_timeout(850)
    if os.getenv('SCREENSHOT'):p.screenshot(path='docs/workspace.png')
    assert p.inner_text('.score strong')=='75%'
    p.click('[data-filter="Missing"]')
    assert p.locator('.item').count()==2
    p.set_input_files('#file',{'name':'bad.pdf','mimeType':'application/pdf','buffer':b'hello'})
    p.wait_for_selector('#error:not(:empty)')
    p.set_input_files('#file','samples/mira-rao.pdf')
    p.wait_for_selector('#source:text("mira-rao.pdf")',timeout=40000)
    p.click('#analyze')
    assert p.inner_text('.score strong')=='75%'
    assert p.get_attribute('#email','href').startswith('mailto:')
    p.click('[data-role="Data Analyst"]')
    assert p.inner_text('.summary h2')=='Data Analyst'
    p.click('[data-role="AI Automation Engineer"]')
    p.click('#save')
    p.reload()
    p.click('#library')
    assert '75%' in p.inner_text('#history')
    assert 'Mira' not in p.evaluate('JSON.stringify(localStorage)')
    p.click('[data-delete]')
    p.click('#workspace')
    p.click('#custom summary')
    p.fill('#jd','SQL, Power BI and Python')
    p.click('#extract')
    p.fill('#resume','Made SQL dashboards using PowerBI. <img src=x onerror=alert(1)>')
    p.click('#analyze')
    assert p.inner_text('.score strong')=='67%'
    assert p.locator('#checks img').count()==0
    with p.expect_download() as d:p.click('#export')
    assert 'Power BI' in d.value.path().read_text()
    for width in [320,390,768,900,1280]:
        p.set_viewport_size({'width':width,'height':820})
        p.click('#reset')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    assert not errors,errors
    b.close()
server.shutdown()
print('Chromium checks passed')
