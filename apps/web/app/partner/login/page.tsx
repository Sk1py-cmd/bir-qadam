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
  tag:{uz:'BIZNESINGIZ UCHUN',ru:'ДЛЯ ВАШЕГО БИЗНЕСА',en:'FOR YOUR BUSINESS'},
  heading:{uz:'Biznesingiz uchun yangi imkoniyatlar',ru:'Новые возможности для вашего бизнеса',en:'New opportunities for your business'},
  description:{uz:'Mahsulot va xizmatlaringizni kengroq auditoriyaga taniting.',ru:'Расскажите о своих товарах и услугах большему числу клиентов.',en:'Introduce your products and services to more customers.'},
  image:'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=1400&q=82',
  imagePos:'center 36%',
 },
 {
  tag:{uz:'RESTAURAN VA KAFELAR',ru:'РЕСТОРАНЫ И КАФЕ',en:'RESTAURANTS AND CAFÉS'},
  heading:{uz:'Mazali taomlaringizni taniting',ru:'Ваше меню. Ваши гости.',en:'Your menu. Your guests.'},
  description:{uz:'Taomlaringizni ko‘rsating va takliflarni boshqaring.',ru:'Показывайте блюда, фотографии и цены в одном месте.',en:'Show dishes, photos and prices in one place.'},
  image:'/figma/osh.png',
  imagePos:'center center',
 },
 {
  tag:{uz:'DO‘KONLAR VA SAVDO',ru:'МАГАЗИНЫ И ТОРГОВЛЯ',en:'SHOPS AND RETAIL'},
  heading:{uz:'Do‘koningizni ko‘proq odamlar topsin',ru:'Помогите покупателям найти ваш магазин',en:'Help customers find your shop'},
  description:{uz:'Mahsulotlaringiz, narxlar va rasmlarni qulay boshqaring.',ru:'Размещайте товары, фотографии и актуальные цены.',en:'Share your products, photos and current prices.'},
  image:'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=82',
  imagePos:'center center',
 },
 {
  tag:{uz:'SHAHAR VA SAYOHAT',ru:'ГОРОД И ПУТЕШЕСТВИЯ',en:'CITIES AND TRAVEL'},
  heading:{uz:'Shahringiz bilan birga o‘sing',ru:'Откройте свой город для гостей',en:'Share your city with the world'},
  description:{uz:'Mehmonlarga kerakli mahalliy xizmatlarni topishga yordam bering.',ru:'Помогайте путешественникам открывать местные сервисы.',en:'Help visitors discover local services.'},
  image:'https://images.unsplash.com/photo-1569660824598-a3cd888b9bbe?auto=format&fit=crop&w=1400&q=82',
  imagePos:'center center',
 },
 {
  tag:{uz:'TAKSI VA TRANSPORT',ru:'ТАКСИ И ТРАНСПОРТ',en:'TAXI AND TRANSPORT'},
  heading:{uz:'Yo‘lovchilar sizni osonroq topsin',ru:'Будьте ближе к пассажирам',en:'Be easier for passengers to find'},
  description:{uz:'Shahar va yo‘l xizmatlarini bir platformada ko‘rsating.',ru:'Расскажите о поездках и транспортных услугах.',en:'Show your city and transport services in one place.'},
  image:'/figma/car.png',
  imagePos:'center center',
 },
 {
  tag:{uz:'GO‘ZALLIK VA PARVARISH',ru:'КРАСОТА И УХОД',en:'BEAUTY AND WELLNESS'},
  heading:{uz:'Xizmatlaringizni chiroyli taqdim eting',ru:'Покажите мастерство в деталях',en:'Let your work speak for itself'},
  description:{uz:'Salon, sartarosh va ustalar uchun qulay sahifalar.',ru:'Удобная витрина для салонов, барберов и мастеров.',en:'A clear showcase for salons, barbers and specialists.'},
  image:'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1400&q=82',
  imagePos:'center center',
 },
 {
  tag:{uz:'USTALAR VA TA’MIRLASH',ru:'МАСТЕРА И РЕМОНТ',en:'HOME SERVICES'},
  heading:{uz:'Ishingizni yangi mijozlarga ko‘rsating',ru:'Клиентам проще найти хорошего мастера',en:'Make your skills easy to discover'},
  description:{uz:'Ta’mirlash, elektr va uy xizmatlarini taqdim eting.',ru:'Размещайте услуги ремонта и помощи по дому.',en:'Present repair and home maintenance services.'},
  image:'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=82',
  imagePos:'center center',
 },
 {
  tag:{uz:'HAMKORLAR UCHUN',ru:'ДЛЯ ПАРТНЁРОВ',en:'FOR PARTNERS'},
  heading:{uz:'Bir kabinet — ko‘plab imkoniyatlar',ru:'Один кабинет — больше возможностей',en:'One workspace, more opportunities'},
  description:{uz:'Takliflarni yangilang, suratlar qo‘shing va tekshiruv holatini kuzating.',ru:'Обновляйте предложения, добавляйте фото и следите за проверкой.',en:'Manage offers, add photos and follow approval status.'},
  image:'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1400&q=82',
  imagePos:'center center',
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
