import Link from 'next/link';
import {ArrowLeft,Info} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import ServiceGroupNavigator from '../components/ServiceGroupNavigator';
import MarketplaceDiscoveryLinks from '../components/MarketplaceDiscoveryLinks';
import {T} from '../components/Language';

export default function Services(){
 return <MarketplaceChrome active="services">
  <div className="bq-service-directory bq-service-directory-v2 bq-services-hub">
   <Link className="bq-directory-back" href="/"><ArrowLeft size={17}/><T k="directory.back"/></Link>
   <header className="bq-directory-heading">
    <h1><T k="directory.title"/></h1>
    <p><T k="directory.subtitle"/></p>
   </header>
   <ServiceGroupNavigator/>
   <MarketplaceDiscoveryLinks/>
   <aside className="bq-directory-notice"><Info size={18}/><T k="directory.subtitle2"/></aside>
  </div>
 </MarketplaceChrome>;
}
