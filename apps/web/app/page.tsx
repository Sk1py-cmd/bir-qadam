import Link from 'next/link';
import MarketplaceDiscoveryLinks from './components/MarketplaceDiscoveryLinks';
import {ChevronRight,Newspaper,GraduationCap,BookOpenText,UsersRound,School} from 'lucide-react';
import MarketplaceChrome from './components/MarketplaceChrome';
import FirstVisitSlides from './admin/FirstVisitSlides';
import FeaturedServiceSlider from './components/FeaturedServiceSlider';
import FigmaDistrictPicker from './components/FigmaDistrictPicker';
import ServiceSearch from './components/ServiceSearch';
import HomeServiceCategories from './components/HomeServiceCategories';
import {T} from './components/Language';

export default function Home(){
 return <>
  <FirstVisitSlides role="client" accountId="public-visitor" />
  <MarketplaceChrome active="home" figmaHome>
  <div className="bq-figma-home" id="top">
   <div className="bq-figma-top"><FigmaDistrictPicker/><div className="bq-figma-top-actions"><Link className="bq-figma-bell" href="/news" ><Newspaper size={21} aria-hidden="true"/><span className="sr-only"><T k="figma.news"/></span></Link></div></div>
   <section className="bq-figma-hero" aria-labelledby="figma-hero-title">
    <h1 id="figma-hero-title"><T k="figma.today"/></h1>
    <ServiceSearch placeholderKey="figma.searchPlaceholder"/>
   </section>
   <HomeServiceCategories/>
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
 </>
}
