'use client';
import { useState } from 'react';
import { Check, Minus, Receipt, ShieldCheck } from 'lucide-react';
import { UpgradeModal } from '../../src/components/UpgradeModal';

const rows: {label:string;free:string;pro:string}[] = [
  {label:'Manual subscription tracking',free:'✓',pro:'✓'},
  {label:'Printable receipt and sharing',free:'✓',pro:'✓'},
  {label:'Savings calculators + rule-based audit',free:'✓',pro:'✓'},
  {label:'Account cloud backup',free:'✓',pro:'✓'},
  {label:'.ics renewal calendar export',free:'✓',pro:'✓'},
  {label:'Saved history',free:'3 months',pro:'Unlimited'},
  {label:'Statement CSV suggestions',free:'—',pro:'✓'},
  {label:'Email reminders',free:'—',pro:'✓'},
  {label:'User-recorded price increases',free:'—',pro:'✓'},
  {label:'Cancellation guides',free:'—',pro:'✓'},
  {label:'Shared plan splits + UPI requests',free:'—',pro:'✓'},
  {label:'Usage tracking',free:'—',pro:'✓'},
  {label:'Premium receipt themes',free:'—',pro:'✓'},
  {label:'CSV / print-to-PDF exports',free:'—',pro:'✓'},
  {label:'AI Audit, Gmail, PDF auto-detect, WhatsApp',free:'—',pro:'Not yet'},
];

/** Receipt-styled pricing; checkout remains disabled until provider setup. */
export default function Pricing() {
  const [yearly,setYearly]=useState(true);
  const [open,setOpen]=useState(false);
  return <main className="landing pricing-page">
    <header className="landing-nav"><a href="/" className="quiet-brand"><Receipt size={22}/> THE TAB</a><a href="/" className="account-button">Back to The Tab</a></header>
    <section className="pricing-intro"><span className="landing-kicker">A BETTER WAY TO SEE THE DAMAGE</span><h1>FREE TO TRACK.<br/><span>PRO TO SLASH.</span></h1><p>One receipt for every recurring charge. More tools when you're ready to get serious about the little ones.</p></section>
    <div className="pro-grid pricing-cards"><article className="pro-panel"><span className="landing-kicker">FREE FOREVER</span><h2>THE ORIGINAL TAB.</h2><div className="pro-price">₹0 <span className="text-base text-mute font-sans">/ forever</span></div><p>No cards. No catches. Just the truth, itemized.</p><a href="/?guest=1" className="account-button inline-flex mt-7">Create your receipt</a><ul>{['67 service presets','Printable, shareable receipt','Savings lab and renewal calendar'].map(value=><li key={value}><Check size={16}/>{value}</li>)}</ul></article>
    <article className="pro-panel pricing-pro"><span className="pro-badge">PRO · PLANNED</span><h2>YOUR TAB, UNDER CONTROL.</h2><div className="pricing-toggle"><button aria-pressed={!yearly} onClick={()=>setYearly(false)} className={!yearly?'active':''}>Monthly</button><button aria-pressed={yearly} onClick={()=>setYearly(true)} className={yearly?'active':''}>Yearly <span className="pro-badge">SAVE 32%</span></button></div><div className="pro-price">₹{yearly?'399':'49'} <span className="text-base text-mute font-sans">/ {yearly?'year':'month'}</span></div><p>Less than one JioHotstar month. A 7-day trial is planned.</p><button className="workspace-primary mt-7" onClick={()=>setOpen(true)}>Explore Pro access</button><ul>{['Unlimited history and analytics','Cancellation, family and usage tools','Premium themes and exports'].map(value=><li key={value}><Check size={16}/>{value}</li>)}</ul></article></div>
    <section className="pricing-receipt"><div className="pricing-receipt-top"><span>THE TAB · PLAN COMPARISON</span><span>EST. 2026</span></div><h2>YOUR FEATURES. ITEMIZED.</h2><div className="overflow-x-auto"><table className="w-full"><thead><tr><th>FEATURE</th><th>FREE</th><th>PRO</th></tr></thead><tbody>{rows.map(row=><tr key={row.label}><td>{row.label}</td><td>{row.free==='—'?<Minus size={15}/>:row.free==='✓'?<Check size={16}/>:row.free}</td><td>{row.pro==='✓'?<Check size={16}/>:row.pro}</td></tr>)}</tbody></table></div><div className="pricing-totals"><span>YEARLY PLAN DISCOUNT</span><strong>YOU SAVE: ₹189/YR</strong></div><p><ShieldCheck size={15}/> Your free receipt will always remain free.</p></section>
    <footer className="landing-footer">No dark patterns. You control your tab.</footer>
    <UpgradeModal open={open} onClose={()=>setOpen(false)} yearly={yearly} onYearlyChange={setYearly}/>
  </main>;
}
