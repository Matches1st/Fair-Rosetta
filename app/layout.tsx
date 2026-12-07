import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Fair Rosetta — Voice Task Automation & Gemini TTS',
  description:
    'Automate Rosetta Stone voice tasks using server-side Gemini TTS and browser getUserMedia virtual microphone stream injection.',
  icons: {
    icon: '/assets/aistudio/Fair_Rosetta_Logo_116e3662.png',
    apple: '/assets/aistudio/Fair_Rosetta_Logo_116e3662.png',
  },
  openGraph: {
    title: 'Fair Rosetta — Voice Task Automation & Gemini TTS',
    description:
      'Automate Rosetta Stone voice tasks using server-side Gemini TTS and browser getUserMedia virtual microphone stream injection.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fair Rosetta — Voice Task Automation & Gemini TTS',
    description:
      'Automate Rosetta Stone voice tasks using server-side Gemini TTS and browser getUserMedia virtual microphone stream injection.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-blue-100 selection:text-blue-900"
      >
        {children}
      </body>
    </html>
  );
}
