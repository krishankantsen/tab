'use client';
import { useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';

const perks = ['Unlimited monthly history', 'Statement CSV auto-detect suggestions', 'Smart email reminders', 'Family splits and usage tracking', 'Premium receipt themes and exports'];

/** An honest purchase dialog: no entitlement is granted without verified checkout. */
export function UpgradeModal({open,onClose,yearly,onYearlyChange}: {
  open:boolean;
  onClose:()=>void;
  yearly:boolean;
  onYearlyChange:(value:boolean)=>void;
}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    if(open){ref.current?.showModal();}else{ref.current?.close();}
  },[open]);
  return <dialog ref={ref} className="tab-auth-dialog" onClose={onClose} onCancel={onClose} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <div className="tab-auth-content"><button className="auth-close" aria-label="Close upgrade" onClick={onClose}><X size={19}/></button><span className="pro-badge self-start">TAB PRO</span><h2>Upgrade your tab.</h2><p>More control over the little charges. Your basic receipt is still free.</p>
      <div className="flex gap-2"><button className={'account-button '+(!yearly?'primary':'')} aria-pressed={!yearly} onClick={()=>onYearlyChange(false)}>₹49 / month</button><button className={'account-button '+(yearly?'primary':'')} aria-pressed={yearly} onClick={()=>onYearlyChange(true)}>₹399 / year · Save 32%</button></div>
      <div className="pro-price">₹{yearly?'399':'49'} <span className="text-sm text-mute font-sans">/ {yearly?'year':'month'}</span></div>
      <ul className="space-y-3">{perks.map(perk=><li key={perk} className="flex items-start gap-2 text-sm"><Check size={17} className="text-lime shrink-0" aria-hidden="true"/>{perk}</li>)}</ul>
      <button type="button" disabled className="workspace-primary" title="Payment provider setup and webhook verification are required">Trial checkout not enabled yet</button>
      <p className="text-xs">We'll remind you before day 7. Obviously. Cancel anytime. We'd know.</p>
    </div>
  </dialog>;
}
