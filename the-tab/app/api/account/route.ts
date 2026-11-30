import { auth } from '../../../auth';
import { db } from '../../../lib/db';
import { z } from 'zod';
const schema = z.object({ currency: z.enum(['USD','INR']), data: z.record(z.string(), z.unknown()) });
export async function GET() {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const rows = await db()`SELECT state FROM tab_accounts WHERE owner_id = ${id}`;
  return Response.json(rows[0]?.state ?? {});
}
export async function PUT(request: Request) {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 200000) return Response.json({ error: 'Too large' }, { status: 413 });
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return Response.json({ error: 'Invalid data' }, { status: 400 });
  const sql = db();
  const patch = sql.json(JSON.parse(JSON.stringify({ [parsed.data.currency]: parsed.data.data })));
  await sql`INSERT INTO tab_accounts(owner_id,state) VALUES (${id},${patch}) ON CONFLICT(owner_id) DO UPDATE SET state = tab_accounts.state || EXCLUDED.state, updated_at = now()`;
  return Response.json({ ok: true });
}