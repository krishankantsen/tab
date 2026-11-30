import { auth } from '../../auth';
import { redirect } from 'next/navigation';
import { db } from '../../lib/db';
import { CreditCard, Receipt, ShieldCheck } from 'lucide-react';

export const dynamic='force-dynamic';

/** Billing is read-only until verified payment webhooks and cancellation APIs exist. */
export default async function Billing(){
  const session=await auth();
  if(!session?.user)redirect('/');
  const owner=(session.user as {id?:string}).id;
  let plan:'free'|'trial'|'pro'='free';
  let expiresAt:Date|null=null;
  let unavailable=false;
  try{
    if(owner){
      const rows=await db()`SELECT plan,expires_at FROM tab_entitlements WHERE owner_id=${owner} AND expires_at>now()`;
      if(rows[0]){plan=rows[0].plan==='trial'?'trial':'pro';expiresAt=new Date(rows[0].expires_at);}
    }
  }catch{unavailable=true;}
  return <main className="landing pricing-page pb-16"><header className="landing-nav"><a href="/" className="quiet-brand"><Receipt size={22}/> THE TAB</a><a href="/" className="account-button">Back to workspace</a></header>
    <section className="pricing-intro"><span className="landing-kicker">ACCOUNT / BILLING</span><h1>YOUR PLAN.<br/><span>ITEMIZED.</span></h1><p>Know what you pay, when you pay, and how to stop.</p></section>
    {unavailable&&<p role="alert" className="pro-panel text-stamp">Billing information is temporarily unavailable. Your local receipt is unaffected.</p>}
    <div className="pro-grid">
      <section className="pro-panel"><h2 className="flex items-center gap-2"><CreditCard size={24}/> Current plan</h2><div className="pro-price mt-6">{unavailable?'—':plan==='free'?'FREE':plan==='trial'?'PRO TRIAL':'TAB PRO'}</div><p>{unavailable?'Please check back.':plan==='free'?'You are not being charged by The Tab.':plan==='trial'?'Trial access is active.':'Your Pro access is active.'}</p><div className="account-detail mt-5"><span>Next charge</span><strong>{unavailable?'Unavailable':'No scheduled charge'}</strong></div><div className="account-detail"><span>Access through</span><strong>{expiresAt?expiresAt.toLocaleDateString('en-IN',{dateStyle:'medium'}):'—'}</strong></div><a href="/pricing" className="account-button mt-6 inline-flex">Compare plans</a></section>
      <section className="pro-panel"><h2>Invoices & cancellation</h2><div className="py-10 text-center"><ShieldCheck size={28} className="text-lime mx-auto mb-4"/><p>No invoices or payment method are linked to your account in The Tab.</p><p className="text-sm mt-3">Checkout, invoice access and subscription cancellation will become available after payment-provider verification. No hidden renewals.</p></div></section>
    </div>
    <footer className="landing-footer mt-12">Cancel anytime once checkout opens. No maze, no guilt trip.</footer>
  </main>;
}
