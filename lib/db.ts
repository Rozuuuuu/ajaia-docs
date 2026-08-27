import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Add it to .env.local locally and to the Vercel project environment variables for deployments."
  );
}

/**
 * Neon serverless HTTP client. Each tagged-template call is a single HTTP round
 * trip, which is what we want on Vercel's serverless functions.
 */
export const sql = neon(connectionString);

/**
 * The driver parses TIMESTAMP columns into `Date` objects, which would then turn
 * into ISO strings on their way through `Response.json` — so the same row would
 * need two types. Converting here keeps a single, honest row type: every query
 * goes through `rows` or `one`, so timestamps are always ISO strings.
 */
function normalize(row: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    result[key] = value instanceof Date ? value.toISOString() : value;
  }
  return result;
}

/**
 * These two helpers are the only place we assert a row shape, so the rest of the
 * app can stay strictly typed.
 */
export async function rows<T>(
  query: Promise<Record<string, unknown>[]>
): Promise<T[]> {
  return (await query).map(normalize) as T[];
}

export async function one<T>(
  query: Promise<Record<string, unknown>[]>
): Promise<T | null> {
  const result = await query;
  return result.length > 0 ? (normalize(result[0]) as T) : null;
}
