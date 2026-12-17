from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 t=b.new_page(device_scale_factor=0.6)
 t.on('pageerror',lambda e:print(e))
 t.set_default_timeout(20000)
 url=os.environ.get('DX_URL','http://127.0.0.1:8793/')
 t.goto(url)
 t.wait_for_selector('.task')
 print(t.inner_text('#tasks')[:210])
 for w in [1400,375,320]:
  t.set_viewport_size({'width':w,'height':960})
  assert t.evaluate('document.documentElement.scrollWidth')<=w
  if w==1400:t.screenshot(path='market-preview.png')
 t.click('.task')
 t.wait_for_selector('#detail article')
 print(t.inner_text('#content')[-140:])
 for kind in ['Tweet','Translation']:
  t.goto(url)
  t.click('#new')
  t.click('[data-type='+kind+']')
  assert t.input_value('select')==kind
  assert t.input_value('[name=amount]')
 print('PASS')
