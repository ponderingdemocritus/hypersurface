import './globals.css';
import type {ReactNode} from 'react';
import {COLLECTION_NAME} from '../lib/config';

export const metadata = {title: COLLECTION_NAME + ' — Mint', description: 'Mint ' + COLLECTION_NAME};

export default function RootLayout({children}: {children: ReactNode}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
