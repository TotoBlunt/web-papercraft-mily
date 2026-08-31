import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
});

const playfair = Playfair_Display({ 
  subsets: ['latin'],
  variable: '--font-playfair',
});

export const metadata: Metadata = {
  title: 'Mily Creaciones | Papelería Creativa & Flores Eternas',
  description: 'Catálogo visual de flores eternas, papercraft 3D y papelería personalizada para eventos y momentos inolvidables.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${inter.variable} ${playfair.variable} scroll-smooth`} suppressHydrationWarning>
      <body className="font-sans antialiased text-stone-900 bg-white" suppressHydrationWarning>
        <Navbar />
        {children}
      </body>
    </html>
  );
}
