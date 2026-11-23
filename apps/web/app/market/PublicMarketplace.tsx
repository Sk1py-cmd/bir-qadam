'use client';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight,Building2,Handshake,Image as ImageIcon,MapPin,Search,Store,UtensilsCrossed,Wrench,Megaphone,Phone,BriefcaseBusiness,CarFront,House,RefreshCw,ShieldCheck,SlidersHorizontal,ShoppingBag,Briefcase,Building,LayoutGrid,CheckCircle2,X} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import SavePartnerButton from '../components/SavePartnerButton';
import '../components/save-partner.css';
import {useLanguage} from '../components/Language';
import {UZ_REGIONS} from '../lib/uzbekistan-locations';
import './market-public.css';

type Kind='partners'|'classifieds';
type Partner={id:string;name:string;kind:string;category:string;city:string;address:string|null;description:string;photoUrl:string|null;publicPhone:string|null};
type Classified={id:string;title:string;description:string;category:string;city:string;phone:string;price:string|null;createdAt:string;photos?:{id:string;url:string}[]};
type Entry=Partner|Classified;
const copy={
 headingPartners:{ru:'Партнёры рядом',uz:'Yaqin atrofdagi hamkorlar',en:'Local partners'},
 headingClassifieds:{ru:'Объявления',uz:'E’lonlar',en:'Classifieds'},
 descPartners:{ru:'Магазины, рестораны, мастера и независимые компании — только подтверждённые партнёры.',uz:'Do‘konlar, restoranlar, ustalar va mustaqil korxonalar — faqat tasdiqlangan hamkorlar.',en:'Shops, restaurants, local professionals and businesses — approved partners only.'},
 descClassifieds:{ru:'Проверенные объявления о товарах, услугах, работе и других предложениях.',uz:'Tovarlar, xizmatlar, ish va boshqa takliflar bo‘yicha tekshirilgan e’lonlar.',en:'Reviewed listings for goods, services, jobs and more.'},
 back:{ru:'На главную',uz:'Bosh sahifaga',en:'Home'},
 search:{ru:'Что ищете?',uz:'Nima qidiryapsiz?',en:'What are you looking for?'},
 city:{ru:'Город или район',uz:'Shahar yoki tuman',en:'City or district'},
 region:{ru:'Область / регион',uz:'Viloyat / hudud',en:'Region'},
 allRegions:{ru:'Весь Узбекистан',uz:'Butun O‘zbekiston',en:'All Uzbekistan'},
 all:{ru:'Все направления',uz:'Barcha yo‘nalishlar',en:'All categories'},
 allPartners:{ru:'Все партнёры',uz:'Barcha hamkorlar',en:'All partners'},
 store:{ru:'Магазины',uz:'Do‘konlar',en:'Shops'},
 restaurant:{ru:'Кафе и рестораны',uz:'Kafe va restoranlar',en:'Restaurants'},
 hotel:{ru:'Гостиницы',uz:'Mehmonxonalar',en:'Hotels'},
 service:{ru:'Услуги и мастера',uz:'Xizmatlar va ustalar',en:'Services & pros'},
 items:{ru:'Товары',uz:'Tovarlar',en:'Goods'},
 services:{ru:'Услуги',uz:'Xizmatlar',en:'Services'},
 jobs:{ru:'Работа',uz:'Ish',en:'Jobs'},
 property:{ru:'Недвижимость',uz:'Ko‘chmas mulk',en:'Property'},
 vehicles:{ru:'Транспорт',uz:'Transport',en:'Vehicles'},
 other:{ru:'Прочее',uz:'Boshqa',en:'Other'},
 open:{ru:'Открыть карточку',uz:'Kartani ochish',en:'View profile'},
 price:{ru:'сум',uz:'so‘m',en:'UZS'},
 call:{ru:'Позвонить',uz:'Qo‘ng‘iroq qilish',en:'Call'},
 empty:{ru:'Пока здесь нет опубликованных предложений',uz:'Bu yerda hozircha e’lon qilingan takliflar yo‘q',en:'No published listings yet'},
 emptyHint:{ru:'Новые карточки появятся после проверки администратором.',uz:'Yangi kartalar administrator tasdiqlaganidan keyin paydo bo‘ladi.',en:'New listings appear after administrator approval.'},
 error:{ru:'Не удалось загрузить данные',uz:'Ma’lumotlarni yuklab bo‘lmadi',en:'Could not load listings'},
 retry:{ru:'Попробовать снова',uz:'Qayta urinish',en:'Try again'},
 more:{ru:'Показать ещё',uz:'Yana ko‘rsatish',en:'Load more'},
 loading:{ru:'Загрузка…',uz:'Yuklanmoqda…',en:'Loading…'},
 explore:{ru:'Исследуйте BIR QADAM',uz:'BIR QADAM bilan tanishing',en:'Discover BIR QADAM'},
 onlyApproved:{ru:'Проверенные партнёры',uz:'Tasdiqlangan hamkorlar',en:'Verified partners'},
 onlyApprovedAds:{ru:'Объявления после проверки',uz:'Tekshirilgan e’lonlar',en:'Reviewed listings'},
 searchPartners:{ru:'Найти магазин, ресторан или мастера',uz:'Do‘kon, restoran yoki usta qidiring',en:'Find a shop, restaurant or professional'},
 searchAds:{ru:'Найти товары, услуги или работу',uz:'Tovar, xizmat yoki ish qidiring',en:'Find goods, services or jobs'},
 filters:{ru:'Поиск и категории',uz:'Qidiruv va toifalar',en:'Search and categories'},
 clear:{ru:'Сбросить',uz:'Tozalash',en:'Clear'},
 emptyFiltered:{ru:'Ничего не найдено',uz:'Hech narsa topilmadi',en:'Nothing found'},
 emptyFilteredHint:{ru:'Попробуйте другой город или категорию.',uz:'Boshqa shahar yoki toifani tanlang.',en:'Try another city or category.'},
 publishedSoon:{ru:'Скоро здесь появятся новые места',uz:'Tez orada yangi joylar paydo bo‘ladi',en:'New places will appear here soon'}
} as const;
const filtersPartners=[['','allPartners'],['store','store'],['restaurant','restaurant'],['service','service'],['hotel','hotel']] as const;
const filtersAds=[['','all'],['items','items'],['services','services'],['jobs','jobs'],['property','property'],['vehicles','vehicles'],['other','other']] as const;
const icons={store:ShoppingBag,restaurant:UtensilsCrossed,service:Wrench,hotel:Building2,items:ShoppingBag,services:Wrench,jobs:BriefcaseBusiness,property:House,vehicles:CarFront,other:LayoutGrid} as const;

function SafePhoto({src,name}:{src:string|null;name:string}){
 const [failed,setFailed]=useState(false);
 if(!src||failed)return <div className="bq-public-photo-empty"><ImageIcon size={29} strokeWidth={1.5}/></div>;
 return <div className="bq-public-photo"><img src={src} alt={name} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/></div>;
}
export {SafePhoto};

export default function PublicMarketplace({kind}:{kind:Kind}){
 const {locale}=useLanguage(),t=(key:keyof typeof copy)=>copy[key][locale];
 const [query,setQuery]=useState('');
 const [city,setCity]=useState('');
 const [region,setRegion]=useState('');
 const [category,setCategory]=useState('');
 useEffect(()=>{
  if(kind==='classifieds'&&new URLSearchParams(window.location.search).get('category')==='property')setCategory('property');
 },[kind]);
 const [items,setItems]=useState<Entry[]>([]);
 const [offset,setOffset]=useState(0);
 const [more,setMore]=useState(false);
 const [loading,setLoading]=useState(true);
 const [failed,setFailed]=useState(false);
 const [retry,setRetry]=useState(0);
 const filters=kind==='partners'?filtersPartners:filtersAds;
 const api=kind==='partners'?'/api/market/partners':'/api/market/classifieds';
 useEffect(()=>{
  const controller=new AbortController();
  setLoading(true);setFailed(false);
  const timer=window.setTimeout(async()=>{
   try{
    const params=new URLSearchParams({offset:String(offset)});
    if(query.trim())params.set('q',query.trim());
    if(city.trim())params.set('city',city.trim());
    if(region)params.set('region',region);
    if(category)params.set(kind==='partners'?'kind':'category',category);
    const response=await fetch(api+'?'+params,{signal:controller.signal,cache:'no-store'});
    if(!response.ok)throw Error('Server unavailable');
    const body=await response.json() as {data:Entry[];has_more:boolean};
    if(controller.signal.aborted)return;
    setItems(current=>offset===0?body.data:[...current,...body.data.filter(r=>!current.some(old=>old.id===r.id))]);
    setMore(body.has_more);
   }catch{if(!controller.signal.aborted){setFailed(true);setMore(false)}}
   finally{if(!controller.signal.aborted)setLoading(false)}
  },query||city?240:0);
  return()=>{controller.abort();window.clearTimeout(timer)};
 },[api,offset,category,query,city,region,retry,kind]);
 const updateFilters=()=>{setItems([]);setOffset(0);setMore(false)};
 const price=(value:string|null)=>value!==null?new Intl.NumberFormat(locale==='en'?'en-US':locale==='ru'?'ru-RU':'uz-UZ').format(Number(value))+' '+t('price'):null;
 const heading=kind==='partners'?t('headingPartners'):t('headingClassifieds');
 const filtering=Boolean(query.trim()||city.trim()||category||region);
 const reset=()=>{setQuery('');setCity('');setRegion('');setCategory('');updateFilters()};
 return <MarketplaceChrome active={kind==='classifieds'?'ads':'services'}>
  <div className="bq-public-market bq-public-market-v2">
   <div className="bq-public-market-top"><Link href="/"><ArrowLeft size={17}/>{t('back')}</Link></div>
   <header className="bq-public-market-hero">
    <div className="bq-public-market-hero-copy">
     <span className="bq-public-market-kicker"><span/>{t('explore')}</span>
     <h1>{heading}<b>.</b></h1>
     <p>{t(kind==='partners'?'descPartners':'descClassifieds')}</p>
     <div className="bq-public-market-verified"><ShieldCheck size={15}/>{t(kind==='partners'?'onlyApproved':'onlyApprovedAds')}</div>
    </div>
    <div className="bq-public-market-hero-visual" aria-hidden="true">
     <span className="bq-public-visual-ring bq-public-visual-ring-one"/>
     <span className="bq-public-visual-ring bq-public-visual-ring-two"/>
     <div className="bq-public-visual-core"><Building2 size={31} strokeWidth={1.4}/></div>
     <span className="bq-public-visual-icon is-top">{kind==='partners'?<ShoppingBag size={19}/>:<Megaphone size={19}/>}</span>
     <span className="bq-public-visual-icon is-bottom">{kind==='partners'?<UtensilsCrossed size={19}/>:<BriefcaseBusiness size={19}/>}</span>
    </div>
   </header>
   <section className="bq-public-discovery" aria-label={t('filters')}>
    <div className="bq-public-discovery-title"><span><SlidersHorizontal size={15}/>{t('filters')}</span>{filtering&&<button type="button" onClick={reset}><X size={14}/>{t('clear')}</button>}</div>
    <div className="bq-public-controls">
     <label className="bq-public-query"><Search size={19}/><input value={query} placeholder={t(kind==='partners'?'searchPartners':'searchAds')} maxLength={100}
      onChange={event=>{updateFilters();setQuery(event.target.value)}} aria-label={t('search')}/></label>
     <label className="bq-public-region"><MapPin size={18}/><select value={region} aria-label={t('region')} onChange={event=>{updateFilters();setRegion(event.target.value)}}>
      <option value="">{t('allRegions')}</option>
      {UZ_REGIONS.map(item=><option value={item.id} key={item.id}>{item[locale]}</option>)}
     </select></label>
     <label className="bq-public-city"><MapPin size={18}/><input value={city} placeholder={t('city')} maxLength={100}
      onChange={event=>{updateFilters();setCity(event.target.value)}} aria-label={t('city')}/></label>
    </div>
    <nav className="bq-public-filter-list" aria-label={t('all')}>
     {filters.map(([code,label])=>{const Icon=code?icons[code as keyof typeof icons]:LayoutGrid;return <button key={code} type="button" aria-pressed={category===code}
      onClick={()=>{updateFilters();setCategory(code)}}><Icon size={15} strokeWidth={1.9}/>{t(label)}</button>})}
    </nav>
   </section>
   {failed&&<div className="bq-public-empty"><RefreshCw size={31}/><h2>{t('error')}</h2>
    <button onClick={()=>setRetry(n=>n+1)} type="button">{t('retry')}<ArrowRight size={17}/></button></div>}
   {!failed&&!loading&&items.length===0&&<div className="bq-public-empty bq-public-empty-v2">
    <div className="bq-public-empty-art" aria-hidden="true"><span/><Building2 size={30} strokeWidth={1.5}/><span/></div>
    <h2>{t(filtering?'emptyFiltered':'empty')}</h2><p>{t(filtering?'emptyFilteredHint':'emptyHint')}</p>
    {filtering&&<button type="button" onClick={reset}>{t('clear')}<ArrowRight size={16}/></button>}
   </div>}
   {items.length>0&&<section className="bq-public-grid bq-public-grid-animated" aria-label={heading}>{items.map((row)=>{
    const partner=kind==='partners'?row as Partner:null;
    const ad=kind==='classifieds'?row as Classified:null;
    return partner?
     <article className="bq-public-card bq-public-partner-card" key={partner.id}>
      <Link className="bq-public-partner-main" href={'/market/partners/'+partner.id}>
       <SafePhoto src={partner.photoUrl} name={partner.name}/>
      <div className="bq-public-card-inner"><span className="bq-public-card-category">{t((partner.kind in copy?partner.kind:'other') as keyof typeof copy)}</span>
       <h2>{partner.name}</h2><p>{partner.description||partner.address||''}</p>
       <div className="bq-public-card-bottom"><span><MapPin size={15}/>{partner.city}</span><span>{t('open')}<ArrowUpRight size={16}/></span></div>
       </div>
      </Link>
      <div className="bq-public-partner-save"><SavePartnerButton partner={{id:partner.id,name:partner.name,city:partner.city,kind:partner.kind}}/></div>
     </article>:
     <article className="bq-public-card bq-public-ad-card" key={ad!.id}>
      {ad!.photos?.[0]?.url?<SafePhoto src={ad!.photos[0].url} name={ad!.title}/>:<div className="bq-public-ad-visual"><Megaphone size={29} strokeWidth={1.4}/></div>}
      <div className="bq-public-card-inner">
       <span className="bq-public-card-category">{t((ad!.category in copy?ad!.category:'other') as keyof typeof copy)}</span>
       <h2>{ad!.title}</h2><p>{ad!.description}</p>
       {price(ad!.price)&&<strong className="bq-public-price">{price(ad!.price)}</strong>}
       <div className="bq-public-card-bottom"><span><MapPin size={15}/>{ad!.city}</span><a href={'tel:'+ad!.phone}><Phone size={15}/>{t('call')}</a></div>
      </div>
     </article>;
   })}</section>}
   {loading&&<p className="bq-public-loading">{t('loading')}</p>}
   {!failed&&!loading&&more&&<button type="button" className="bq-public-load-more" onClick={()=>setOffset(n=>n+24)}>{t('more')}<ArrowRight size={16}/></button>}
  </div>
 </MarketplaceChrome>;
}
