'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,Building2,MapPin,Phone,ShieldCheck,Image as ImageIcon,PackageOpen,ExternalLink,Clock3} from 'lucide-react';
import MarketplaceChrome from '../../components/MarketplaceChrome';
import {useLanguage} from '../../components/Language';
import {regionLabel,UZ_PLACES,placeLabel,placeFor} from '../../lib/uzbekistan-locations';
import {SafePhoto} from '../PublicMarketplace';
import ProductEstimate from '../../partners/[id]/ProductEstimate';
import SavePartnerButton from '../../components/SavePartnerButton';
import '../../components/save-partner.css';
import '../market-public.css';

type Partner={id:string;name:string;kind:string;category:string;city:string;regionCode?:string|null;districtCode?:string|null;address:string|null;description:string;photoUrl:string|null;logoUrl:string|null;publicPhone:string|null;workingHours:string|null;landmark:string|null;websiteUrl:string|null;telegramUrl:string|null};
type ImageItem={role:'logo'|'cover'|'gallery';url:string;position:number};
type Offer={id:string;title:string;description:string;price:string|null;photoUrl:string|null;images:string[]};
const words={
 back:{ru:'Все партнёры',uz:'Barcha hamkorlar',en:'All partners'},
 official:{ru:'Подтверждённый партнёр BIR QADAM',uz:'BIR QADAM tasdiqlagan hamkor',en:'BIR QADAM approved partner'},
 offers:{ru:'Товары и услуги',uz:'Mahsulot va xizmatlar',en:'Products & services'},
 gallery:{ru:'Фотографии',uz:'Suratlar',en:'Photos'},
 empty:{ru:'Пока нет опубликованных предложений',uz:'Hozircha e’lon qilingan takliflar yo‘q',en:'No published offers yet'},
 contact:{ru:'Позвонить',uz:'Qo‘ng‘iroq qilish',en:'Call'},
 directions:{ru:'Найти адрес на карте',uz:'Manzilni xaritada qidirish',en:'Find address on map'},
 hoursUnknown:{ru:'Часы работы уточняйте у партнёра',uz:'Ish vaqtini hamkordan aniqlang',en:'Ask the business for opening hours'},
 website:{ru:'Официальный сайт',uz:'Rasmiy sayt',en:'Website'},
 telegram:{ru:'Telegram',uz:'Telegram',en:'Telegram'},
 landmark:{ru:'Ориентир',uz:'Mo‘ljal',en:'Landmark'},
 district:{ru:'Район',uz:'Tuman',en:'District'},
 price:{ru:'сум',uz:'so‘m',en:'UZS'},
 notFound:{ru:'Партнёр пока недоступен',uz:'Hamkor hozircha mavjud emas',en:'Partner unavailable'},
 unavailable:{ru:'Не удалось загрузить профиль',uz:'Profilni yuklab bo‘lmadi',en:'Could not load profile'},
 loading:{ru:'Загружаем профиль…',uz:'Profil yuklanmoqda…',en:'Loading profile…'},
 store:{ru:'Магазин',uz:'Do‘kon',en:'Shop'},
 restaurant:{ru:'Кафе / ресторан',uz:'Kafe / restoran',en:'Restaurant'},
 hotel:{ru:'Гостиница',uz:'Mehmonxona',en:'Hotel'},
 service:{ru:'Услуги',uz:'Xizmatlar',en:'Services'}
} as const;
export default function PublicPartnerDetail({id,orderingEnabled=false}:{id:string;orderingEnabled?:boolean}){
 const {locale}=useLanguage();
 const t=(key:keyof typeof words)=>words[key][locale];
 const [record,setRecord]=useState<Partner|null>(null);
 const [offers,setOffers]=useState<Offer[]>([]);
 const [gallery,setGallery]=useState<ImageItem[]>([]);
 const [state,setState]=useState<'loading'|'ready'|'notfound'|'error'>('loading');
 useEffect(()=>{
  const ac=new AbortController();
  fetch('/api/market/partners/'+encodeURIComponent(id),{signal:ac.signal,cache:'no-store'})
   .then(async r=>{
    if(r.status===404){if(!ac.signal.aborted)setState('notfound');return null;}
    if(!r.ok)throw Error('Server');
    return r.json() as Promise<{partner:Partner;offers:Offer[];gallery:ImageItem[]}>;
   }).then(data=>{if(!ac.signal.aborted&&data){setRecord(data.partner);setOffers(data.offers);setGallery(data.gallery??[]);setState('ready')}})
   .catch(()=>{if(!ac.signal.aborted)setState('error')});
  return()=>ac.abort();
 },[id]);
 const fmt=(s:string|null)=>s===null?'':new Intl.NumberFormat(locale==='en'?'en-US':locale==='ru'?'ru-RU':'uz-UZ').format(Number(s))+' '+t('price');
 const matchingPlace=record?UZ_PLACES.find(place=>place.region===record.regionCode&&place.uz===record.city):undefined;
 const verifiedDistrict=record?.districtCode?placeFor(record.districtCode):undefined;
 const district=verifiedDistrict&&verifiedDistrict.region===record?.regionCode?placeLabel(verifiedDistrict,locale):'';
 const website=record?.websiteUrl&&/^https:\/\//i.test(record.websiteUrl)?record.websiteUrl:null;
 const telegram=record?.telegramUrl&&/^https:\/\/t\.me\//i.test(record.telegramUrl)?record.telegramUrl:null;
 const locality=record?(matchingPlace?placeLabel(matchingPlace,locale):record.city):'';
 const area=record?.regionCode?regionLabel(record.regionCode,locale):'';
 const mapSearch=record&&(record.address||record.city)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([record.address,record.city,district,area,'Uzbekistan'].filter(Boolean).join(', ')):'';

 return <MarketplaceChrome active="services">
  <main className="bq-public-market bq-public-detail">
   <div className="bq-public-market-top"><Link href="/market/partners"><ArrowLeft size={17}/>{t('back')}</Link></div>
   {state!=='ready'?<div className="bq-public-empty"><Building2 size={32}/><h1>{t(state==='loading'?'loading':state==='error'?'unavailable':'notFound')}</h1></div>:
    record&&<><section className="bq-public-partner-head">
      <div className="bq-public-partner-image"><SafePhoto src={record.photoUrl} name={record.name}/></div>
      <div className="bq-public-partner-info">
       <span className="bq-public-partner-verified"><ShieldCheck size={16}/>{t('official')}</span>
       <span className="bq-public-partner-kind">{t((record.kind in words?record.kind:'service') as keyof typeof words)}</span>
       <div className="bq-public-partner-brand">{record.logoUrl&&<img src={record.logoUrl} alt=""/>}<h1>{record.name}</h1></div>
       {record.description&&<p className="bq-public-partner-description">{record.description}</p>}
       <p className="bq-public-partner-location"><MapPin size={18}/><span>{area&&<>{area} · </>}{locality}{record.address?' · '+record.address:''}</span></p>
       <div className="bq-public-partner-contact">
        {record.publicPhone&&<a className="bq-public-call" href={'tel:'+record.publicPhone}><Phone size={17}/>{t('contact')}</a>}
        {mapSearch&&<a className="bq-public-directions" href={mapSearch} target="_blank" rel="noopener noreferrer"><MapPin size={17}/>{t('directions')}<ExternalLink size={14}/></a>}
       </div>
       <div className="bq-public-partner-details">
        {district&&district!==locality&&<p><MapPin size={16}/><span><strong>{t('district')}:</strong> {district}</span></p>}
        {record.landmark&&<p><MapPin size={16}/><span><strong>{t('landmark')}:</strong> {record.landmark}</span></p>}
        <p className="bq-public-partner-hours"><Clock3 size={16}/><span>{record.workingHours||t('hoursUnknown')}</span></p>
        {(website||telegram)&&<div className="bq-public-partner-social">
         {website&&<a href={website} rel="noopener noreferrer" target="_blank"><ExternalLink size={16}/>{t('website')}</a>}
         {telegram&&<a href={telegram} rel="noopener noreferrer" target="_blank"><ExternalLink size={16}/>{t('telegram')}</a>}
        </div>}
       </div>
       <SavePartnerButton partner={{id:record.id,name:record.name,city:record.city,kind:record.kind}}/>
      </div>
     </section>
     {gallery.some(image=>image.role==='gallery')&&<section className="bq-public-gallery">
       <div className="bq-public-section-heading"><h2>{t('gallery')}</h2><span>{gallery.filter(image=>image.role==='gallery').length}</span></div>
       <div className="bq-public-gallery-grid">{gallery.filter(image=>image.role==='gallery').sort((a,b)=>a.position-b.position).map(image=>
        <a href={image.url} target="_blank" rel="noopener noreferrer" key={image.url}><img src={image.url} loading="lazy" alt={record.name+' '+(image.position+1)}/></a>)}</div>
      </section>}
     <section className="bq-public-offers">
      <div className="bq-public-section-heading"><h2>{t('offers')}</h2><span>{offers.length}</span></div>
      {offers.length===0?<div className="bq-public-empty"><PackageOpen size={28}/><h3>{t('empty')}</h3></div>:
       <div className="bq-public-grid">{offers.map(o=><article className="bq-public-card" key={o.id}>
        <SafePhoto src={o.photoUrl} name={o.title}/>
        {o.images?.length>1&&<div className="bq-public-offer-images">{o.images.map((url,i)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={o.title+' '+(i+1)}><img src={url} loading="lazy" alt=""/></a>)}</div>}
        <div className="bq-public-card-inner"><h3>{o.title}</h3>{o.description&&<p>{o.description}</p>}
         {o.price!==null&&<strong className="bq-public-price">{fmt(o.price)}</strong>}
        </div>
       </article>)}</div>}
     </section>
     {['store','restaurant'].includes(record.kind)&&offers.some(o=>o.price!==null&&/^(0|[1-9]\d*)$/.test(o.price))&&
      <ProductEstimate orderingEnabled={orderingEnabled} source="offer" partnerId={id} products={offers.filter(o=>o.price!==null&&/^(0|[1-9]\d*)$/.test(o.price)).map(o=>({id:o.id,name:o.title,description:o.description||null,price_uzs:o.price!}))}/>}
    </>}
  </main>
 </MarketplaceChrome>;
}
