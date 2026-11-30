import { auth } from '../../../auth';
import { db } from '../../../lib/db';
export const dynamic = 'force-dynamic';
/** Entitlements are read exclusively from the server, never from local storage. */
export async function GET() {
 const session=await auth();
 const id=(session?.user as {id?:string}|undefined)?.id;
 if(!id) return Response.json({plan:'free'});
 try {
  const rows=await db()`SELECT plan, expires_at FROM tab_entitlements WHERE owner_id = ${id} AND expires_at > now()`;
  const plan=rows[0]?.plan;
  return Response.json({plan:plan==='pro'||plan==='trial'?plan:'free',expiresAt:rows[0]?.expires_at??null},{headers:{'Cache-Control':'no-store'}});
 } catch { return Response.json({error:'Plan unavailable'},{status:503}); }
}
