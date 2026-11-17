import Link from 'next/link';
import MarketplaceDiscoveryLinks from './components/MarketplaceDiscoveryLinks';
import {CarFront,UtensilsCrossed,ShoppingBag,Truck,Scissors,HeartPulse,Wrench,Megaphone,ArrowRight,ChevronRight,Newspaper,Hotel,BusFront,Grid3X3,Settings2,GraduationCap,BookOpenText,UsersRound,School} from 'lucide-react';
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
   <div className="bq-figma-top"><FigmaDistrictPicker/><div className="bq-figma-top-actions"><Link className="bq-figma-bell" href="/news" ><Newspaper size={21} aria-hidden="true"/><span className="sr-only"><T k="figma.news"/></span></Link></div></div>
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
   <MarketplaceDiscoveryLinks/>
   <p className="bq-figma-notice" id="about"><T k="home.statusNote"/></p>
  </div>
 </MarketplaceChrome>
}
