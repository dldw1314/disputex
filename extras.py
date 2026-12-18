# v0.4.0
# { "Depends": "py-genlayer:kzybg95x1gn21dw72m7hyg0maaap04n4nx55j9yt6fkdqxtz6bz0" }
import genlayer as gl
from genlayer.types import Address, u256
from genlayer.storage import TreeMap
import json
from datetime import datetime, timezone
import re

DAY = 86400

def now():
    return int(datetime.now(timezone.utc).timestamp())

def require(ok):
    if not ok:
        raise gl.vm.UserError("Invalid action, role, time or terms")
import html

def original(handle, ident):
    url="https://publish.twitter.com/oembed?url=https://twitter.com/"+handle+"/status/"+ident
    try:
        response=gl.nondet.web.get(url)
        data=json.loads(response.body.decode("utf-8"))
        if response.status!=200 or not re.fullmatch(r"https://(?:twitter|x)[.]com/"+handle+"/status/"+ident,data["url"].lower()):
            return ""
        match=re.search(r"<p[^>]*>(.*?)</p>",data["html"],re.S)
        # X can omit whitespace between a shortened URL and a hashtag link.
        body=re.sub(r"<br\b[^>]*>", " ", match[1], flags=re.I)
        body=re.sub(r"</a>\s*(?=<a\b)", " ", body, flags=re.I)
        return " ".join(html.unescape(re.sub("<[^>]+>","",body)).split())
    except Exception:
        return ""

def clean(text):
    return re.sub(r"[\s。,.，！!]+","",text)

class VerifiedTasks(gl.contract.Contract):
    owner: Address
    deals: TreeMap[str,str]
    used: TreeMap[str,str]

    def __init__(self):
        self.owner=gl.message.sender_address

    @gl.public.view
    def get_deal(self,key:str)->str:
        return self.deals[key] if key in self.deals else ""

    @gl.public.view
    def listings(self)->str:
        return json.dumps([json.loads(self.deals[k]) for k in ["y-1","y-2","y-3","y-4"] if k in self.deals])

    @gl.public.write.payable
    def publish(self):
        require(gl.message.sender_address==self.owner and "y-1" not in self.deals and gl.message.value==300000000000000000)
        for key,title,brief,required in [
            ("y-1","Share your take on GenLayer","Write a public X post about GenLayer.","#GenLayer"),
            ("y-2","Introduce DisputeX on X","Write a public X post about DisputeX.","#DisputeX"),
            ("y-3","Translate a welcome message","Welcome to GenLayer!","欢迎来到GenLayer！"),
            ("y-4","Translate a task update","The task is complete.","任务已完成。")]:
            tweet=key in ["y-1","y-2"]
            criteria=["Include "+required+" and your task code as separate words."] if tweet else ["Translate into Simplified Chinese: "+required]
            self.deals[key]=json.dumps(dict(key=key,category="Tweet" if tweet else "Translation",buyer=str(self.owner).lower(),seller="",stage="Open",deadline=now()+30*DAY,days=1,amount=str(50000000000000000 if tweet else 100000000000000000),title=title,brief=brief,criteria=criteria,required=required))

    @gl.public.write
    def inspect_post(self,handle:str,ident:str)->str:
        require(re.fullmatch("[a-z0-9_]{1,15}",handle) and re.fullmatch("[0-9]{1,20}",ident))
        return gl.eq_principle.strict_eq(lambda:original(handle,ident))

    @gl.public.write
    def act(self,key:str,action:str,text:str):
        d=json.loads(self.deals[key])
        sender=str(gl.message.sender_address).lower()
        require(d["stage"]!="Closed" and len(text)<=240)
        tweet=key in ["y-1","y-2"]
        if action=="take":
            require(sender!=d["buyer"] and (d["stage"]=="Open" or now()>=d["deadline"]))
            if tweet:
                require(re.fullmatch("[a-z0-9_]{1,15}",text))
                d.update(handle=text,code="DX"+key[-1]+sender[-8:]+str(now()))
            d.update(stage="Funded",seller=sender,deadline=now()+DAY,started=now())
        elif action=="deliver":
            require(d["stage"]=="Funded" and sender==d["seller"] and now()<d["deadline"])
            if tweet:
                handle=d["handle"]
                match=re.fullmatch(r"https://(?:www[.])?(?:twitter|x)[.]com/"+handle+r"/status/([0-9]{15,20})",text.lower())
                require(match)
                ident=match[1]
                require(ident not in self.used and ((int(ident)>>22)+1288834974657)//1000>=d["started"])
                post=gl.eq_principle.strict_eq(lambda:original(handle,ident))
                tokens=post.lower().split()
                require(d["required"].lower() in tokens and d["code"].lower() in tokens)
                self.used[ident]=key
                d["post"]=post
            else:
                require(clean(text)==clean(d["required"]))
            d.update(stage="Closed",delivery=text,reason="Verified",sellerPaid=d["amount"],buyerRefund="0",closed=now())
            gl.chain.Account(gl.message.sender_address).emit_transfer(u256(int(d["amount"])))
        else:
            require(False)
        self.deals[key]=json.dumps(d)
