import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Pixelify_Sans, Silkscreen } from 'next/font/google';
import './globals.css';

const pixelifySans = Pixelify_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-pixel-display',
  display: 'swap',
});

const silkscreen = Silkscreen({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-pixel-ui',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'DropVault — Temporary File Vault',
  description:
    'Upload large temporary files up to 500 MB, generate shareable public links, and permanently delete them when finished.',
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#07111f',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pixelifySans.variable} ${silkscreen.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-mono bg-[#06101d] text-sky-50 antialiased min-h-screen overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
