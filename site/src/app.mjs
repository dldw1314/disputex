import {createClient,isSuccessful} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {assertStudioSigner,switchToStudio,walletAddress} from './wallet.mjs';
const $=id=>document.getElementById(id);
import config from '../dist/network.json';
const {address}=config;
import market from '../dist/market.json';
const automatic=id=>/^v2-(x-(tweet|translation)|y-[1-4])$/.test(id);
import writing from '../dist/writing.json';
const onchain=id=>id.replace(/^v2-/,'').replace(/^w-/,'m-');
const target=id=>id.startsWith('w-')?writing.address:automatic(id)?market.auto[onchain(id)[0]]:id.startsWith('m-')?market.address:address;
const client=createClient({chain:studionet});
const providers=new Map();
let provider,user,busy=false,deal,key=location.hash.slice(1);
const prefix='dx:'+address;
const load=(name,fallback)=>{
 try{return JSON.parse(localStorage.getItem(prefix+name)||'null')??fallback}
 catch{return fallback}
};
const save=(name,v)=>localStorage.setItem(prefix+name,JSON.stringify(v));
let pending=load('pending',null);
if(pending && (!/^0x[a-f0-9]{64}$/i.test(pending.hash)||!automatic(pending.id)&&!/^(?:[wm]-)?0x[a-f0-9]{40}-[a-f0-9]{32}$/.test(pending.id)))pending=null;
const gen=x=>(BigInt(x)/10n**18n)+'.'+(BigInt(x)%10n**18n).toString().padStart(18,'0').replace(/0+$/,'').padEnd(1,'0');
const policy='Public text only. No attachments or external links are reviewed. Accept and fund within 7 days of creation. The seller has the agreed delivery window from funding. No delivery by then allows a refund. After delivery, the buyer has 48 hours to dispute before the seller can claim payment. The seller has 48 hours to respond. Once they reply or time expires, either party can request GenLayer review. Each passed requirement earns an equal share. If unclear, either party can trigger a 50/50 split after 7 days. If arbitration stalls, the same option opens 7 days after the reply window. Timeouts require a transaction. Test network fees apply.';
const marketPolicy=policy.replace('Accept and fund within 7 days of creation.','Claims close after 7 days. The publisher can cancel an unclaimed listing even after expiry.').replace('from funding','from claim');
$('policy').textContent=marketPolicy;
function el(tag,text,parent=$('content')){
 const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;
}
function notify(text){
 $('status').textContent=text;
 if(text)$('status').scrollIntoView({block:'nearest'});
}
async function guard(fn){
 if(busy)return;
 busy=true;
 try{await fn()}catch(e){notify(e.shortMessage||e.message||'Request failed')}
 finally{busy=false;$('resume').hidden=!pending}
}
const identities=new Map();
let epoch=0;
function disconnect(){
 epoch++;
 try{localStorage.removeItem(prefix+'session')}catch{}
 provider?.removeListener?.('accountsChanged',disconnect);
 provider?.removeListener?.('disconnect',disconnect);
 provider=user=null;
 $('wallet').textContent='Connect wallet';
 if(!$('create').hidden){$('create').hidden=true;$('home').hidden=false;}
 if(deal)render();else draw();
}
window.addEventListener('eip6963:announceProvider',e=>{
 if(e.detail?.provider?.request){
  providers.set(e.detail.provider,e.detail.info.name);
  identities.set(e.detail.provider,e.detail.info.rdns||e.detail.info.name);
  if(!user&&!busy)restore();
 }
});
function choicesForPage(){
 const choices=new Map(providers);
 if(!choices.size)for(const p of window.ethereum?.providers||[window.ethereum]){
  if(p?.request)choices.set(p,p.isRabby?'Rabby':p.isMetaMask?'MetaMask':'Browser wallet');
 }
 return choices;
}
async function restore(){
 const saved=load('session',null),start=epoch;
 if(!saved||user)return;
 const matches=[...choicesForPage()].filter(([p,name])=>(identities.get(p)||name)===saved.wallet);
 if(matches.length!==1)return;
 const p=matches[0][0];
 try{
  const account=walletAddress(await p.request({method:'eth_accounts'}));
  if(!user&&start===epoch&&account?.toLowerCase()===saved.account)attach(p,account);
 }catch{}
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('storage',e=>{if(e.key===prefix+'session'&&user&&load('session',null)?.account!==user)disconnectLocal()});
function disconnectLocal(){
 provider?.removeListener?.('accountsChanged',disconnect);
 provider?.removeListener?.('disconnect',disconnect);
 provider=user=null;
 $('wallet').textContent='Connect wallet';
 if(!$('create').hidden){$('create').hidden=true;$('home').hidden=false;}
 if(deal)render();else draw();
}
async function connect(){
 epoch++;
 if(user)return;
 window.dispatchEvent(new Event('eip6963:requestProvider'));
 const dialog=$('picker'),list=dialog.querySelector('div');
 list.replaceChildren();
 const choices=choicesForPage();
 if(!choices.size)throw Error('Install a browser wallet to continue.');
 const p=await new Promise((resolve,reject)=>{
   let selected;
   for(const [wallet,name] of choices) el('button',name,list).onclick=()=>{selected=wallet;dialog.close()};
   dialog.querySelector(':scope > button').onclick=()=>dialog.close();
   dialog.onclose=()=>selected?resolve(selected):reject(Error('Connection canceled.'));
   dialog.showModal();
 });
 const account=walletAddress(await p.request({method:'eth_requestAccounts'}));
 if(!account)throw Error('Select an account.');
 await switchToStudio(p);
 await assertStudioSigner(p,account);
 try{save('session',{account:account.toLowerCase(),wallet:identities.get(p)||choices.get(p)})}catch{}
 attach(p,account);
 notify('');
}
function attach(p,account){
 user=account.toLowerCase();provider=p;
 p.on?.('accountsChanged',disconnect);p.on?.('disconnect',disconnect);
 $('wallet').textContent=user.slice(0,6)+'…'+user.slice(-4)+' · Disconnect';
 if(deal)render();else draw();
}
$('wallet').onclick=()=>guard(user?disconnect:connect);
async function read(id){
 const raw=await client.readContract({address:target(id),functionName:'get_deal',args:[onchain(id)]});
 if(!raw)throw Error('Deal not found. Check the link or try again.');
 return JSON.parse(raw);
}
async function open(id){
 if(!automatic(id)&&!/^(?:[wm]-)?0x[a-f0-9]{40}-[a-f0-9]{32}$/.test(id))throw Error('Invalid deal ID.');
 key=id;deal=await read(id);
 history.replaceState(null,'','#'+id);
 $('home').hidden=$('create').hidden=true;$('detail').hidden=false;
 render();
}
async function track(){
 const {hash,id}=pending;
 notify('Waiting for finality… ');
 el('a','View transaction ↗',$('status')).href='https://explorer-studio.genlayer.com/transactions/'+hash;
 const r=await client.waitForTransactionReceipt({hash,waitUntil:'finalized',interval:9000,retries:45});
 if(r.lifecycle?.state!=='finalized')throw Error('Still pending. Check again shortly.');
 if(!isSuccessful(r)){
   pending=null;save('pending',null);throw Error('Transaction failed: '+hash);
 }
 await open(id);
 pending=null;save('pending',null);
 notify('Finalized · ');
 el('a','View transaction ↗',$('status')).href='https://explorer-studio.genlayer.com/transactions/'+hash;
}
async function send(id,functionName,args,value=0n){
 if(pending)throw Error('Check the pending transaction first.');
 const account=user,p=provider;
 if(!account)throw Error('Connect the correct wallet first.');
 await assertStudioSigner(p,account);
 const writer=createClient({chain:studionet,account,provider:p});
 notify('Estimating StudioNet fees…');
 const {distribution,feeValue,messageAllocations}=await writer.estimateTransactionFees();
 const fees={distribution,feeValue,messageAllocations};
 const call={address:target(id),functionName,args:functionName==='act'?[onchain(id),...args.slice(1)]:args,value,fees};
 try{await writer.simulateWriteContract(call)}
 catch(e){throw Error(automatic(id)?'Check your submission, handle, task code and public post availability. No transaction sent.':'Preview failed. Refresh the deal and check your role and test balance. No transaction sent.')}
 await assertStudioSigner(p,account);
 if(user!==account || provider!==p)throw Error('Wallet changed.');
 notify('Review the transaction in your wallet.');
 let hash;
 try{hash=await writer.writeContract(call)}
 catch(e){
   if([e,e.cause,e.cause?.cause].some(x=>x?.code===4001))throw Error('Signature declined. No transaction sent.');
   throw Error('Wallet request interrupted. Check wallet activity before retrying.');
 }
 pending={hash,id};try{save('pending',pending)}catch{notify('Keep this page open. Transaction '+hash)}
 await track();
}
function localTime(seconds){
 return new Date(seconds*1000).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'long',hour12:false});
}
function updateTimer(node){
 const left=Math.ceil(Number(node.dataset.until)-Date.now()/1000);
 const clock=[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0')).join(':');
 const text=left>0?'Review ends in '+clock:'Review period ended';
 if(node.textContent!==text)node.textContent=text;
 node.classList.toggle('ready',left<=0);
}
function timer(parent,d){
 const node=el('strong','',parent);
 node.dataset.until=d.deadline;
 node.className='countdown';
 updateTimer(node);
}
let nextCheck=0;
async function tick(){
 document.querySelectorAll('[data-until]').forEach(updateTimer);
 const panel=$('review');
 if(!panel||busy||pending||Date.now()<nextCheck||deal?.stage!=='Review')return;
 const id=key;
 const expired=Date.now()>=deal.deadline*1000;
 if(expired===panel.classList.contains('ready'))return;
 nextCheck=Date.now()+15000;
 const draft=$('content').querySelector('textarea')?.value;
 try{
  const fresh=await read(id);
  if(panel!==$('review')||busy||pending||id!==key)return;
  deal=fresh;
  render();
  const input=$('content').querySelector('textarea');
  if(input&&draft)input.value=draft;
 }catch{panel.querySelector('p').textContent='Checking settlement status. Retrying in 15 seconds…'}
}
setInterval(tick,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
function render(){
 const d=deal, buyer=user===d.buyer,seller=user===d.seller;
 const stage=d.stage,late=Date.now()>=d.deadline*1000;
 $('content').replaceChildren();
 {
   el('h2',d.title);
   el('small',buyer?'Your role · Publisher':seller?'Your role · Worker':'Read-only view');
   if(stage==='Closed')splitBar($('content'),d);
 }
 el('span',automatic(key)?'Auto-check':'Publisher review · 48h').className='mode';
 let review;
 if(stage==='Review'){
   review=el('section','');review.id='review';
   review.classList.toggle('ready',late);
   timer(review,d);
   el('div','Claim window opens · '+localTime(d.deadline),review);
   el('p',late?(seller?'Confirm in your wallet to collect '+gen(d.amount)+' test GEN.':buyer?'You can release the reward now.':'Connect the worker wallet to claim the reward.'):'If the publisher approves, payment is released earlier. Without a dispute, the worker can claim after the countdown.',review);
 }
 const box=el('article','');
 el('label',stage+' · '+gen(d.amount)+' test GEN',box);
 if(d.brief){el('label',d.category+' · Task brief',box);el('pre',d.brief,box)}
 for(const role of ['buyer','seller'])el('pre',role.toUpperCase()+'   '+(d[role]||'Unassigned'),box);
 el('p',d.days+(d.category?' days after claim':' days to deliver after funding')+(['Closed','Cancelled'].includes(stage)?'':' · Stage deadline '+new Date(d.deadline*1000).toLocaleString()),box);
 el('h3',automatic(key)?'Auto-check · All requirements must pass':'Requirements · equal shares',box);
 d.criteria.forEach((c,i)=>{
  const grade=d.grades?.[i];
  const line=el('div','',box);line.className='criterion '+(grade||'');
  el('strong',(grade?({P:'✓ Met',F:'✕ Failed',U:'? Unclear'})[grade]:i+1)+' · '+c,line);
  const word=/^Include the exact word ([A-Za-z]+)\.$/.exec(c)?.[1];
  if(word && grade){
   const present=(d.delivery.match(/[A-Za-z]+/g)||[]).includes(word);
   el('div','Text check · “'+word+'” '+(present?'appears in':'is missing from')+' the delivery.',line);
  }
 });
 if(d.grades){
  const passed=[...d.grades].filter(g=>g==='P').length;
  el('p',d.reason==='Consensus'?
   passed+' of '+d.criteria.length+' passed. The seller earns one equal share per pass. Text checks are local observations, not validator reasoning.':
   'Review was inconclusive. No automatic merit-based award.',box);
 }
 for(const k of ['delivery','objection','reply'])if(d[k]){el('label',k.toUpperCase(),box);el('pre',d[k],box)}
 if(d.reason)el('h3',d.reason+' · Seller '+gen(d.sellerPaid)+' / Buyer '+gen(d.buyerRefund)+' GEN',box);
 el('button','Copy task link',box).onclick=()=>guard(async()=>{await navigator.clipboard.writeText(location.href);notify('Link copied.')});
 el('button','Refresh',box).onclick=()=>guard(()=>open(key));
 const timeline=el('section','');
 timeline.className='timeline';
 el('h3','Task timeline',timeline);
 const names={create:'Agreement created',accept:'Seller accepted',fund:'Escrow funded',deliver:'Text delivered',dispute:'Buyer disputed',reply:'Seller replied',resolve:'Consensus finalized',approve:'Buyer released payment',refund:'Seller refunded buyer'};
 const events=d.category?['Published & funded']:['Agreement created'];
 if(d.category && d.seller)events.push('Task claimed');
 if(!d.category&&!['Offered','Cancelled'].includes(stage))events.push(names.accept);
 if(!d.category&&!['Offered','Accepted','Cancelled'].includes(stage))events.push(names.fund);
 if(d.delivery)events.push(names.deliver);
 if(d.objection)events.push(names.dispute);
 if(d.reply)events.push(names.reply);
 if(d.grades)events.push(d.grades.includes('U')?'Review inconclusive':'Consensus finalized');
 if(d.reason)events.push('Settled · '+d.reason);
 if(stage==='Cancelled')events.push('Cancelled');
 events.forEach(x=>el('div','✓　'+x,timeline));
 if(automatic(key)){
  const tweet=d.category==='Tweet';
  if(d.post)el('pre',d.post,box);
  if(stage==='Closed')return;
  el('p','Claim for 24 hours. After expiry another wallet can take over. Verification pays the full reward when finalized. Test fees apply.',box);
  if(tweet)el('p','Your X handle, public post and wallet will be linked publicly. Use a new public post, not a reply. If X cannot be read, retry later.',box);
  else el('pre','Accepted wording: '+(d.required||'我们的团队测试了12份 GenLayer 合约，并完成了3次审查。'),box);
  if(!user){el('button',stage==='Open'||late?'Connect to claim':'Connect wallet').onclick=()=>guard(connect);return}
  const take=stage==='Open'||late;
  if(!take&&!seller){el('p','Already claimed by another wallet.');return}
  let input;
  if(!take||tweet){
   if(!take&&tweet){
    el('label','Post as @'+d.handle+' · Include this exact code',box);
    el('pre',d.code,box);
    const example=onchain(key)==='x-tweet'?'Explore Intelligent Contracts with @GenLayer #GenLayer ':d.required+' ';
    el('p','Required text: '+example+d.code,box);
   }
   input=el('textarea','');
   input.placeholder=take?'Your X handle, e.g. @name':tweet?'Paste the public X post URL':'Enter your Chinese translation';
   input.maxLength=240;input.setAttribute('aria-label',input.placeholder);
  }
  const button=el('button',take?'Claim task':'Verify & collect reward');
  button.className='primary';
  button.onclick=()=>guard(async()=>{
   let text=input?.value.trim()||'';
   if(tweet&&take){
    text=text.replace(/^@/,'').toLowerCase();
    if(!/^[a-z0-9_]{1,15}$/.test(text))throw Error('Enter your X handle.');
   }else if(!take&&tweet){
    const match=text.match(/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/(\w+)\/status\/(\d{15,20})(?:[?#].*)?$/i);
    if(!match||match[1].toLowerCase()!==d.handle)throw Error('Use a public post from @'+d.handle+'.');
    text='https://x.com/'+d.handle+'/status/'+match[2];
   }else if(!take&&!text)throw Error('Enter your translation first.');
   if(confirm(take?'Claim this public task for 24 hours?':'Verify this public submission on StudioNet?'))await send(key,'act',[key,take?'take':'deliver',text]);
  });
  return;
 }
 const rules=el('details','',box);el('summary','Settlement rules',rules);el('p',d.category?marketPolicy:policy,rules);
 
 if(stage==='Open'&&seller===false&&d.category&&d.brief.includes('No manual review'))el('p','Sample task · Return 48 hours after delivery and choose Claim reward.');
 if(['Closed','Cancelled'].includes(stage))return;

 if(stage==='Open'&&!buyer&&!late){const take=el('button',user?'Claim task':'Connect to claim');take.className='primary';take.onclick=()=>guard(async()=>{if(!user){await connect();if(user===d.buyer)return}if(confirm('Accept the public task terms and start the delivery window?'))await send(key,'act',[key,'take',''])});return}
 if(stage==='Open'&&late&&!buyer){el('p','This listing has expired.');return}
 if(!buyer&&!seller){el('p','Connect a party wallet to take action.');return}
 let input;
 function action(name,label,description){
  if(description){input=el('textarea','');input.placeholder=description;input.setAttribute('aria-label',description);input.maxLength=2000}
  const btn=el('button',label,name==='timeout'&&review?review:$('content'));btn.className=['cancel','refund','approve'].includes(name)?'secondary':'primary';
  btn.onclick=()=>guard(async()=>{
   const text=description?input.value.trim():'';
   if(description&&!text)throw Error(description);
   if(!confirm(label+'? This is a public StudioNet transaction.'))return;
   await send(key,name==='fund'?'fund':'act',name==='fund'?[key]:[key,name,text],name==='fund'?BigInt(d.amount):0n);
  });
 }
 if(stage==='Open'&&buyer)action('cancel','Cancel & refund');
 if(stage==='Offered'&&seller&&!late)action('accept','Accept terms');
 if(stage==='Accepted'&&buyer&&!late)action('fund','Fund '+gen(d.amount)+' test GEN');
 if(['Offered','Accepted'].includes(stage))action('cancel','Cancel deal');
 if(stage==='Funded'&&seller&&!late)action('deliver','Submit delivery','Paste the complete text delivery.');
 if(stage==='Review'&&buyer&&!late)action('dispute','Open dispute','Explain which requirements were missed.');
 if(stage==='Disputed'){
  if(!d.reply&&!late&&seller)action('reply','Submit final reply','Respond with your evidence.');
  if(d.reply||late)action('resolve','Request binding review');
  if(Date.now()>=(d.deadline+604800)*1000)action('fallback','Split equally');
 }
 if(['Review','Disputed','Unclear'].includes(stage)&&buyer)action('approve','Release all to seller');
 if(['Funded','Review','Disputed','Unclear'].includes(stage)&&seller)action('refund','Refund buyer');
 if(late&&['Funded','Review','Unclear'].includes(stage))action('timeout',({Funded:'Refund buyer',Review:seller?'Claim reward':'Pay seller',Unclear:'Split equally'})[stage]);
}
$('resume').onclick=()=>guard(track);
$('resume').hidden=!pending;
$('new').onclick=()=>guard(async()=>{
 await connect();
 if(!user)return;
 $('create').reset();
 window.scrollTo(0,0);
 $('home').hidden=true;
 $('create').hidden=false;
});
$('create').onsubmit=e=>{
 e.preventDefault();
 const data=new FormData(e.target);
 guard(async()=>{
  const terms=data.get('terms').split('\n').map(x=>x.trim()).filter(Boolean);
  if(!terms.length||terms.length>5||terms.some(t=>t.length<3||t.length>240)||new Set(terms.map(x=>x.toLowerCase())).size!==terms.length)throw Error('Enter 1–5 distinct requirements of 3–240 characters.');
  const brief=data.get('brief').trim(),title=data.get('title').trim();
  if(!title||brief.length<3)throw Error('Add a title and a complete brief.');
  await connect();
  const nonce=crypto.randomUUID().replaceAll('-','');
  const amount=BigInt(Math.round(Number(data.get('amount'))*10000))*10n**14n;
  if(!confirm('Publish publicly and lock '+gen(amount)+' test GEN?'))return;
  await send((['Tweet','Translation'].includes(data.get('category'))?'m-':'w-')+user+'-'+nonce,'publish',[nonce,data.get('category'),title,brief,terms,Number(data.get('days'))],amount);
 });
};
function splitBar(parent,d){
 const pct=Number(BigInt(d.sellerPaid)*100n/BigInt(d.amount));
 const bar=el('div','',parent);bar.className='bar';
 el('div','',bar).style.width=pct+'%';
 const labels=el('div','',parent);labels.className='row shares';
 el('span','Seller '+pct+'%',labels);el('span','Buyer '+(100-pct)+'%',labels);
}
let rows=[],tab='Marketplace',loading=false;
const active=d=>automatic(d.key)?d.stage==='Open'||(d.stage==='Funded'&&Date.now()>=d.deadline*1000):!market.retired.includes(d.key)&&d.stage==='Open'&&Date.now()<d.deadline*1000;
function draw(){
 
 $('heading').textContent=tab==='Marketplace'?'Available tasks':tab;
 const panel=$('tasks');panel.replaceChildren();
 if(tab==='Marketplace'&&!rows.some(active))el('p','No open tasks right now. Post a new one or explore past tasks below.',panel);
 if(tab.startsWith('My')&&!user){el('button','Connect wallet',panel).onclick=()=>guard(connect);return}
 const filtered=rows.filter(d=>tab==='My tasks'?d.seller===user:tab==='My listings'?d.buyer===user:active(d));
 filtered.sort((a,b)=>Number(active(b))-Number(active(a)));
 for(const d of filtered){
  const card=el('a','',panel);card.href='./?task=1#'+d.key;card.className='task';
  el('span',({Tweet:'✎',Translation:'文',Copywriting:'Aa',Summary:'≡',Editing:'✐',FAQ:'?'})[d.category],card).className='symbol '+d.category;
  const l=el('div','',card);
  el('small',(automatic(d.key)?'Auto-check · ':'Publisher review · ')+d.category+'  ·  '+d.days+(d.days===1?' day':' days')+' to deliver',l);
  el('strong',d.title,l);
  if(d.stage==='Review'){
    timer(l,d);
    el('span','Claim from '+localTime(d.deadline),l);
  }else el('span',active(d)?(automatic(d.key)?'Open':'Claim by '+new Date(d.deadline*1000).toLocaleDateString()):d.stage==='Open'?'Expired':d.stage==='Funded'?'In progress':d.stage,l);
  const r=el('div','',card);el('b',gen(d.amount)+' GEN',r);
  el('small',d.stage==='Review'&&d.seller===user?'Review status →':active(d)&&user!==d.buyer?'View task →':'Details →',r);
 }
 if(!filtered.length&&tab!=='Marketplace')el('p','No matching tasks yet.',panel);
}
async function refresh(){
 if(loading)return;
 loading=true;$('refresh').disabled=true;
 try{
  async function pageList(contract,kind){
   let cursor=0;const found=[];
   do{
    const page=JSON.parse(await client.readContract({address:contract,functionName:'listings',args:[cursor]}));
    for(const d of page.items)found.push({...d,key:kind+d.key.slice(1)});
    cursor=page.next;
   }while(cursor);
   return found;
  }
  const lists=await Promise.allSettled([pageList(market.address,'m'),pageList(writing.address,'w')]);
  const found=lists.flatMap(r=>r.status==='fulfilled'?r.value:[]);
  if(lists.some(r=>r.status==='rejected'))notify('Some listings could not load. Refresh to retry.');
  const extra=await Promise.allSettled(Object.values(market.auto).map(async addr=>{
   const items=JSON.parse(await client.readContract({address:addr,functionName:'listings',args:[]}));
   return items.map(d=>({...d,key:'v2-'+d.key}));
  }));
  rows=[...extra.flatMap(x=>x.status==='fulfilled'?x.value:[]),...found];draw();
  if(extra.some(x=>x.status==='rejected'))notify('Some samples could not load. Refresh to retry.');

 }catch(e){$('tasks').textContent='StudioNet unavailable. Refresh to retry.'}
 finally{loading=false;$('refresh').disabled=false}
}
$('refresh').onclick=refresh;
for(const button of document.querySelectorAll('[data-tab]'))button.onclick=()=>{
 tab=button.dataset.tab;
 for(const item of document.querySelectorAll('[data-tab]'))item.setAttribute('aria-pressed',String(button===item));
 draw();
};
for(const button of document.querySelectorAll('[data-type]'))button.onclick=()=>{
 $('create').reset();
 const f=$('create').elements,tweet=button.dataset.type==='Tweet';
 const sample={
 Copywriting:['Write a product introduction','Introduce a reusable water bottle with a 500 ml capacity and a steel body.',['Write 40–60 words.','Mention the 500 ml capacity.','Mention the steel body.']],
 Summary:['Summarize a release announcement','Our app now supports offline notes. Cloud sync is coming in June. Current users can upgrade for free.',['Use one sentence.','Mention offline notes and free upgrades.','Describe cloud sync as upcoming.']],
 Editing:['Proofread a short email','Correct this email: We has received you order. It ship on Friday.',['Correct grammar and spelling.','Keep the Friday shipping date.']],
 FAQ:['Create a short FAQ','Support is available Monday to Friday. Returns are accepted for 14 days.',['Write two question and answer pairs.','Include support days.','Include the return window.']]
 }[button.dataset.type];
 if(sample){
   f.category.value=button.dataset.type;
   f.title.value=sample[0];f.brief.value=sample[1];f.terms.value=sample[2].join('\n');
   return;
 }
 f.category.value=button.dataset.type;
 f.title.value=tweet?'Write a GenLayer tweet':'Translate a product update';
 f.brief.value=tweet?'Write one English promotional tweet introducing GenLayer Intelligent Contracts. Submit the draft only.':'Translate into Simplified Chinese: GenLayer supports 12 languages and connects 3 communities.';
 f.terms.value=(tweet?['Write in English.','Include @GenLayer.','Include #GenLayer.','Use at most 280 characters.','Describe Intelligent Contracts.']:['Use Simplified Chinese.','Keep GenLayer unchanged.','Keep all numbers.','Translate every clause.']).join('\n');
 f.amount.value=tweet?'0.05':'0.10';f.days.value=tweet?1:3;
};
window.dispatchEvent(new Event('eip6963:requestProvider'));
void restore();
if(/^(x-(tweet|translation)|y-[1-4])$/.test(key)){
 key='';
 history.replaceState(null,'',location.pathname);
 notify('This sample has been retired. Choose a new task below.');
}
if(!key)refresh();
if(key)guard(()=>open(key));
for(const id of ['new','wallet'])$(id).disabled=false;
