import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge')
    t=b.new_page()
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(20000)
    t.goto(os.getenv('DX_URL','http://127.0.0.1:8791/'))
    t.click('#demo')
    assert t.locator('.case').count()==4
    for i,(name,paid,refund,n) in enumerate([('approve','0.001','0.0',5),('refund','0.0','0.001',4),('split','0.0005','0.0005',7),('breach','0.0','0.001',7)]):
        width=[1280,768,375,320][i]
        t.set_viewport_size({'width':width,'height':800})
        assert t.evaluate('document.documentElement.scrollWidth')<=width
        t.click('.case.'+name)
        t.wait_for_selector('#content article')
        assert 'Seller '+paid+' / Buyer '+refund+' GEN' in t.inner_text('#content')
        assert t.locator('#content .entry').count()==n
        if name in ('split','breach'):
            assert t.locator('.criterion.F').count()==(1 if name=='split' else 2)
            assert 'Text check' in t.inner_text('#content')
        assert not t.locator('dialog').is_visible()
        assert t.evaluate('document.documentElement.scrollWidth')<=width
        print(name,width,'live' if not t.inner_text('#status') else t.inner_text('#status'))
        t.click('#detail > a')
        t.wait_for_selector('.case')
    assert not errors,errors
