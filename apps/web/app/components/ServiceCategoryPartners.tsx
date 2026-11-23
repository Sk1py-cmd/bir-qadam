'use client';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,Building2,MapPin,RefreshCw,ShieldCheck,UserRoundPlus} from 'lucide-react';
import {useLanguage} from './Language';
import {useCity} from './CityProvider';
import type {ServiceSlug} from '../lib/service-catalog';
import './service-category-partners.css';

// All categories reuse the existing approved-partner API. They never publish
// fake businesses or offer an order/booking workflow that is not operational.
const categories:Partial<Record<ServiceSlug,string>>={
 plumbers:'plumber',electricians:'electrician',repairs:'repairs',
 cleaning:'cleaning','car-wash':'car_wash',laundry:'laundry',
 veterinary:'veterinary',fitness:'fitness'
};
const text={
 ru:{heading:'Проверенные исполнители',intro:'Здесь показываются только опубликованные организации и специалисты.',empty:'Пока нет одобренных партнёров',emptyHint:'Предложите свою услугу, чтобы администратор проверил заявку.',error:'Не удалось получить список',retry:'Повторить',join:'Разместить свою услугу',open:'Подробнее',loading:'Загрузка…',verified:'Проверен',more:'Показать ещё'},
 uz:{heading:'Tasdiqlangan mutaxassislar',intro:'Faqat tekshiruvdan o‘tgan hamkorlar ko‘rsatiladi.',empty:'Hozircha tasdiqlangan hamkorlar yo‘q',emptyHint:'Xizmat ko‘rsatish uchun ariza yuboring — administrator uni tekshiradi.',error:'Ro‘yxatni yuklab bo‘lmadi',retry:'Qayta urinish',join:'Xizmatni joylashtirish',open:'Batafsil',loading:'Yuklanmoqda…',verified:'Tasdiqlangan',more:'Yana ko‘rsatish'},
 en:{heading:'Approved professionals',intro:'Only approved and published providers appear here.',empty:'No approved providers yet',emptyHint:'Apply to list your service for an administrator to review.',error:'Could not load providers',retry:'Retry',join:'List your service',open:'View details',loading:'Loading…',verified:'Approved',more:'Load more'}
} as const;
type Partner={id:string;name:string;category:string;city:string;address:string|null;description:string|null;photoUrl:string|null};
export default function ServiceCategoryPartners({slug}:{slug:ServiceSlug}){
 const category=categories[slug];
 const {locale}=useLanguage(),t=text[locale];
 const {city}=useCity();
 const [partners,setPartners]=useState<Partner[]>([]);
 const [offset,setOffset]=useState(0);
 const [more,setMore]=useState(false);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const [retry,setRetry]=useState(0);
 useEffect(()=>{setPartners([]);setOffset(0);setMore(false)},[category,city]);
 useEffect(()=>{
  if(!category)return;
  const ac=new AbortController();
  setStatus('loading');
  const params=new URLSearchParams({kind:'service',category,offset:String(offset)});
  if(city)params.set('city',city);
  fetch('/api/market/partners?'+params,{signal:ac.signal,cache:'no-store'})
   .then(async response=>{
    if(!response.ok)throw Error('catalog unavailable');
    return response.json() as Promise<{data:Partner[];has_more:boolean}>;
   }).then(payload=>{
    if(ac.signal.aborted)return;
    if(!Array.isArray(payload.data)||typeof payload.has_more!=='boolean')throw Error('invalid catalog');
    const checked=payload.data.filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&p.category===category);
    setPartners(current=>offset===0?checked:[...current,...checked.filter(p=>!current.some(prev=>prev.id===p.id))]);
    setMore(payload.has_more);
    setStatus('ready');
   }).catch(()=>{if(!ac.signal.aborted){setStatus('error');setMore(false)}});
  return()=>ac.abort();
 },[category,city,offset,retry]);
 if(!category)return null;
 return <section className="bq-service-providers" aria-labelledby="bq-service-providers-heading">
  <div className="bq-service-providers-heading">
   <div><h2 id="bq-service-providers-heading">{t.heading}</h2><p>{t.intro}</p></div>
   <span><ShieldCheck size={17}/>{t.verified}</span>
  </div>
  {status==='error'&&<div className="bq-service-providers-state" role="alert">
   <Building2 size={26}/><strong>{t.error}</strong>
   <button type="button" onClick={()=>{setPartners([]);setOffset(0);setRetry(v=>v+1)}}><RefreshCw size={16}/>{t.retry}</button>
  </div>}
  {status==='loading'&&partners.length===0&&<div className="bq-service-providers-state" role="status"><RefreshCw size={22}/>{t.loading}</div>}
  {status==='ready'&&partners.length===0&&<div className="bq-service-providers-state"><Building2 size={27}/><strong>{t.empty}</strong><p>{t.emptyHint}</p></div>}
  {partners.length>0&&<div className="bq-service-providers-grid">
   {partners.map(partner=><Link href={'/market/partners/'+encodeURIComponent(partner.id)} className="bq-service-provider" key={partner.id}>
    {partner.photoUrl?<img src={partner.photoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="bq-service-provider-photo"/>:
     <span className="bq-service-provider-photo bq-service-provider-placeholder"><Building2 size={28}/></span>}
    <span className="bq-service-provider-copy"><strong>{partner.name}</strong>
     <small><MapPin size={15}/>{partner.city}{partner.address?' · '+partner.address:''}</small>
     {partner.description&&<span className="bq-service-provider-description">{partner.description}</span>}
     <span className="bq-service-provider-open">{t.open}<ArrowRight size={17}/></span>
    </span>
   </Link>)}
  </div>}
  {status==='loading'&&partners.length>0&&<p role="status">{t.loading}</p>}
  {status==='ready'&&more&&<button className="bq-service-providers-more" type="button" onClick={()=>setOffset(v=>v+24)}>{t.more}<ArrowRight size={16}/></button>}
  <Link href="/apply" className="bq-service-providers-join"><UserRoundPlus size={17}/>{t.join}<ArrowRight size={16}/></Link>
 </section>;
}
