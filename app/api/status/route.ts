import { NextResponse } from 'next/server';
import { dataSource, serviceClient } from '@/lib/supabase-server';

/**
 * Read-only health probe. It answers one question from outside the app: is this
 * deployment reading the real database, or falling back to the bundled
 * snapshots? Every number below is a live count returned by PostgREST, so a
 * response cannot be produced from the snapshot files.
 *
 * It never writes, never exposes a key, and never returns religious text.
 */
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const TABLES = ['surahs', 'ayahs', 'azkar_categories', 'azkar_items', 'hadiths'] as const;

export async function GET() {
  const source = dataSource();
  const startedAt = Date.now();
  const body: Record<string, unknown> = {
    app: 'naja',
    dataSource: source,
    checkedAt: new Date().toISOString(),
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    deployment: process.env.VERCEL_URL ?? null,
  };

  let status = 200;

  if (source !== 'postgres') {
    body.reads = 'snapshot files bundled with the build';
  } else {
    try {
      const supabase = serviceClient();
      const counts: Record<string, number | null> = {};
      const errors: string[] = [];

      for (const table of TABLES) {
        const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
        if (error) {
          counts[table] = null;
          errors.push(`${table}: ${error.message}`);
        } else {
          counts[table] = count ?? 0;
        }
      }

      body.reads = 'postgres via PostgREST';
      body.counts = counts;
      body.dbRoundTripMs = Date.now() - startedAt;

      if (errors.length > 0) {
        body.dbErrors = errors;
        status = 503;
      }
    } catch (error) {
      body.reads = 'postgres (unreachable)';
      body.dbErrors = [error instanceof Error ? error.message : String(error)];
      status = 503;
    }
  }

  return NextResponse.json(body, {
    status,
    headers: {
      'x-naja-data-source': source,
      'cache-control': 'no-store',
    },
  });
}
