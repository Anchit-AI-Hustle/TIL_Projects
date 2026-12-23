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
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
