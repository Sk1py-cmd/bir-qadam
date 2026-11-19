'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,ChevronRight,Image as ImageIcon,Megaphone,PackageOpen,RefreshCw,MapPin} from 'lucide-react';
import {T,useLanguage} from './Language';
import {useCity} from './CityProvider';

type Partner={id:string;name:string;kind:string;city:string;photoUrl:string|null};
type Offer={id:string;title:string;partnerId:string;partnerName:string;city:string;price:string|null;photoUrl:string|null};
type Classified={id:string;title:string;description:string;city:string;category:string;price:string|null};
type MarketData={partners:Partner[];offers:Offer[];ads:Classified[]};
const emptyData:MarketData={partners:[],offers:[],ads:[]};
const copy={
 offers:{ru:'Товары и услуги партнёров',uz:'Hamkorlarning tovar va xizmatlari',en:'Partner products and services'},
 all:{ru:'Все партнёры',uz:'Barcha hamkorlar',en:'All partners'},
 allOffers:{ru:'Открыть каталог',uz:'Katalogni ochish',en:'Explore partners'},
 emptyPartners:{ru:'Подтверждённых партнёров здесь пока нет.',uz:'Bu yerda hali tasdiqlangan hamkorlar yo‘q.',en:'No approved partners in this area yet.'},
 emptyOffers:{ru:'Опубликованные товары и услуги появятся после проверки.',uz:'Tekshiruvdan so‘ng tovar va xizmatlar ko‘rinadi.',en:'Published products and services will appear after review.'},
 emptyAds:{ru:'Одобренных объявлений пока нет.',uz:'Hali tasdiqlangan e’lonlar yo‘q.',en:'No approved listings yet.'},
 retry:{ru:'Повторить',uz:'Qayta urinish',en:'Try again'},
 unavailable:{ru:'Не удалось загрузить опубликованные предложения.',uz:'E’lon qilingan takliflarni yuklab bo‘lmadi.',en:'Published listings could not be loaded.'},
 loading:{ru:'Загружаем реальные предложения…',uz:'Haqiqiy takliflar yuklanmoqda…',en:'Loading real listings…'},
 price:{ru:'сум',uz:'so‘m',en:'UZS'},
 detail:{ru:'Посмотреть',uz:'Ko‘rish',en:'View'},
 noPrice:{ru:'Цена по запросу',uz:'Narx so‘rov bo‘yicha',en:'Price on request'}
} as const;

function Picture({src,alt}:{src:string|null;alt:string}){
 const [broken,setBroken]=useState(false);
 useEffect(()=>{setBroken(false)},[src]);
 if(!src||broken)return <div className="bq-figma-image-placeholder"><ImageIcon size={30}/></div>;
 return <img src={src} loading="lazy" referrerPolicy="no-referrer" alt={alt}
  onError={()=>setBroken(true)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>;
}
export default function HomeMarketplaceHighlights(){
 const {locale}=useLanguage(),t=(key:keyof typeof copy)=>copy[key][locale];
 const {city}=useCity();
 const [data,setData]=useState<MarketData>(emptyData);
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  setState('loading');
  setData(emptyData);
  const area=city?.trim()||'';
  const query=area?'?city='+encodeURIComponent(area):'';
  const load=async<T,>(path:string):Promise<T[]>=>{
   const response=await fetch(path+query,{signal:controller.signal,cache:'no-store'});
   if(!response.ok)throw new Error('Unavailable');
   const value=await response.json() as {data:unknown};
   if(!Array.isArray(value.data))throw new Error('Malformed response');
   return value.data.slice(0,6) as T[];
  };
  Promise.all([
   load<Partner>('/api/market/partners'),
   load<Offer>('/api/market/offers'),
   load<Classified>('/api/market/classifieds')
  ]).then(([partners,offers,ads])=>{
   if(!controller.signal.aborted){setData({partners,offers,ads});setState('ready')}
  }).catch(()=>{if(!controller.signal.aborted)setState('error')});
  return()=>controller.abort();
 },[city,retry]);
 const amount=(value:string|null)=>value===null?t('noPrice'):
  new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='uz'?'uz-UZ':'en-US').format(Number(value))+' '+t('price');
 const empty=(message:string)=><p className="bq-figma-preview-note" role="status">{message}</p>;
 if(state==='loading')return <section className="bq-figma-section" aria-live="polite">
  <p className="bq-figma-preview-note">{t('loading')}</p></section>;
 if(state==='error')return <section className="bq-figma-section" aria-live="polite">
  <p className="bq-figma-preview-note">{t('unavailable')}</p>
  <button type="button" onClick={()=>setRetry(n=>n+1)} style={{display:'inline-flex',alignItems:'center',gap:7,marginTop:12,cursor:'pointer'}}>
   <RefreshCw size={15}/>{t('retry')}</button></section>;
 return <>
  <section className="bq-figma-section" aria-labelledby="figma-nearby-title">
   <div className="bq-figma-section-heading"><h2 id="figma-nearby-title"><T k="figma.nearby"/></h2>
    <Link href="/market/partners">{t('all')}<ChevronRight size={16}/></Link></div>
   {data.partners.length===0?empty(t('emptyPartners')):
    <div className="bq-figma-horizontal">{data.partners.map(p=>
     <Link href={'/market/partners/'+p.id} key={p.id} className="bq-figma-place" style={{textDecoration:'none',color:'inherit'}}>
      <div className="bq-figma-place-image"><Picture src={p.photoUrl} alt={p.name}/></div>
      <strong>{p.name}</strong><span><MapPin size={13}/> {p.city}</span><small>{t('detail')} <ArrowUpRight size={13}/></small>
     </Link>
    )}</div>}
  </section>
  <section className="bq-figma-section" aria-labelledby="figma-offers-title">
   <div className="bq-figma-section-heading"><h2 id="figma-offers-title">{t('offers')}</h2>
    <Link href="/market/partners">{t('allOffers')}<ChevronRight size={16}/></Link></div>
   {data.offers.length===0?empty(t('emptyOffers')):
    <div className="bq-figma-horizontal">{data.offers.map(o=>
     <Link href={'/market/partners/'+o.partnerId} key={o.id} className="bq-figma-place" style={{textDecoration:'none',color:'inherit'}}>
      <div className="bq-figma-place-image"><Picture src={o.photoUrl} alt={o.title}/></div>
      <strong>{o.title}</strong><span>{o.partnerName}</span><small>{amount(o.price)}</small>
     </Link>
    )}</div>}
  </section>
  <section className="bq-figma-section" aria-labelledby="figma-ads-title">
   <div className="bq-figma-section-heading"><h2 id="figma-ads-title"><T k="figma.newAds"/></h2>
    <Link href="/market/classifieds"><T k="figma.viewAll"/><ChevronRight size={16}/></Link></div>
   {data.ads.length===0?empty(t('emptyAds')):
    <div className="bq-figma-horizontal bq-figma-ads">{data.ads.map(ad=>
     <Link href="/market/classifieds" key={ad.id} style={{textDecoration:'none',color:'inherit'}}>
      <div className="bq-figma-ad-placeholder"><Megaphone size={27}/></div>
      <strong>{ad.title}</strong><span>{ad.city}</span><small>{amount(ad.price)}</small>
     </Link>
    )}</div>}
  </section>
 </>;
}
