'use client';

import {useEffect,useRef,useState,type FormEvent,type KeyboardEvent as ReactKeyboardEvent,type PointerEvent as ReactPointerEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {useLanguage} from '../../components/Language';
import './partner-photo.css';
import PartnerPreferences from '../../components/PartnerPreferences';

type Locale='uz'|'ru'|'en';

const copy={
 access:{uz:'Hamkor kabineti',ru:'Кабинет партнёра',en:'Partner workspace'},
 welcome:{uz:'Xush kelibsiz',ru:'С возвращением',en:'Welcome back'},
 activate:{uz:'Kabinetni faollashtiring',ru:'Первый вход',en:'Set up your account'},
 subtitle:{uz:'Mahsulot va xizmatlaringizni bir joydan boshqaring.',ru:'Управляйте товарами и услугами в одном кабинете.',en:'Manage your business products and services in one place.'},
 activationSubtitle:{uz:'Administratordan kelgan taklifni faollashtiring.',ru:'Активируйте приглашение от администратора.',en:'Activate the invitation from your administrator.'},
 phone:{uz:'Egasi telefoni',ru:'Телефон владельца',en:'Owner phone'},
 password:{uz:'Parol',ru:'Пароль',en:'Password'},
 newPassword:{uz:'Yangi parol (kamida 12 belgi)',ru:'Новый пароль (от 12 символов)',en:'New password (12+ characters)'},
 invite:{uz:'Bir martalik taklif kodi',ru:'Одноразовый код приглашения',en:'One-time invitation code'},
 signIn:{uz:'Kabinetga kirish',ru:'Войти в кабинет',en:'Sign in'},
 activateButton:{uz:'Kabinetni faollashtirish',ru:'Активировать кабинет',en:'Activate workspace'},
 pending:{uz:'Tekshirilmoqda…',ru:'Проверяем…',en:'Checking…'},
 noPassword:{uz:'Birinchi marta kelyapsizmi?',ru:'Первый вход?',en:'First time here?'},
 already:{uz:'Parolingiz bormi?',ru:'Уже есть пароль?',en:'Already have a password?'},
 activateLink:{uz:'Taklifni faollashtirish',ru:'Активировать приглашение',en:'Activate invitation'},
 signInLink:{uz:'Kirish',ru:'Войти',en:'Sign in'},
 secure:{uz:'Tasdiqlangan hamkorlar uchun himoyalangan kirish',ru:'Защищённый вход для подтверждённых партнёров',en:'Secure access for approved partners'},
 show:{uz:'Ko‘rsatish',ru:'Показать',en:'Show'},
 hide:{uz:'Yashirish',ru:'Скрыть',en:'Hide'},
 invalid:{uz:'Telefon, parol yoki taklif kodini tekshiring.',ru:'Проверьте телефон, пароль или код приглашения.',en:'Check your phone, password or invitation code.'},
 blocked:{uz:'Urinishlar ko‘p. Keyinroq urinib ko‘ring.',ru:'Слишком много попыток. Повторите позже.',en:'Too many attempts. Try again later.'},
 unavailable:{uz:'Xizmat vaqtincha ishlamayapti.',ru:'Сервис временно недоступен.',en:'Service temporarily unavailable.'},
 slide:{uz:'Slayd',ru:'Слайд',en:'Slide'},
} as const;

const stories=[
 {
  tag:{uz:"BOZOR HAYOTI",ru:"ЖИЗНЬ ГОРОДА",en:"EVERYDAY LIFE"},
  heading:{uz:"Haqiqiy odamlar. Haqiqiy imkoniyatlar.",ru:"Настоящие люди. Настоящее дело.",en:"Real people. Real opportunities."},
  description:{uz:"Mahalliy biznes va kundalik xizmatlar bir joyda.",ru:"Местный бизнес и повседневные услуги рядом.",en:"Local businesses and everyday services, closer."},
  image:'https://images.unsplash.com/photo-1743416981942-7c44376179ee?auto=format&fit=crop&w=1300&q=80',
  imagePos:"center center",
  credit:"Dasha Novikova",
  source:"https://unsplash.com/photos/a-woman-stands-at-a-fruit-stand-Qh7F4OcTylc",
 },
 {
  tag:{uz:"O‘ZBEK TAOMLARI",ru:"УЗБЕКСКАЯ КУХНЯ",en:"UZBEK CUISINE"},
  heading:{uz:"Ta’m — o‘zimizniki.",ru:"Вкус, который узнают.",en:"A taste of Uzbekistan."},
  description:{uz:"Kafe va restoranlar o‘z takliflarini namoyish etadi.",ru:"Меню и предложения местных заведений.",en:"Explore menus and offerings from local places."},
  image:'https://images.unsplash.com/photo-1671048116663-eda1518a169b?auto=format&fit=crop&w=1300&q=80',
  imagePos:"center center",
  credit:"otabek xatipov",
  source:"https://unsplash.com/photos/a-plate-of-food-with-meat-and-rice-on-a-table-IuQl4SNJO3Q",
 },
 {
  tag:{uz:"DO‘KONLAR",ru:"МАГАЗИНЫ",en:"LOCAL SHOPS"},
  heading:{uz:"Har xarid ortida bir hikoya.",ru:"У каждого магазина своя история.",en:"Every shop has a story."},
  description:{uz:"Mahalliy savdogarlar va o‘ziga xos mahsulotlar.",ru:"Местные продавцы и товары с характером.",en:"Independent sellers and distinctive products."},
  image:'https://images.unsplash.com/photo-1743416981320-5b48fd647f3b?auto=format&fit=crop&w=1300&q=80',
  imagePos:"center center",
  credit:"Dasha Novikova",
  source:"https://unsplash.com/photos/a-vendor-sorts-fruits-and-vegetables-at-a-market-ZEIj6XWoLDg",
 },
 {
  tag:{uz:"SAMARQAND",ru:"САМАРКАНД",en:"SAMARKAND"},
  heading:{uz:"Yaqinroq tanishing.",ru:"Открывайте знакомое заново.",en:"Rediscover what is near."},
  description:{uz:"Shaharlar, odamlar va mahalliy xizmatlar.",ru:"Города, люди и местные сервисы.",en:"Cities, people and useful local services."},
  image:'https://images.unsplash.com/photo-1763144967763-2a8a98cb8431?auto=format&fit=crop&w=1300&q=80',
  imagePos:"center center",
  credit:"LKHTK",
  source:"https://unsplash.com/photos/people-walk-around-registan-square-in-samarkand-uzbekistan-pQMkpG36644",
 },
 {
  tag:{uz:"BUXORO",ru:"БУХАРА",en:"BUKHARA"},
  heading:{uz:"Shahar o‘z yo‘li bilan yashaydi.",ru:"У каждого города свой ритм.",en:"Every city has its own rhythm."},
  description:{uz:"Sayohat va mahalliy hayotni birga kashf eting.",ru:"Открывайте места и повседневную жизнь.",en:"Discover places and the rhythm of everyday life."},
  image:'https://images.unsplash.com/photo-1774810306527-bd6e74d36e34?auto=format&fit=crop&w=1300&q=80',
  imagePos:"center center",
  credit:"Mehmet Can Özgümüş",
  source:"https://unsplash.com/photos/people-walking-past-ancient-domed-buildings-under-a-clear-sky-Yqs6lwXrQfI",
 },
 {
  tag:{uz:"HUNARMANDLAR",ru:"МАСТЕРСКИЕ",en:"LOCAL CRAFT"},
  heading:{uz:"Mahorat mayda detallarda.",ru:"Мастерство в деталях.",en:"Crafted with care."},
  description:{uz:"Hunarmandlar mehnati va noyob ishlar.",ru:"Ремесленники и их настоящая работа.",en:"Meet the people behind local craftsmanship."},
  image:'https://images.unsplash.com/photo-1638310533874-6c124c012e1d?auto=format&fit=crop&w=1300&q=80',
  imagePos:"center center",
  credit:"Joel Heard",
  source:"https://unsplash.com/photos/a-woman-is-working-on-a-weaving-machine-XSs7xXS71pM",
 },
 {
  tag:{uz:"KUNDALIK HAYOT",ru:"ПОВСЕДНЕВНАЯ ЖИЗНЬ",en:"EVERYDAY MOMENTS"},
  heading:{uz:"Oddiy kunlarda ham qiziq voqealar bor.",ru:"Интересное — в обычных днях.",en:"The beauty of ordinary days."},
  description:{uz:"O‘zbekiston ko‘chalari va insonlari.",ru:"Улицы и люди настоящего Узбекистана.",en:"Streets and people from across Uzbekistan."},
  image:'https://images.unsplash.com/photo-1672145164869-cc326d279496?auto=format&fit=crop&w=1300&q=80',
  imagePos:"center center",
  credit:"Unsplash photographer",
  source:"https://unsplash.com/photos/a-woman-sweeping-the-street-with-a-broom-c-CrPhEbxIM",
 },
 {
  tag:{uz:"HAMKORLIK",ru:"ПАРТНЁРСТВО",en:"PARTNERSHIP"},
  heading:{uz:"Birga o‘sish uchun.",ru:"Чтобы расти вместе.",en:"Made to grow together."},
  description:{uz:"O‘z ishingizni bir kabinetdan boshqaring.",ru:"Управляйте предложениями в одном кабинете.",en:"Manage your offers in one workspace."},
  image:'https://images.unsplash.com/photo-1699438998191-6d164a8716c3?auto=format&fit=crop&w=1300&q=80',
  imagePos:"center center",
  credit:"Joel Heard",
  source:"https://unsplash.com/photos/a-person-holding-a-piece-of-bread-on-top-of-a-table-iJmoo8Hct0U",
 }
] as const;

function PartnerPhotoShowcase({locale}:{locale:Locale}){
 const [index,setIndex]=useState(0);
 const [paused,setPaused]=useState(false);
 const [reduceMotion,setReduceMotion]=useState(false);
 const [visible,setVisible]=useState(true);
 const startX=useRef<number|null>(null);
 const select=(next:number)=>setIndex((next+stories.length)%stories.length);

 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>setReduceMotion(media.matches);
  const visibility=()=>setVisible(!document.hidden);
  sync();visibility();
  media.addEventListener('change',sync);
  document.addEventListener('visibilitychange',visibility);
  return()=>{media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',visibility)};
 },[]);
 useEffect(()=>{
  if(paused||reduceMotion||!visible)return;
  const timeout=window.setTimeout(()=>setIndex(i=>(i+1)%stories.length),6200);
  return()=>window.clearTimeout(timeout);
 },[index,paused,reduceMotion,visible]);
 const onPointerDown=(event:ReactPointerEvent<HTMLElement>)=>{
  if(event.pointerType==='touch'||event.pointerType==='pen'){startX.current=event.clientX;setPaused(true)}
 };
 const onPointerUp=(event:ReactPointerEvent<HTMLElement>)=>{
  if(startX.current!==null){
   const distance=event.clientX-startX.current;
   if(Math.abs(distance)>45)select(index+(distance<0?1:-1));
  }
  startX.current=null;setPaused(false);
 };
 const onKeyDown=(event:ReactKeyboardEvent<HTMLElement>)=>{
  if(event.target!==event.currentTarget)return;
  if(event.key==='ArrowRight'){event.preventDefault();select(index+1)}
  if(event.key==='ArrowLeft'){event.preventDefault();select(index-1)}
 };
 const slide=stories[index];
 return <section className="bq-photo-story" role="region" aria-label="BIR QADAM" aria-roledescription="carousel"
  tabIndex={0} onPointerDown={onPointerDown} onPointerUp={onPointerUp}
  onPointerCancel={()=>{startX.current=null;setPaused(false)}}
  onKeyDown={onKeyDown}
  onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}
  onFocusCapture={()=>setPaused(true)}
  onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false)}}>
  <div key={index} className="bq-photo-slide" role="group" aria-roledescription="slide" aria-label={(index+1)+' / '+stories.length}>
   <div className="bq-photo-visual" style={{backgroundImage:'url("'+slide.image+'")',backgroundPosition:slide.imagePos}} aria-hidden="true"/>
   <div className="bq-photo-fade" aria-hidden="true"/>
   <a className="bq-photo-credit" href={slide.source} target="_blank" rel="noopener noreferrer" onPointerDown={e=>e.stopPropagation()}>{slide.credit} · Unsplash</a>
   <div className="bq-photo-content">
    <span className="bq-photo-kicker"><i aria-hidden="true"/>{slide.tag[locale]}</span>
    <h2>{slide.heading[locale]}</h2>
    <p>{slide.description[locale]}</p>
   </div>
  </div>
  <div className="bq-photo-dots" role="group" aria-label="BIR QADAM slides">
   {stories.map((story,i)=><button key={i} type="button" aria-label={copy.slide[locale]+' '+(i+1)+': '+story.tag[locale]}
    aria-current={index===i?'step':undefined} onClick={()=>select(i)}><span/></button>)}
  </div>
 </section>;
}

export default function PartnerLogin(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof copy)=>copy[key][locale];
 const [activation,setActivation]=useState(false);
 const [phone,setPhone]=useState('');
 const [code,setCode]=useState('');
 const [password,setPassword]=useState('');
 const [passwordVisible,setPasswordVisible]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<'invalid'|'blocked'|'unavailable'|null>(null);

 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(busy)return;
  setBusy(true);setError(null);
  try{
   const response=await fetch('/api/partner/'+(activation?'activate':'session'),{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Partner':'1'},
    body:JSON.stringify(activation?
     {phone:phone.trim(),code:code.trim().toLowerCase(),password}:
     {phone:phone.trim(),password})
   });
   if(!response.ok){setError(response.status===429?'blocked':response.status>=500?'unavailable':'invalid');return}
   window.location.assign('/partner');
  }catch{setError('unavailable')}
  finally{setBusy(false)}
 };

 return <main className="bq-visual bq-partner-photo">
  <div className="bq-photo-shell">
   <section className="bq-photo-auth" aria-label={t('access')}>
    <header className="bq-photo-header">
     <Link href="/" aria-label="BIR QADAM" className="bq-photo-brand">
      <Image src="/brand/bir-qadam-horizontal.svg" alt="bir qadam" width={184} height={32} priority unoptimized/>
     </Link>
     <PartnerPreferences/>
    </header>
    <div className="bq-photo-auth-inner">
     <span className="bq-photo-eyebrow">{t('access')}</span>
     <h1>{t(activation?'activate':'welcome')}</h1>
     <p className="bq-photo-auth-desc">{t(activation?'activationSubtitle':'subtitle')}</p>
     <form onSubmit={submit} className="bq-photo-form">
      <label htmlFor="bq-partner-phone">{t('phone')}</label>
      <input className="bq-field" id="bq-partner-phone" type="tel" inputMode="tel" autoComplete="tel"
       pattern="[+]998[0-9]{9}" placeholder="+998901234567" minLength={13} maxLength={13}
       value={phone} onChange={e=>setPhone(e.target.value)} required/>
      {activation&&<>
       <label htmlFor="bq-partner-invite">{t('invite')}</label>
       <input className="bq-field" id="bq-partner-invite" type="text" autoComplete="off" autoCapitalize="none"
        spellCheck={false} pattern="[a-fA-F0-9]{48}" minLength={48} maxLength={48}
        value={code} onChange={e=>setCode(e.target.value)} required/>
      </>}
      <label htmlFor="bq-partner-password">{t(activation?'newPassword':'password')}</label>
      <div className="bq-photo-password">
       <input className="bq-field" id="bq-partner-password" type={passwordVisible?'text':'password'}
        autoComplete={activation?'new-password':'current-password'}
        minLength={activation?12:1} maxLength={256}
        value={password} onChange={e=>setPassword(e.target.value)} required/>
       <button type="button" onClick={()=>setPasswordVisible(v=>!v)}
        aria-label={t(passwordVisible?'hide':'show')}>{t(passwordVisible?'hide':'show')}</button>
      </div>
      {error&&<p className="bq-photo-error" role="alert">{t(error)}</p>}
      <button className="bq-primary bq-photo-submit" type="submit" disabled={busy}>
       {busy?t('pending'):t(activation?'activateButton':'signIn')}
       <span aria-hidden="true">↗</span>
      </button>
     </form>
     <p className="bq-photo-switch">
      <span>{t(activation?'already':'noPassword')}</span>
      <button type="button" onClick={()=>{setActivation(v=>!v);setError(null)}}>{t(activation?'signInLink':'activateLink')}</button>
     </p>
    </div>
    <footer className="bq-photo-safe">{t('secure')}</footer>
   </section>
   <PartnerPhotoShowcase locale={locale}/>
  </div>
 </main>;
}
