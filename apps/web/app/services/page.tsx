import Link from 'next/link';
import {T} from '../components/Language';
import {ArrowUpRight,CarFront,UtensilsCrossed,ShoppingBag,Package,BedDouble,BusFront,HeartPulse,Grid2X2} from 'lucide-react';
const categories=[
 {slug:'shops',icon:ShoppingBag,href:'/catalog?kind=store'},
 {slug:'food',icon:UtensilsCrossed,href:'/catalog?kind=restaurant'},
 {slug:'taxi',icon:CarFront,href:'/services/taxi'},
 {slug:'delivery',icon:Package,href:'/services/delivery'},
 {slug:'hotels',icon:BedDouble,href:'/services/hotels'},
 {slug:'transport',icon:BusFront,href:'/services/transport'},
 {slug:'medical',icon:HeartPulse,href:'/services/medical'},
 {slug:'more',icon:Grid2X2,href:'/services/more'}
] as const;
export default function Services(){return <div className="bq-cat bq-service-directory"><div className="bq-cat-heading"><span className="bq-cat-overline">BIR QADAM / <T k="services.all"/></span><h1><T k="services.all"/></h1><p><T k="services.choose"/></p></div><div className="bq-cat-grid">{categories.map(({slug,icon:Icon,href})=><Link key={slug} className="bq-cat-partner" href={href}><div className="bq-cat-partner-top"><span className="bq-cat-partner-icon"><Icon size={27}/></span><ArrowUpRight size={19}/></div><h3><T k={('service.'+slug) as any}/></h3><p><T k={('service.'+slug+'.desc') as any}/></p><span className="bq-cat-partner-link"><T k="services.go"/></span></Link>)}</div></div>}