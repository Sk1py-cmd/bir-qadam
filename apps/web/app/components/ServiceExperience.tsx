import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,ChevronRight,Info,MapPin,Route,CalendarDays,HandHeart,Search,Building2,CarFront,Disc,Truck,Wrench,Gauge,HardHat,BrickWall,PaintRoller,PanelsTopLeft,House,Plug,Home as HomeIcon,Smartphone,Sofa,Shapes,Scissors,Stethoscope,BriefcaseBusiness,Package,Hotel,HeartPulse,BusFront,ShoppingBag,UtensilsCrossed,GraduationCap,BookOpenText,UsersRound,School} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {T} from './Language';
import {ServiceIcon} from './ServiceIcons';
import {SERVICE_SUBCATEGORIES,isSubcategoryService,type ServiceSlug} from '../lib/service-catalog';
import EducationPartnerListings from './EducationPartnerListings';
import ServiceCategoryPartners from './ServiceCategoryPartners';

const specialtyIcons:Record<string,LucideIcon>={
 'auto-electrician':Gauge,'oil-change':Wrench,tires:Disc,towing:Truck,
 concrete:HardHat,brickwork:BrickWall,renovation:PaintRoller,ceilings:PanelsTopLeft,roofing:House,electrician:Plug,
 'real-estate':HomeIcon,cars:CarFront,furniture:Sofa,phones:Smartphone,other:Shapes,
 courses:BookOpenText,tutors:UsersRound,'private-schools':School
};
const designGroups:Record<ServiceSlug,'mobility'|'wellness'|'craft'|'discover'>={
 taxi:'mobility',delivery:'mobility',transport:'mobility',hotels:'discover',
 food:'discover',shops:'discover',barbers:'wellness','beauty-salons':'wellness',clinics:'wellness',dentistry:'wellness',pharmacies:'wellness',
 'auto-services':'craft',builders:'craft','daily-workers':'craft',plumbers:'craft',electricians:'craft',repairs:'craft',cleaning:'craft','car-wash':'craft',laundry:'craft',veterinary:'wellness',fitness:'wellness',classifieds:'discover',education:'discover'
};
const supportingIcons:Record<string,LucideIcon>={mobility:Route,wellness:HandHeart,craft:Wrench,discover:Search};
const miniIcons:Record<string,LucideIcon>={taxi:MapPin,delivery:Package,transport:BusFront,hotels:Hotel,barbers:Scissors,'beauty-salons':HandHeart,clinics:Stethoscope,dentistry:HeartPulse,pharmacies:Building2,builders:HardHat,'daily-workers':BriefcaseBusiness,classifieds:ShoppingBag,food:UtensilsCrossed,shops:ShoppingBag,'auto-services':Wrench,education:GraduationCap,plumbers:Wrench,electricians:Plug,repairs:Wrench,cleaning:HandHeart,'car-wash':CarFront,laundry:Package,veterinary:HeartPulse,fitness:UsersRound};

export default function ServiceExperience({slug,subservice}:{slug:ServiceSlug;subservice?:string}){
 const group=designGroups[slug];
 const hasSubcategories=isSubcategoryService(slug);
 const categories=hasSubcategories?SERVICE_SUBCATEGORIES[slug]:null;
 const isDetail=Boolean(subservice);
 const isNewDirectory=['plumbers','electricians','repairs','cleaning','car-wash','laundry','veterinary','fitness'].includes(slug);
 const HeroIcon=isDetail&&subservice?(specialtyIcons[subservice]||miniIcons[slug]):miniIcons[slug];
 const MiniIcon=supportingIcons[group];
 return <div className={'bq-xp bq-xp--'+group+(isDetail?' bq-xp--detail':'')}>
  <nav className="bq-xp-breadcrumb">
   <Link href={isDetail?'/services/'+slug:'/#all-services'}><ArrowLeft size={17} aria-hidden="true"/><T k={isDetail?('service.'+slug) as any:'directory.allCategories'}/></Link>
  </nav>

  <header className="bq-xp-hero">
   <div className="bq-xp-hero-copy">
    <span className="bq-xp-kicker"><span className="bq-xp-kicker-dot"/><T k={('serviceExperience.group.'+group) as any}/></span>
    <h1><T k={(isDetail?'subservice.'+slug+'.'+subservice:'service.'+slug) as any}/></h1>
    <p><T k={(isDetail&&slug==='education'?'subservice.education.'+subservice+'.desc':'service.'+slug+'.subtitle') as any}/></p>
   </div>
   <div className="bq-xp-scene" aria-hidden="true">
    <span className="bq-xp-scene-ring"/>
    <span className="bq-xp-scene-main"><HeroIcon size={78} strokeWidth={1.5}/></span>
    <span className="bq-xp-scene-small"><MiniIcon size={21} strokeWidth={1.85}/></span>
    <span className="bq-xp-scene-line"/>
   </div>
  </header>

  {categories&&!isDetail?
   <section className="bq-xp-departments" aria-labelledby="bq-xp-departments-title">
    <div className="bq-xp-section-title"><h2 id="bq-xp-departments-title"><T k="serviceExperience.choose"/></h2><p><T k="serviceExperience.chooseHint"/></p></div>
    <div className="bq-xp-departments-grid">{categories.map((category,index)=>{
     const Icon=specialtyIcons[category]||Wrench;
     return <Link className="bq-xp-department" style={{animationDelay:`${index*32}ms`}} href={'/services/'+slug+'/'+category} key={category}>
      <span className="bq-xp-department-icon"><Icon size={29} strokeWidth={1.65}/></span>
      <span className="bq-xp-department-title"><T k={('subservice.'+slug+'.'+category) as any}/></span>
      <ArrowUpRight className="bq-xp-department-arrow" size={19} strokeWidth={1.7} aria-hidden="true"/>
     </Link>;
    })}</div>
   </section>:
   !isDetail&&!isNewDirectory&&<section className="bq-xp-guide" aria-labelledby="bq-xp-guide-title">
    <div className="bq-xp-section-title"><h2 id="bq-xp-guide-title"><T k="serviceExperience.how"/></h2><p><T k="serviceExperience.howHint"/></p></div>
    <ol className="bq-xp-steps">{([1,2,3] as const).map((step,index)=><li key={step} className="bq-xp-step">
     <span className="bq-xp-step-number">0{step}</span>
     <span><T k={('service.'+slug+'.step'+step) as any}/></span>
    </li>)}</ol>
   </section>
  }

  {slug==='education'&&isDetail&&subservice&&<EducationPartnerListings subservice={subservice}/>}
  {isNewDirectory&&<ServiceCategoryPartners slug={slug}/>}
  {!isNewDirectory&&<aside className="bq-xp-note"><Info size={18} aria-hidden="true"/><span><T k="serviceExperience.soonNote"/></span></aside>}
  {isDetail&&<Link className="bq-xp-return" href={'/services/'+slug}><T k="serviceExperience.backToCategory"/><ChevronRight size={17} aria-hidden="true"/></Link>}
 </div>;
}
