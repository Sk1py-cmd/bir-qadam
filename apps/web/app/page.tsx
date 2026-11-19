import Link from 'next/link';
import Image from 'next/image';
import {Bell,CarFront,Utensils,Scissors,Pill,Wrench,Megaphone,ArrowRight,Map,Heart,ChevronRight,Newspaper} from 'lucide-react';
import MarketplaceChrome from './components/MarketplaceChrome';
import FirstVisitSlides from './admin/FirstVisitSlides';
import FigmaDistrictPicker from './components/FigmaDistrictPicker';
import ServiceSearch from './components/ServiceSearch';
import {T} from './components/Language';

const categories=[
 {href:'/services/transport',label:'service.taxi',Icon:CarFront},
 {href:'/restaurants',label:'figma.food',Icon:Utensils},
 {href:'/services/barbers',label:'figma.barberShort',Icon:Scissors},
 {href:'/services/pharmacies',label:'service.pharmacies',Icon:Pill},
 {href:'/services/builders',label:'figma.master',Icon:Wrench},
 {href:'/services/classifieds',label:'figma.ads',Icon:Megaphone},
] as const;
export default function Home(){
 return <>
  <FirstVisitSlides role="client" accountId="public-visitor" />
  <MarketplaceChrome active="home" figmaHome>
  <div className="bq-figma-home" id="top">
   <div className="bq-figma-top"><FigmaDistrictPicker/><div className="bq-figma-top-actions"><Link className="bq-figma-bell" href="/news" title="Notifications"><Bell size={21}/></Link></div></div>
   <section className="bq-figma-hero" aria-labelledby="figma-hero-title">
    <h1 id="figma-hero-title"><T k="figma.today"/></h1>
    <ServiceSearch placeholderKey="figma.searchPlaceholder"/>
   </section>
   <Link href="/services/transport?mode=intercity" className="bq-figma-taxi">
    <div className="bq-figma-taxi-copy">
     <h2><T k="figma.intercity"/></h2>
     <p><T k="figma.taxiDescription"/></p>
     <span className="bq-figma-taxi-button"><T k="figma.viewTrips"/><ArrowRight size={16}/></span>
    </div>
    <Image src="/figma/car.png" width={92} height={104} alt="" unoptimized/>
   </Link>
   <section className="bq-figma-services" aria-labelledby="figma-services-title">
    <h2 id="figma-services-title"><T k="figma.services"/></h2>
    <div className="bq-figma-category-grid">{categories.map(({href,label,Icon})=>
     <Link href={href} key={href} className="bq-figma-category"><Icon size={24} strokeWidth={1.8}/><span><T k={label}/></span></Link>
    )}</div>
   </section>
   <section className="bq-figma-section" aria-labelledby="figma-nearby-title">
    <div className="bq-figma-section-heading"><h2 id="figma-nearby-title"><T k="figma.nearby"/></h2><Link href="/services" title="Explore services"><Map size={17}/><T k="figma.mapLater"/></Link></div>
    <p className="bq-figma-preview-note"><T k="figma.previewListings"/></p>
    <div className="bq-figma-horizontal">
     <article className="bq-figma-place">
      <div className="bq-figma-place-image"><Image src="/figma/osh.png" alt="" width={240} height={140} unoptimized/><Heart size={20} aria-hidden="true" className="bq-figma-place-heart"/></div>
      <strong>Choyxona “Navro‘z”</strong><span><T k="figma.sampleRestaurant"/></span><small><T k="figma.sample"/></small>
     </article>
     <article className="bq-figma-place"><div className="bq-figma-place-image bq-figma-image-placeholder"><Scissors size={36}/></div><strong>“Usta Bek”</strong><span><T k="figma.sampleBarber"/></span><small><T k="figma.sample"/></small></article>
    </div>
   </section>
   <section className="bq-figma-section" aria-labelledby="figma-ads-title">
    <div className="bq-figma-section-heading"><h2 id="figma-ads-title"><T k="figma.newAds"/></h2><Link href="/services/classifieds"><T k="figma.viewAll"/><ChevronRight size={16}/></Link></div>
    <p className="bq-figma-preview-note"><T k="figma.previewListings"/></p>
    <div className="bq-figma-horizontal bq-figma-ads">
     <article><Image src="/figma/car.png" alt="" width={150} height={120} unoptimized/><strong><T k="figma.carPrice"/></strong><span>Nexia 3, 2019</span><small><T k="figma.sample"/></small></article>
     <article><div className="bq-figma-ad-placeholder"><span><T k="figma.roomsShort"/></span></div><strong><T k="figma.flatPrice"/></strong><span><T k="figma.flatDetails"/></span><small><T k="figma.sample"/></small></article>
     <article><div className="bq-figma-ad-placeholder"><span><T k="figma.phone"/></span></div><strong><T k="figma.phonePrice"/></strong><span><T k="figma.phone"/></span><small><T k="figma.sample"/></small></article>
    </div>
   </section>
   <section className="bq-figma-section bq-figma-news" aria-labelledby="figma-news-title">
    <div className="bq-figma-section-heading"><h2 id="figma-news-title"><T k="figma.latestNews"/></h2><Link href="/news"><T k="figma.viewAll"/><ChevronRight size={16}/></Link></div>
    <Link href="/news" className="bq-figma-news-empty"><Newspaper size={25}/><div><strong><T k="figma.newsSoon"/></strong><span><T k="figma.newsSoonText"/></span></div><ArrowRight size={18}/></Link>
   </section>
   <p className="bq-figma-notice" id="about"><T k="home.statusNote"/></p>
  </div>
 </MarketplaceChrome>
 </>;
}
