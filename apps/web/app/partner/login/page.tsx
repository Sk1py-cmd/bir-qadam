'use client';
import {useEffect,useRef,useState,type FormEvent,type PointerEvent as ReactPointerEvent,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,ArrowUpRight,Eye,EyeOff,KeyRound,ShieldCheck,UserRound} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../../components/admin-login.css';
import './partner-classic.css';

type Locale='uz'|'ru'|'en';
const copy={
 workspace:{ru:'Кабинет партнёра',uz:'Hamkor kabineti',en:'Partner workspace'},
 login:{ru:'Войти',uz:'Kirish',en:'Sign in'},
 activation:{ru:'Первый вход',uz:'Birinchi kirish',en:'First-time setup'},
 code:{ru:'Одноразовый код от администратора',uz:'Administratordan bir martalik kod',en:'One-time code from admin'},
 phone:{ru:'Телефон владельца',uz:'Egasi telefoni',en:'Owner phone'},
 password:{ru:'Пароль',uz:'Parol',en:'Password'},
 newPassword:{ru:'Придумайте пароль (не менее 12 символов)',uz:'Parol yarating (kamida 12 belgi)',en:'Create a password (at least 12 characters)'},
 submitLogin:{ru:'Продолжить',uz:'Davom etish',en:'Continue'},
 submitActivate:{ru:'Активировать кабинет',uz:'Kabinetni faollashtirish',en:'Activate account'},
 error:{ru:'Проверьте телефон, пароль или код приглашения.',uz:'Telefon, parol yoki taklif kodini tekshiring.',en:'Check your phone, password or invitation code.'},
 blocked:{ru:'Слишком много попыток. Повторите позже.',uz:'Urinishlar soni ko‘p. Keyinroq urinib ko‘ring.',en:'Too many attempts. Try again later.'},
 unavailable:{ru:'Сервис временно недоступен.',uz:'Xizmat vaqtincha mavjud emas.',en:'Service temporarily unavailable.'},
 safety:{ru:'Защищённый вход',uz:'Himoyalangan kirish',en:'Secure sign-in'},
 home:{ru:'На главную',uz:'Bosh sahifa',en:'Home'},
 show:{ru:'Показать пароль',uz:'Parolni ko‘rsatish',en:'Show password'},
 hide:{ru:'Скрыть пароль',uz:'Parolni yashirish',en:'Hide password'},
 processing:{ru:'Проверяем…',uz:'Tekshirilmoqda…',en:'Checking…'},
 role:{ru:'Партнёр BIR QADAM',uz:'BIR QADAM hamkori',en:'BIR QADAM partner'},
 welcome:{ru:'С возвращением',uz:'Xush kelibsiz',en:'Welcome back'},
 welcomeFirst:{ru:'Начните работу',uz:'Ishni boshlang',en:'Get started'},
 subtitle:{ru:'Управление товарами и услугами вашей компании.',uz:'Kompaniya tovar va xizmatlarini boshqaring.',en:'Manage your business products and services.'},
 subtitleFirst:{ru:'Активируйте приглашение от администратора.',uz:'Administratordan kelgan taklifni faollashtiring.',en:'Activate your administrator invitation.'},
 privateLabel:{ru:'ПАРТНЁРАМ · ЛИЧНЫЙ ДОСТУП',uz:'HAMKORLAR · SHAXSIY KIRISH',en:'PARTNERS · PRIVATE ACCESS'}
} as const;

const stories=[
 {
  eyebrow:{uz:'XIZMATLAR VA ODAMLAR',ru:'СЕРВИСЫ И ЛЮДИ',en:'PEOPLE & SERVICES'},
  first:{uz:'Shahar',ru:'Город',en:'The city'},
  second:{uz:'yaqinroq.',ru:'ближе.',en:'closer.'},
  third:{uz:'Hammasi bog‘liq.',ru:'Всё связано.',en:'All connected.'},
  subtitle:{uz:'Xizmatlar, hamkorlar va insonlar bir tizimda uchrashadi.',ru:'Люди, сервисы и возможности встречаются в одной системе.',en:'People, services and opportunities meet in one place.'}
 },
 {
  eyebrow:{uz:'HAMKORLAR UCHUN',ru:'ДЛЯ ВАШЕГО БИЗНЕСА',en:'FOR YOUR BUSINESS'},
  first:{uz:'Biznesingiz.',ru:'Ваш бизнес.',en:'Your business.'},
  second:{uz:'Yangi',ru:'Новые',en:'New'},
  third:{uz:'imkoniyatlar.',ru:'возможности.',en:'possibilities.'},
  subtitle:{uz:'Mahsulotlar va xizmatlar — bir joyda, boshqaruv sizning qo‘lingizda.',ru:'Товары и услуги в одном месте. Всё под вашим контролем.',en:'Products and services in one place, under your control.'}
 },
 {
  eyebrow:{uz:'ODDIY BOSHQARUV',ru:'ПРОСТОЕ УПРАВЛЕНИЕ',en:'SIMPLE MANAGEMENT'},
  first:{uz:'Qo‘shing.',ru:'Добавляйте.',en:'Add.'},
  second:{uz:'Tasdiqlang.',ru:'Проверяйте.',en:'Review.'},
  third:{uz:'E’lon qiling.',ru:'Публикуйте.',en:'Publish.'},
  subtitle:{uz:'Takliflaringiz tekshiruvdan so‘ng mijozlarga ko‘rinadi.',ru:'После проверки ваши предложения увидят клиенты.',en:'Your offers become visible to customers after review.'}
 }
] as const;

function PartnerStory({locale}:{locale:Locale}){
 const [current,setCurrent]=useState(0);
 const [paused,setPaused]=useState(false);
 const [visible,setVisible]=useState(true);
 const [reducedMotion,setReducedMotion]=useState(false);
 const swipeStart=useRef<number|null>(null);
 const switchTo=(index:number)=>setCurrent((index+stories.length)%stories.length);
 useEffect(()=>{
  const visibility=()=>setVisible(!document.hidden);
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const motion=()=>setReducedMotion(media.matches);
  visibility();motion();
  document.addEventListener('visibilitychange',visibility);
  media.addEventListener('change',motion);
  return()=>{document.removeEventListener('visibilitychange',visibility);media.removeEventListener('change',motion)};
 },[]);
 useEffect(()=>{
  if(paused||!visible||reducedMotion)return;
  const timeout=window.setTimeout(()=>setCurrent(i=>(i+1)%stories.length),6800);
  return()=>window.clearTimeout(timeout);
 },[paused,visible,reducedMotion,current]);
 const onPointerDown=(event:ReactPointerEvent<HTMLElement>)=>{
  if(event.pointerType==='touch'||event.pointerType==='pen'){
   swipeStart.current=event.clientX;setPaused(true);
  }
 };
 const onPointerUp=(event:ReactPointerEvent<HTMLElement>)=>{
  if(swipeStart.current!==null){
   const delta=event.clientX-swipeStart.current;
   if(Math.abs(delta)>45)switchTo(current+(delta<0?1:-1));
  }
  swipeStart.current=null;setPaused(false);
 };
 const onKeyDown=(event:ReactKeyboardEvent<HTMLElement>)=>{
  if(event.target!==event.currentTarget)return;
  if(event.key==='ArrowRight'){event.preventDefault();switchTo(current+1)}
  if(event.key==='ArrowLeft'){event.preventDefault();switchTo(current-1)}
 };
 return <section className="bq-flow-story" aria-label="BIR QADAM" role="region" aria-roledescription="carousel"
  tabIndex={0} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}
  onFocusCapture={()=>setPaused(true)}
  onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false)}}
  onPointerDown={onPointerDown} onPointerUp={onPointerUp}
  onPointerCancel={()=>{swipeStart.current=null;setPaused(false)}} onKeyDown={onKeyDown}>
  <div className="bq-flow-track" style={{transform:'translate3d(-'+(current*100)+'%,0,0)'}}>
   {stories.map((story,index)=><div className="bq-flow-slide bq-flow-slide-night" key={index}
    role="group" aria-roledescription="slide" aria-label={(index+1)+' / '+stories.length}
    aria-hidden={index!==current}>
    <div className="bq-flow-slide-header">
     <Link className="bq-flow-slide-brand" href="/" tabIndex={index===current?0:-1} aria-label="BIR QADAM">
      <Image src="/brand/bir-qadam-horizontal-inverse.svg" alt="bir qadam"
       width={182} height={31} priority={index===0} unoptimized/>
     </Link>
     <span className="bq-flow-slide-hq">BIR QADAM / PARTNER</span>
    </div>
    <div className="bq-flow-slide-glow" aria-hidden="true"/>
    <svg className="bq-flow-route" viewBox="0 0 600 540" aria-hidden="true">
     <ellipse cx="340" cy="255" rx="250" ry="132" transform="rotate(-29 340 255)"/>
     <ellipse cx="340" cy="255" rx="180" ry="225" transform="rotate(30 340 255)"/>
     <path className="bq-flow-route-path" d="M56 360 C95 90 304 51 450 135 S661 357 524 449 S198 524 75 440"/>
     <circle className="bq-flow-route-node" cx="450" cy="135" r="7"/>
     <circle className="bq-flow-route-node" cx="524" cy="449" r="7"/>
     {!reducedMotion&&<circle className="bq-flow-route-traveler" r="5">
      <animateMotion dur="11s" repeatCount="indefinite" path="M56 360 C95 90 304 51 450 135 S661 357 524 449 S198 524 75 440"/>
     </circle>}
    </svg>
    <div className="bq-flow-slide-core">
     <div className="bq-flow-eyebrow"><span className="bq-flow-eyebrow-line"/>{story.eyebrow[locale]}</div>
     <h2><span>{story.first[locale]}</span><span>{story.second[locale]}</span><em>{story.third[locale]}</em></h2>
     <p>{story.subtitle[locale]}</p>
    </div>
   </div>)}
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
 const [visible,setVisible]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<'error'|'blocked'|'unavailable'|null>(null);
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
   if(!response.ok){setError(response.status===429?'blocked':response.status>=500?'unavailable':'error');return}
   window.location.assign('/partner');
  }catch{setError('unavailable')}
  finally{setBusy(false)}
 };
 return <main className="bq-flow-login bq-partner-classic">
  <div className="bq-flow-layout">
   <div className="bq-flow-left"><PartnerStory locale={locale}/></div>
   <section className="bq-flow-portal" aria-label={t('workspace')}>
    <header className="bq-flow-portal-header">
     <span className="bq-flow-private">{t('privateLabel')}</span>
    </header>
    <div className="bq-flow-form-shell">
     <div className="bq-flow-form">
      <div className="bq-flow-form-role"><span className="bq-flow-form-role-mark" aria-hidden="true">BQ</span>{t('role')}</div>
      <h1>{t(activation?'welcomeFirst':'welcome')}</h1>
      <p className="bq-flow-subtitle">{t(activation?'subtitleFirst':'subtitle')}</p>
      <form onSubmit={submit}>
       <label htmlFor="bq-partner-phone">{t('phone')}</label>
       <div className="bq-flow-input bq-flow-login-input">
        <UserRound size={18} strokeWidth={1.7} aria-hidden="true" className="bq-flow-input-icon"/>
        <input id="bq-partner-phone" type="tel" inputMode="tel" autoComplete="tel"
         pattern="[+]998[0-9]{9}" placeholder="+998901234567" minLength={13} maxLength={13}
         value={phone} onChange={e=>setPhone(e.target.value)} required/>
       </div>
       {activation&&<>
        <label htmlFor="bq-partner-invite">{t('code')}</label>
        <div className="bq-flow-input">
         <input id="bq-partner-invite" type="text" autoCapitalize="none" autoComplete="off"
          spellCheck={false} pattern="[a-fA-F0-9]{48}" minLength={48} maxLength={48}
          value={code} onChange={e=>setCode(e.target.value)} required/>
        </div>
       </>}
       <label htmlFor="bq-partner-password">{activation?t('newPassword'):t('password')}</label>
       <div className="bq-flow-input bq-flow-password">
        <KeyRound size={18} strokeWidth={1.7} aria-hidden="true" className="bq-flow-input-icon"/>
        <input id="bq-partner-password" type={visible?'text':'password'}
         autoComplete={activation?'new-password':'current-password'}
         minLength={activation?12:1} maxLength={256}
         value={password} onChange={e=>setPassword(e.target.value)} required/>
        <button type="button" aria-label={t(visible?'hide':'show')}
         aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>
         {visible?<EyeOff size={18}/>:<Eye size={18}/>}
        </button>
       </div>
       {error&&<p className="bq-flow-error" role="alert">{t(error)}</p>}
       <button className="bq-flow-submit" type="submit" disabled={busy}>
        <span>{busy?t('processing'):t(activation?'submitActivate':'submitLogin')}</span>
        <span className="bq-flow-submit-arrow"><ArrowUpRight size={20} strokeWidth={1.8} aria-hidden="true"/></span>
       </button>
      </form>
      <div className="bq-partner-switch">
       <span>{activation?(locale==='ru'?'Уже есть пароль?':locale==='uz'?'Parolingiz bormi?':'Already have a password?'):(locale==='ru'?'Впервые здесь?':locale==='uz'?'Birinchi martami?':'New here?')}</span>
       <button type="button" onClick={()=>{setActivation(v=>!v);setError(null)}}>{t(activation?'login':'activation')}</button>
      </div>
      <p className="bq-flow-security"><span className="bq-flow-security-mark"><ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true"/></span>{t('safety')}</p>
     </div>
    </div>
    <footer className="bq-flow-portal-footer">
     <Link href="/"><ArrowLeft size={16} strokeWidth={1.7} aria-hidden="true"/>{t('home')}</Link>
     <span>© BIR QADAM 2026</span>
    </footer>
   </section>
  </div>
 </main>;
}
