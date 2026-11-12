import type {ReactNode} from 'react';
import Link from 'next/link';
import {House,CarFront,Megaphone,Newspaper,Settings2,UserRound} from 'lucide-react';
import BrandLogo from './BrandLogo';
import {T} from './Language';

type ActiveTab='home'|'services'|'shops'|'taxi'|'ads'|'news'|'profile';
export default function MarketplaceChrome({children,active='services',figmaHome=false}:{children:ReactNode;active?:ActiveTab;figmaHome?:boolean}){
 const is=(key:ActiveTab)=>active===key;
 return <div className={'bq-market bq-unified-shell'+(figmaHome?' bq-figma-app':'')}>
  {!figmaHome&&<header className="bq-market-header">
   <BrandLogo/>
   <div className="bq-market-header-actions">
    <Link className="bq-market-catalog-link" href="/services"><T k="services.all"/></Link>
    <Link href="/settings" className="bq-market-settings-link" aria-label="Settings"><Settings2 size={21}/><T k="settings.open"/></Link>
   </div>
  </header>}
  <main className="bq-market-main">{children}</main>
  <nav className="bq-market-tabbar bq-figma-tabbar" aria-label="BIR QADAM">
   <Link href="/" aria-current={is('home')?'page':undefined} className={is('home')?'is-active':undefined}><span className="bq-figma-tab-icon"><House size={21}/></span><span><T k="figma.tabHome"/></span></Link>
   <Link href="/services/transport" aria-current={is('taxi')?'page':undefined} className={is('taxi')?'is-active':undefined}><span className="bq-figma-tab-icon"><CarFront size={21}/></span><span><T k="service.taxi"/></span></Link>
   <Link href="/services/classifieds" aria-current={is('ads')?'page':undefined} className={is('ads')?'is-active':undefined}><span className="bq-figma-tab-icon"><Megaphone size={21}/></span><span><T k="figma.ads"/></span></Link>
   <Link href="/news" aria-current={is('news')?'page':undefined} className={is('news')?'is-active':undefined}><span className="bq-figma-tab-icon"><Newspaper size={21}/></span><span><T k="figma.news"/></span></Link>
   <Link href="/profile" aria-current={is('profile')?'page':undefined} className={is('profile')?'is-active':undefined}><span className="bq-figma-tab-icon"><UserRound size={21}/></span><span><T k="figma.profile"/></span></Link>
  </nav>
 </div>;
}
