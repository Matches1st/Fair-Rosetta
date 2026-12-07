import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseRosettaSnapshot } from '@/lib/rosettaParser';

const DEFAULT_SNAPSHOT_PATH = path.join(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'Welcome_to_Rosetta_Stone__ce6744f1.html'
);

export async function GET() {
  try {
    const html = await readFile(DEFAULT_SNAPSHOT_PATH, 'utf-8');
    const snapshot = parseRosettaSnapshot(
      html,
      'Welcome_to_Rosetta_Stone__ce6744f1.html'
    );
    return NextResponse.json({ snapshot });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to load Rosetta Stone snapshot';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const html = typeof body?.html === 'string' ? body.html : '';
    const sourceName =
      typeof body?.sourceName === 'string' && body.sourceName.trim()
        ? body.sourceName.trim()
        : 'Pasted Snapshot';

    if (!html.trim()) {
      return NextResponse.json(
        { error: 'HTML content is required to parse a snapshot.' },
        { status: 400 }
      );
    }

    const snapshot = parseRosettaSnapshot(html, sourceName);
    if (snapshot.activities.length === 0) {
      return NextResponse.json(
        {
          error:
            'No Rosetta Stone [data-qa="ActText-*"] elements were detected in the provided HTML.',
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ snapshot });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to parse snapshot HTML';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
