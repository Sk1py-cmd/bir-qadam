import type {ReactNode} from 'react';
import Link from 'next/link';
import BrandLogo from './BrandLogo';
import {T} from './Language';
import MarketplaceBottomNav,{type ActiveTab} from './MarketplaceBottomNav';

export default function MarketplaceChrome({children,active='services',figmaHome=false}:{children:ReactNode;active?:ActiveTab;figmaHome?:boolean}){
 return <div className={'bq-market bq-unified-shell'+(figmaHome?' bq-figma-app':'')} translate="no">
  {!figmaHome&&<header className="bq-market-header">
   <BrandLogo/>
   <div className="bq-market-header-actions">
    {active!=='services'&&<Link className="bq-market-catalog-link" href="/#all-services"><T k="services.all"/></Link>}

   </div>
  </header>}
  <main className="bq-market-main">{children}</main>
  <MarketplaceBottomNav active={active}/>
 </div>;
}
