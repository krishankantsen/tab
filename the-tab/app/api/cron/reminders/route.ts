import { db } from '../../../../lib/db';
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET) return new Response('Unauthorized', { status: 401 });
  if (!process.env.RESEND_API_KEY || !process.env.REMINDER_FROM) return new Response('Email not configured', { status: 503 });
  const sql = db();
  // Do not deliver paid reminders for expired, cancelled or absent entitlements.
  const rows = await sql`SELECT r.* FROM tab_reminders r INNER JOIN tab_entitlements e ON e.owner_id=r.owner_id AND e.expires_at>now() WHERE r.sent_at IS NULL AND r.due_on <= CURRENT_DATE + 1 AND r.due_on >= CURRENT_DATE ORDER BY r.due_on LIMIT 50`;
  let sent = 0;
  for (const row of rows) {
    const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': encodeURIComponent(row.owner_id + ':' + row.id + ':' + row.due_on) }, body: JSON.stringify({ from: process.env.REMINDER_FROM, to: [row.email], subject: 'The Tab: upcoming renewal', text: row.label + ' is due on ' + row.due_on }) });
    if (response.ok) { await sql`UPDATE tab_reminders SET sent_at=now() WHERE owner_id=${row.owner_id} AND id=${row.id} AND due_on=${row.due_on}`; sent++; }
  }
  return Response.json({ sent });
}
