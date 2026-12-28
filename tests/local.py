import os,subprocess,tempfile,shutil,time,csv
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path.cwd()
with tempfile.TemporaryDirectory() as tmp:
    shutil.copytree('dist', Path(tmp)/'dist')
    code='test-only-instructor-1234'
    env=dict(os.environ,PORT='4193',EMAIL_MODE='preview',GEMINI_ENABLED='false',REPORT_ACCESS_CODE=code)
    proc=subprocess.Popen(['node',root/'server.js'],cwd=tmp,env=env)
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
            page=browser.new_page()
            page.set_default_timeout(15000)
            page.goto('http://127.0.0.1:4193/',wait_until='domcontentloaded',timeout=60000)
            page.fill('#recipient','student@example.org')
            page.check('#permission')
            for i in range(2):
                with page.expect_response('**/api/check') as response:
                    page.click('#analyze')
                assert response.value.ok
                page.wait_for_selector('#mailResult:text("Recorded")')
            page.click('#roster summary')
            page.click('#sheet')
            page.wait_for_selector('#sheetStatus:text("instructor")')
            page.fill('#code',code)
            page.fill('#filterEmail','student@example.org')
            with page.expect_download() as d:
                page.click('#sheet')
            with d.value.path().open(encoding='utf-8-sig') as file:
                rows=list(csv.reader(file))
            assert len(rows)==3 and rows[1][3]=='75' and rows[2][12]=='Preview'
            assert 'Mira' not in str(rows)
            browser.close()
    finally:
        proc.terminate()
        proc.wait()
print('Local workflow passed')
