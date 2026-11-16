'use client';
import {useEffect,useState} from 'react';
import {useParams} from 'next/navigation';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Building2,MapPin,PackageOpen,Store,UtensilsCrossed,AlertCircle} from 'lucide-react';
import MarketplaceChrome from '../../components/MarketplaceChrome';
import {T,useLanguage} from '../../components/Language';
import type {Partner,Product} from '../../lib/catalog-types';
import {isStoreCategory} from '../../lib/store-categories';

type State='loading'|'ready'|'notfound'|'unconfigured'|'error';
const validId=(s:string)=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
const validProduct=(v:unknown):v is Product=>{
 if(!v||typeof v!=='object')return false;
 const p=v as Record<string,unknown>;
 return typeof p.id==='string'&&typeof p.name==='string'
 &&(p.price_uzs===null||(typeof p.price_uzs==='string'&&/^[0-9]+$/.test(p.price_uzs)))
 &&(p.description===null||p.description===undefined||typeof p.description==='string');
};
export default function PartnerPage(){
 const params=useParams<{id:string}>();
 const id=typeof params.id==='string'?params.id:'';
 const {locale}=useLanguage();
 const [partner,setPartner]=useState<Partner|null>(null);
 const [products,setProducts]=useState<Product[]>([]);
 const [state,setState]=useState<State>('loading');
 const [productsError,setProductsError]=useState(false);
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){
   setState('loading');setPartner(null);setProducts([]);setProductsError(false);
   if(!validId(id)){setState('notfound');return;}
   try{
    const response=await fetch('/api/catalog/'+encodeURIComponent(id),{cache:'no-store',signal:controller.signal});
    if(response.status===404){setState('notfound');return;}
    if(!response.ok)throw Error('Failed to load partner');
    const body=await response.json();
    if(controller.signal.aborted)return;
    if(body.source==='unconfigured'){setState('unconfigured');return;}
    const item=body.data;
    if(!item||typeof item.id!=='string'||typeof item.name!=='string'||typeof item.city!=='string'||!['store','restaurant'].includes(item.kind)){setState('notfound');return;}
    setPartner(item as Partner);setState('ready');
    try{
     const productsResponse=await fetch('/api/catalog/'+encodeURIComponent(id)+'/products',{cache:'no-store',signal:controller.signal});
     if(!productsResponse.ok)throw Error('Failed to load products');
     const productsBody=await productsResponse.json();
     if(!controller.signal.aborted)setProducts(Array.isArray(productsBody.data)?productsBody.data.filter(validProduct):[]);
    }catch(e){if(!controller.signal.aborted)setProductsError(true);}
   }catch(e){if(!controller.signal.aborted)setState('error');}
  }
  load();
  return ()=>controller.abort();
 },[id,reload]);
 const formatPrice=(value:string)=>{
  const number=Number(value);
  if(!Number.isSafeInteger(number))return value;
  return new Intl.NumberFormat(locale==='uz'?'uz-UZ':locale==='ru'?'ru-RU':'en-US',{maximumFractionDigits:0}).format(number);
 };
 return <MarketplaceChrome><div className="bq-cat bq-partner">
  <Link className="bq-cat-back" href={partner?(partner.kind==='store'?'/shops':'/restaurants'):'/catalog'}><ArrowLeft size={17}/><T k="partner.back"/></Link>
  {state==='loading'&&<div className="bq-cat-loading"><div className="bq-cat-spinner"/><T k="partner.loading"/></div>}
  {state==='error'&&<div className="bq-cat-empty"><span className="bq-cat-empty-icon"><AlertCircle size={30}/></span><h2><T k="partner.unavailable"/></h2><button type="button" className="bq-cat-primary" onClick={()=>setReload(x=>x+1)}><T k="catalog.retry"/><ArrowRight size={17}/></button></div>}
  {(state==='notfound'||state==='unconfigured')&&<div className="bq-cat-empty"><span className="bq-cat-empty-icon"><Building2 size={30}/></span><h2><T k={state==='notfound'?'partner.notFound':'catalog.emptyTitle'}/></h2><p><T k={state==='notfound'?'partner.notFoundBody':'catalog.emptyBody'}/></p><Link className="bq-cat-primary" href="/catalog"><T k="partner.back"/><ArrowRight size={17}/></Link></div>}
  {state==='ready'&&partner&&<>
   <div className="bq-partner-head"><div className="bq-partner-mark">{partner.kind==='store'?<Store size={36}/>:<UtensilsCrossed size={36}/>}</div><div className="bq-partner-head-text"><span className="bq-cat-overline">{partner.kind==='store'?<T k="catalog.shopsItem"/>:<T k="catalog.restaurantsItem"/>} / BIR QADAM</span><h1>{partner.name}</h1><p><MapPin size={17}/>{partner.city}{partner.address?' · '+partner.address:''}</p>{partner.kind==='store'&&Array.isArray(partner.store_categories)&&partner.store_categories.length>0&&<div className="bq-partner-store-categories">{partner.store_categories.filter(isStoreCategory).map(category=><Link href={'/shops/'+category} key={category}><T k={('shops.category.'+category) as any}/></Link>)}</div>}</div></div>
   <div className="bq-partner-section-head"><div><span className="bq-cat-overline"><T k="partner.from"/></span><h2><T k={partner.kind==='store'?'shops.items':'restaurants.items'}/></h2></div></div>
   {productsError?<div className="bq-cat-inline-error"><AlertCircle size={20}/><T k="catalog.errorBody"/></div>:products.length===0?<div className="bq-cat-empty bq-partner-empty"><span className="bq-cat-empty-icon"><PackageOpen size={30}/></span><h3><T k="partner.noProductsTitle"/></h3><p><T k="partner.noProductsBody"/></p></div>:<div className="bq-product-grid">{products.map(product=><article key={product.id} className="bq-product"><span className="bq-product-icon">{product.photoUrl?
   <img src={product.photoUrl} alt={product.name} loading="lazy" referrerPolicy="no-referrer" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:8}}/>
   :<PackageOpen size={25}/>}</span><div className="bq-product-body"><h3>{product.name}</h3>{product.description&&<p>{product.description}</p>}{product.price_uzs!==null&&<strong>{formatPrice(product.price_uzs)} <T k="partner.price"/></strong>}</div></article>)}</div>}
   <div className="bq-cat-info"><AlertCircle size={18}/><span><T k="partner.notReady"/></span></div>
  </>}
 </div></MarketplaceChrome>;
}
