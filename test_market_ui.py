import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome')
    t=b.new_page()
    t.on('pageerror',lambda e: print(str(e)[:180]))
    t.set_default_timeout(18000)
    url=os.environ['DX_URL']
    t.goto(url)
    t.wait_for_selector('.task')
    print(t.inner_text('#stats'))
    for w in [1280,375,320]:
        t.set_viewport_size({'width':w,'height':900})
        assert t.evaluate('document.documentElement.scrollWidth')<=w
    t.click('.task')
    t.wait_for_selector('#detail article')
    print(t.inner_text('#content')[:80])
    for category in ['Tweet','Translation']:
        t.goto(url)
        t.click('[data-type='+category+']')
        assert t.input_value('select')==category
        assert t.input_value('[name=brief]')
    print('PASS')

