import { headers } from 'next/headers';
import AutomatorWorkspace from '@/components/AutomatorWorkspace';
import { loadDefaultCourseSnapshot } from '@/lib/defaultSnapshot';

async function resolveInitialApiBaseUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL;
  if (process.env.CF_PAGES_URL) return process.env.CF_PAGES_URL;
  if (process.env.URL) return process.env.URL;
  try {
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host');
    if (host) {
      const proto =
        h.get('x-forwarded-proto') ||
        (host.includes('localhost') || host.startsWith('127.0.0.1')
          ? 'http'
          : 'https');
      return `${proto}://${host}`;
    }
  } catch {
    // fallback below
  }
  return 'http://localhost:3000';
}

export default async function HomePage() {
  const initialApiBaseUrl = await resolveInitialApiBaseUrl();
  const initialSnapshot = await loadDefaultCourseSnapshot(initialApiBaseUrl);
  return (
    <AutomatorWorkspace
      initialSnapshot={initialSnapshot}
      initialApiBaseUrl={initialApiBaseUrl}
    />
  );
}
