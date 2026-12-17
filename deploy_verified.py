from market_test import *
import base64
c,owner=client()
src=Path('verified.py').read_bytes()
out=dict(sha256=sha256(src).hexdigest(),owner=owner)
def save(): Path('verified-network.json').write_text(json.dumps(out,indent=2))
out['deployment']=c.deploy_contract(code=src,args=[],fees=fees(c.estimate_transaction_fees()))
save()
addr=wait(c,out['deployment'],'decided')['data']['contract_address']
out['address']=addr
save()
print(addr)
r=c.simulate_write_contract(address=addr,function_name='inspect_post',args=['jack','20'],fees=fees(c.estimate_transaction_fees()),leader_only=True)
print(r['execution_result'],base64.b64decode(r['result'])[:90])
for k,amt in [('x-tweet',5*10**16),('x-translation',10**17)]:
 call=dict(address=addr,function_name='publish',args=[k],value=amt)
 f=fees(c.estimate_transaction_fees())
 assert c.simulate_write_contract(**call,fees=f)['execution_result']=='SUCCESS'
 out[k]=c.write_contract(**call,fees=f)
 save()
 wait(c,out[k],'decided')
for k in ['deployment','x-tweet','x-translation']:
 wait(c,out[k])
 print(k,'finalized')
print(c.get_balance(addr))
