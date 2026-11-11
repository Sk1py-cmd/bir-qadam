import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft,Info} from 'lucide-react';
import MarketplaceChrome from '../../../components/MarketplaceChrome';
import {T} from '../../../components/Language';
import {SERVICE_SUBCATEGORIES,isValidSubcategory} from '../../../lib/service-catalog';

export function generateStaticParams(){
 return Object.entries(SERVICE_SUBCATEGORIES).flatMap(([slug,values])=>values.map(subservice=>({slug,subservice})));
}
export default async function SubservicePage({params}:{params:Promise<{slug:string;subservice:string}>}){
 const {slug,subservice}=await params;
 if(!isValidSubcategory(slug,subservice))notFound();
 return <MarketplaceChrome active="services">
  <div className="bq-service-landing bq-service-subpage bq-service-flow">
   <Link className="bq-directory-back" href={'/services/'+slug}><ArrowLeft size={18}/><T k={('service.'+slug) as any}/></Link>
   <header className="bq-service-landing-top">
    <h1><T k={('subservice.'+slug+'.'+subservice) as any}/></h1>
    <p><T k="directory.subtitle2"/></p>
   </header>
   <aside className="bq-service-landing-next"><Info size={19}/><p><T k="services.notice"/></p></aside>
  </div>
 </MarketplaceChrome>;
}
