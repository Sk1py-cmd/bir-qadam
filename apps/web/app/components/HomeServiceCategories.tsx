'use client';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import {BusFront,CarFront,ChevronDown,Grid3X3,HeartPulse,Hotel,Megaphone,Scissors,Settings2,ShoppingBag,Truck,UtensilsCrossed,Wrench,Pill,Sparkles,UsersRound} from 'lucide-react';
import {T} from './Language';
import './home-more-services.css';

// One catalog: the home screen contains the everyday shortcuts and the less
// common categories expand in-place, rather than opening a duplicate /services page.
const shortcuts=[
 {href:'/services/transport',label:'service.taxi',Icon:CarFront},
 {href:'/restaurants',label:'catalog.restaurantsItem',Icon:UtensilsCrossed},
 {href:'/shops',label:'service.shops',Icon:ShoppingBag},
 {href:'/services/delivery',label:'service.delivery',Icon:Truck},
 {href:'/services/barbers',label:'figma.barberShort',Icon:Scissors},
 {href:'/services/clinics',label:'service.medical',Icon:HeartPulse},
 {href:'/services/builders',label:'figma.master',Icon:Wrench},
 {href:'/services/classifieds',label:'service.classifieds',Icon:Megaphone},
 {href:'/services/hotels',label:'service.hotels',Icon:Hotel},
 {href:'/services/auto-services',label:'service.auto-services',Icon:Settings2},
 {href:'/services/transport?mode=intercity',label:'service.transport',Icon:BusFront}
] as const;

const extras=[
 {href:'/services/beauty-salons',label:'service.beauty-salons',Icon:Sparkles},
 {href:'/services/dentistry',label:'service.dentistry',Icon:HeartPulse},
 {href:'/services/pharmacies',label:'service.pharmacies',Icon:Pill},
 {href:'/services/daily-workers',label:'service.daily-workers',Icon:UsersRound}
] as const;

export default function HomeServiceCategories(){
 const [expanded,setExpanded]=useState(false);
 useEffect(()=>{
  const syncHash=()=>{if(window.location.hash==='#all-services')setExpanded(true)};
  syncHash();
  window.addEventListener('hashchange',syncHash);
  return()=>window.removeEventListener('hashchange',syncHash);
 },[]);
 useEffect(()=>{
  if(expanded&&window.location.hash==='#all-services'){
   window.requestAnimationFrame(()=>document.getElementById('services')?.scrollIntoView({block:'start'}));
  }
 },[expanded]);
 const toggleExpanded=()=>{
  if(expanded&&window.location.hash==='#all-services'){
   // Clear a selected Services tab on collapse. Otherwise a second click on
   // that same hash would not fire hashchange and could not reopen the section.
   window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search);
   window.dispatchEvent(new Event('hashchange'));
  }
  setExpanded(previous=>!previous);
 };
 return <section className="bq-figma-services bq-home-services-first" id="services" aria-labelledby="figma-services-title">
  <div className="bq-home-services-heading">
   <h2 id="figma-services-title"><T k="figma.services"/></h2>
   <button className="bq-home-services-all bq-home-expand-all" type="button"
    onClick={toggleExpanded} aria-expanded={expanded} aria-controls="all-services">
    <T k="services.all"/><ChevronDown size={16} aria-hidden="true" className={expanded?'is-open':''}/>
   </button>
  </div>
  <div className="bq-figma-category-grid">
   {shortcuts.map(({href,label,Icon})=><Link href={href} key={href} className="bq-figma-category">
    <Icon size={24} strokeWidth={1.8}/><span><T k={label}/></span>
   </Link>)}
   <button type="button" className="bq-figma-category bq-home-more-trigger"
    aria-controls="all-services" aria-expanded={expanded}
    onClick={toggleExpanded}>
    <Grid3X3 size={24} strokeWidth={1.8}/>
    <span><T k="service.more"/></span>
   </button>
  </div>
  <div id="all-services" className="bq-home-more-region" hidden={!expanded}>
   <div className="bq-home-more-heading"><T k="service.more"/></div>
   <div className="bq-figma-category-grid bq-home-extra-grid">
    {extras.map(({href,label,Icon})=><Link href={href} className="bq-figma-category" key={href}>
     <Icon size={24} strokeWidth={1.8}/><span><T k={label}/></span>
    </Link>)}
   </div>
  </div>
 </section>;
}
