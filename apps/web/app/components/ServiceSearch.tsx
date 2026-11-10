'use client';
import { useState } from 'react';
import { T, useLanguage, translate } from './Language';
import Link from 'next/link';
import { Search, ArrowRight } from 'lucide-react';
const slugs=['taxi','food','shops','delivery','hotels','transport','medical','more'] as const;
export default function ServiceSearch(){
 const [query,setQuery]=useState('');
 const {locale}=useLanguage();
 const matches=slugs.filter(slug=>['uz','ru','en'].some(lang=>translate(('service.'+slug) as any,lang as 'uz'|'ru'|'en').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
 return <div className="search-wrap"><div className="search"><Search size={22}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label={translate('search.label',locale)} placeholder={translate('search.placeholder',locale)}/><Link aria-label={translate('nav.explore',locale)} href="#services"><ArrowRight size={20}/></Link></div>{query.trim()&&<div className="search-results">{matches.length?matches.map(slug=><Link key={slug} href={slug==='shops'?'/catalog?kind=store':slug==='food'?'/catalog?kind=restaurant':'/services/'+slug}><T k={('service.'+slug) as any}/><ArrowRight size={16}/></Link>):<span><T k="search.empty"/></span>}</div>}</div>;
}