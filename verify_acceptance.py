"""Read-only acceptance report. Use --live to compare current contract state."""
import json, sys
from pathlib import Path

def check(ok, name):
    if not ok:
        raise ValueError(name)

live = '--live' in sys.argv
if live:
    from genlayer_py import create_account, create_client
    from genlayer_py.chains import studionet
    client = create_client(chain=studionet, account=create_account())
ids = set()
for name in ('Auto','y-3','y-4','Summary','FAQ','Copywriting','Editing'):
    d = json.loads(Path('acceptance-final', name+'.json').read_text())
    result = d['result']
    auto = name in ('Auto','y-3','y-4')
    split = name in ('Summary','FAQ')
    steps = ['deploy','publish','take','reject-deliver','deliver'] if auto else ['publish','take','deliver'] + (['dispute','reply','resolve'] if split else ['approve'])
    check([s['step'] for s in d['steps']]==steps,name)
    for s in d['steps']:
        check(s['tx'] not in ids and s['state']=='finalized' and s['outcome']=='accepted',s['tx'])
        ids.add(s['tx'])
        expected = 'FINISHED_WITH_ERROR' if s['step']=='reject-deliver' else 'FINISHED_WITH_RETURN'
        check(s['execution']==expected,s['tx'])
    check(result['stage']=='Closed' and result['buyer']==d['buyer'] and result['seller']==d['worker']!=d['buyer'],name)
    total = int(result['amount'])
    due = total//2 if split else total
    check(total>0 and int(result['sellerPaid'])==due and int(result['buyerRefund'])==total-due,name)
    check(d['before']['contract']-d['after']['contract']==total,name)
    net = d['after']['worker']-d['before']['worker']
    check(net==d['net'] and (0<net<=due if auto else net==due),name)
    if auto: check(d['negative']['stage']=='Funded',name)
    if split: check(result['grades']=='PF',name)
    if live:
        actual = client.read_contract(address=d['address'],function_name='get_deal',args=[d['key']])
        check(json.loads(actual)==result,name)
    print(name,'PASS',net)
check(len(ids)==35,'transaction count')
print('35 distinct finalized transactions including three expected execution errors')
