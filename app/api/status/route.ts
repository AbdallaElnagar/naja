import { NextResponse } from 'next/server';
import { dataSource, serviceClient } from '@/lib/supabase-server';

/**
 * Read-only health probe: is this deployment reading the real database, or
 * falling back to the bundled snapshots? The answer is one boolean. Table
 * counts, database error text and the commit/deployment identifiers are
 * operator detail, so they stay in the server log, not in a public response.
 */
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const TABLES = ['surahs', 'ayahs', 'azkar_categories', 'azkar_items', 'hadiths'] as const;

export async function GET() {
  const source = dataSource();
  let ok = source !== 'postgres';
  let status = 200;

  if (source === 'postgres') {
    try {
      const supabase = serviceClient();
      ok = true;
      for (const table of TABLES) {
        const { error } = await supabase.from(table).select('*', { count: 'exact', head: true });
        if (error) {
          console.error(`status probe: ${table}: ${error.message}`);
          ok = false;
        }
      }
    } catch (error) {
      console.error('status probe:', error instanceof Error ? error.message : String(error));
      ok = false;
    }
    if (!ok) status = 503;
  }

  return NextResponse.json(
    {
      app: 'naja',
      ok,
      dataSource: source,
      checkedAt: new Date().toISOString(),
    },
    {
      status,
      headers: {
        'x-naja-data-source': source,
        'cache-control': 'no-store',
      },
    },
  );
}
