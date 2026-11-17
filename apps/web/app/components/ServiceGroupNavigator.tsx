'use client';
import {useState} from 'react';
import Link from 'next/link';
import {CarFront,ChevronDown,ChevronRight,HeartPulse,UtensilsCrossed,Wrench,GraduationCap} from 'lucide-react';
import {T} from './Language';
import {ServiceIcon} from './ServiceIcons';
import {SERVICE_LINKS} from '../lib/service-catalog';

const groups=[
 {id:'food',icon:UtensilsCrossed,slugs:['food','shops']},
 {id:'transport',icon:CarFront,slugs:['taxi','delivery','transport','hotels']},
 {id:'professionals',icon:Wrench,slugs:['auto-services','builders','daily-workers','classifieds']},
 {id:'care',icon:HeartPulse,slugs:['barbers','beauty-salons','clinics','dentistry','pharmacies']},
 {id:'education',icon:GraduationCap,slugs:['education']}
] as const;

export default function ServiceGroupNavigator(){
 const [expanded,setExpanded]=useState<string|null>(null);
 return <section className="bq-services-simple" aria-label="BIR QADAM">
  <div className="bq-shop-simple-list">
   {groups.map(group=>{
    const Icon=group.icon;
    const open=expanded===group.id;
    const panelId='bq-services-panel-'+group.id;
    return <div className={'bq-shop-simple-group'+(open?' is-open':'')} key={group.id}>
     <button type="button" className="bq-shop-simple-trigger" aria-controls={panelId} aria-expanded={open} onClick={()=>setExpanded(open?null:group.id)}>
      <span className="bq-shop-simple-icon"><Icon size={23} strokeWidth={1.8} aria-hidden="true"/></span>
      <span className="bq-shop-simple-copy"><strong><T k={('serviceGroup.'+group.id) as any}/></strong><small><T k={('services.group.'+group.id+'.hint') as any}/></small></span>
      <ChevronDown className="bq-shop-simple-chevron" size={19} aria-hidden="true"/>
     </button>
     <div id={panelId} className="bq-shop-simple-panel" inert={!open}>
      <div className="bq-shop-simple-inner">
       <div className="bq-shop-simple-options">
        {group.slugs.map(slug=><Link href={SERVICE_LINKS[slug]} key={slug} tabIndex={open?0:-1}>
         <ServiceIcon slug={slug} size={19}/>
         <span><T k={('service.'+slug) as any}/></span>
         <ChevronRight className="bq-shop-simple-option-chevron" size={17} aria-hidden="true"/>
        </Link>)}
       </div>
      </div>
     </div>
    </div>;
   })}
  </div>
 </section>;
}
