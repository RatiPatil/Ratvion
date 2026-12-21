import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { productName } from './brand';
import './style.css';
import './workspace.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || 'ratvion.vercel.app')),
  applicationName: productName,
  title: {
    default: productName + ' | Coding practice and placements',
    template: '%s | ' + productName,
  },
  description: 'Study programming, practise coding and track campus placement applications with ' + productName + '.',
  openGraph: { siteName: productName, type: 'website' },
};

export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body>{children}</body></html>}
