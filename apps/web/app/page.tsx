import Link from 'next/link';
import Image from 'next/image';
import {Bell,CarFront,Utensils,Scissors,Pill,Wrench,Megaphone,ArrowRight,ChevronRight,Newspaper} from 'lucide-react';
import MarketplaceChrome from './components/MarketplaceChrome';
import FigmaDistrictPicker from './components/FigmaDistrictPicker';
import ServiceSearch from './components/ServiceSearch';
import HomeMarketplaceHighlights from './components/HomeMarketplaceHighlights';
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
 return <MarketplaceChrome active="home" figmaHome>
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
   <HomeMarketplaceHighlights/>
   <section className="bq-figma-section bq-figma-news" aria-labelledby="figma-news-title">
    <div className="bq-figma-section-heading"><h2 id="figma-news-title"><T k="figma.latestNews"/></h2><Link href="/news"><T k="figma.viewAll"/><ChevronRight size={16}/></Link></div>
    <Link href="/news" className="bq-figma-news-empty"><Newspaper size={25}/><div><strong><T k="figma.newsSoon"/></strong><span><T k="figma.newsSoonText"/></span></div><ArrowRight size={18}/></Link>
   </section>
   <p className="bq-figma-notice" id="about"><T k="home.statusNote"/></p>
  </div>
 </MarketplaceChrome>
}
