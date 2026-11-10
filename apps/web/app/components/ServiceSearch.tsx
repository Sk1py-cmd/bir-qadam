'use client';
import { useState } from 'react';
import { T } from './Language';
import Link from 'next/link';
import { Search, ArrowRight } from 'lucide-react';
const services=[{label:'Taksi',slug:'taxi'},{label:'Ovqat',slug:'food'},{label:'Do‘konlar',slug:'shops'},{label:'Yetkazish',slug:'delivery'},{label:'Mehmonxona',slug:'hotels'},{label:'Transport',slug:'transport'},{label:'Tibbiyot',slug:'medical'}];
export default function ServiceSearch(){const [query,setQuery]=useState('');const matches=services.filter(s=>s.label.toLocaleLowerCase('uz').includes(query.trim().toLocaleLowerCase('uz')));return <div className="search-wrap"><div className="search"><Search size={22}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Xizmat qidirish" placeholder="Xizmat qidiring: taksi, ovqat..."/><Link aria-label="Xizmatlarni ko‘rish" href="#services"><ArrowRight size={20}/></Link></div>{query.trim()&&<div className="search-results">{matches.length?matches.map(s=><Link key={s.slug} href={'/services/'+s.slug}><T k={('service.'+s.slug) as any}/><ArrowRight size={16}/></Link>):<span>Hech narsa topilmadi</span>}</div>}</div>}