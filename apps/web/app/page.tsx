import Link from 'next/link';
import Image from 'next/image';
import {Bell,CarFront,UtensilsCrossed,ShoppingBag,Truck,Scissors,HeartPulse,Wrench,Megaphone,ArrowRight,Map,Heart,ChevronRight,Newspaper,Hotel,BusFront,Grid3X3,Settings2,GraduationCap,BookOpenText,UsersRound,School} from 'lucide-react';
import MarketplaceChrome from './components/MarketplaceChrome';
import FeaturedServiceSlider from './components/FeaturedServiceSlider';
import FigmaDistrictPicker from './components/FigmaDistrictPicker';
import ServiceSearch from './components/ServiceSearch';
import {T} from './components/Language';

// Existing service destinations and existing UZ/RU/EN strings; no new storefronts are invented.
const categories=[
 {href:'/services/transport',label:'service.taxi',Icon:CarFront},
 {href:'/restaurants',label:'catalog.restaurantsItem',Icon:UtensilsCrossed},
 {href:'/shops',label:'service.shops',Icon:ShoppingBag},
 {href:'/services/delivery',label:'service.delivery',Icon:Truck},
 {href:'/services/barbers',label:'figma.barberShort',Icon:Scissors},
 {href:'/services/clinics',label:'service.medical',Icon:HeartPulse},
 {href:'/services/builders',label:'figma.master',Icon:Wrench},
 {href:'/services/classifieds',label:'service.classifieds',Icon:Megaphone},
 {href:'/services/hotels',label:'service.hotels',Icon:Hotel},
 {href:'/services/auto-services',label:'service.auto-services',Icon:Settings2},
 {href:'/services/transport?mode=intercity',label:'service.transport',Icon:BusFront},
 {href:'/services',label:'service.more',Icon:Grid3X3},
] as const;
export default function Home(){
 return <MarketplaceChrome active="home" figmaHome>
  <div className="bq-figma-home" id="top">
   <div className="bq-figma-top"><FigmaDistrictPicker/><div className="bq-figma-top-actions"><Link className="bq-figma-bell" href="/news" title="Notifications"><Bell size={21}/></Link></div></div>
   <section className="bq-figma-hero" aria-labelledby="figma-hero-title">
    <h1 id="figma-hero-title"><T k="figma.today"/></h1>
    <ServiceSearch placeholderKey="figma.searchPlaceholder"/>
   </section>
   <section className="bq-figma-services bq-home-services-first" aria-labelledby="figma-services-title">
    <div className="bq-home-services-heading">
     <h2 id="figma-services-title"><T k="figma.services"/></h2>
     <Link href="/services" className="bq-home-services-all"><T k="services.all"/><ArrowRight size={16} aria-hidden="true"/></Link>
    </div>
    <div className="bq-figma-category-grid">{categories.map(({href,label,Icon})=>
     <Link href={href} key={href} className="bq-figma-category"><Icon size={24} strokeWidth={1.8}/><span><T k={label}/></span></Link>
    )}</div>
   </section>
   <section className="bq-home-education-strip" aria-labelledby="bq-home-education-title">
    <Link href="/services/education" className="bq-home-education-intro">
     <span className="bq-home-education-icon"><GraduationCap size={25} strokeWidth={1.8}/></span>
     <span className="bq-home-education-title"><strong id="bq-home-education-title"><T k="service.education"/></strong><small><T k="education.homeHint"/></small></span>
     <ChevronRight size={18} className="bq-home-education-arrow" aria-hidden="true"/>
    </Link>
    <div className="bq-home-education-links">
     <Link href="/services/education/courses"><BookOpenText size={16}/><T k="subservice.education.courses"/></Link>
     <Link href="/services/education/tutors"><UsersRound size={16}/><T k="subservice.education.tutors"/></Link>
     <Link href="/services/education/private-schools"><School size={16}/><T k="subservice.education.private-schools"/></Link>
    </div>
   </section>
   <FeaturedServiceSlider/>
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
}
