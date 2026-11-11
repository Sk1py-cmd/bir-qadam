import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft,ChevronRight,Info} from 'lucide-react';
import {T} from '../../../components/Language';
import {SERVICE_SUBCATEGORIES,isValidSubcategory} from '../../../lib/service-catalog';

export function generateStaticParams(){
 return Object.entries(SERVICE_SUBCATEGORIES).flatMap(([slug,values])=>values.map(subservice=>({slug,subservice})));
}
export default async function SubservicePage({params}:{params:Promise<{slug:string;subservice:string}>}){
 const {slug,subservice}=await params;
 if(!isValidSubcategory(slug,subservice))notFound();
 return <main className="bq-service-landing bq-service-subpage">
  <Link className="bq-directory-back" href={'/services/'+slug}><ArrowLeft size={18}/><T k={('service.'+slug) as any}/></Link>
  <div className="bq-service-landing-top">
   <span className="bq-cat-overline">BIR QADAM / <T k={('service.'+slug) as any}/></span>
   <h1><T k={('subservice.'+slug+'.'+subservice) as any}/></h1>
   <p><T k="directory.subtitle2"/></p>
  </div>
  <section className="bq-service-landing-next">
   <Info size={20}/><div><strong><T k="services.soon"/></strong><p><T k="services.notice"/></p></div>
  </section>
  <Link className="bq-service-back-to" href={'/services/'+slug}><T k="serviceHub.allAreas"/><ChevronRight size={18}/></Link>
 </main>;
}
