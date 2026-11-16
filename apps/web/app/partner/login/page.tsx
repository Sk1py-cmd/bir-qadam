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
  tag:{uz:"ISH VA ODAMLAR",ru:"ЛЮДИ И ДЕЛО",en:"PEOPLE & WORK"},
  heading:{uz:"O‘z ishingiz. O‘z mijozlaringiz.",ru:"Ваше дело. Ваши клиенты.",en:"Your business. Your customers."},
  description:{uz:"Mahalliy biznes uchun sodda kabinet.",ru:"Один удобный кабинет для вашего бизнеса.",en:"A simple workspace for local businesses."},
  image:'https://images.pexels.com/photos/36771059/pexels-photo-36771059.jpeg?auto=compress&cs=tinysrgb&w=1400',
  imagePos:"center center",
  credit:"Talha Kılıç",
  source:"https://www.pexels.com/photo/street-scene-in-uzbekistan-with-local-vendor-36771059/",
 },
 {
  tag:{uz:"SHAHAR",ru:"ГОРОД",en:"THE CITY"},
  heading:{uz:"Shahar o‘zgaradi. Ish davom etadi.",ru:"Город меняется. Дело растёт.",en:"The city moves. Business grows."},
  description:{uz:"Yaqinroq bo‘lishning yana bir yo‘li.",ru:"Ещё один способ быть ближе.",en:"A better way to be found nearby."},
  image:'https://images.pexels.com/photos/38891841/pexels-photo-38891841.jpeg?auto=compress&cs=tinysrgb&w=1400',
  imagePos:"center 45%",
  credit:"Zokir",
  source:"https://www.pexels.com/photo/tashkent-city-skyline-at-sunset-38891841/",
 },
 {
  tag:{uz:"BIZNES",ru:"БИЗНЕС",en:"BUSINESS"},
  heading:{uz:"Kichik ish — katta e’tibor.",ru:"Маленькое дело. Большое внимание.",en:"Small business. Real visibility."},
  description:{uz:"Do‘kon, kafe yoki xizmat — barchasiga joy bor.",ru:"Магазин, кафе или услуга — всё на одной платформе.",en:"A place for shops, cafés and services."},
  image:'https://images.pexels.com/photos/34725478/pexels-photo-34725478.jpeg?auto=compress&cs=tinysrgb&w=1400',
  imagePos:"center center",
  credit:"Toooza Tv",
  source:"https://www.pexels.com/photo/modern-business-building-entrance-in-tashkent-34725478/",
 },
 {
  tag:{uz:"SAVDO",ru:"ТОРГОВЛЯ",en:"RETAIL"},
  heading:{uz:"Tovarlaringizni ko‘rsating.",ru:"Показывайте товары.",en:"Show what you sell."},
  description:{uz:"Rasmlar, tavsiflar va narxlar bitta joyda.",ru:"Фотографии, описания и цены в одном месте.",en:"Photos, descriptions and prices in one place."},
  image:'https://images.pexels.com/photos/39733148/pexels-photo-39733148.jpeg?auto=compress&cs=tinysrgb&w=1400',
  imagePos:"center center",
  credit:"Anton Lukin",
  source:"https://www.pexels.com/photo/vibrant-chorsu-bazaar-interior-in-tashkent-uzbekistan-39733148/",
 },
 {
  tag:{uz:"IMKONIYAT",ru:"ВОЗМОЖНОСТИ",en:"OPPORTUNITY"},
  heading:{uz:"Har bir ishning o‘z qadri bor.",ru:"Каждое дело важно.",en:"Every business matters."},
  description:{uz:"Mahalliy xizmatlarni topish osonroq.",ru:"Местные услуги проще найти.",en:"Make local services easier to discover."},
  image:'https://images.pexels.com/photos/39576783/pexels-photo-39576783.jpeg?auto=compress&cs=tinysrgb&w=1400',
  imagePos:"center center",
  credit:"Igor Kipelkin",
  source:"https://www.pexels.com/photo/39576783/",
 },
 {
  tag:{uz:"KUNLIK HAYOT",ru:"ПОВСЕДНЕВНОСТЬ",en:"EVERYDAY LIFE"},
  heading:{uz:"Oddiy kun. Yangi tanishuv.",ru:"Обычный день. Новые знакомства.",en:"A new connection every day."},
  description:{uz:"Mahalliy mijozlarga yaqin bo‘ling.",ru:"Будьте ближе к местным клиентам.",en:"Stay closer to local customers."},
  image:'https://images.pexels.com/photos/40495447/pexels-photo-40495447.jpeg?auto=compress&cs=tinysrgb&w=1400',
  imagePos:"center center",
  credit:"Mirjalol Suvonov",
  source:"https://www.pexels.com/photo/modern-architectural-entrance-at-night-in-tashkent-40495447/",
 },
 {
  tag:{uz:"AN’ANA VA BUGUN",ru:"ТРАДИЦИИ И СЕГОДНЯ",en:"ROOTS & TODAY"},
  heading:{uz:"O‘zligimiz bilan oldinga.",ru:"Развиваемся, сохраняя своё.",en:"Moving forward, staying ourselves."},
  description:{uz:"Bugungi O‘zbekiston biznesi uchun.",ru:"Для бизнеса современного Узбекистана.",en:"For businesses in Uzbekistan today."},
  image:'https://images.pexels.com/photos/39579281/pexels-photo-39579281.jpeg?auto=compress&cs=tinysrgb&w=1400',
  imagePos:"center center",
  credit:"Adit Syahfiar",
  source:"https://www.pexels.com/photo/39579281/",
 },
 {
  tag:{uz:"HAMKOR KABINETI",ru:"КАБИНЕТ ПАРТНЁРА",en:"PARTNER WORKSPACE"},
  heading:{uz:"Biznesingiz bir joyda.",ru:"Ваш бизнес в одном кабинете.",en:"Your business, one workspace."},
  description:{uz:"Takliflarni qo‘shing, yangilang, boshqaring.",ru:"Добавляйте и обновляйте свои предложения.",en:"Add, update and manage your offers."},
  image:'https://images.pexels.com/photos/39785386/pexels-photo-39785386.jpeg?auto=compress&cs=tinysrgb&w=1400',
  imagePos:"center center",
  credit:"Mustafa El-Taie",
  source:"https://www.pexels.com/photo/39785386/",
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
   <a className="bq-photo-credit" href={slide.source} target="_blank" rel="noopener noreferrer" onPointerDown={e=>e.stopPropagation()}>{slide.credit} · Pexels</a>
   <div className="bq-photo-content">
    <span className="bq-photo-kicker"><i aria-hidden="true"/>{slide.tag[locale]}</span>
    <h2>{slide.heading[locale]}</h2>
    <p>{slide.description[locale]}</p>
   </div>
  </div>
  <div className="bq-photo-index" aria-hidden="true"><span>{String(index+1).padStart(2,'0')}</span><i/><span>{String(stories.length).padStart(2,'0')}</span></div>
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
