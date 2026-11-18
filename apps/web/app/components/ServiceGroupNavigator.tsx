import Link from 'next/link';
import {ArrowUpRight,BookOpenText,School,UsersRound} from 'lucide-react';
import {T} from './Language';
import {ServiceIcon} from './ServiceIcons';
import {SERVICE_LINKS} from '../lib/service-catalog';
import './service-catalog-directory.css';

// All customer-facing categories remain available in a single tap.
// Classifieds live in their own bottom navigation tab, not mixed with services.
const sections=[
 {id:'food',slugs:['food','shops']},
 {id:'transport',slugs:['taxi','delivery','transport']},
 {id:'professionals',slugs:['auto-services','builders','daily-workers']},
 {id:'care',slugs:['barbers','beauty-salons','clinics','dentistry','pharmacies']},
 {id:'travel',slugs:['hotels']},
 {id:'education',slugs:['education']}
] as const;

const education=[
 {href:'/services/education/courses',key:'subservice.education.courses',Icon:BookOpenText},
 {href:'/services/education/tutors',key:'subservice.education.tutors',Icon:UsersRound},
 {href:'/services/education/private-schools',key:'subservice.education.private-schools',Icon:School}
] as const;

export default function ServiceGroupNavigator(){
 return <div className="bq-all-services" aria-label="BIR QADAM">
  {sections.map(section=><section className="bq-all-services-section" key={section.id}
   aria-labelledby={'bq-all-services-'+section.id}>
   <h2 id={'bq-all-services-'+section.id}><T k={('serviceGroup.'+section.id) as any}/></h2>
   <div className="bq-all-services-grid">
    {section.slugs.map(slug=><Link className="bq-all-services-link" href={SERVICE_LINKS[slug]} key={slug}>
     <span className="bq-all-services-icon"><ServiceIcon slug={slug} size={21}/></span>
     <span className="bq-all-services-label"><T k={('service.'+slug) as any}/></span>
     <ArrowUpRight size={16} className="bq-all-services-arrow" aria-hidden="true"/>
    </Link>)}
   </div>
   {section.id==='education'&&<div className="bq-all-services-education">
    {education.map(({href,key,Icon})=><Link href={href} key={href}><Icon size={16} aria-hidden="true"/><T k={key}/></Link>)}
   </div>}
  </section>)}
 </div>;
}
