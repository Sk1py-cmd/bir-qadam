import Link from 'next/link';
import {redirect} from 'next/navigation';
import { T } from '../../components/Language';
import { ArrowLeft, ArrowRight, CarFront, UtensilsCrossed, ShoppingBag, Package, BedDouble, BusFront, HeartPulse, Grid2X2, Pill } from 'lucide-react';
const data:Record<string,{icon:typeof CarFront}>={
 taxi:{icon:CarFront},food:{icon:UtensilsCrossed},shops:{icon:ShoppingBag},delivery:{icon:Package},hotels:{icon:BedDouble},transport:{icon:BusFront},medical:{icon:HeartPulse},pharmacies:{icon:Pill},more:{icon:Grid2X2}
};
export function generateStaticParams(){return Object.keys(data).map(slug=>({slug}));}
export default async function ServicePage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 if(slug==='food')redirect('/restaurants');
 if(slug==='shops')redirect('/shops');
 const service=data[slug];
 if(!service)return <main className="service-page"><Link href="/">← <T k="services.back"/></Link><h1><T k="services.notFound"/></h1></main>;
 const Icon=service.icon;
 return <main className="service-page"><Link className="back-link" href="/"><ArrowLeft size={18}/><T k="services.back"/></Link><div className="service-hero"><div className="service-badge"><Icon size={36}/></div><span className="kicker"><T k="services.kicker"/></span><h1><T k={('service.'+slug) as any}/></h1><p><T k={('service.'+slug+'.subtitle') as any}/></p><span className="coming-soon"><T k="services.soon"/></span></div><h2><T k="services.how"/></h2><div className="steps">{[1,2,3].map(index=><div className="step" key={index}><span>0{index}</span><strong><T k={('service.'+slug+'.step'+index) as any}/></strong><ArrowRight size={18}/></div>)}</div><div className="notice"><T k="services.notice"/></div></main>;
}