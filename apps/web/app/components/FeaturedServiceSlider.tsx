'use client';

import {useCallback,useEffect,useRef,useState,type KeyboardEvent} from 'react';
import Link from 'next/link';
import {ArrowRight,ChevronLeft,ChevronRight,CarFront,Store,UtensilsCrossed,Grid3X3} from 'lucide-react';
import {useLanguage} from './Language';
import './featured-service-slider.css';

const copy={
 uz:{
  label:'BIR QADAM / XIZMATLAR',
  previous:'Oldingi slayd',next:'Keyingi slayd',
  position:'Slayd',open:'Batafsil',title:[
   'Shaharlararo yo‘l — bir qadamda',
   'Do‘konlar yaqinroq',
   'Mazali taomlar, qulay tanlov',
   'Kundalik xizmatlar bir joyda'
  ],desc:[
   'Yo‘nalishlarni ko‘ring va transport xizmatlarini toping.',
   'Mahalliy do‘konlar bilan bir platformada tanishing.',
   'Kafe va restoranlarni bir joydan izlang.',
   'Kerakli ustalar va xizmatlarga oson yo‘l toping.'
  ]
 },
 ru:{
  label:'BIR QADAM / СЕРВИСЫ',
  previous:'Предыдущий слайд',next:'Следующий слайд',
  position:'Слайд',open:'Подробнее',title:[
   'Междугородние поездки — ближе',
   'Магазины рядом',
   'Кафе и рестораны',
   'Услуги на каждый день'
  ],desc:[
   'Удобный поиск направлений и транспортных услуг.',
   'Находите местные магазины в одной платформе.',
   'Открывайте кафе и рестораны Узбекистана.',
   'Нужные специалисты и полезные сервисы рядом.'
  ]
 },
 en:{
  label:'BIR QADAM / SERVICES',
  previous:'Previous slide',next:'Next slide',
  position:'Slide',open:'Explore',title:[
   'Intercity travel, closer',
   'Shops nearby',
   'Cafés and restaurants',
   'Services for everyday life'
  ],desc:[
   'Explore routes and available transport services.',
   'Discover local shops on one platform.',
   'Find places to eat across Uzbekistan.',
   'Explore professionals and everyday services.'
  ]
 }
} as const;

const slides=[
 {id:'transport',href:'/services/transport?mode=intercity',Icon:CarFront},
 {id:'shops',href:'/shops',Icon:Store},
 {id:'restaurants',href:'/restaurants',Icon:UtensilsCrossed},
 {id:'services',href:'/#all-services',Icon:Grid3X3},
] as const;

export default function FeaturedServiceSlider(){
 const {locale}=useLanguage();
 const t=copy[locale];
 const viewport=useRef<HTMLDivElement>(null);
 const [active,setActive]=useState(0);
 const [paused,setPaused]=useState(false);
 const [reduced,setReduced]=useState(false);
 const [visible,setVisible]=useState(true);
 const [intersecting,setIntersecting]=useState(true);

 const show=useCallback((index:number)=>{
  const track=viewport.current;
  if(!track)return;
  const next=(index+slides.length)%slides.length;
  const slide=track.children.item(next) as HTMLElement|null;
  if(!slide)return;
  track.scrollTo({left:slide.offsetLeft-track.offsetLeft,behavior:reduced?'auto':'smooth'});
  setActive(next);
 },[reduced]);

 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const handleMotion=()=>setReduced(media.matches);
  const handleVisibility=()=>setVisible(!document.hidden);
  handleMotion();handleVisibility();
  media.addEventListener('change',handleMotion);
  document.addEventListener('visibilitychange',handleVisibility);
  return()=>{
   media.removeEventListener('change',handleMotion);
   document.removeEventListener('visibilitychange',handleVisibility);
  };
 },[]);

 useEffect(()=>{
  const target=viewport.current;
  if(!target||!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(([entry])=>setIntersecting(entry.isIntersecting),{threshold:.25});
  observer.observe(target);
  return()=>observer.disconnect();
 },[]);

 useEffect(()=>{
  if(paused||reduced||!visible||!intersecting)return;
  const timer=window.setTimeout(()=>show(active+1),6200);
  return()=>window.clearTimeout(timer);
 },[active,paused,reduced,visible,intersecting,show]);

 const handleScroll=()=>{
  const track=viewport.current;
  if(!track)return;
  const x=track.scrollLeft;
  let closest=0,delta=Infinity;
  Array.from(track.children).forEach((node,index)=>{
   const child=node as HTMLElement;
   const diff=Math.abs(child.offsetLeft-track.offsetLeft-x);
   if(diff<delta){delta=diff;closest=index;}
  });
  setActive(closest);
 };
 const handleKey=(event:KeyboardEvent<HTMLDivElement>)=>{
  if(event.target!==event.currentTarget)return;
  if(event.key==='ArrowRight'){event.preventDefault();show(active+1);}
  if(event.key==='ArrowLeft'){event.preventDefault();show(active-1);}
 };
 return <section className="bq-featured-carousel" aria-roledescription="carousel" aria-label="BIR QADAM">
  <div className="bq-featured-head">
   <span className="bq-featured-kicker"><span/>{t.label}</span>
   <div className="bq-featured-actions">
    <button type="button" aria-label={t.previous} onClick={()=>show(active-1)}><ChevronLeft size={17}/></button>
    <button type="button" aria-label={t.next} onClick={()=>show(active+1)}><ChevronRight size={17}/></button>
   </div>
  </div>
  <div className="bq-featured-track" ref={viewport} tabIndex={0}
   onKeyDown={handleKey} onScroll={handleScroll}
   onPointerEnter={()=>setPaused(true)} onPointerLeave={()=>setPaused(false)}
   onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)}
   onTouchStart={()=>setPaused(true)} onTouchEnd={()=>setPaused(false)}
   aria-label={t.label}>
   {slides.map(({id,href,Icon},index)=><article className={'bq-featured-slide bq-featured-slide-'+id}
      role="group" aria-roledescription="slide" aria-label={t.position+' '+(index+1)+' / '+slides.length} key={id}>
     <div className="bq-featured-copy">
      <span className="bq-featured-index">{String(index+1).padStart(2,'0')} / {String(slides.length).padStart(2,'0')}</span>
      <h2>{t.title[index]}</h2>
      <p>{t.desc[index]}</p>
      <Link href={href} className="bq-featured-link">{t.open}<ArrowRight size={16} aria-hidden="true"/></Link>
     </div>
     <div className="bq-featured-symbol" aria-hidden="true"><Icon size={52} strokeWidth={1.25}/></div>
    </article>)}
  </div>
  <div className="bq-featured-dots" role="group" aria-label={t.label}>
   {slides.map((slide,i)=><button key={slide.id} type="button"
     className={i===active?'is-active':''} aria-label={t.position+' '+(i+1)}
     aria-pressed={i===active} onClick={()=>show(i)}/>)}
  </div>
 </section>;
}
