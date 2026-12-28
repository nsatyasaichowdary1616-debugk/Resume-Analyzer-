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
    p.on('request',lambda r:errors.append(r.url) if not r.url.startswith(base) or (r.method!='GET' and r.url!=base+'api/feedback') else None)
    p.set_default_timeout(30000)
    p.on("console",lambda m:print(m.text[:140],flush=True))
    p.goto(base,timeout=60000)
    p.wait_for_timeout(850)
    if os.getenv('SCREENSHOT'):p.screenshot(path='docs/workspace.png')
    assert p.inner_text('.score strong')=='75'
    assert 'invoice' in p.input_value('#jd')
    p.click('[data-jump="practice"]')
    p.click('#practice summary >> nth=0')
    assert p.is_visible('#practice p >> nth=0')
    p.click('[data-jump="letter"]')
    assert '75/100' in p.inner_text('#letter')
    assert 'Monitoring' in p.inner_text('#letter')
    p.check('#send')
    p.fill('#recipient','student@example.org')
    p.click('#analyze')
    assert 'Preview only' in p.inner_text('#delivery')
    assert not p.is_checked('#send')
    sent=[]
    def mock(route):
        sent.append(route.request.post_data)
        route.fulfill(json={'message':'Accepted by test provider'})
    p.route('**/api/feedback',mock)
    p.check('#send')
    p.fill('#recipient','student@example.org')
    p.fill('#code','fake-code')
    p.click('#analyze')
    p.wait_for_selector('#delivery:text("Accepted by test provider")')
    assert len(sent)==1 and 'Mira' not in sent[0] and 'invoice' not in sent[0]
    assert p.input_value('#code')=='' and p.input_value('#recipient')==''
    p.click('[data-filter="Missing"]')
    assert p.locator('.item').count()==2
    p.set_input_files('#file',{'name':'bad.pdf','mimeType':'application/pdf','buffer':b'hello'})
    p.wait_for_selector('#error:not(:empty)')
    p.set_input_files('#file','samples/mira-rao.pdf')
    p.wait_for_selector('#source:text("mira-rao.pdf")',timeout=40000)
    p.click('#analyze')
    assert p.inner_text('.score strong')=='75'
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
    p.fill('#jd','SQL, Power BI and Python')
    p.click('#extract')
    p.fill('#resume','Made SQL dashboards using PowerBI. <img src=x onerror=alert(1)>')
    p.click('#analyze')
    assert p.inner_text('.score strong')=='53'
    assert p.locator('#checks img').count()==0
    with p.expect_download() as d:p.click('#export')
    assert 'Power BI' in d.value.path().read_text()
    import io,zipfile
    word=io.BytesIO()
    with zipfile.ZipFile(word,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:tbl/><w:p><w:r><w:t>Built Python tools to manage 500 records per hour.</w:t></w:r></w:p></w:body></w:document>')
    p.set_input_files('#file',{'name':'Resume.docx','mimeType':'application/octet-stream','buffer':word.getvalue()})
    p.wait_for_selector('#source:text("Resume.docx")')
    p.click('#analyze')
    assert 'Word tables' in p.inner_text('#coach')
    p.click('#preflight summary')
    p.locator('#preflight input').first.check()
    p.set_input_files('#file',{'name':'broken.docx','mimeType':'application/octet-stream','buffer':b'broken'})
    p.wait_for_selector('#error:not(:empty)')
    for width in [320,390,768,900,1280]:
        p.set_viewport_size({'width':width,'height':820})
        p.click('#reset')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    assert len(sent)==1
    assert not errors,errors
    b.close()
server.shutdown()
print('Chromium checks passed')
