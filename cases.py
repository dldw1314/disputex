import json
from pathlib import Path
root=Path('site/dist')
config=json.loads(Path('network.json').read_text())
cases=[]
for name,title,tag,summary in [
 ('approve','Full payment','Buyer approval','The buyer accepted the draft despite a missing word. No arbitration was needed.'),
 ('refund','Voluntary refund','Seller decision','The seller returned the entire deposit before delivering any work.'),
 ('split','Partial delivery','Consensus','The draft included Ocean but omitted Forest. One of two requirements passed.'),
 ('breach','Full refund','Consensus','The draft contained neither required word. Both checks failed.')]:
    log=json.loads(Path(name+'.json').read_text())
    assert log['contract']==config['address'] and log['passed']
    d=log['deal']
    assert d['stage']=='Closed' and int(d['buyerRefund'])+int(d['sellerPaid'])==int(d['amount'])
    if tag=='Consensus':assert d['grades']==('PF' if name=='split' else 'FF')
    for step in log['steps']:
        assert step['lifecycle']['state']=='finalized' and step['lifecycle']['outcome']=='accepted' and step['execution']=='FINISHED_WITH_RETURN'
    cases.append(dict(name=name,title=title,tag=tag,summary=summary,key=log['key'],steps=log['steps'],deal=d))
config['cases']=cases
(root/'network.json').write_text(json.dumps(config,indent=2))
print(len(cases),sum(len(c['steps']) for c in cases))
