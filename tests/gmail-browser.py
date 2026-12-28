from playwright.sync_api import sync_playwright
from subprocess import Popen,PIPE
script = """
import {browserSetup} from './gmail-browser.js'
let calls=0
const settings=await browserSetup({},url=>console.log(url),async input=>{
if(input.to!=='test@gmail.com')throw Error()
return ++calls===1?[502,"Login rejected"]:[200,"Accepted"]
})
if(settings.EMAIL_MODE!=='live'||calls!==2)process.exitCode=1
"""
proc=Popen(['node','--input-type=module','-e',script],stdout=PIPE,text=True)
try:
    url=proc.stdout.readline().strip()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/chromium')
        p=b.new_page()
        p.set_default_timeout(20000)
        p.goto(url,timeout=60000)
        p.fill('#user','test@gmail.com')
        p.fill('#pass','abc')
        assert p.is_disabled('#send') and '3 / 16' in p.inner_text('#count')
        for msg in ['Login rejected','Accepted']:
            p.fill('#pass','abcd efgh ijkl mnop')
            assert p.is_enabled('#send') and '16 / 16' in p.inner_text('#count')
            assert p.get_attribute('#pass','type')=='password'
            p.click('#send')
            p.wait_for_selector('#status:text("'+msg+'")')
            assert p.input_value('#pass')==''
        p.click('#enable')
        p.wait_for_selector('#status:text("Student email enabled")')
        b.close()
    assert proc.wait(timeout=10)==0
    print("Masked input, length checks, failed login, retry and confirmation passed")
finally:
    if proc.poll() is None:proc.terminate()
