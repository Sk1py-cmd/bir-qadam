'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,Building2,MapPin,Phone,ShieldCheck,Image as ImageIcon,PackageOpen} from 'lucide-react';
import MarketplaceChrome from '../../components/MarketplaceChrome';
import SettingsMenu from '../../components/SettingsMenu';
import {useLanguage} from '../../components/Language';
import {SafePhoto} from '../PublicMarketplace';
import '../market-public.css';

type Partner={id:string;name:string;kind:string;category:string;city:string;address:string|null;description:string;photoUrl:string|null;publicPhone:string|null};
type Offer={id:string;title:string;description:string;price:string|null;photoUrl:string|null};
const words={
 back:{ru:'Все партнёры',uz:'Barcha hamkorlar',en:'All partners'},
 official:{ru:'Подтверждённый партнёр BIR QADAM',uz:'BIR QADAM tasdiqlagan hamkor',en:'BIR QADAM approved partner'},
 offers:{ru:'Товары и услуги',uz:'Mahsulot va xizmatlar',en:'Products & services'},
 empty:{ru:'Пока нет опубликованных предложений',uz:'Hozircha e’lon qilingan takliflar yo‘q',en:'No published offers yet'},
 contact:{ru:'Позвонить',uz:'Qo‘ng‘iroq qilish',en:'Call'},
 price:{ru:'сум',uz:'so‘m',en:'UZS'},
 notFound:{ru:'Партнёр пока недоступен',uz:'Hamkor hozircha mavjud emas',en:'Partner unavailable'},
 unavailable:{ru:'Не удалось загрузить профиль',uz:'Profilni yuklab bo‘lmadi',en:'Could not load profile'},
 loading:{ru:'Загружаем профиль…',uz:'Profil yuklanmoqda…',en:'Loading profile…'},
 store:{ru:'Магазин',uz:'Do‘kon',en:'Shop'},
 restaurant:{ru:'Кафе / ресторан',uz:'Kafe / restoran',en:'Restaurant'},
 hotel:{ru:'Гостиница',uz:'Mehmonxona',en:'Hotel'},
 service:{ru:'Услуги',uz:'Xizmatlar',en:'Services'}
} as const;
export default function PublicPartnerDetail({id}:{id:string}){
 const {locale}=useLanguage();
 const t=(key:keyof typeof words)=>words[key][locale];
 const [record,setRecord]=useState<Partner|null>(null);
 const [offers,setOffers]=useState<Offer[]>([]);
 const [state,setState]=useState<'loading'|'ready'|'notfound'|'error'>('loading');
 useEffect(()=>{
  const ac=new AbortController();
  fetch('/api/market/partners/'+encodeURIComponent(id),{signal:ac.signal,cache:'no-store'})
   .then(async r=>{
    if(r.status===404){if(!ac.signal.aborted)setState('notfound');return null;}
    if(!r.ok)throw Error('Server');
    return r.json() as Promise<{partner:Partner;offers:Offer[]}>;
   }).then(data=>{if(!ac.signal.aborted&&data){setRecord(data.partner);setOffers(data.offers);setState('ready')}})
   .catch(()=>{if(!ac.signal.aborted)setState('error')});
  return()=>ac.abort();
 },[id]);
 const fmt=(s:string|null)=>s===null?'':new Intl.NumberFormat(locale==='en'?'en-US':locale==='ru'?'ru-RU':'uz-UZ').format(Number(s))+' '+t('price');
 return <MarketplaceChrome active="services">
  <main className="bq-public-market bq-public-detail">
   <div className="bq-public-market-top"><Link href="/market/partners"><ArrowLeft size={17}/>{t('back')}</Link><SettingsMenu compact/></div>
   {state!=='ready'?<div className="bq-public-empty"><Building2 size={32}/><h1>{t(state==='loading'?'loading':state==='error'?'unavailable':'notFound')}</h1></div>:
    record&&<><section className="bq-public-partner-head">
      <div className="bq-public-partner-image"><SafePhoto src={record.photoUrl} name={record.name}/></div>
      <div className="bq-public-partner-info">
       <span className="bq-public-partner-verified"><ShieldCheck size={16}/>{t('official')}</span>
       <span className="bq-public-partner-kind">{t((record.kind in words?record.kind:'service') as keyof typeof words)}</span>
       <h1>{record.name}</h1>
       <p className="bq-public-partner-description">{record.description}</p>
       <p className="bq-public-partner-location"><MapPin size={18}/>{record.city}{record.address?' · '+record.address:''}</p>
       {record.publicPhone&&<a className="bq-public-call" href={'tel:'+record.publicPhone}><Phone size={18}/>{t('contact')}</a>}
      </div>
     </section>
     <section className="bq-public-offers">
      <div className="bq-public-section-heading"><h2>{t('offers')}</h2><span>{offers.length}</span></div>
      {offers.length===0?<div className="bq-public-empty"><PackageOpen size={28}/><h3>{t('empty')}</h3></div>:
       <div className="bq-public-grid">{offers.map(o=><article className="bq-public-card" key={o.id}>
        <SafePhoto src={o.photoUrl} name={o.title}/>
        <div className="bq-public-card-inner"><h3>{o.title}</h3>{o.description&&<p>{o.description}</p>}
         {o.price!==null&&<strong className="bq-public-price">{fmt(o.price)}</strong>}
        </div>
       </article>)}</div>}
     </section></>}
  </main>
 </MarketplaceChrome>;
}
