import type {ReactNode} from 'react';
import Link from 'next/link';
import {House,Compass,ShoppingBag,Info} from 'lucide-react';
import BrandLogo from './BrandLogo';
import SettingsMenu from './SettingsMenu';
import {T} from './Language';

type ActiveTab='home'|'services'|'shops';
export default function MarketplaceChrome({children,active='services'}:{children:ReactNode;active?:ActiveTab}){
 return <div className="bq-market bq-unified-shell">
  <header className="bq-market-header">
   <BrandLogo/>
   <div className="bq-market-header-actions">
    <Link className="bq-market-catalog-link" href="/services"><T k="services.all"/></Link>
    <SettingsMenu/>
   </div>
  </header>
  <main className="bq-market-main">{children}</main>
  <nav className="bq-market-tabbar" aria-label="BIR QADAM">
   <Link href="/" aria-current={active==='home'?'page':undefined} className={active==='home'?'is-active':undefined}><House size={22}/><span><T k="home.mobileHome"/></span></Link>
   <Link href="/services" aria-current={active==='services'?'page':undefined} className={active==='services'?'is-active':undefined}><Compass size={22}/><span><T k="home.mobileCatalog"/></span></Link>
   <Link href="/shops" aria-current={active==='shops'?'page':undefined} className={active==='shops'?'is-active':undefined}><ShoppingBag size={22}/><span><T k="service.shops"/></span></Link>
   <Link href="/#about"><Info size={22}/><span><T k="home.mobileAbout"/></span></Link>
  </nav>
 </div>;
}
