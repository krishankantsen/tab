import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Check, ExternalLink, FileDown, FileUp, Mail, Scissors, Users, Zap } from 'lucide-react';
import { CATALOG_ITEMS, currency } from '../data/catalog';
import type { TabItem } from '../types/tab';
import { formatCurrency, toMonthlyCost } from '../utils/tabCalculator';
import { ProGate, ProBadge, type Plan } from './ProGate';

type Candidate = { id: string; name: string; price: number; hits: number };
type Usage = Record<string, Record<string, number>>;

/** RFC-4180-style CSV reader, including BOM, quotes, commas and embedded newlines. */
function parseCsv(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  for (let index=0; index<source.length; index++) {
    const char = source[index];
    if (char === '"') {
      if (quoted && source[index+1] === '"') { field+='"'; index++; } else quoted=!quoted;
    } else if (char === ',' && !quoted) { row.push(field); field=''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && source[index+1] === '\n') index++;
      row.push(field); if (row.some(value=>value.trim())) rows.push(row); row=[]; field='';
    } else field+=char;
  }
  row.push(field); if (row.some(value=>value.trim())) rows.push(row);
  return rows;
}

/** Suggestions, not financial conclusions. Transactions never leave the browser. */
function recurringCandidates(csv: string): Candidate[] {
  const rows=parseCsv(csv.replace(/^\uFEFF/,''));
  if(rows.length<2)return [];
  const header=rows[0].map(value=>value.trim().toLowerCase());
  const find=(parts:string[])=>header.findIndex(key=>parts.some(part=>key.includes(part)));
  const labelColumn=find(['description','narration','merchant','details','particulars']);
  const debitColumn=find(['debit','withdrawal','paid']);
  const amountColumn=debitColumn>=0?debitColumn:find(['amount','value']);
  if(labelColumn<0||amountColumn<0)throw new Error('CSV must contain a description/merchant and amount/debit column.');
  const groups=new Map<string,{count:number;amounts:number[];label:string}>();
  for(const row of rows.slice(1,5001)){
    const rawName=(row[labelColumn]||'').trim();
    const price=Math.abs(Number((row[amountColumn]||'').replace(/[^\d.\-]/g,'')));
    if(!rawName||!Number.isFinite(price)||price<=0)continue;
    const name=rawName.replace(/\b(?:UPI|REF|TXN|PAYMENT|DEBIT|AUTOPAY|MANDATE)\b/gi,'').replace(/\b\d{4,}\b/g,'').replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim().slice(0,54);
    if(name.length<3)continue;
    const id=name.toLowerCase();
    const current=groups.get(id)||{count:0,amounts:[],label:name};
    current.count++; current.amounts.push(price); groups.set(id,current);
  }
  return [...groups.entries()].filter(([,entry])=>entry.count>=2).map(([id,entry])=>({id,name:entry.label,price:entry.amounts.sort((a,b)=>a-b)[Math.floor(entry.amounts.length/2)],hits:entry.count})).sort((a,b)=>b.hits-a.hits).slice(0,20);
}

/** Escape spreadsheet formulas to prevent formula execution in CSV viewers. */
function csvCell(value: string | number): string {
  const raw=String(value);
  const safe=/^[\s]*[=+\-@]/.test(raw) ? "'"+raw : raw;
  return '"'+safe.replace(/"/g,'""')+'"';
}

function downloadCsv(items: TabItem[]) {
  const content=[['Service','Category','Price','Cycle','Monthly equivalent','Status'].map(csvCell).join(','),...items.map(item=>[item.name,item.category,item.price,item.frequency,toMonthlyCost(item.price,item.frequency).toFixed(2),item.cut?'Slashed':'Active'].map(csvCell).join(','))].join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF'+content],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a'); link.href=url; link.download='the-tab-statement.csv'; link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1500);
}

const ACCOUNT_LINKS: Record<string,string> = {
  netflix: 'https://www.netflix.com/cancelplan',
  spotify: 'https://www.spotify.com/account/subscription/',
  youtube: 'https://www.youtube.com/paid_memberships',
  'amazon-prime': 'https://www.amazon.in/gp/primecentral',
  'apple-tv': 'https://support.apple.com/billing',
};

export function ProStudio({plan, items, onAdd, onSlash}: {
  plan:Plan; items:TabItem[];
  onAdd:(name:string,price:number)=>void;
  onSlash:(id:string)=>void;
}) {
  const [candidates,setCandidates]=useState<Candidate[]>([]);
  const [importMessage,setImportMessage]=useState('');
  const [chosen,setChosen]=useState<string[]>([]);
  const [usage,setUsage]=useState<Usage>({});
  const [shares,setShares]=useState<Record<string,number>>({});
  const [vpa,setVpa]=useState('');
  const [activeGuide,setActiveGuide]=useState<string|null>(null);
  const active=useMemo(()=>items.filter(item=>!item.cut),[items]);
  useEffect(()=>{
    try{setUsage(JSON.parse(localStorage.getItem('tab-usage-v1-'+currency)||'{}'));}catch{setUsage({});}
    try{setShares(JSON.parse(localStorage.getItem('tab-shares-v1-'+currency)||'{}'));}catch{setShares({});}
  },[]);
  function saveUsage(next:Usage){setUsage(next);try{localStorage.setItem('tab-usage-v1-'+currency,JSON.stringify(next));}catch{}}
  function saveShares(next:Record<string,number>){setShares(next);try{localStorage.setItem('tab-shares-v1-'+currency,JSON.stringify(next));}catch{}}
  async function importCsv(event:ChangeEvent<HTMLInputElement>){
    const file=event.target.files?.[0]; event.target.value=''; if(!file)return;
    if(!file.name.toLowerCase().endsWith('.csv')||file.size>2_000_000){setImportMessage('Choose a CSV file smaller than 2 MB.');return;}
    try{const matches=recurringCandidates(await file.text());setCandidates(matches);setChosen([]);setImportMessage(matches.length?`${matches.length} repeated merchant candidates found. Confirm before adding.`:'No repeated merchants found. Check your statement headers.');}
    catch(error){setImportMessage(error instanceof Error?error.message:'Unable to read statement.');}
  }
  const preview=<div className="grid grid-cols-2 gap-3 py-3"><div className="pro-panel">Detected recurring charge<br/><strong className="text-lime">₹499 / month</strong></div><div className="pro-panel">Estimated family share<br/><strong className="text-lime">₹249.50</strong></div></div>;
  const month=new Date().toISOString().slice(0,7);
  const day=new Date().toISOString().slice(0,10);
  const daysThisMonth=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate();

  return <section className="space-y-5 mt-6" aria-labelledby="pro-studio-heading">
    <div className="flex flex-wrap items-center gap-3"><h2 id="pro-studio-heading" className="font-display text-4xl">TAB PRO TOOLS</h2><ProBadge/></div>
    <ProGate feature="Detect subscriptions from statements" plan={plan} preview={preview}>
      <div className="space-y-4"><p className="text-mute">Import a bank or UPI CSV. Analysis happens in this browser—nothing is uploaded. Repeated merchants are suggestions, not confirmed subscriptions.</p>
        <label className="workspace-primary inline-flex items-center gap-2 cursor-pointer"><FileUp size={18}/> Upload CSV <input className="sr-only" type="file" accept=".csv,text/csv" onChange={importCsv}/></label>
        <p className="text-xs text-mute">Gmail connection and PDF extraction require additional provider access and are not enabled yet.</p>
        <p role="status" className="text-sm text-mute">{importMessage}</p>
        {candidates.map(candidate=><label key={candidate.id} className="flex gap-3 items-center border-b border-line py-2"><input type="checkbox" checked={chosen.includes(candidate.id)} onChange={event=>setChosen(previous=>event.target.checked?[...previous,candidate.id]:previous.filter(id=>id!==candidate.id))}/><span className="min-w-0 flex-1">{candidate.name}<small className="block text-mute">{candidate.hits} matching transactions</small></span><strong>{formatCurrency(candidate.price)}</strong></label>)}
        {candidates.length>0&&<button className="workspace-primary" disabled={!chosen.length} onClick={()=>{chosen.forEach(id=>{const candidate=candidates.find(entry=>entry.id===id);if(candidate)onAdd(candidate.name,candidate.price);});setCandidates([]);setChosen([]);setImportMessage('Selected candidates added. Check their cycle and price.');}}><Check size={17}/> Add selected to tab</button>}
      </div>
    </ProGate>
    <ProGate feature="Cancel concierge" plan={plan} preview={<p className="py-6">Step-by-step cancellation guides · One-tap slashes · Saved spending</p>}>
      <div className="space-y-3"><p className="text-mute">Slashing tracks a planned cancellation. You must cancel with the provider separately.</p>
        {active.length?active.map(item=><div key={item.id} className="border-b border-line py-3"><div className="flex flex-wrap gap-2 items-center justify-between"><strong>{item.name}</strong><span>{formatCurrency(toMonthlyCost(item.price,item.frequency))}/mo</span><button className="account-button" onClick={()=>setActiveGuide(activeGuide===item.id?null:item.id)}>Cancel guide</button></div>{activeGuide===item.id&&<div className="p-4 bg-ink-3 rounded-lg mt-3 text-sm space-y-3"><p>1. Open your account with {item.name}. Find Billing, Subscription or Membership.</p><p>2. Choose Cancel or Turn off auto-renew. Check any notice about the end date.</p><p>3. Save the provider’s confirmation, then mark this item slashed on The Tab.</p>{ACCOUNT_LINKS[item.id]&&<a className="text-lime inline-flex items-center gap-1" target="_blank" rel="noopener noreferrer" href={ACCOUNT_LINKS[item.id]}>Open account settings <ExternalLink size={14}/></a>}<button className="workspace-primary flex items-center gap-2" onClick={()=>onSlash(item.id)}><Scissors size={16}/> Mark slashed</button></div>}</div>):<p>No active subscriptions to cancel.</p>}
      </div>
    </ProGate>
    <div className="pro-grid">
      <ProGate feature="Shared plans" plan={plan} preview={<p className="py-6">Split a ₹499 family plan between two people · ₹249.50 each</p>}>
        <div className="space-y-4"><p className="text-mute">Split costs locally and create a UPI payment-request link; no payment is initiated by The Tab.</p><label className="block text-sm">Your UPI ID (payee)<input className="pro-input" value={vpa} onChange={event=>setVpa(event.target.value)} placeholder="name@bank" autoComplete="off"/></label>
          {active.map(item=>{const count=shares[item.id]||2;const amount=toMonthlyCost(item.price,item.frequency)/count;const upi=new URLSearchParams({pa:vpa,pn:'Shared subscription',am:amount.toFixed(2),cu:'INR',tn:`Share of ${item.name}`});return <div className="border-b border-line pb-3" key={item.id}><p className="font-semibold">{item.name}</p><div className="flex items-center gap-2 mt-2"><label className="text-sm" htmlFor={'shares-'+item.id}>People</label><input className="pro-input max-w-20" id={'shares-'+item.id} type="number" min="2" max="20" value={count} onChange={event=>saveShares({...shares,[item.id]:Math.max(2,Math.min(20,Number(event.target.value)||2))})}/><strong className="ml-auto">{formatCurrency(amount)} each</strong></div>{currency==='INR'&&/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/u.test(vpa)&&<a className="text-lime text-xs inline-flex items-center gap-1 mt-2" href={'upi://pay?'+upi.toString()}>Request UPI share <ExternalLink size={12}/></a>}</div>;})}
        </div>
      </ProGate>
      <ProGate feature="Real cost per use" plan={plan} preview={<p className="py-6">Tap “used today” and see each subscription’s real value.</p>}>
        <div className="space-y-3"><p className="text-mute">One tap per use. Counts are stored on this device.</p>{active.map(item=>{const count=Object.entries(usage[item.id]||{}).filter(([date])=>date.startsWith(month)).reduce((sum,[,value])=>sum+value,0);const estimate=toMonthlyCost(item.price,item.frequency);return <div key={item.id} className="border-b border-line py-2"><div className="flex flex-wrap items-center justify-between gap-2"><span>{item.name}</span><button className="account-button" onClick={()=>saveUsage({...usage,[item.id]:{...(usage[item.id]||{}),[day]:(usage[item.id]?.[day]||0)+1}})}><Zap size={16}/> Used today</button></div><small className="text-mute">{count} uses this month · {count?formatCurrency(estimate/count)+'/use':'No usage logged'} · {daysThisMonth} days in this month</small></div>;})}</div>
      </ProGate>
    </div>
    <ProGate feature="Advanced exports" plan={plan} preview={<p className="py-6">CSV statement · Print-to-PDF · Clean premium receipt</p>}>
      <p className="text-mute mb-4">Export your tab in a spreadsheet-friendly format or use your browser’s print dialog to save a PDF receipt.</p><div className="flex flex-wrap gap-3"><button className="workspace-primary flex gap-2 items-center" onClick={()=>downloadCsv(items)}><FileDown size={18}/> Download CSV</button><button className="account-button" onClick={()=>window.print()}>Print / Save PDF</button></div>
    </ProGate>
    <section className="pro-panel"><h2 className="flex items-center gap-2"><Mail size={22}/> Smart reminders <ProBadge/></h2><p className="text-mute">Email reminders are available for connected Pro accounts with configured delivery. Push and WhatsApp need notification-provider credentials and verified opt-in.</p></section>
  </section>;
}
