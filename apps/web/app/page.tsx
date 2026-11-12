import Link from 'next/link';
import {ArrowRight,ArrowUpRight,ChevronRight,MapPin,Hospital,Pill,Route,MoveUpRight} from 'lucide-react';
import MarketplaceChrome from './components/MarketplaceChrome';
import CitySelector from './components/CitySelector';
import ServiceSearch from './components/ServiceSearch';
import {T} from './components/Language';
import {ServiceIcon} from './components/ServiceIcons';
import {SERVICE_LINKS} from './lib/service-catalog';

const shortcuts=['taxi','food','shops','delivery','auto-services','beauty-salons','builders','hotels'] as const;

export default function Home(){
 return <MarketplaceChrome active="home">
  <div className="bq-design-home">
   <section className="bq-design-welcome" aria-labelledby="bq-design-title">
    <div className="bq-design-place">
     <span className="bq-design-place-kicker"><MapPin size={15} aria-hidden="true"/><T k="home.cityLabel"/></span>
     <CitySelector compact/>
    </div>
    <div className="bq-design-welcome-heading">
     <div>
      <span className="bq-design-welcome-overline">BIR QADAM</span>
      <h1 id="bq-design-title"><T k="home.question"/></h1>
      <p><T k="home.subtitle"/></p>
     </div>
    </div>
    <ServiceSearch/>
   </section>

   <section className="bq-design-shortcuts-section" aria-labelledby="bq-design-shortcuts-title">
    <div className="bq-design-section-heading">
     <div><h2 id="bq-design-shortcuts-title"><T k="home.primaryTitle"/></h2><p><T k="home.servicesHint"/></p></div>
     <Link href="/services" className="bq-design-view-all"><T k="home.allShort"/><ChevronRight size={16} aria-hidden="true"/></Link>
    </div>
    <div className="bq-design-shortcuts">
     {shortcuts.map(slug=><Link key={slug} href={SERVICE_LINKS[slug]} className={'bq-design-shortcut bq-design-shortcut-'+slug}>
      <span className="bq-design-shortcut-icon"><ServiceIcon slug={slug} size={24}/></span>
      <span className="bq-design-shortcut-label"><T k={slug==='food'?'home.restaurantsShort':('service.'+slug) as any}/></span>
     </Link>)}
    </div>
   </section>

   <section className="bq-design-feature" aria-label="BIR QADAM">
    <div className="bq-design-feature-copy">
     <span className="bq-design-feature-eyebrow"><span className="bq-design-feature-dot"/><T k="home.soonTag"/></span>
     <h2><T k="home.taglineSmall"/></h2>
     <p><T k="home.designNote"/></p>
     <Link href="/services"><T k="home.explore"/><ArrowUpRight size={17} aria-hidden="true"/></Link>
    </div>
    <div className="bq-design-feature-mark" aria-hidden="true">
     <span className="bq-design-feature-circle"><Route size={66} strokeWidth={1.1}/></span>
     <span className="bq-design-feature-star"><MoveUpRight size={28} strokeWidth={2}/></span>
    </div>
   </section>

   <section className="bq-design-discover" aria-labelledby="bq-design-discover-title">
    <div className="bq-design-section-heading">
     <div><h2 id="bq-design-discover-title"><T k="home.secondaryTitle"/></h2><p><T k="home.servicesHint"/></p></div>
    </div>
    <div className="bq-design-discover-grid">
     <Link className="bq-design-discover-card" href="/services/clinics">
      <span className="bq-design-discover-icon"><Hospital size={24} strokeWidth={1.8}/></span>
      <span className="bq-design-discover-copy"><strong><T k="service.clinics"/></strong><small><T k="service.clinics.desc"/></small></span>
      <ArrowRight size={18} className="bq-design-discover-arrow" aria-hidden="true"/>
     </Link>
     <Link className="bq-design-discover-card" href="/services/pharmacies">
      <span className="bq-design-discover-icon"><Pill size={24} strokeWidth={1.8}/></span>
      <span className="bq-design-discover-copy"><strong><T k="service.pharmacies"/></strong><small><T k="service.pharmacies.desc"/></small></span>
      <ArrowRight size={18} className="bq-design-discover-arrow" aria-hidden="true"/>
     </Link>
    </div>
   </section>

   <section className="bq-design-partner" id="partners">
    <div className="bq-design-partner-top"><span className="bq-design-partner-pill"><T k="home.partnerLabelNew"/></span></div>
    <strong><T k="home.partnerTitleNew"/></strong>
    <p><T k="home.partnerDescNew"/></p>
   </section>
   <div className="bq-design-footnote" id="about"><span className="bq-design-footnote-dot"/><T k="home.statusNote"/></div>
  </div>
 </MarketplaceChrome>;
}
