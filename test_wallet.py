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
    t.click('#wallet')
    t.click('dialog button:has-text("Cancel")')
    assert not t.evaluate('calls.length')
    t.click('#wallet')
    t.click('dialog button:has-text("MetaMask")')
    t.wait_for_selector('#wallet:has-text("Disconnect")')
    t.evaluate("events.accountsChanged(['0x'+'3'.repeat(40)])")
    assert 'Connect wallet' in t.inner_text('#wallet')
    t.click('#new')
    t.click('dialog button:has-text("Cancel")')
    assert t.is_hidden('#create')
    t.click('#new')
    t.click('dialog button:has-text("MetaMask")')
    t.fill('[name=title]','Example')
    t.fill('[name=brief]','Sample public text')
    t.on('dialog',lambda d:d.accept())
    t.fill('[name=terms]','One\nOne')
    t.click('#create button.primary')
    assert 'distinct' in t.inner_text('#status')
    t.fill('[name=terms]','Write a sentence.')
    t.click('#create button.primary')
    assert not t.is_visible('dialog')
    t.wait_for_function("calls.includes('eth_sendTransaction')",timeout=30000)
    print(t.inner_text('#status'))
    assert t.evaluate("calls.filter(x=>x==='eth_sendTransaction').length")==1
    t.evaluate("""async()=>{const cfg=await (await fetch('./network.json')).json();
    const c=cfg.cases[2];localStorage.setItem('dx:'+cfg.address+'pending',JSON.stringify({id:c.key,hash:c.steps.at(-1).tx}))}""")
    t.reload()
    t.click('#resume')
    t.wait_for_selector('#content .criterion.F',timeout=40000)
    assert 'Finalized' in t.inner_text('#status')
    assert not t.evaluate("calls.includes('eth_sendTransaction')")
    print('PASS: cancellation, account change, validation, rejected signature, receipt recovery')

