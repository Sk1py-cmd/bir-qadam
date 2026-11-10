import Link from 'next/link';
import Image from 'next/image';
import BrandLogo from './components/BrandLogo';
import SettingsMenu from './components/SettingsMenu';
import ServiceSearch from './components/ServiceSearch';
import { T } from './components/Language';
import { ArrowRight, ArrowUpRight, BedDouble, BusFront, CarFront, ChevronRight, Compass, HeartPulse, House, MapPin, Package, ShoppingBag, UtensilsCrossed } from 'lucide-react';

const featured=[
 {slug:'taxi',icon:CarFront},
 {slug:'food',icon:UtensilsCrossed},
 {slug:'shops',icon:ShoppingBag},
 {slug:'delivery',icon:Package}
] as const;
const additional=[
 {slug:'hotels',icon:BedDouble},
 {slug:'transport',icon:BusFront},
 {slug:'medical',icon:HeartPulse},
 {slug:'more',icon:Compass}
] as const;

export default function Home(){
 return <main className="bq-app bq-app-v2">
  <header className="bq2-header">
   <BrandLogo/>
   <SettingsMenu/>
  </header>
  <div className="bq2-wrap">
   <section className="bq2-intro" aria-labelledby="bq2-title">
    <div className="bq2-intro-copy">
     <span className="bq2-eyebrow"><span className="bq2-eyebrow-dot"/> <T k="home.eyebrow"/></span>
     <h1 id="bq2-title"><T k="home.question"/></h1>
     <p><T k="home.subtitle"/></p>
     <ServiceSearch/>
    </div>
    <div className="bq2-brand-card" aria-hidden="true">
     <span>BIR QADAM / 2026</span>
     <Image src="/brand/bir-qadam-mark.svg" alt="" width={194} height={148} unoptimized/>
     <strong><T k="footer.slogan"/></strong>
    </div>
   </section>

   <section className="bq2-section" id="services" aria-labelledby="bq2-services-title">
    <div className="bq2-section-heading">
     <div><span className="bq2-overline"><T k="home.quick"/></span><h2 id="bq2-services-title"><T k="home.popular"/></h2></div>
     <Link href="/catalog" className="bq2-view-all"><T k="home.all"/><ArrowUpRight size={17}/></Link>
    </div>
    <div className="bq2-featured">
     {featured.map(({slug,icon:Icon},index)=><Link key={slug} href={slug==='shops'?'/catalog?kind=store':slug==='food'?'/catalog?kind=restaurant':'/services/'+slug} className={'bq2-feature bq2-feature-'+index}>
      <div className="bq2-feature-top"><span className="bq2-feature-icon"><Icon size={27} strokeWidth={1.9}/></span><ArrowUpRight className="bq2-feature-arrow" size={20}/></div>
      <div className="bq2-feature-text"><strong><T k={('service.'+slug) as any}/></strong><span><T k={('service.'+slug+'.desc') as any}/></span></div>
     </Link>)}
    </div>
   </section>

   <section className="bq2-more" aria-labelledby="bq2-more-title">
    <div className="bq2-section-heading"><div><span className="bq2-overline">BIR QADAM</span><h2 id="bq2-more-title"><T k="home.more"/></h2></div></div>
    <div className="bq2-more-grid">{additional.map(({slug,icon:Icon})=><Link href={'/services/'+slug} className="bq2-more-item" key={slug}><span className="bq2-more-icon"><Icon size={23} strokeWidth={1.8}/></span><span><T k={('service.'+slug) as any}/></span><ChevronRight size={17}/></Link>)}</div>
   </section>

   <section className="bq2-partners" id="partners" aria-labelledby="bq2-partner-title">
    <div className="bq2-partner-copy"><span className="bq2-overline"><T k="home.partnerLabel"/></span><h2 id="bq2-partner-title"><T k="home.partnerTitle"/></h2><p><T k="home.partnerDesc"/></p><a href="#about"><T k="home.partnerLink"/><ArrowRight size={18}/></a></div>
    <div className="bq2-partner-mark" aria-hidden="true"><Image src="/brand/bir-qadam-mark.svg" alt="" width={156} height={119} unoptimized/></div>
   </section>

   <section className="bq2-preview" id="about"><MapPin size={19}/><div><strong><T k="home.previewLabel"/></strong><p><T k="home.previewDesc"/></p></div></section>
   <footer className="bq2-footer"><BrandLogo/><span><T k="footer.slogan"/></span></footer>
  </div>
  <nav className="bq2-bottom-nav" aria-label="BIR QADAM">
   <Link className="is-active" href="/"><House size={23} strokeWidth={1.9}/><span><T k="home.mobileHome"/></span></Link>
   <Link href="/catalog"><Compass size={23} strokeWidth={1.9}/><span><T k="home.mobileCatalog"/></span></Link>
   <Link href="/#partners"><ShoppingBag size={23} strokeWidth={1.9}/><span><T k="home.mobilePartners"/></span></Link>
   <Link href="/#about"><MapPin size={23} strokeWidth={1.9}/><span><T k="home.mobileAbout"/></span></Link>
  </nav>
 </main>;
}
