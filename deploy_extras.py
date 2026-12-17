from market_test import *
import base64
c,owner=client()
src=Path('extras.py').read_bytes()
out=dict(sha256=sha256(src).hexdigest(),owner=owner)
def save(): Path('extras-network.json').write_text(json.dumps(out,indent=2))
out['deployment']=c.deploy_contract(code=src,args=[],fees=fees(c.estimate_transaction_fees()))
save()
addr=wait(c,out['deployment'],'decided')['data']['contract_address']
out['address']=addr
save()
print(addr)
call=dict(address=addr,function_name='publish',args=[],value=3*10**17)
f=fees(c.estimate_transaction_fees())
assert c.simulate_write_contract(**call,fees=f)['execution_result']=='SUCCESS'
out['publish']=c.write_contract(**call,fees=f)
save()
for k in ['deployment','publish']:wait(c,out[k])
print(c.get_balance(addr))
