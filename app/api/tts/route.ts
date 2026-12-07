import { NextRequest, NextResponse } from 'next/server';
import { ai, resolveLanguageName } from '@/lib/gemini';
import { GeminiVoiceName } from '@/lib/types';

const ALLOWED_VOICES: GeminiVoiceName[] = [
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
  'Zephyr',
];

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

interface CachedTtsResult {
  audioBase64: string;
  mimeType: string;
  sampleRate: number;
}

const ttsCache = new Map<string, CachedTtsResult>();
const MAX_CACHE_ENTRIES = 100;

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    const languageCode =
      typeof body?.languageCode === 'string' ? body.languageCode.trim() : 'ESP';
    const rawVoice =
      typeof body?.voiceName === 'string' ? body.voiceName.trim() : 'Kore';
    const voiceName: GeminiVoiceName = ALLOWED_VOICES.includes(
      rawVoice as GeminiVoiceName
    )
      ? (rawVoice as GeminiVoiceName)
      : 'Kore';
    const customStyle =
      typeof body?.stylePrompt === 'string' ? body.stylePrompt.trim() : '';

    if (!text) {
      return NextResponse.json(
        { error: 'Phrase text is required.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (text.length > 500) {
      return NextResponse.json(
        { error: 'Phrase text must be 500 characters or fewer.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
        },
        { status: 500, headers: CORS_HEADERS }
      );
    }

    const languageName = resolveLanguageName(languageCode);
    const effectiveStyle =
      customStyle ||
      `Native ${languageName} speaker, crisp pronunciation, natural moderate pace`;

    const cacheKey = `${text}::${languageCode}::${voiceName}::${effectiveStyle}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      return NextResponse.json(
        {
          ...cached,
          text,
          languageCode,
          voiceName,
          cached: true,
        },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: {
                style: effectiveStyle,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const inlineData =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const base64Audio = inlineData?.data;

    if (!base64Audio) {
      return NextResponse.json(
        { error: 'Gemini TTS returned no audio payload.' },
        { status: 502, headers: CORS_HEADERS }
      );
    }

    const result: CachedTtsResult = {
      audioBase64: base64Audio,
      mimeType: inlineData?.mimeType || 'audio/wav',
      sampleRate: 24000,
    };

    if (ttsCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(cacheKey, result);

    return NextResponse.json(
      {
        ...result,
        text,
        languageCode,
        voiceName,
        cached: false,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unexpected TTS synthesis error';
    const lower = message.toLowerCase();

    if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key')) {
      return NextResponse.json(
        {
          error:
            'Gemini API key permission or validation error. Check your key in Settings > Secrets.',
        },
        { status: 403, headers: CORS_HEADERS }
      );
    }

    if (lower.includes('429') || lower.includes('resource_exhausted')) {
      return NextResponse.json(
        {
          error:
            'Gemini TTS rate limit reached. Wait a moment or select a higher-quota API key in Settings > Secrets.',
        },
        { status: 429, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      { error: message },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
