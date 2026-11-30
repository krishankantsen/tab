import postgres from 'postgres';
let client: ReturnType<typeof postgres> | undefined;
export function db() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  return client ??= postgres(process.env.DATABASE_URL, { max: 2, prepare: false });
}