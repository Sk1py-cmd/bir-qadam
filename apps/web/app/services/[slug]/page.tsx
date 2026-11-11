import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {ArrowLeft,ChevronRight,Info} from 'lucide-react';
import MarketplaceChrome from '../../components/MarketplaceChrome';
import {T} from '../../components/Language';
import {ServiceIcon} from '../../components/ServiceIcons';
import {SERVICE_LINKS,SERVICE_SUBCATEGORIES,isServiceSlug,isSubcategoryService} from '../../lib/service-catalog';

export function generateStaticParams(){return [...Object.keys(SERVICE_LINKS),'medical','more'].map(slug=>({slug}));}
export default async function ServicePage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 if(slug==='food')redirect('/restaurants');
 if(slug==='shops')redirect('/shops');
 if(slug==='medical')redirect('/services/clinics');
 if(slug==='more')redirect('/services');
 if(!isServiceSlug(slug))notFound();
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
