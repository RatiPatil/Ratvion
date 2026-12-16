import localFont from "next/font/local";
const geist=localFont({src:"../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2",weight:"100 900"});
import type { ReactNode } from 'react';
import './style.css';
export const metadata={title:'Codevia | Coding practice',description:'Build your profile and practise coding.'};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body className={geist.className}>{children}</body></html>}
