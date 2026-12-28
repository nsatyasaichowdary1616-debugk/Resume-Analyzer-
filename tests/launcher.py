"""Run on Linux to exercise the same one-time URL passed to Explorer on Windows."""
import os, subprocess, tempfile, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp:
    shutil.copytree("dist", Path(tmp)/"dist")
    env=dict(os.environ,PORT="4196",REPORT_ACCESS_CODE="",EMAIL_MODE="preview",GEMINI_ENABLED="false")
    proc=subprocess.Popen(["node",str(Path.cwd()/"server.js"),"--open"],cwd=tmp,env=env,stdout=subprocess.PIPE,text=True)
    try:
        proc.stdout.readline()
        link=proc.stdout.readline().strip().split()[-1]
        assert "#launch=" in link
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            p=browser.new_page()
            p.set_default_timeout(30000)
            p.goto(link)
            p.wait_for_selector("#lock")
            assert "#" not in p.url and not p.is_visible("#code")
            p.reload()
            p.wait_for_selector("#lock")
            p.click("#analyze")
            p.wait_for_selector('#mailResult:text("Recorded")')
            p.click("#roster summary")
            with p.expect_download() as d:
                p.click("#sheet")
            assert "AI Automation Engineer" in d.value.path().read_text()
            other=browser.new_page()
            other.goto(link)
            other.click("#roster summary")
            other.click("#sheet")
            other.wait_for_selector('#sheetStatus:text("instructor")')
            p.click("#lock")
            p.wait_for_selector("#code")
            p.click("#roster summary")
            p.click("#sheet")
            p.wait_for_selector('#sheetStatus:text("instructor")')
            browser.close()
    finally:
        proc.terminate()
        proc.wait()
print("Automatic instructor session, refresh, export, replay protection and lock passed")
