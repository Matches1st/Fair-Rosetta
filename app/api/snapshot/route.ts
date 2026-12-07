import { NextRequest, NextResponse } from 'next/server';
import { loadDefaultCourseSnapshot } from '@/lib/defaultSnapshot';
import { parseRosettaSnapshot } from '@/lib/rosettaParser';

export async function GET(req: NextRequest) {
  try {
    const snapshot = await loadDefaultCourseSnapshot(req.nextUrl.origin);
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
