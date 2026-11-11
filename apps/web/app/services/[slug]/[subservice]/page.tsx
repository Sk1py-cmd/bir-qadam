import {notFound} from 'next/navigation';
import MarketplaceChrome from '../../../components/MarketplaceChrome';
import ServiceExperience from '../../../components/ServiceExperience';
import {SERVICE_SUBCATEGORIES,isValidSubcategory,isServiceSlug} from '../../../lib/service-catalog';

export function generateStaticParams(){
 return Object.entries(SERVICE_SUBCATEGORIES).flatMap(([slug,values])=>values.map(subservice=>({slug,subservice})));
}
export default async function SubservicePage({params}:{params:Promise<{slug:string;subservice:string}>}){
 const {slug,subservice}=await params;
 if(!isValidSubcategory(slug,subservice)||!isServiceSlug(slug))notFound();
 return <MarketplaceChrome active="services">
  <ServiceExperience slug={slug} subservice={subservice}/>
 </MarketplaceChrome>;
}
