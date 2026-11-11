import Link from 'next/link';
import BrandLogo from './components/BrandLogo';
import SettingsMenu from './components/SettingsMenu';
import CitySelector from './components/CitySelector';
import ServiceSearch from './components/ServiceSearch';
import {T} from './components/Language';
import {ArrowRight,ArrowUpRight,BedDouble,BusFront,CarFront,ChevronRight,Compass,HeartPulse,House,MapPin,Package,Pill,ShoppingBag,UtensilsCrossed} from 'lucide-react';

const primary=[
 {slug:'taxi',icon:CarFront,href:'/services/taxi',name:'service.taxi'},
 {slug:'food',icon:UtensilsCrossed,href:'/restaurants',name:'restaurants.title'},
 {slug:'shops',icon:ShoppingBag,href:'/shops',name:'service.shops'},
 {slug:'delivery',icon:Package,href:'/services/delivery',name:'service.delivery'}
] as const;
const secondary=[
 {slug:'hotels',icon:BedDouble,href:'/services/hotels'},
 {slug:'transport',icon:BusFront,href:'/services/transport'},
 {slug:'pharmacies',icon:Pill,href:'/services/pharmacies'},
 {slug:'medical',icon:HeartPulse,href:'/services/medical'}
] as const;

export default function Home(){
 return <main className="bq-home">
  <header className="bq-home-header">
   <BrandLogo/>
   <div className="bq-home-header-actions"><CitySelector compact/><SettingsMenu/></div>
  </header>
  <div className="bq-home-container">
   <section className="bq-home-intro" aria-labelledby="home-title">
    <div className="bq-home-kicker"><span className="bq-home-kicker-dot"/><T k="home.eyebrow"/></div>
    <h1 id="home-title"><T k="home.question"/></h1>
    <p><T k="home.subtitle"/></p>
    <ServiceSearch/>
   </section>

   <section className="bq-home-section bq-home-essentials" aria-labelledby="essentials-title" id="services">
    <div className="bq-home-section-head">
     <div><span className="bq-home-mini-label"><T k="home.quick"/></span><h2 id="essentials-title"><T k="home.primaryTitle"/></h2></div>
     <Link href="/services" className="bq-home-all"><T k="home.explore"/><ArrowUpRight size={17}/></Link>
    </div>
    <div className="bq-home-service-list">
     {primary.map(({slug,icon:Icon,href,name},i)=><Link href={href} key={slug} className={'bq-home-service bq-home-service-'+i}>
      <div className="bq-home-service-symbol"><Icon size={25} strokeWidth={1.8}/></div>
      <div className="bq-home-service-copy"><strong><T k={name}/></strong><span><T k={('service.'+slug+'.desc') as any}/></span></div>
      <ChevronRight className="bq-home-service-next" size={20} strokeWidth={1.8}/>
     </Link>)}
    </div>
   </section>

   <section className="bq-home-section bq-home-other" aria-labelledby="other-title">
    <div className="bq-home-section-head"><div><span className="bq-home-mini-label">BIR QADAM</span><h2 id="other-title"><T k="home.secondaryTitle"/></h2></div></div>
    <div className="bq-home-other-grid">
     {secondary.map(({slug,icon:Icon,href})=><Link href={href} key={slug} className="bq-home-other-link">
      <span className="bq-home-other-icon"><Icon size={21} strokeWidth={1.75}/></span>
      <span><T k={('service.'+slug) as any}/></span><ArrowUpRight size={17} strokeWidth={1.7}/>
     </Link>)}
    </div>
   </section>

   <section className="bq-home-partnership" id="partners" aria-labelledby="partner-title">
    <div className="bq-home-partner-icon"><ArrowUpRight size={24}/></div>
    <div className="bq-home-partner-content">
     <span className="bq-home-mini-label"><T k="home.partnerLabelNew"/></span>
     <h2 id="partner-title"><T k="home.partnerTitleNew"/></h2>
     <p><T k="home.partnerDescNew"/></p>
    </div>
    <span className="bq-home-partner-status"><span/><T k="home.partnerStatus"/></span>
   </section>

   <aside className="bq-home-preview" id="about"><MapPin size={17}/><span><T k="home.statusNote"/></span></aside>
   <footer className="bq-home-footer"><span>© BIR QADAM</span><span><T k="home.designNote"/></span></footer>
  </div>
  <nav className="bq-home-bottom-nav" aria-label="BIR QADAM">
   <Link className="is-active" href="/"><House size={23}/><span><T k="home.mobileHome"/></span></Link>
   <Link href="/services"><Compass size={23}/><span><T k="home.mobileCatalog"/></span></Link>
   <Link href="/#partners"><ShoppingBag size={23}/><span><T k="home.mobilePartners"/></span></Link>
   <Link href="/#about"><MapPin size={23}/><span><T k="home.mobileAbout"/></span></Link>
  </nav>
 </main>;
}
