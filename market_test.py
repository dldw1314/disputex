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
source=Path('market.py').read_bytes()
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
    f=Path('market-network.json')
    digest=sha256(source).hexdigest()
    c,_=client()
    log=json.loads(f.read_text()) if f.exists() else {}
    if log.get('sha256')!=digest:
        log=dict(sha256=digest,tx=c.deploy_contract(code=source,args=[],fees=fees(c.estimate_transaction_fees())))
        f.write_text(json.dumps(log))
    r=wait(c,log['tx'])
    log.update(address=r['data']['contract_address'],lifecycle=r['lifecycle'])
    f.write_text(json.dumps(log,indent=2))

    print(log['address'])
    return log['address']
def run(mode):
    b,buyer=client()
    s,seller=client()
    nonce=uuid4().hex
    key='m-'+buyer+'-'+nonce
    amount=10**15
    path=Path('market-'+mode+'.json')
    log=dict(key=key,address=addr,steps=[])
    def save():path.write_text(json.dumps(log,indent=2))
    def send(c,method,args,value=0):
        call=dict(address=addr,function_name=method,args=args,value=value)
        f=fees(retry(c.estimate_transaction_fees))
        assert retry(lambda:c.simulate_write_contract(**call,fees=f))['execution_result']=='SUCCESS'
        h=c.write_contract(**call,fees=f)
        log['steps'].append(dict(action=args[1] if method=='act' else method,tx=h))
        save()
        wait(c,h,'decided')
        print(mode,log['steps'][-1]['action'])
    def act(c,a,text=''):send(c,'act',[key,a,text])
    task=['Translation','Translate a product update','Translate into Simplified Chinese: GenLayer supports 12 languages.',['Use Simplified Chinese.','Keep the number 12.']] if mode=='translation' else ['Tweet','Write a GenLayer tweet','Write an English post about GenLayer smart contracts.',['Include @GenLayer.','Include the exact hashtag #GenLayer.']]
    send(b,'publish',[nonce,*task,3],amount)
    if mode=='cancel':act(b,'cancel')
    else:
        act(s,'take')
        if mode=='translation':
            act(s,'deliver','GenLayer 支持 12 种语言。')
            act(b,'approve')
        else:
            act(s,'deliver','Discover intelligent contracts with @GenLayer.')
            act(b,'dispute','The hashtag is missing.')
            act(s,'reply','I included the handle only.')
            act(b,'resolve')
    for step in log['steps']:
        r=wait(b,step['tx'])
        step.update(lifecycle=r['lifecycle'],execution=r['txExecutionResultName'])
    d=json.loads(retry(lambda:b.read_contract(address=addr,function_name='get_deal',args=[key])))
    log.update(deal=d,passed=d['stage']=='Closed' and int(d['sellerPaid'])==dict(cancel=0,tweet=amount//2,translation=amount)[mode])
    save()
    print(mode,log['passed'])
if __name__=='__main__':
    addr=deploy()
    with ThreadPoolExecutor(2) as pool:
        jobs=[pool.submit(run,m) for m in ['tweet','translation','cancel'] if not Path('market-'+m+'.json').exists()]
        for j in jobs:
            if j.exception():print(str(j.exception())[:190])
