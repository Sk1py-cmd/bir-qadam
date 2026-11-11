import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {ArrowLeft,ArrowUpRight,CarFront,ChevronRight,Info,Wrench,Gauge,Disc,Truck} from 'lucide-react';
import MarketplaceChrome from '../../components/MarketplaceChrome';
import {T} from '../../components/Language';
import {ServiceIcon} from '../../components/ServiceIcons';
import {SERVICE_LINKS,SERVICE_SUBCATEGORIES,isServiceSlug,isSubcategoryService} from '../../lib/service-catalog';

const autoCards=[
 {id:'auto-electrician',Icon:Gauge},
 {id:'oil-change',Icon:Wrench},
 {id:'tires',Icon:Disc},
 {id:'towing',Icon:Truck}
] as const;

export function generateStaticParams(){return [...Object.keys(SERVICE_LINKS),'medical','more'].map(slug=>({slug}));}
export default async function ServicePage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 if(slug==='food')redirect('/restaurants');
 if(slug==='shops')redirect('/shops');
 if(slug==='medical')redirect('/services/clinics');
 if(slug==='more')redirect('/services');
 if(!isServiceSlug(slug))notFound();

 if(slug==='auto-services')return <MarketplaceChrome active="services">
  <div className="bq-auto-page">
   <Link className="bq-auto-back" href="/services"><ArrowLeft size={17}/><T k="directory.allCategories"/></Link>
   <header className="bq-auto-hero">
    <div className="bq-auto-hero-copy">
     <span className="bq-auto-eyebrow"><span className="bq-auto-dot"/><T k="auto.eyebrow"/></span>
     <h1><T k="service.auto-services"/></h1>
     <p><T k="auto.question"/></p>
    </div>
    <div className="bq-auto-hero-art" aria-hidden="true">
     <span className="bq-auto-art-ring"/>
     <CarFront size={88} strokeWidth={1.3}/>
     <span className="bq-auto-art-spark"><Wrench size={20} strokeWidth={2}/></span>
    </div>
   </header>
   <section className="bq-auto-section" aria-labelledby="bq-auto-services-heading">
    <div className="bq-auto-section-head">
     <h2 id="bq-auto-services-heading"><T k="auto.select"/></h2>
     <p><T k="auto.selectHint"/></p>
    </div>
    <div className="bq-auto-grid">
     {autoCards.map(({id,Icon},index)=><Link key={id} href={'/services/auto-services/'+id} className={'bq-auto-card bq-auto-card-'+id} style={{animationDelay:`${index*45}ms`}}>
      <span className="bq-auto-card-top"><span className="bq-auto-card-icon"><Icon size={27} strokeWidth={1.7}/></span><ArrowUpRight className="bq-auto-card-arrow" size={21} strokeWidth={1.9}/></span>
      <span className="bq-auto-card-copy">
       <strong><T k={('subservice.auto-services.'+id) as any}/></strong>
       <small><T k={('auto.'+id+'.desc') as any}/></small>
      </span>
     </Link>)}
    </div>
   </section>
   <aside className="bq-auto-note"><Info size={17}/><span><T k="auto.notice"/></span></aside>
  </div>
 </MarketplaceChrome>;

 const categories=isSubcategoryService(slug)?SERVICE_SUBCATEGORIES[slug]:null;
 return <MarketplaceChrome active="services">
  <div className="bq-service-landing bq-service-flow">
   <Link className="bq-directory-back" href="/services"><ArrowLeft size={18}/><T k="directory.allCategories"/></Link>
   <header className="bq-service-landing-top">
    <span className="bq-service-landing-icon"><ServiceIcon slug={slug} size={29}/></span>
    <h1><T k={('service.'+slug) as any}/></h1>
    <p><T k={('service.'+slug+'.subtitle') as any}/></p>
   </header>
   {categories&&<section className="bq-service-specialties" aria-labelledby="service-specialties-title">
    <h2 id="service-specialties-title"><T k="serviceHub.directions"/></h2>
    <p><T k="serviceHub.browse"/></p>
    <div className="bq-service-specialties-grid">
     {categories.map(subservice=><Link key={subservice} href={'/services/'+slug+'/'+subservice}>
      <span><T k={('subservice.'+slug+'.'+subservice) as any}/></span><ChevronRight size={18}/>
     </Link>)}
    </div>
   </section>}
   <aside className="bq-service-landing-next"><Info size={19}/><p><T k="serviceHub.soonText"/></p></aside>
  </div>
 </MarketplaceChrome>;
}
