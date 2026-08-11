import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Duel de Dés — prototype',
  description: 'Prototype de duel fantasy 1 contre 1 basé sur des dés.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
