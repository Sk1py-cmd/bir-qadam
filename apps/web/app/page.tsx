import Link from 'next/link';
import CitySelector from './components/CitySelector';
import ServiceSearch from './components/ServiceSearch';
import MarketplaceChrome from './components/MarketplaceChrome';
import {T} from './components/Language';
import {ArrowRight,ArrowUpRight,MapPin} from 'lucide-react';
import {ServiceIcon} from './components/ServiceIcons';
import {SERVICE_LINKS} from './lib/service-catalog';

const quick=['taxi','food','shops','auto-services'] as const;

export default function Home(){
 return <MarketplaceChrome active="home">
  <div className="bq-home bq-home-reimagined">
   <div className="bq-home-container">
    <div className="bq-home-location"><span className="bq-home-location-label"><MapPin size={15}/><T k="home.cityLabel"/></span><CitySelector compact/></div>
    <section className="bq-home-intro" aria-labelledby="home-title">
     <h1 id="home-title"><T k="home.question"/></h1>
     <p><T k="home.subtitle"/></p>
     <ServiceSearch/>
    </section>
    <section className="bq-home-launcher" id="services" aria-labelledby="home-services-heading">
     <div className="bq-home-launcher-heading">
      <div><h2 id="home-services-heading"><T k="home.primaryTitle"/></h2><p><T k="home.servicesHint"/></p></div>
      <Link href="/services" className="bq-home-launcher-view"><T k="home.allShort"/><ArrowUpRight size={17}/></Link>
     </div>
     <div className="bq-home-app-grid">
      {quick.map(slug=><Link key={slug} href={SERVICE_LINKS[slug]} className={'bq-home-app bq-home-app-'+slug}>
       <span className="bq-home-app-icon"><ServiceIcon slug={slug} size={25}/></span>
       <span className="bq-home-app-label"><T k={slug==='food'?'home.restaurantsShort':('service.'+slug) as any}/></span>
       <ArrowRight className="bq-home-app-arrow" size={17} aria-hidden="true"/>
      </Link>)}
     </div>
    </section>
    <section className="bq-home-quiet-partner" id="partners">
     <div className="bq-home-quiet-partner-mark"><ArrowUpRight size={19}/></div>
     <div><span className="bq-home-quiet-partner-kicker"><T k="home.partnerLabelNew"/></span><h2><T k="home.partnerTitleNew"/></h2><p><T k="home.partnerDescNew"/></p></div>
    </section>
    <div className="bq-home-quiet-status" id="about"><span className="bq-home-quiet-status-dot"/><T k="home.statusNote"/></div>
    <footer className="bq-home-footer"><span>BIR QADAM © 2026</span><span><T k="home.taglineSmall"/></span></footer>
   </div>
  </div>
 </MarketplaceChrome>;
}
