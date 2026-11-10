import Link from 'next/link';
import {T} from '../components/Language';
import {ArrowLeft,ArrowUpRight,CarFront,UtensilsCrossed,ShoppingBag,Package,BedDouble,BusFront,HeartPulse,Pill,MapPin} from 'lucide-react';
const categories=[
 {slug:'taxi',icon:CarFront,href:'/services/taxi'},
 {slug:'food',icon:UtensilsCrossed,href:'/restaurants'},
 {slug:'shops',icon:ShoppingBag,href:'/shops'},
 {slug:'delivery',icon:Package,href:'/services/delivery'},
 {slug:'hotels',icon:BedDouble,href:'/services/hotels'},
 {slug:'transport',icon:BusFront,href:'/services/transport'},
 {slug:'pharmacies',icon:Pill,href:'/services/pharmacies'},
 {slug:'medical',icon:HeartPulse,href:'/services/medical'}
] as const;
export default function Services(){
 return <main className="bq-service-directory">
  <Link className="bq-directory-back" href="/"><ArrowLeft size={17}/><T k="directory.back"/></Link>
  <section className="bq-directory-heading">
   <span className="bq-cat-overline">BIR QADAM / <T k="nav.services"/></span>
   <h1><T k="directory.title"/></h1>
   <p><T k="directory.subtitle"/></p>
  </section>
  <div className="bq-directory-grid">
   {categories.map(({slug,icon:Icon,href},i)=><Link key={slug} className="bq-directory-card" href={href}>
    <div className="bq-directory-card-top"><span className="bq-directory-icon"><Icon size={26} strokeWidth={1.8}/></span><ArrowUpRight size={18}/></div>
    <div><span className="bq-directory-number">{String(i+1).padStart(2,'0')} / 08</span><h2><T k={('service.'+slug) as any}/></h2><p><T k={('service.'+slug+'.desc') as any}/></p></div>
    <span className="bq-directory-open"><T k="directory.open"/><ArrowUpRight size={15}/></span>
   </Link>)}
  </div>
  <aside className="bq-directory-notice"><MapPin size={18}/><T k="directory.subtitle2"/></aside>
 </main>;
}
