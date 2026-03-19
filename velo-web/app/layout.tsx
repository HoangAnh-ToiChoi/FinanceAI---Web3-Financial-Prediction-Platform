import type { Metadata } from 'next';
import { Prompt } from 'next/font/google';
import { Providers } from '@/components/providers';
import './globals.css';

const prompt = Prompt({
  subsets: ['vietnamese', 'latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-prompt',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Velo - AI Stock Prediction + Web3 Crypto Tracker',
  description: 'AI-powered stock prediction and Web3 cryptocurrency tracking platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={`${prompt.variable} font-prompt antialiased bg-background text-foreground`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
