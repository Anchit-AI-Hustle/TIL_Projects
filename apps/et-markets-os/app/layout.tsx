import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ET Markets OS | Adaptive Multi-Asset Investing & Intelligence',
  description: 'Adaptive 4-tier investing, trading, learning, and market intelligence platform powered by live Economic Times data.',
  robots: { index: false, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
