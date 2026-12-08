import type { Metadata, Viewport } from 'next';
import './globals.css';
import 'katex/dist/katex.min.css';

export const metadata: Metadata = {
  title: 'ЕНТ Математика — видеоуроки, тесты и пробные ЕНТ',
  description: 'Подготовка к ЕНТ по математике: 96 видеоуроков, тесты к каждому уроку, еженедельные пробные ЕНТ.',
  applicationName: 'Математика',
  appleWebApp: { capable: true, title: 'Математика', statusBarStyle: 'default' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#4F46E5' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap&subset=cyrillic" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
