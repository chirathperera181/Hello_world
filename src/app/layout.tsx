import type { Metadata } from 'next';
import {
  JetBrains_Mono,
  Michroma,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { ToastProvider } from '@/lib/store/toast-store';
import { ToastRegion } from '@/components/ui/toast-region';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  weight: ['400', '500', '600', '700'],
});

const michroma = Michroma({
  subsets: ['latin'],
  variable: '--font-michroma',
  weight: '400',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Rooted Studio — Botanical Propagation Studio & Client Portal',
  description:
    'Precision plant propagation e-commerce, live rooting telemetry, and climate-guarded delivery.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-theme="obsidian"
      data-density="airy"
      className={`${plusJakarta.variable} ${michroma.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          {children}
          <ToastRegion />
        </ToastProvider>
      </body>
    </html>
  );
}
