import { NextRequest, NextResponse } from 'next/server';
import { generateOneClickBundle } from '@/lib/bundleGenerator';
import { AutomationConfig } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<AutomationConfig>;
    const config: AutomationConfig = {
      apiBaseUrl:
        typeof body?.apiBaseUrl === 'string' && body.apiBaseUrl.trim()
          ? body.apiBaseUrl.trim()
          : process.env.APP_URL ||
            process.env.CF_PAGES_URL ||
            (req.nextUrl?.origin && req.nextUrl.origin !== 'null'
              ? req.nextUrl.origin
              : '') ||
            'http://localhost:3000',
      voiceName: body?.voiceName || 'Kore',
      stylePrompt:
        typeof body?.stylePrompt === 'string'
          ? body.stylePrompt
          : 'Native Latin American Spanish speaker, clear articulation, natural moderate pace',
      preSpeakDelayMs:
        typeof body?.preSpeakDelayMs === 'number' ? body.preSpeakDelayMs : 600,
      interStepDelayMs:
        typeof body?.interStepDelayMs === 'number'
          ? body.interStepDelayMs
          : 900,
      autoClickMic: body?.autoClickMic ?? true,
      preFetchAllVisible: body?.preFetchAllVisible ?? true,
      monitorInSpeakers: body?.monitorInSpeakers ?? true,
      injectIdleFloor: body?.injectIdleFloor ?? true,
      autoAdvance: body?.autoAdvance ?? true,
      autoType: body?.autoType ?? true,
    };

    const zipBytes = await generateOneClickBundle(config);

    return new NextResponse(Buffer.from(zipBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="fair-rosetta-bundle.zip"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to build 1-Click bundle';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
