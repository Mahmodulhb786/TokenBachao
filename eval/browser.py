import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("TB_CHROME"))
    t=b.new_page(viewport={"width": 1160, "height": 920})
    def capture(name, full=False):
        if os.getenv("TB_SCREENSHOTS") == "1":
            dest = Path("docs/images") / (name + ".png")
            dest.parent.mkdir(exist_ok=True, parents=True)
            t.mouse.move(2, 2)
            if full:
                t.screenshot(path=str(dest), full_page=True)
            else:
                t.locator(".tools").first.wait_for()
                top = t.locator("div.row").first.bounding_box()["y"] - 10
                status = t.locator("#status").bounding_box()
                t.screenshot(path=str(dest), clip={"x": 30, "y": top, "width": 1100,
                    "height": status["y"] + status["height"] + 12 - top})
    errors=[]
    t.on("pageerror",lambda e:errors.append(str(e)))
    t.context.set_offline(True)
    t.goto(Path('TokenBachao.html').resolve().as_uri())
    assert t.inner_text('#after')=='155'
    capture("first-run", full=True)
    original=t.input_value('#input')
    with t.expect_download() as saved:
        t.click('#save')
    assert saved.value.path().read_text()==original
    t.click('#clear')
    example = Path("docs/example.txt").read_text(encoding="utf-8").strip()
    t.fill("#input", example)
    assert t.is_disabled("#copy")
    capture("paste")
    t.click("#run")
    assert '"name":"checkout","passed":false' in t.input_value("#output")
    print(t.inner_text("article"))
    capture("compare")
    t.fill("#input", "Copy verbatim.\n" + example)
    t.click("#run")
    assert t.input_value("#input") == t.input_value("#output")
    capture("protected")
    t.click("#clear")
    t.select_option('#format','log')
    t.select_option('#mode','balanced')
    t.click('#demo')
    assert 'ERROR' in t.input_value('#output') and t.inner_text('#after')=='19'
    capture("logs")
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
