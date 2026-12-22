import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'My Agents | TIMES One plan desk',
  description: 'Independent product concept for custom news agents.',
  robots: { index: false, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-rule bg-surface px-5 py-3 text-sm">
          <strong>TIMES | One plan desk</strong>
          <span className="text-muted">Independent product concept · No payments collected</span>
        </header>
        {children}
      </body>
    </html>
  );
}
