import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {ArrowLeft,ArrowUpRight,CarFront,Info,Wrench,Gauge,Disc,Truck} from 'lucide-react';
import MarketplaceChrome from '../../components/MarketplaceChrome';
import {T} from '../../components/Language';
import {SERVICE_LINKS,isServiceSlug} from '../../lib/service-catalog';
import ServiceExperience from '../../components/ServiceExperience';
import TaxiExperience from '../../components/TaxiExperience';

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
 if(slug==='classifieds')redirect('/market/classifieds');
 if(slug==='shops')redirect('/shops');
 if(slug==='medical')redirect('/services/clinics');
 if(slug==='more')redirect('/services');
 if(!isServiceSlug(slug))notFound();

 if(slug==='transport')return <MarketplaceChrome figmaHome active="taxi"><TaxiExperience/></MarketplaceChrome>;

 if(slug==='auto-services')return <MarketplaceChrome active="services">
  <div className="bq-auto-page">
   <Link className="bq-auto-back" href="/#all-services"><ArrowLeft size={17}/><T k="directory.allCategories"/></Link>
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

 return <MarketplaceChrome active="services"><ServiceExperience slug={slug}/></MarketplaceChrome>;
}
