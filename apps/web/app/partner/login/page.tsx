'use client';

import {useEffect,useRef,useState,type FormEvent,type KeyboardEvent as ReactKeyboardEvent,type PointerEvent as ReactPointerEvent} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {useLanguage} from '../../components/Language';
import './partner-one.css';

type Locale='uz'|'ru'|'en';
const copy={
 home:{uz:'Bosh sahifa',ru:'На главную',en:'Home'},
 access:{uz:'Hamkorlar uchun',ru:'Для партнёров',en:'For partners'},
 welcome:{uz:'Xush kelibsiz.',ru:'С возвращением.',en:'Welcome back.'},
 activate:{uz:'Hamkorlikni boshlang.',ru:'Начните работу.',en:'Get started.'},
 subtitle:{uz:'Kompaniyangizni bir joydan boshqaring.',ru:'Управляйте компанией из одного пространства.',en:'Manage your business in one place.'},
 activationSubtitle:{uz:'Administrator taklifini faollashtiring.',ru:'Активируйте приглашение администратора.',en:'Activate the invitation from your administrator.'},
 phone:{uz:'Telefon raqamingiz',ru:'Телефон владельца',en:'Owner phone number'},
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
 secure:{uz:'Faqat tasdiqlangan hamkorlar uchun himoyalangan kirish.',ru:'Защищённый доступ для подтверждённых партнёров.',en:'Private access for approved partners.'},
 show:{uz:'Ko‘rsatish',ru:'Показать',en:'Show'},
 hide:{uz:'Yashirish',ru:'Скрыть',en:'Hide'},
 invalid:{uz:'Telefon, parol yoki taklif kodini tekshiring.',ru:'Проверьте телефон, пароль или код приглашения.',en:'Check your phone, password or invitation code.'},
 blocked:{uz:'Urinishlar ko‘p. Keyinroq urinib ko‘ring.',ru:'Слишком много попыток. Повторите позже.',en:'Too many attempts. Try again later.'},
 unavailable:{uz:'Xizmat vaqtincha ishlamayapti.',ru:'Сервис временно недоступен.',en:'Service temporarily unavailable.'},
 } as const;

const stories=[
 {
  label:{uz:'BIZNESINGIZ UCHUN',ru:'ДЛЯ ВАШЕГО БИЗНЕСА',en:'BUILT FOR BUSINESS'},
  first:{uz:'Biznesingiz.',ru:'Ваш бизнес.',en:'Your business.'},
  second:{uz:'Sizning yo‘lingiz.',ru:'Ваш ритм.',en:'Your pace.'},
  description:{
   uz:'Kompaniyangiz, mahsulotlar va xizmatlar — hammasi bir joyda.',
   ru:'Компания, товары и услуги — всё в одном удобном пространстве.',
   en:'Your business, products and services in one considered workspace.'
  }
 },
 {
  label:{uz:'HAR BIR TAKLIF MUHIM',ru:'КАЖДОЕ ПРЕДЛОЖЕНИЕ ВАЖНО',en:'EVERY OFFER MATTERS'},
  first:{uz:'Oson qo‘shing.',ru:'Легко добавлять.',en:'Simple to add.'},
  second:{uz:'Erkin boshqaring.',ru:'Удобно управлять.',en:'Easy to manage.'},
  description:{
   uz:'Narxlarni yangilang, tavsif va suratlarni o‘zingiz boshqaring.',
   ru:'Обновляйте цены, описания и фотографии самостоятельно.',
   en:'Update pricing, descriptions and photos whenever you need.'
  }
 },
 {
  label:{uz:'ODDIY VA TUSHUNARLI',ru:'ПРОСТО И ПОНЯТНО',en:'CLEAR BY DESIGN'},
  first:{uz:'Bir qadam.',ru:'Один шаг.',en:'One step.'},
  second:{uz:'Yangi imkoniyat.',ru:'Новые возможности.',en:'New possibilities.'},
  description:{
   uz:'Taklif yuboring. Hududiy administrator tekshirgach, u mijozlarga ko‘rinadi.',
   ru:'Отправьте предложение: после проверки администратором его увидят клиенты.',
   en:'Submit an offer. It goes live after your regional administrator approves it.'
  }
 }
] as const;

function EditorialStory({locale}:{locale:Locale}){
 const [index,setIndex]=useState(0);
 const [paused,setPaused]=useState(false);
 const [reduced,setReduced]=useState(false);
 const [visible,setVisible]=useState(true);
 const startX=useRef<number|null>(null);
 const select=(next:number)=>setIndex((next+stories.length)%stories.length);

 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotion=()=>setReduced(media.matches);
  const onVisibility=()=>setVisible(!document.hidden);
  onMotion();onVisibility();
  media.addEventListener('change',onMotion);
  document.addEventListener('visibilitychange',onVisibility);
  return()=>{media.removeEventListener('change',onMotion);document.removeEventListener('visibilitychange',onVisibility)};
 },[]);
 useEffect(()=>{
  if(paused||reduced||!visible)return;
  const timeout=window.setTimeout(()=>setIndex(i=>(i+1)%stories.length),6500);
  return()=>window.clearTimeout(timeout);
 },[paused,reduced,visible,index]);

 const onPointerDown=(event:ReactPointerEvent<HTMLElement>)=>{
  if(event.pointerType==='touch'||event.pointerType==='pen'){
   startX.current=event.clientX;
   setPaused(true);
  }
 };
 const onPointerUp=(event:ReactPointerEvent<HTMLElement>)=>{
  if(startX.current!==null){
   const delta=event.clientX-startX.current;
   if(Math.abs(delta)>46)select(index+(delta<0?1:-1));
  }
  startX.current=null;setPaused(false);
 };
 const onKeyDown=(event:ReactKeyboardEvent<HTMLElement>)=>{
  if(event.target!==event.currentTarget)return;
  if(event.key==='ArrowRight'){event.preventDefault();select(index+1)}
  if(event.key==='ArrowLeft'){event.preventDefault();select(index-1)}
 };
 const story=stories[index];
 return <section className="bq-one-story" aria-label="BIR QADAM" role="region"
  aria-roledescription="carousel" tabIndex={0}
  onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}
  onFocusCapture={()=>setPaused(true)}
  onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false)}}
  onPointerDown={onPointerDown} onPointerUp={onPointerUp}
  onPointerCancel={()=>{startX.current=null;setPaused(false)}} onKeyDown={onKeyDown}>
  <div key={index} className="bq-one-slide" role="group" aria-roledescription="slide" aria-label={(index+1)+' / 3'}>
   <div className="bq-one-eyebrow"><span className="bq-one-dash"/>{story.label[locale]}</div>
   <h1 className="bq-one-title"><span>{story.first[locale]}</span><em>{story.second[locale]}</em></h1>
   <p className="bq-one-description">{story.description[locale]}</p>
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

 return <main className="bq-one">
  <div className="bq-one-container">
   <header className="bq-one-header">
    <Link className="bq-one-logo" href="/" aria-label="BIR QADAM">
     <Image src="/brand/bir-qadam-horizontal-inverse.svg" alt="bir qadam" width={184} height={32} priority unoptimized/>
    </Link>
    <Link className="bq-one-home" href="/">{t('home')}</Link>
   </header>
   <div className="bq-one-content">
    <EditorialStory locale={locale}/>
    <section className="bq-one-dock" aria-label={t('access')}>
     <div className="bq-one-dock-intro">
      <span className="bq-one-dock-overline">BIR QADAM / {t('access')}</span>
      <h2>{t(activation?'activate':'welcome')}</h2>
      <p>{t(activation?'activationSubtitle':'subtitle')}</p>
     </div>
     <div className="bq-one-dock-auth">
      <form className="bq-one-form" onSubmit={submit}>
       <div className="bq-one-field">
        <label htmlFor="bq-partner-phone">{t('phone')}</label>
        <input id="bq-partner-phone" type="tel" inputMode="tel" autoComplete="tel"
         pattern="[+]998[0-9]{9}" placeholder="+998901234567" minLength={13} maxLength={13}
         value={phone} onChange={e=>setPhone(e.target.value)} required/>
       </div>
       {activation&&<div className="bq-one-field bq-one-invite">
        <label htmlFor="bq-partner-invite">{t('invite')}</label>
        <input id="bq-partner-invite" type="text" autoComplete="off" autoCapitalize="none"
         spellCheck={false} pattern="[a-fA-F0-9]{48}" minLength={48} maxLength={48}
         value={code} onChange={e=>setCode(e.target.value)} required/>
       </div>}
       <div className="bq-one-field">
        <label htmlFor="bq-partner-password">{t(activation?'newPassword':'password')}</label>
        <div className="bq-one-password">
         <input id="bq-partner-password" type={passwordVisible?'text':'password'}
          autoComplete={activation?'new-password':'current-password'} minLength={activation?12:1}
          maxLength={256} value={password} onChange={e=>setPassword(e.target.value)} required/>
         <button type="button" onClick={()=>setPasswordVisible(v=>!v)}
          aria-label={t(passwordVisible?'hide':'show')}>{t(passwordVisible?'hide':'show')}</button>
        </div>
       </div>
       {error&&<p className="bq-one-error" role="alert">{t(error)}</p>}
       <button className="bq-one-submit" type="submit" disabled={busy}>
        {busy?t('pending'):t(activation?'activateButton':'signIn')}
        <span className="bq-one-submit-arrow" aria-hidden="true">↗</span>
       </button>
      </form>
      <div className="bq-one-after-form">
       <span>{t(activation?'already':'noPassword')}</span>
       <button type="button" onClick={()=>{setActivation(v=>!v);setError(null)}}>
        {t(activation?'signInLink':'activateLink')}
       </button>
      </div>
     </div>
    </section>
   </div>
   <footer className="bq-one-footer"><span>{t('secure')}</span><span>© BIR QADAM</span></footer>
  </div>
 </main>;
}
