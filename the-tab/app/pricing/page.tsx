'use client';
import { useState } from 'react';
const features = [
 ['Manual tracking, receipt and sharing',true],
 ['Savings calculators and rule-based audit',true],
 ['Cloud backup and calendar export',true],
 ['Unlimited history and analytics',false],
 ['Auto-detection and smart reminders',false],
 ['Price-hike alerts and AI audit',false],
 ['Cancel concierge and family split',false],
 ['Premium themes and advanced exports',false],
 ['Live currency conversion and usage tracking',false],
] as const;
/** Pricing preview. Checkout is intentionally unavailable until payment verification is implemented. */
export default function Pricing() {
 const [yearly,setYearly]=useState(true);
 return <main className="landing py-8"><header className="landing-nav"><a href="/" className="quiet-brand">THE TAB</a><a href="/" className="account-button">Back to The Tab</a></header>
 <section className="py-10"><span className="pro-badge">PRO</span><h1 className="text-5xl mt-4">Upgrade your tab.</h1><p className="text-mute mt-3">More control. Fewer forgotten charges.</p></section>
 <div className="pro-grid"><article className="pro-panel"><h2>Free</h2><div className="pro-price">₹0</div><p>Make your receipt. Keep your money.</p><a href="/?guest=1" className="account-button mt-5 inline-flex">Create a receipt</a></article>
 <article className="pro-panel"><h2>Tab Pro <span className="pro-badge">COMING SOON</span></h2><div className="flex gap-2 mb-4"><button className="account-button" aria-pressed={!yearly} onClick={()=>setYearly(false)}>Monthly</button><button className="account-button" aria-pressed={yearly} onClick={()=>setYearly(true)}>Yearly · Save 32%</button></div><div className="pro-price">₹{yearly?'399':'49'}<span className="text-xl">/{yearly?'year':'month'}</span></div><p>Planned 7-day trial. We'll remind you before day 7. Obviously.</p><button disabled className="account-button mt-5" title="Payment integration is not yet available">Checkout coming soon</button></article></div>
 <section className="pro-panel mt-6"><h2>What's on your tab?</h2><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="py-3">Feature</th><th>Free</th><th>Pro (planned)</th></tr></thead><tbody>{features.map(([label,free])=><tr key={label} className="border-t border-line"><td className="py-3 pr-3">{label}</td><td>{free?'✓':'—'}</td><td>✓</td></tr>)}</tbody></table></div></section></main>;
}
