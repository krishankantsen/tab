import {auth} from '../../auth';
import {redirect} from 'next/navigation';
import {db} from '../../lib/db';
export const dynamic='force-dynamic';
export default async function Billing(){
 const session=await auth();
 if(!session?.user)redirect('/');
 const id=(session.user as {id?:string}).id;
 let plan='free',expiry:string|null=null,unavailable=false;
 try {if(id){const rows=await db()`SELECT plan,expires_at FROM tab_entitlements WHERE owner_id=${id} AND expires_at>now()`;if(rows[0]){plan=String(rows[0].plan);expiry=new Date(rows[0].expires_at).toLocaleDateString('en-IN');}}}catch{unavailable=true;}
 return <main className="landing py-8"><a href="/" className="account-button">Back to workspace</a><h1 className="text-5xl my-8">Billing</h1><section className="pro-panel"><h2>{unavailable?'Billing temporarily unavailable':plan==='free'?'Free plan':'Tab Pro'}</h2><p>{expiry?'Access expires '+expiry:'No active paid subscription.'}</p><p className="mt-4">Online checkout and invoice management are not enabled yet.</p><a href="/pricing" className="account-button mt-4 inline-flex">View plans</a></section></main>;
}
