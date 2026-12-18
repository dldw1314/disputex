from pathlib import Path
from types import SimpleNamespace as N
import json
class Write:
    payable=staticmethod(lambda f:f)
    def __call__(self,f):return f
owner='0x'+'1'*40
worker='0x'+'2'*40
msg=N(sender_address=owner,value=300000000000000000)
pay=[]
gl=N(message=msg,vm=N(UserError=ValueError),public=N(view=lambda f:f,write=Write()),contract=N(Contract=object),eq_principle=N(strict_eq=lambda f:f()),chain=N(Account=lambda a:N(emit_transfer=lambda v:pay.append((a,v)))))
def rejects(fn,*args):
    try:fn(*args)
    except ValueError:return
    raise AssertionError(args)
for name in ['verified','extras']:
    env=dict(gl=gl,Address=str,u256=int,TreeMap=dict)
    exec(Path(name+'.py').read_text(encoding='utf-8').split('from genlayer.storage import TreeMap')[1],env)
    def parse(body):
        data=dict(url='https://x.com/testuser/status/123',html='<p>'+body+'</p>')
        gl.nondet=N(web=N(get=lambda url:N(status=200,body=json.dumps(data).encode())))
        return env['original']('testuser','123')
    assert parse('<a>url</a><a>#GenLayer</a><br><br>DX123')=='url #GenLayer DX123'
    assert parse('Intelligent<BR />Contracts<br/>Test&amp;Co')=='Intelligent Contracts Test&Co'
    assert parse('prefix<a>#GenLayer</a>DX123')=='prefix#GenLayerDX123'
    env['now']=lambda:1797505000
    msg.sender_address=owner
    obj=env['VerifiedTasks']()
    obj.used={}
    obj.deals={}
    if name=='extras':obj.publish()
    else:
        for k in ['x-tweet','x-translation']:obj.publish(k)
    for key in obj.deals:
        msg.sender_address=worker
        obj.act(key,'take','testuser')
        rejects(obj.act,key,'take','testuser')
        d=json.loads(obj.get_deal(key))
        if d['category']=='Tweet':
            url='https://x.com/testuser/status/'+str(((env['now']()+1)*1000-1288834974657)<<22 | len(pay))
            env['original']=lambda h,i:'no code'
            rejects(obj.act,key,'deliver',url)
            env['original']=lambda h,i:'@GenLayer Intelligent Contracts #GenLayer #DisputeX '+d['code']
            rejects(obj.act,key,'deliver',url.replace('testuser','other'))
            obj.act(key,'deliver',url)
        else:
            rejects(obj.act,key,'deliver','wrong')
            obj.act(key,'deliver',d.get('required','我们的团队测试了12份 GenLayer 合约，并完成了3次审查。'))
        rejects(obj.act,key,'deliver','repeat')
        assert pay[-1]==(worker,int(d['amount']))
assert len(pay)==6
print('PASS: six simulated payouts and invalid submissions')
