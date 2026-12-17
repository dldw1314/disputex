import json,time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from genlayer_py import create_account,create_client
from genlayer_py.chains import studionet
def fees(e):
    return {k:e[k] for k in ('distribution','feeValue','messageAllocations') if k in e}
from uuid import uuid4
from hashlib import sha256
from concurrent.futures import ThreadPoolExecutor
source=Path('contract.py').read_bytes()
def retry(fn):
    for attempt in range(7):
        try:return fn()
        except Exception:
            if attempt==6: raise
            time.sleep(22)
def client():
    a=create_account()
    c=create_client(chain=studionet,account=a)
    c.fund_account(a.address,10**18)
    return c,a.address.lower()
def wait(c,h,stage='finalized'):
    r=retry(lambda:c.wait_for_transaction_receipt(h,wait_until=stage,interval=10000,retries=110))
    if r['lifecycle']['outcome']!='accepted' or r['txExecutionResultName']!='FINISHED_WITH_RETURN' or (stage=='finalized' and r['lifecycle']['state']!='finalized'):
        raise RuntimeError((h,r['lifecycle'],r['txExecutionResultName']))
    return r
def deploy():
    f=Path('network.json')
    digest=sha256(source).hexdigest()
    c,_=client()
    log=json.loads(f.read_text()) if f.exists() else {}
    if log.get('sha256')!=digest:
        log=dict(sha256=digest,tx=c.deploy_contract(code=source,args=[],fees=fees(c.estimate_transaction_fees())))
        f.write_text(json.dumps(log))
    r=wait(c,log['tx'])
    log.update(address=r['data']['contract_address'],lifecycle=r['lifecycle'])
    f.write_text(json.dumps(log,indent=2))
    Path('site/dist/network.json').write_text(json.dumps(log))
    print(log['address'])
    return log['address']
def run(mode):
    b,buyer=client()
    s,seller=client()
    nonce=uuid4().hex
    key=buyer+'-'+nonce
    amount=10**15
    log=dict(key=key,contract=addr,steps=[])
    def save(): Path(mode+'.json').write_text(json.dumps(log,indent=2))
    def send(c,method,args,value=0):
        call=dict(address=addr,function_name=method,args=args,value=value)
        f=fees(retry(c.estimate_transaction_fees))
        sim=retry(lambda:c.simulate_write_contract(**call,fees=f))
        assert sim['execution_result']=='SUCCESS'
        try:
            h=c.write_contract(**call,fees=f)
        except Exception as e:
            if "Rate limit exceeded" not in str(e):raise
            time.sleep(65)
            h=c.write_contract(**call,fees=f)
        log['steps'].append(dict(action=args[1] if method=='act' else method,tx=h))
        save()
        wait(c,h,'decided')
        print(mode,method,args[1] if method=='act' else '')
    def act(c,a,text=''):send(c,'act',[key,a,text])
    breach=mode=='breach'
    send(b,'create',[nonce,seller,amount,'Two-line product copy',['Include the exact word Ocean.','Include the exact word Forest.'],3])
    act(s,'accept')
    send(b,'fund',[key],amount)
    if mode=='refund':act(s,'refund')
    else:
        act(s,'deliver','Bright skies. Warm sunshine.' if breach else 'Ocean air.\nBlue skies.')
        if mode=='approve':act(b,'approve')
        else:
            act(b,'dispute','Both required words are missing.' if breach else 'Forest is missing.')
            act(s,'reply','I submitted a different draft without either required word.' if breach else 'I included Ocean but omitted the second requested word.')
            act(b,'resolve')
    for row in log['steps']:
        r=wait(b,row['tx'])
        row.update(lifecycle=r['lifecycle'],execution=r['txExecutionResultName'])
        save()
    d=json.loads(retry(lambda:b.read_contract(address=addr,function_name='get_deal',args=[key])))
    log['deal']=d
    log['passed']=d['stage']=='Closed' and int(d['sellerPaid'])==dict(breach=0,refund=0,approve=amount,split=amount//2)[mode]
    save()
    print(mode,log['passed'],d.get('grades'))
if __name__=='__main__':
    if any(Path(n+'.json').exists() for n in ['refund','approve','split','breach']):
        raise SystemExit('Run in a clean copy without the three evidence files.')
    addr=deploy()
    with ThreadPoolExecutor(1) as pool:
        jobs=[pool.submit(run,m) for m in ['approve','split','refund','breach']]
        for job in jobs:
            if job.exception(): print(str(job.exception())[:260])
