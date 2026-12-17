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
source=Path('writing.py').read_bytes()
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
    f=Path('writing-network.json')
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

if __name__=='__main__':deploy()
