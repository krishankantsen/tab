'use client';
import { useEffect,useState,type ReactNode } from 'react';
export type Plan='free'|'pro'|'trial';
export function usePlan(){
 const [plan,setPlan]=useState<Plan>('free');
 useEffect(()=>{const controller=new AbortController();fetch('/api/plan',{signal:controller.signal,cache:'no-store'}).then(async r=>{if(!r.ok)return;const data=await r.json();if(data.plan==='pro'||data.plan==='trial')setPlan(data.plan);}).catch(()=>{});return()=>controller.abort();},[]);
 return plan;
}
export function ProBadge(){return <span className="pro-badge">PRO</span>;}
/** Preview must contain no private or premium-only server data. */
export function ProGate({feature,plan,preview,children}:{feature:string;plan:Plan;preview:ReactNode;children:ReactNode}){
 if(plan!=='free')return <>{children}</>;
 return <section className="pro-panel"><h2>{feature} <ProBadge/></h2><div className="relative"><div inert aria-hidden="true" className="blur-[6px] select-none pointer-events-none">{preview}</div><div className="absolute inset-0 flex items-center justify-center"><a href="/pricing" className="workspace-primary">Explore Pro</a></div></div></section>;
}
