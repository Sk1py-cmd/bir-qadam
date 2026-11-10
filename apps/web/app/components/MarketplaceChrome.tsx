import type {ReactNode} from 'react';
import Link from 'next/link';
import {House,Compass,Handshake,Info} from 'lucide-react';
import BrandLogo from './BrandLogo';
import SettingsMenu from './SettingsMenu';
import {T} from './Language';

export default function MarketplaceChrome({children}:{children:ReactNode}){
 return <div className="bq-market">
  <header className="bq-market-header"><BrandLogo/><div className="bq-market-header-actions"><Link className="bq-market-catalog-link" href="/services"><T k="services.all"/></Link><SettingsMenu/></div></header>
  <main className="bq-market-main">{children}</main>
  <nav className="bq-market-tabbar" aria-label="BIR QADAM">
   <Link href="/"><House size={22}/><span><T k="home.mobileHome"/></span></Link>
   <Link className="is-active" href="/services"><Compass size={22}/><span><T k="home.mobileCatalog"/></span></Link>
   <Link href="/#partners"><Handshake size={22}/><span><T k="home.mobilePartners"/></span></Link>
   <Link href="/#about"><Info size={22}/><span><T k="home.mobileAbout"/></span></Link>
  </nav>
 </div>;
}
