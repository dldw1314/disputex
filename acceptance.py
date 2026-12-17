from market_test import *
from web3 import Web3
from traceback import print_exc
root=Path('acceptance-final')
root.mkdir(exist_ok=True)
tasks={
'Copywriting':('Write a short slogan for a bottle.',['Include Ocean.','Mention 500 ml.'],'Ocean: 500 ml of adventure.',2),
'Summary':('Summarize: The app is free. Offline notes are available.',['Mention free access.','Mention offline notes.'],'The app is free.',1),
'Editing':('Fix: We has received you order.',['Use have received.','Use your order.'],'We have received your order.',2),
'FAQ':('Write a support FAQ about returns.',['Use a question and an answer.','Mention 14 days.'],'Q: Can I return an item? A: Yes, returns are accepted.',1)}
def run(name):
    path=root/(name+'.json')
    if path.exists():return
    auto=name=='Auto'
    buyer,a=client()
    seller,b=client()
    nonce=uuid4().hex
    key='x-translation' if auto else 'm-'+a+'-'+nonce
    data=dict(key=key,buyer=a,worker=b,steps=[])
    def save():path.write_text(json.dumps(data,indent=2))
    def receipt(c,tx,stage='finalized'):
        return retry(lambda:c.wait_for_transaction_receipt(tx,wait_until=stage,interval=10000,retries=70))
    def record(c,h,label,invalid=False,final=False):
        entry=dict(tx=h,step=label)
        data['steps'].append(entry)
        save()
        r=receipt(c,h,'finalized' if invalid or final else 'decided')
        entry.update(state=r['lifecycle']['state'],outcome=r['lifecycle']['outcome'],execution=r['txExecutionResultName'])
        save()
        if invalid:assert entry['execution']!='FINISHED_WITH_RETURN' and entry['state']=='finalized'
        else:assert entry['outcome']=='accepted' and entry['execution']=='FINISHED_WITH_RETURN'
        print(name,label,entry['execution'])
        return r
    def balance():
        return {k:retry(lambda:buyer.get_balance(Web3.to_checksum_address(x))) for k,x in [('buyer',a),('worker',b),('contract',addr)]}
    def read():
        return json.loads(retry(lambda:buyer.read_contract(address=addr,function_name='get_deal',args=[key])))
    def send(c,method,args,value=0,invalid=False,final=False):
        call=dict(address=addr,function_name=method,args=args,value=value)
        f=fees(retry(c.estimate_transaction_fees))
        if not invalid:
            assert retry(lambda:c.simulate_write_contract(**call,fees=f))['execution_result']=='SUCCESS'
        try:h=c.write_contract(**call,fees=f)
        except Exception as e:
            if 'Rate limit' not in str(e):raise
            time.sleep(62)
            h=c.write_contract(**call,fees=f)
        return record(c,h,('reject-' if invalid else '')+(method if method!='act' else args[1]),invalid,final)
    def act(c,action,text='',**options):
        return send(c,'act',[key,action,text],**options)
    amount=10**16
    if auto:
        code=Path('verified.py').read_bytes()
        assert sha256(code).hexdigest()==json.loads(Path('verified-network.json').read_text())['sha256']
        h=buyer.deploy_contract(code=code,args=[],fees=fees(buyer.estimate_transaction_fees()))
        addr=record(buyer,h,'deploy')['data']['contract_address']
    else:
        addr=json.loads(Path('writing-network.json').read_text())['address']
    data.update(address=addr,initial=balance())
    if auto:send(buyer,'publish',[key],amount)
    else:
        brief,criteria,answer,n=tasks[name]
        send(buyer,'publish',[nonce,name,'StudioNet QA / '+name,brief,criteria,1],amount)
    act(seller,'take')
    if auto:
        act(seller,'deliver','Wrong translation',invalid=True)
        data['negative']=read()
        assert data['negative']['stage']=='Funded'
    else:
        act(seller,'deliver',answer)
        if n==1:
            act(buyer,'dispute','The second requirement was omitted.')
            act(seller,'reply','I delivered only the first requirement.')
    for entry in data['steps']:
        if entry['state']!='finalized':
            r=wait(buyer,entry['tx'])
            entry.update(state='finalized',outcome=r['lifecycle']['outcome'],execution=r['txExecutionResultName'])
    data['before']=balance()
    save()
    if auto:act(seller,'deliver','我们的团队测试了12份 GenLayer 合约，并完成了3次审查。',final=True)
    else:act(buyer,'approve' if n==2 else 'resolve',final=True)
    result=read()
    data.update(after=balance(),result=result)
    net=data['after']['worker']-data['before']['worker']
    due=amount if auto else amount*n//2
    data.update(net=net,passed=result['stage']=='Closed' and result['seller']==b and int(result['sellerPaid'])==due and int(result['buyerRefund'])==amount-due and (0<net<=due if auto else net==due))
    save()
    print(name,data['passed'],net)
if __name__=='__main__':
    with ThreadPoolExecutor(2) as pool:
        jobs=[pool.submit(run,k) for k in ['Auto','Summary','Copywriting','FAQ','Editing']]
        for j in jobs:
            try:j.result()
            except Exception:print_exc(limit=2)

