import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import type { ReactNode } from 'react';
import './style.css';
import './workspace.css';
export const metadata={title:'Codevia | Coding practice',description:'Build your profile and practise coding.'};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body>{children}</body></html>}
