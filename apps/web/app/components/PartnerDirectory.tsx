'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight,Building2,MapPin,Search,Store,UtensilsCrossed,RotateCcw,WifiOff,CheckCircle2,X} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {T,useLanguage,translate} from '../components/Language';
import type {Partner,MarketplaceKind,CatalogReply} from '../lib/catalog-types';
import {isStoreCategory,type StoreCategory} from '../lib/store-categories';
import StoreCategoryNav from './StoreCategoryNav';
import {CITIES,regionForCity} from '../lib/cities';
import {UZ_REGIONS,regionLabel} from '../lib/uzbekistan-locations';
import {useCity} from './CityProvider';

type LoadStatus='loading'|'ready'|'unconfigured'|'error';
const pageSize=24;
function validPartner(x:unknown):x is Partner{
 if(!x||typeof x!=='object')return false;
 const p=x as Record<string,unknown>;
 return typeof p.id==='string'&&/^[a-f0-9-]{36}$/i.test(p.id)
 &&typeof p.name==='string'&&typeof p.city==='string'
 &&(p.kind==='store'||p.kind==='restaurant')
 &&(p.address===null||p.address===undefined||typeof p.address==='string');
}
export default function PartnerDirectory({kind,storeCategory}:{kind:MarketplaceKind;storeCategory?:StoreCategory}){
 const {locale}=useLanguage();
 const{city,setCity}=useCity();
 const[region,setRegion]=useState('');
 const visibleCities=CITIES.filter(entry=>!region||entry.region===region);
 // Keep a directory region when moving between store categories and restaurants.
 // A previously saved city always identifies its corresponding region.
 useEffect(()=>{
  if(city){setRegion(regionForCity(city));return;}
  try{
   const saved=localStorage.getItem('birqadam-directory-region')||'';
   setRegion(UZ_REGIONS.some(item=>item.id===saved)?saved:'');
  }catch{}
 },[city]);
 const[query,setQuery]=useState('');
 useEffect(()=>{const q=new URLSearchParams(window.location.search).get('q');if(q)setQuery(q.slice(0,100));},[]);
 const[offset,setOffset]=useState(0);
 const[reload,setReload]=useState(0);
 const[items,setItems]=useState<Partner[]>([]);
 const[hasMore,setHasMore]=useState(false);
 const[status,setStatus]=useState<LoadStatus>('loading');
 const changeCity=(v:string)=>{
  setCity(v);
  if(v){const selected=regionForCity(v);setRegion(selected);try{localStorage.setItem('birqadam-directory-region',selected)}catch{}}
  setItems([]);setOffset(0);
 };
 const changeRegion=(v:string)=>{
  const selected=UZ_REGIONS.some(item=>item.id===v)?v:'';
  setRegion(selected);
  if(city&&regionForCity(city)!==selected)setCity('');
  try{if(selected)localStorage.setItem('birqadam-directory-region',selected);
      else localStorage.removeItem('birqadam-directory-region')}catch{}
  setItems([]);setOffset(0);
 };
 const changeQuery=(v:string)=>{setQuery(v);setItems([]);setOffset(0);};
 const clearFilters=()=>{setCity('');setRegion('');setQuery('');try{localStorage.removeItem('birqadam-directory-region')}catch{}setItems([]);setOffset(0);setReload(x=>x+1);};
 useEffect(()=>{
  const controller=new AbortController();
  const timer=setTimeout(async ()=>{
   setStatus('loading');
   try{
    const params=new URLSearchParams({offset:String(offset)});
    params.set('kind',kind);
    if(kind==='store'&&storeCategory)params.set('store_category',storeCategory);
    if(region)params.set('region',region);
    if(city)params.set('city',city);
    if(query.trim())params.set('q',query.trim());
    const response=await fetch('/api/market/partners?'+params,{signal:controller.signal,cache:'no-store'});
    if(!response.ok)throw Error('Request failed');
    const payload=await response.json() as CatalogReply;
    if(controller.signal.aborted)return;
    if(payload.source==='unconfigured'){
     setItems([]);setHasMore(false);setStatus('unconfigured');return;
    }
    if(!Array.isArray(payload.data))throw Error('Invalid catalog response');
    const rows=payload.data.filter(validPartner).filter(p=>p.kind===kind)
     .map(p=>({...p,store_categories:Array.isArray(p.store_categories)?p.store_categories.filter(isStoreCategory):[]}));
    setItems(previous=>offset===0?rows:[...previous,...rows.filter(row=>!previous.some(p=>p.id===row.id))]);
    setHasMore(Boolean(payload.has_more));
    setStatus('ready');
   }catch(error){
    if(controller.signal.aborted)return;
    setStatus('error');setHasMore(false);
   }
  },query?250:0);
  return()=>{controller.abort();clearTimeout(timer)};
 },[kind,storeCategory,region,city,query,offset,reload]);
 const hasFilters=Boolean(region||city||query.trim());
 const simpleShops=kind==='store'&&!storeCategory;
 const simpleRestaurant=kind==='restaurant';
 const simpleLanding=simpleShops||simpleRestaurant;
 const locationEmptyKey=kind==='store'?'catalog.emptyStoresRegion':'catalog.emptyRestaurantsRegion';
 const pref=kind==='store'?'shops':'restaurants';
 const headingKey=kind==='store'&&storeCategory?('shops.category.'+storeCategory):pref+'.title';
 const introKey=kind==='store'?(storeCategory?('shops.category.'+storeCategory+'.desc'):'shops.mainSubtitle'):pref+'.intro';
 const emptyTitleKey=kind==='store'&&storeCategory?'shops.noCategory':pref+'.empty';
 const emptyDescKey=kind==='store'&&storeCategory?'shops.noCategoryDesc':pref+'.emptyDesc';
 return <MarketplaceChrome active={kind==='store'?'shops':'services'}>
  <div className={"bq-cat"+(kind==="store"?" bq-shop-page":"")+(storeCategory?" bq-shop-category-page":"")+(kind==="restaurant"?" bq-food-page":"")}>
   <Link className="bq-cat-back" href={storeCategory?"/shops":"/services"}><ArrowLeft size={17}/><T k={storeCategory?"shops.browseAll":"sections.back"}/></Link>
   <section className="bq-cat-heading"><span className="bq-cat-overline"><span className="bq-cat-indicator"/><T k={(pref+".eyebrow") as any}/></span><h1><T k={headingKey as any}/></h1><p><T k={introKey as any}/></p></section>
   <section className="bq-cat-filter-area" aria-label={translate(headingKey as any,locale)}>
    <div className="bq-cat-filters">
     <div className="bq-cat-search"><Search size={20} aria-hidden="true"/><input type="search" value={query} onChange={e=>changeQuery(e.target.value)} placeholder={translate((kind==='store'?'shops.searchHint':'restaurants.search') as any,locale)} aria-label={translate((kind==='store'?'shops.searchHint':'restaurants.search') as any,locale)} maxLength={100}/>{query&&<button type="button" className="bq-shop-search-clear" onClick={()=>changeQuery('')} aria-label={translate('shops.clearSearch',locale)}><X size={16}/></button>}</div>
     <div className="bq-cat-location-controls">
      <label className="bq-cat-city bq-cat-region" aria-label={translate('catalog.region',locale)}>
       <MapPin size={18} aria-hidden="true"/>
       <select value={region} aria-label={translate('catalog.region',locale)} onChange={e=>changeRegion(e.target.value)}>
        <option value="">{translate('catalog.allRegions',locale)}</option>
        {UZ_REGIONS.map(r=><option key={r.id} value={r.id}>{r[locale]}</option>)}
       </select>
      </label>
      <label className="bq-cat-city" aria-label={translate('catalog.city',locale)}>
       <MapPin size={18} aria-hidden="true"/>
       <select value={city&&visibleCities.some(c=>c.value===city)?city:''} aria-label={translate('catalog.city',locale)} onChange={e=>changeCity(e.target.value)}>
        <option value="">{translate('catalog.allCities',locale)}</option>
        {visibleCities.map(c=><option key={c.value} value={c.value}>{c[locale]}</option>)}
       </select>
      </label>
     </div>
    </div>
   </section>
   {kind==="store"&&<StoreCategoryNav selected={storeCategory}/>}
   <section className="bq-cat-results" aria-live="polite">
    {(!simpleLanding||items.length>0)&&<div className="bq-cat-results-heading"><div><h2><T k={(kind==="store"?(storeCategory?"shops.browseCategory":"shops.browseAll"):"restaurants.title") as any}/></h2>{items.length>0&&<span><T k="catalog.showing"/>: {items.length}</span>}</div>{hasFilters&&<button type="button" className="bq-cat-clear" onClick={clearFilters}><RotateCcw size={15}/><T k="catalog.reset"/></button>}</div>}
    {status==='loading'&&items.length===0&&<div className="bq-cat-loading"><div className="bq-cat-spinner"/><T k="catalog.loading"/></div>}
    {status==='error'&&<div className="bq-cat-empty"><span className="bq-cat-empty-icon"><WifiOff size={30}/></span><h3><T k="catalog.errorTitle"/></h3><p><T k="catalog.errorBody"/></p><button type="button" className="bq-cat-primary" onClick={()=>setReload(x=>x+1)}><T k="catalog.retry"/><ArrowRight size={17}/></button></div>}
    {status==='unconfigured'&&(simpleLanding?<p className="bq-shop-compact-notice"><Building2 size={17}/><T k={simpleRestaurant?'restaurants.availableCompact':'shops.availableCompact'}/></p>:<div className="bq-cat-empty"><span className="bq-cat-empty-icon"><Building2 size={32}/></span><h3><T k={emptyTitleKey as any}/></h3><p><T k={emptyDescKey as any}/></p><span className="bq-cat-empty-note"><CheckCircle2 size={17}/><T k="catalog.info"/></span></div>)}
    {status==='ready'&&items.length===0&&<div className={'bq-cat-empty'+(simpleLanding?' bq-cat-empty-compact':'')}>
     <span className="bq-cat-empty-icon"><Building2 size={24}/></span>
     <h3>{query.trim()?<T k="catalog.noneTitle"/>:<T k={(region||city?locationEmptyKey:emptyTitleKey) as any}/>}</h3>
     <p>{query.trim()?<T k="catalog.noneBody"/>:<T k={region||city?'catalog.noPartnersYet':emptyDescKey as any}/>}</p>
     {hasFilters&&<button type="button" className="bq-cat-primary" onClick={clearFilters}><T k="catalog.reset"/><ArrowRight size={17}/></button>}
    </div>}
    {items.length>0&&<div className="bq-cat-grid">{items.map(p=><Link className="bq-cat-partner" key={p.id} href={'/market/partners/'+p.id}><div className="bq-cat-partner-top"><span className="bq-cat-partner-icon">{p.kind==='store'?<Store size={28}/>:<UtensilsCrossed size={28}/>}</span><ArrowUpRight size={20}/></div><span className="bq-cat-partner-kind">{p.kind==='store'?<T k="catalog.shopsItem"/>:<T k="catalog.restaurantsItem"/>}</span><h3>{p.name}</h3>{kind==="store"&&p.store_categories?.length>0&&<div className="bq-cat-store-tags">{p.store_categories.slice(0,2).map(tag=><span key={tag}><T k={("shops.category."+tag) as any}/></span>)}</div>}<p><MapPin size={15}/>{p.city}{p.regionCode?' · '+regionLabel(p.regionCode,locale):''}{p.address?' · '+p.address:''}</p><span className="bq-cat-partner-link"><T k="catalog.open"/><ArrowRight size={16}/></span></Link>)}</div>}
    {items.length>0&&hasMore&&status==='ready'&&<button type="button" className="bq-cat-loadmore" onClick={()=>setOffset(v=>v+pageSize)}><T k="catalog.more"/><ArrowRight size={17}/></button>}
    {status==='loading'&&items.length>0&&<p className="bq-cat-loading-more"><T k="catalog.loading"/></p>}
   </section>
  </div>
 </MarketplaceChrome>;
}
