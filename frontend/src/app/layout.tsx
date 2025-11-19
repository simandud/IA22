import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AutoFounder AI - AI-Powered Startup Generator',
  description: 'Generate fully documented startup ideas with business models, branding, pitch decks, financial projections, and more using AI.',
  keywords: 'startup, AI, business model, pitch deck, financial projections, MVP, marketing plan, entrepreneur',
  authors: [{ name: 'AutoFounder AI Team' }],
  openGraph: {
    title: 'AutoFounder AI - AI-Powered Startup Generator',
    description: 'Generate fully documented startup ideas with AI',
    type: 'website',
    url: 'https://autofounder.ai',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AutoFounder AI',
    description: 'Generate fully documented startup ideas with AI',
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </body>
    </html>
  );
}
