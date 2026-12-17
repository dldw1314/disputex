import {createClient,isSuccessful} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {assertStudioSigner,switchToStudio,walletAddress} from './wallet.mjs';
const $=id=>document.getElementById(id);
import config from '../dist/network.json';
const {address,cases=[]}=config;
import market from '../dist/market.json';
const target=id=>id.startsWith('m-')?market.address:address;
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
if(pending && (!/^0x[a-f0-9]{64}$/i.test(pending.hash)||!/^(?:m-)?0x[a-f0-9]{40}-[a-f0-9]{32}$/.test(pending.id)))pending=null;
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
function disconnect(){
 provider?.removeListener?.('accountsChanged',disconnect);
 provider?.removeListener?.('disconnect',disconnect);
 provider=user=null;
 $('wallet').textContent='Connect wallet';
 if(deal)render();else draw();
}
window.addEventListener('eip6963:announceProvider',e=>{
 if(e.detail?.provider?.request)providers.set(e.detail.provider,e.detail.info.name);
});
async function connect(){
 if(user)return;
 window.dispatchEvent(new Event('eip6963:requestProvider'));
 const dialog=$('picker'),list=dialog.querySelector('div');
 list.replaceChildren();
 const choices=new Map(providers);
 if(!choices.size)for(const p of window.ethereum?.providers||[window.ethereum]){
  if(p?.request)choices.set(p,p.isRabby?'Rabby':p.isMetaMask?'MetaMask':'Browser wallet');
 }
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
 user=account.toLowerCase();provider=p;
 p.on?.('accountsChanged',disconnect);p.on?.('disconnect',disconnect);
 $('wallet').textContent=user.slice(0,6)+'…'+user.slice(-4)+' · Disconnect';
 if(deal)render();else draw();
 notify('');
}
$('wallet').onclick=()=>guard(user?disconnect:connect);
function remember(id,d){
 const rows=load('history',{});
 rows[id]={title:d.title,stage:d.stage};
 save('history',rows);
}
async function read(id){
 const raw=await client.readContract({address:target(id),functionName:'get_deal',args:[id]});
 if(!raw)throw Error('Deal not found. Check the link or try again.');
 return JSON.parse(raw);
}
async function open(id){
 if(!/^(?:m-)?0x[a-f0-9]{40}-[a-f0-9]{32}$/.test(id))throw Error('Invalid deal ID.');
 const example=cases.find(c=>c.key===id);
 let d;
 try{d=await read(id);notify('')}
 catch(error){
   if(!example)throw error;
   d=example.deal;
   notify('Live read unavailable. Showing the saved StudioNet receipt.');
 }
 key=id;deal=d;if(!example)remember(id,d);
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
 const call={address:target(id),functionName,args,value,fees};
 try{await writer.simulateWriteContract(call)}
 catch(e){throw Error('Preview failed. Refresh the deal and check your role and test balance. No transaction sent.')}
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
function render(){
 const d=deal, buyer=user===d.buyer,seller=user===d.seller;
 const stage=d.stage,late=Date.now()>=d.deadline*1000;
 $('content').replaceChildren();
 const example=cases.find(c=>c.key===key);
 const back=$('detail').querySelector('a');
 back.href=example?'./?view=cases':'./';
 back.textContent=example?'← Demo Center':'← All deals';
 if(example){
   el('h2',example.title);
   el('p',example.summary);
   splitBar($('content'),d);
 }
 if(!example){
   el('h2',d.title);
   el('small',buyer?'Your role · Buyer':seller?'Your role · Seller':'Read-only view');
   if(stage==='Closed')splitBar($('content'),d);
 }
 const box=el('article','');
 el('label',stage+' · '+gen(d.amount)+' test GEN',box);
 if(example)el('h2',d.title,box);
 if(d.brief){el('label',d.category+' · Task brief',box);el('pre',d.brief,box)}
 for(const role of ['buyer','seller'])el('pre',role.toUpperCase()+'   '+(d[role]||'Unassigned'),box);
 el('p',d.days+(d.category?' days after claim':' days to deliver after funding')+(['Closed','Cancelled'].includes(stage)?'':' · Stage deadline '+new Date(d.deadline*1000).toLocaleString()),box);
 el('h3','Requirements · equal shares',box);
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
 el('button','Copy deal link',box).onclick=()=>guard(async()=>{await navigator.clipboard.writeText(location.href);notify('Link copied.')});
 el('button','Refresh',box).onclick=()=>guard(()=>open(key));
 const timeline=el('section','');
 timeline.className='timeline';
 el('h3','Deal timeline',timeline);
 const names={create:'Agreement created',accept:'Seller accepted',fund:'Escrow funded',deliver:'Text delivered',dispute:'Buyer disputed',reply:'Seller replied',resolve:'Consensus finalized',approve:'Buyer released payment',refund:'Seller refunded buyer'};
 if(example){
   const steps=timeline;

   for(const [i,step] of example.steps.entries()){
     const link=el('a',String(i+1).padStart(2,'0')+'　'+names[step.action]+' ↗',steps);
     link.href='https://explorer-studio.genlayer.com/transactions/'+step.tx;
     link.target='_blank';link.rel='noopener noreferrer';link.className='entry';
   }
   return;
 }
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
 el('p',d.category?marketPolicy:policy,box);
 if(['Closed','Cancelled'].includes(stage))return;

 if(stage==='Open'&&!buyer&&!late){const take=el('button',user?'Claim task':'Connect to claim');take.className='primary';take.onclick=()=>guard(async()=>{if(!user){await connect();return}if(confirm('Accept the public task terms and start the delivery window?'))await send(key,'act',[key,'take',''])});return}
 if(stage==='Open'&&late&&!buyer){el('p','This listing has expired.');return}
 if(!buyer&&!seller){el('p','Connect a party wallet to take action.');return}
 let input;
 function action(name,label,description){
  if(description){input=el('textarea','');input.placeholder=description;input.setAttribute('aria-label',description);input.maxLength=2000}
  const btn=el('button',label);btn.className=['cancel','refund','approve'].includes(name)?'secondary':'primary';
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
 if(late&&['Funded','Review','Unclear'].includes(stage))action('timeout',({Funded:'Refund buyer',Review:'Pay seller',Unclear:'Split equally'})[stage]);
}
$('resume').onclick=()=>guard(track);
$('resume').hidden=!pending;
$('new').onclick=()=>{$('create').reset();window.scrollTo(0,0);$('home').hidden=true;$('create').hidden=false};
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
  await send('m-'+user+'-'+nonce,'publish',[nonce,data.get('category'),title,brief,terms,Number(data.get('days'))],amount);
 });
};
$('lookup').onsubmit=e=>{e.preventDefault();guard(()=>open($('lookupId').value.trim().split('#').pop()))};
for(const [id,d] of Object.entries(load('history',{})).reverse()){
 const a=el('a',d.title+' · '+d.stage,$('list'));a.href='#'+id;a.className='entry';a.onclick=e=>{e.preventDefault();guard(()=>open(id))};
}
if(!$('list').children.length)el('p','Your opened deals will appear here.',$('list'));
function splitBar(parent,d){
 const pct=Number(BigInt(d.sellerPaid)*100n/BigInt(d.amount));
 const bar=el('div','',parent);bar.className='bar';
 el('div','',bar).style.width=pct+'%';
 const labels=el('div','',parent);labels.className='row shares';
 el('span','Seller '+pct+'%',labels);el('span','Buyer '+(100-pct)+'%',labels);
}
for(const [i,item] of cases.entries()){
 const card=el('a','',$('cards'));card.href='./?case='+item.name+'#'+item.key;
 card.className='case '+item.name;
 el('label','0'+(i+1)+'  /  '+item.tag.toUpperCase(),card);
 el('h3',item.title,card);
 el('p',item.summary,card);
 splitBar(card,item.deal);
 el('b','View case ↗',card);
}
$('demo').onclick=()=>$('cases').scrollIntoView({behavior:'smooth'});
if(location.search==='?view=cases')$('cases').scrollIntoView();
let rows=[],tab='Marketplace',loading=false;
const active=d=>d.stage==='Open'&&Date.now()<d.deadline*1000;
function draw(){
 const live=rows.filter(d=>d.stage!=='Closed');
 $('heading').textContent=tab;
 $('stats').replaceChildren();
 for(const [name,value] of [['Open',live.filter(active).length],['In progress',live.filter(d=>d.stage!=='Open').length],['Test GEN locked',gen(live.reduce((n,d)=>n+BigInt(d.amount),0n))],['Settled',rows.length-live.length]]){
   const stat=el('div','',$('stats'));el('small',name,stat);el('b',value,stat);
 }
 const panel=$('tasks');panel.replaceChildren();
 if(tab==='Marketplace'&&!rows.some(active))el('p','No open tasks right now. Post a new one or explore past tasks below.',panel);
 if(tab.startsWith('My')&&!user){el('p','Connect a wallet to see your tasks.',panel);return}
 const filtered=rows.filter(d=>tab==='My tasks'?d.seller===user:tab==='My listings'?d.buyer===user:tab==='Disputes'?['Disputed','Unclear'].includes(d.stage)||d.reason==='Consensus'||d.disputed:true);
 filtered.sort((a,b)=>Number(active(b))-Number(active(a)));
 for(const d of filtered){
  const card=el('a','',panel);card.href='./?task=1#'+d.key;card.className='task';
  const l=el('div','',card);el('small',d.category+'  ·  '+d.days+'d delivery',l);el('strong',d.title,l);
  const r=el('div','',card);el('b',gen(d.amount)+' GEN',r);
  el('small',active(d)?'Open →':d.stage==='Open'?'Expired':d.stage==='Funded'?'Claimed':d.stage,r);
 }
 if(!filtered.length)el('p','No matching tasks yet.',panel);
}
async function refresh(){
 if(loading)return;
 loading=true;$('refresh').disabled=true;
 try{
  let cursor=0;const found=[];
  do{
   const page=JSON.parse(await client.readContract({address:market.address,functionName:'listings',args:[cursor]}));
   found.push(...page.items);cursor=page.next;
  }while(cursor);
  rows=found;draw();
  if(tab==='Disputes')await disputeHistory();
 }catch(e){$('tasks').textContent='StudioNet unavailable. Refresh to retry.'}
 finally{loading=false;$('refresh').disabled=false}
}
$('refresh').onclick=refresh;
async function disputeHistory(){
 for(const d of rows.filter(x=>x.stage==='Closed' && x.disputed===undefined)){
   if(tab!=='Disputes')break;
   try{d.disputed=Boolean((await read(d.key)).objection);draw()}
   catch{notify('Some dispute history is unavailable. Refresh to retry.');break}
 }
}
for(const button of document.querySelectorAll('[data-tab]'))button.onclick=()=>{
 tab=button.dataset.tab;
 for(const item of document.querySelectorAll('[data-tab]'))item.setAttribute('aria-pressed',String(button===item));
 draw();if(tab==='Disputes')disputeHistory();
};
for(const button of document.querySelectorAll('[data-type]'))button.onclick=()=>{
 $('new').click();
 const f=$('create').elements,tweet=button.dataset.type==='Tweet';
 f.category.value=button.dataset.type;
 f.title.value=tweet?'Write a GenLayer tweet':'Translate a product update';
 f.brief.value=tweet?'Write one English promotional tweet introducing GenLayer Intelligent Contracts. Submit the draft only.':'Translate into Simplified Chinese: GenLayer supports 12 languages and connects 3 communities.';
 f.terms.value=(tweet?['Write in English.','Include @GenLayer.','Include #GenLayer.','Use at most 280 characters.','Describe Intelligent Contracts.']:['Use Simplified Chinese.','Keep GenLayer unchanged.','Keep all numbers.','Translate every clause.']).join('\n');
 f.amount.value=tweet?'0.05':'0.10';f.days.value=tweet?1:3;
};
if(!key)refresh();
if(key)guard(()=>open(key));
for(const id of ['demo','new','wallet','lookupId','openDeal'])$(id).disabled=false;
