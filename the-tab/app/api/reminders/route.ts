import { auth } from '../../../auth';
import { db } from '../../../lib/db';
import { z } from 'zod';
const schema = z.object({ id: z.string().min(1).max(100), label: z.string().min(1).max(100), date: z.iso.date() });
export async function POST(request: Request) {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  const email = session?.user?.email;
  if (!id || !email) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  // A hidden button is not access control: enforce paid entitlements server-side.
  const entitlement = await db()`SELECT plan FROM tab_entitlements WHERE owner_id=${id} AND expires_at>now() LIMIT 1`;
  if (!entitlement[0]) return Response.json({ error: 'Tab Pro required' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Invalid reminder' }, { status: 400 });
  const r = parsed.data;
  await db()`INSERT INTO tab_reminders(owner_id,id,email,label,due_on) VALUES (${id},${r.id},${email},${r.label},${r.date}) ON CONFLICT(owner_id,id) DO UPDATE SET label=EXCLUDED.label,due_on=EXCLUDED.due_on,sent_at=NULL`;
  return Response.json({ ok: true });
}
