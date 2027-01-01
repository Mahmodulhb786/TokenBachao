import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("TB_CHROME"))
    t=b.new_page()
    errors=[]
    t.on("pageerror",lambda e:errors.append(str(e)))
    t.context.set_offline(True)
    t.goto(Path('TokenBachao.html').resolve().as_uri())
    assert t.inner_text('#after')=='155'
    original=t.input_value('#input')
    with t.expect_download() as saved:
        t.click('#save')
    assert saved.value.path().read_text()==original
    t.click('#clear')
    t.select_option('#format','log')
    t.select_option('#mode','balanced')
    t.click('#demo')
    assert 'ERROR' in t.input_value('#output') and t.inner_text('#after')=='19'
    t.fill('#input','<script>alert(1)</script>')
    assert t.is_disabled('#copy')
    t.click('#run')
    assert t.input_value('#input')==t.input_value('#output')
    for width in (360,768,1300):
        t.set_viewport_size(dict(width=width,height=750))
        assert t.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
    assert not errors,errors
    b.close()
    print("Offline UI passed")
