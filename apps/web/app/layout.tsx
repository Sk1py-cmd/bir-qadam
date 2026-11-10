import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from './components/Language';
export const metadata: Metadata = { title: 'BIR QADAM — Hammasi bir qadam narida', description: 'Transport, ovqat, do‘konlar va xizmatlar — bir joyda.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="uz"><body><LanguageProvider>{children}</LanguageProvider></body></html>; }
