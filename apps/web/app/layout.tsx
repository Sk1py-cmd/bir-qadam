import type { Metadata } from 'next';
import { Onest } from 'next/font/google';
import './globals.css';
import './components/bq-design-system.css';
import './components/marketplace.css';
import './components/home.css';
import './components/services-expanded.css';
import './components/unified.css';
import './components/service-experience.css';
import './components/designer-foundation.css';
import './components/figma-mobile.css';
import './components/figma-polish.css';
import './components/intercity-taxi.css';
import './components/intercity-refine.css';
import './components/mobile-controls.css';
import './components/settings-compact.css';
import './components/settings-page.css';
import './components/taxi-modes.css';
import './components/settings-guidance.css';
import './components/taxi-elegant.css';
import './components/trip-calendar.css';
import './components/taxi-next.css';
import './components/admin-drivers.css';
import './components/responsive-all-devices.css';
import './components/home-categories-first.css';
import './components/home-education.css';
import './components/device-layout-refinement.css';
import { LanguageProvider } from './components/Language';
import { AppearanceProvider } from './components/AppearanceProvider';
import { CityProvider } from './components/CityProvider';
const onest=Onest({subsets:['latin','cyrillic'],display:'swap',variable:'--font-onest'});
export const metadata: Metadata = {
 title: 'BIR QADAM — Hammasi bir qadam narida',
 description: 'Transport, ovqat, do‘konlar va mahalliy xizmatlar — bir joyda.',
 icons:{icon:'/icon.svg'},
 manifest:'/manifest.webmanifest'
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){
 return <html lang="uz"><body className={onest.variable}><LanguageProvider><AppearanceProvider><CityProvider>{children}</CityProvider></AppearanceProvider></LanguageProvider></body></html>;
}