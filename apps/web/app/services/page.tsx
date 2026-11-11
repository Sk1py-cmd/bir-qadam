import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,ChevronRight,Info} from 'lucide-react';
import {T} from '../components/Language';
import {ServiceIcon} from '../components/ServiceIcons';
import {SERVICE_GROUPS,SERVICE_LINKS,type ServiceSlug} from '../lib/service-catalog';

export default function Services(){
 return <main className="bq-service-directory bq-service-directory-v2">
  <Link className="bq-directory-back" href="/"><ArrowLeft size={17}/><T k="directory.back"/></Link>
  <header className="bq-directory-heading">
   <span className="bq-cat-overline">BIR QADAM / <T k="directory.allCategories"/></span>
   <h1><T k="directory.title"/></h1>
   <p><T k="directory.subtitle"/></p>
  </header>
  <div className="bq-service-groups">
   {SERVICE_GROUPS.map(group=><section key={group.id} className="bq-service-group">
    <h2><T k={('serviceGroup.'+group.id) as any}/></h2>
    <div className="bq-service-group-list">
     {group.slugs.map(slug=><Link href={SERVICE_LINKS[slug as ServiceSlug]} key={slug} className="bq-service-group-row">
      <span className="bq-service-group-icon"><ServiceIcon slug={slug as ServiceSlug} size={22}/></span>
      <span className="bq-service-group-copy">
       <strong><T k={('service.'+slug) as any}/></strong>
       <small><T k={('service.'+slug+'.desc') as any}/></small>
      </span>
      <ChevronRight size={19} className="bq-service-group-chevron" aria-hidden="true"/>
     </Link>)}
    </div>
   </section>)}
  </div>
  <aside className="bq-directory-notice"><Info size={18}/><T k="directory.subtitle2"/></aside>
 </main>;
}
