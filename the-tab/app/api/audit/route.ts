import { z } from 'zod';
const schema = z.object({ items: z.array(z.object({ name: z.string().max(100), category: z.string().max(40), monthly: z.number().finite().nonnegative().max(10000000) })).max(200) });
export async function POST(request: Request) {
  if (Number(request.headers.get('content-length') || 0) > 65536) return Response.json({ error: 'Payload too large' }, { status: 413 });
  const raw = await request.text();
  if (raw.length > 65536) return Response.json({ error: 'Payload too large' }, { status: 413 });
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return Response.json({ error: 'Invalid items' }, { status: 400 });
  const items = parsed.data.items;
  const groups = new Map<string, typeof items>();
  for (const item of items) groups.set(item.category, [...(groups.get(item.category) || []), item]);
  return Response.json({ total: items.reduce((sum, item) => sum + item.monthly, 0), suggestions: [...groups.entries()].filter(([, group]) => group.length > 1).map(([category, group]) => ({ category, message: 'Review overlapping services before cancelling.', services: group.map(item => item.name), potentialMonthly: Math.min(...group.map(item => item.monthly)) })) });
}