import Link from 'next/link';
import BrandLogo from './components/BrandLogo';
import SettingsMenu from './components/SettingsMenu';
import CitySelector from './components/CitySelector';
import ServiceSearch from './components/ServiceSearch';
import {T} from './components/Language';
import {ArrowRight,ArrowUpRight,BedDouble,BusFront,CarFront,Compass,HeartPulse,House,Info,MapPin,Package,Pill,ShoppingBag,UtensilsCrossed} from 'lucide-react';

const services=[
 {slug:'taxi',href:'/services/taxi',icon:CarFront,label:'service.taxi'},
 {slug:'food',href:'/restaurants',icon:UtensilsCrossed,label:'home.restaurantsShort'},
 {slug:'shops',href:'/shops',icon:ShoppingBag,label:'service.shops'},
 {slug:'delivery',href:'/services/delivery',icon:Package,label:'service.delivery'},
 {slug:'hotels',href:'/services/hotels',icon:BedDouble,label:'service.hotels'},
 {slug:'transport',href:'/services/transport',icon:BusFront,label:'service.transport'},
 {slug:'pharmacies',href:'/services/pharmacies',icon:Pill,label:'service.pharmacies'},
 {slug:'medical',href:'/services/medical',icon:HeartPulse,label:'service.medical'}
] as const;

export default function Home(){
 return <main className="bq-home bq-home-reimagined">
  <header className="bq-home-header">
   <BrandLogo/>
   <SettingsMenu/>
  </header>
  <div className="bq-home-container">
   <div className="bq-home-location"><span className="bq-home-location-label"><MapPin size={15}/><T k="home.cityLabel"/></span><CitySelector compact/></div>
   <section className="bq-home-intro" aria-labelledby="home-title">
    <div className="bq-home-kicker"><span className="bq-home-kicker-dot"/>BIR QADAM</div>
    <h1 id="home-title"><T k="home.question"/></h1>
    <p><T k="home.subtitle"/></p>
    <ServiceSearch/>
   </section>

   <section className="bq-home-launcher" id="services" aria-labelledby="home-services-heading">
    <div className="bq-home-launcher-heading">
     <div><h2 id="home-services-heading"><T k="home.primaryTitle"/></h2><p><T k="home.servicesHint"/></p></div>
     <Link href="/services" aria-label="All services" className="bq-home-launcher-view"><T k="home.allShort"/><ArrowUpRight size={16}/></Link>
    </div>
    <div className="bq-home-app-grid">
     {services.map(({slug,icon:Icon,href,label})=><Link key={slug} href={href} className={'bq-home-app bq-home-app-'+slug}>
      <span className="bq-home-app-icon"><Icon size={27} strokeWidth={1.75}/></span>
      <span className="bq-home-app-label"><T k={label}/></span>
     </Link>)}
    </div>
   </section>

   <section className="bq-home-quiet-partner" id="partners">
    <div className="bq-home-quiet-partner-mark"><ArrowUpRight size={20}/></div>
    <div><span className="bq-home-quiet-partner-kicker"><T k="home.partnerLabelNew"/></span><h2><T k="home.partnerTitleNew"/></h2><p><T k="home.partnerDescNew"/></p></div>
    <ArrowRight className="bq-home-quiet-partner-end" size={19}/>
   </section>
   <div className="bq-home-quiet-status" id="about"><span className="bq-home-quiet-status-dot"/><T k="home.statusNote"/></div>
   <footer className="bq-home-footer"><span>BIR QADAM © 2026</span><span><T k="home.taglineSmall"/></span></footer>
  </div>
  <nav className="bq-home-bottom-nav" aria-label="BIR QADAM">
   <Link className="is-active" href="/"><House size={22}/><span><T k="home.mobileHome"/></span></Link>
   <Link href="/services"><Compass size={22}/><span><T k="home.mobileCatalog"/></span></Link>
   <Link href="/#partners"><ShoppingBag size={22}/><span><T k="home.mobilePartners"/></span></Link>
   <Link href="/#about"><Info size={22}/><span><T k="home.mobileAbout"/></span></Link>
  </nav>
 </main>;
}
