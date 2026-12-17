"""Browser checks using a fake wallet. Never signs or submits a transaction."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome')
    t=b.new_page()
    t.set_default_timeout(12000)
    t.add_init_script("""window.events={};window.calls=[];
    window.ethereum={isMetaMask:true,on:(k,f)=>events[k]=f,removeListener:k=>delete events[k],
    request:async({method})=>{
      calls.push(method);
      if(method==='eth_chainId')return 61999;
      if(method==='eth_sendTransaction')throw Object.assign(Error('Rejected'),{code:4001});
      return ['0x'+'1'.repeat(40)]
    }}""")

    t.goto(os.getenv('DX_URL','http://127.0.0.1:8793/'))
    t.wait_for_selector('.task')
    print('tasks',t.locator('.task').count())
    assert t.locator('.Tweet').count()==3 and t.locator('.Translation').count()==3
    t.click('#wallet')
    t.click('dialog button:has-text("MetaMask")')
    t.wait_for_selector('#wallet:has-text("Disconnect")')
    t.click('.task')
    for step in range(2):
        t.wait_for_selector('#wallet:has-text("Disconnect")')
        t.wait_for_selector('#content article')
        assert 'eth_requestAccounts' not in t.evaluate('calls')
        assert 'Claim task' in t.inner_text('#content')
        if not step:t.reload()
    t.click('#wallet')
    t.reload()
    t.wait_for_selector('#content article')
    assert 'Connect wallet' in t.inner_text('#wallet')
    print('PASS: navigation, reload, explicit disconnect')
