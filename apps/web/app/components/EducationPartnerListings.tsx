'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,Building2,MapPin,RefreshCw,ShieldCheck,UserRoundPlus} from 'lucide-react';
import {useLanguage} from './Language';
import {useCity} from './CityProvider';
import './education-partners.css';

type Subservice='courses'|'tutors'|'private-schools';
const categoryCodes:Record<Subservice,string>={
 courses:'education_courses',
 tutors:'education_tutors',
 'private-schools':'education_schools'
};
type Partner={id:string;name:string;city:string;address:string|null;description:string;category:string};
type State='loading'|'ready'|'error';
const text={
 ru:{title:'Подтверждённые партнёры',intro:'Реальные учебные организации и преподаватели появятся здесь после проверки.',empty:'Пока нет опубликованных предложений',emptyDetail:'Вы можете вернуться позже или предложить свой учебный проект.',error:'Сейчас не удалось загрузить список партнёров',retry:'Повторить',join:'Разместить своё предложение',open:'Посмотреть',all:'По всему Узбекистану',verified:'Подтверждён'},
 uz:{title:'Tasdiqlangan hamkorlar',intro:'Haqiqiy o‘quv markazlari va ustozlar tekshiruvdan keyin shu yerda ko‘rsatiladi.',empty:'Hozircha e’lon qilingan takliflar yo‘q',emptyDetail:'Keyinroq qayta ko‘ring yoki o‘quv loyihangizni taklif qiling.',error:'Hamkorlar ro‘yxatini yuklash imkonsiz',retry:'Qayta urinish',join:'Taklifingizni joylang',open:'Ko‘rish',all:'Butun O‘zbekiston',verified:'Tasdiqlangan'},
 en:{title:'Approved partners',intro:'Real education providers and tutors appear after review.',empty:'No published listings yet',emptyDetail:'Check back later or apply to list your education service.',error:'Could not load education partners',retry:'Retry',join:'List your education service',open:'View profile',all:'Across Uzbekistan',verified:'Approved'}
} as const;
export default function EducationPartnerListings({subservice}:{subservice:string}){
 const {locale}=useLanguage(),copy=text[locale];
 const {city}=useCity();
 const [rows,setRows]=useState<Partner[]>([]);
 const [state,setState]=useState<State>('loading');
 const [retry,setRetry]=useState(0);
 const code=categoryCodes[subservice as Subservice];
 useEffect(()=>{
  if(!code)return;
  const ac=new AbortController();
  setState('loading');setRows([]);
  const qs=new URLSearchParams({kind:'service',category:code});
  if(city)qs.set('city',city);
  fetch('/api/market/partners?'+qs,{cache:'no-store',signal:ac.signal})
   .then(async res=>{if(!res.ok)throw new Error('catalog_unavailable');return res.json() as Promise<{data:Partner[]}>;})
   .then(data=>{
    if(ac.signal.aborted)return;
    if(!Array.isArray(data.data))throw new Error('invalid_catalog');
    setRows(data.data.filter(p=>typeof p?.id==='string'&&typeof p?.name==='string'&&p.category===code));setState('ready');
   })
   .catch(()=>{if(!ac.signal.aborted)setState('error');});
  return()=>ac.abort();
 },[code,city,retry]);
 if(!code)return null;
 return <section className="bq-education-partners" aria-labelledby="bq-education-partners-title">
   <div className="bq-education-partners-heading">
    <div><h2 id="bq-education-partners-title">{copy.title}</h2><p>{copy.intro}</p></div>
    <span className="bq-education-verified"><ShieldCheck size={16}/>{copy.verified}</span>
   </div>
   {state==='loading'&&<div className="bq-education-empty" role="status"><RefreshCw size={21}/>{locale==='uz'?'Yuklanmoqda…':locale==='ru'?'Загрузка…':'Loading…'}</div>}
   {state==='error'&&<div className="bq-education-empty" role="alert">
    <Building2 size={25}/><strong>{copy.error}</strong>
    <button onClick={()=>setRetry(v=>v+1)} type="button"><RefreshCw size={16}/>{copy.retry}</button>
   </div>}
   {state==='ready'&&rows.length===0&&<div className="bq-education-empty">
    <Building2 size={28}/><strong>{copy.empty}</strong><p>{copy.emptyDetail}</p>
   </div>}
   {state==='ready'&&rows.length>0&&<div className="bq-education-partner-grid">
    {rows.map(partner=><Link href={'/market/partners/'+encodeURIComponent(partner.id)} className="bq-education-partner-card" key={partner.id}>
     <span className="bq-education-partner-mark"><Building2 size={23}/></span>
     <strong>{partner.name}</strong>
     <span className="bq-education-partner-location"><MapPin size={15}/>{partner.city}{partner.address?' · '+partner.address:''}</span>
     {partner.description&&<p>{partner.description}</p>}
     <span className="bq-education-partner-open">{copy.open}<ArrowRight size={17}/></span>
    </Link>)}
   </div>}
   <Link href="/apply" className="bq-education-join"><UserRoundPlus size={17}/>{copy.join}<ArrowRight size={16}/></Link>
  </section>;
}
