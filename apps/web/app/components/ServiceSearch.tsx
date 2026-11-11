'use client';
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowRight,Search,Store,UtensilsCrossed} from 'lucide-react';
import {T,useLanguage,translate} from './Language';
import {STORE_CATEGORY_IDS} from '../lib/store-categories';

const slugs=['taxi','food','shops','delivery','hotels','transport','medical','pharmacies'] as const;
const destinations=slugs.map(slug=>({
 id:slug, key:slug==='food'?'restaurants.title':'service.'+slug,
 href:slug==='shops'?'/shops':slug==='food'?'/restaurants':'/services/'+slug
}));
const departments=STORE_CATEGORY_IDS.map(category=>({
 id:'shop-'+category,key:'shops.category.'+category,href:'/shops/'+category
}));
const entries=[...destinations,...departments];
export default function ServiceSearch(){
 const [query,setQuery]=useState('');
 const {locale}=useLanguage();
 const router=useRouter();
 const value=query.trim().toLocaleLowerCase();
 const matches=value?entries.filter(entry=>['uz','ru','en'].some(lang=>
  translate(entry.key as any,lang as 'uz'|'ru'|'en').toLocaleLowerCase().includes(value)
 )).slice(0,6):[];
 const byName=(kind:'shops'|'restaurants')=>kind+'?q='+encodeURIComponent(query.trim());
 const submit=(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();
  router.push(matches.length?matches[0].href:value?'/'+byName('shops'):'/services');
 };
 return <div className="bq-home-search">
  <form className="bq-home-search-field" role="search" onSubmit={submit}>
   <Search size={21} aria-hidden="true"/>
   <input type="search" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setQuery('')}} maxLength={100} aria-label={translate('search.label',locale)} placeholder={translate('search.placeholder',locale)} autoComplete="off"/>
   <button aria-label={translate('nav.explore',locale)} type="submit"><ArrowRight size={21}/></button>
  </form>
  {value&&<div className="bq-home-search-results">
   {matches.length>0?matches.map(entry=><Link key={entry.id} href={entry.href} className="bq-home-suggestion"><Search size={16}/><span>{translate(entry.key as any,locale)}</span><ArrowRight size={16}/></Link>):<p className="bq-home-search-no-match"><T k="search.empty"/></p>}
   <div className="bq-home-suggestion-options">
    <Link href={'/'+byName('shops')}><Store size={17}/><T k="search.shopsByName"/><ArrowRight size={15}/></Link>
    <Link href={'/'+byName('restaurants')}><UtensilsCrossed size={17}/><T k="search.restaurantsByName"/><ArrowRight size={15}/></Link>
   </div>
  </div>}
 </div>;
}
