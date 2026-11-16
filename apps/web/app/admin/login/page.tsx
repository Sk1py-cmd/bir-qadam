'use client';

import {useEffect,useRef,useState,type FormEvent,type PointerEvent as ReactPointerEvent,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,ArrowUpRight,Eye,EyeOff,LayoutDashboard,KeyRound,ShieldCheck,UserRound} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../../components/admin-login.css';

type Locale='uz'|'ru'|'en';

const copy={
 role:{uz:'Bosh administrator',ru:'Главный администратор',en:'Super Admin'},
 regionalRole:{uz:'Hududiy administrator',ru:'Региональный администратор',en:'Regional administrator'},
 ownerMode:{uz:'Bosh administrator',ru:'Главный администратор',en:'Platform owner'},
 regionalMode:{uz:'Hududiy administrator',ru:'Региональный администратор',en:'Regional administrator'},
 phone:{uz:'Telefon raqami',ru:'Телефон администратора',en:'Administrator phone'},
 phonePlaceholder:{uz:'+998901234567',ru:'+998901234567',en:'+998901234567'},
 title:{uz:'Xush kelibsiz',ru:'С возвращением',en:'Welcome back'},
 subtitle:{uz:'BIR QADAM boshqaruviga kiring',ru:'Вход в пространство BIR QADAM',en:'Sign in to your BIR QADAM workspace'},
 username:{uz:'Login',ru:'Логин',en:'Username'},
 usernamePlaceholder:{uz:'Loginingiz',ru:'Ваш логин',en:'Your username'},
 password:{uz:'Parol',ru:'Пароль',en:'Password'},
 passwordPlaceholder:{uz:'Parolingiz',ru:'Ваш пароль',en:'Your password'},
 show:{uz:'Parolni ko‘rsatish',ru:'Показать пароль',en:'Show password'},
 hide:{uz:'Parolni yashirish',ru:'Скрыть пароль',en:'Hide password'},
 submit:{uz:'Kirish',ru:'Продолжить',en:'Continue'},
 loading:{uz:'Tekshirilmoqda…',ru:'Проверяем…',en:'Checking…'},
 error:{uz:'Login yoki parol noto‘g‘ri',ru:'Неверный логин или пароль',en:'Incorrect username or password'},
 blocked:{uz:'Urinishlar ko‘p. Keyinroq urinib ko‘ring.',ru:'Слишком много попыток. Попробуйте позже.',en:'Too many attempts. Try again later.'},
 unavailable:{uz:'Kirish xizmati vaqtincha ishlamayapti.',ru:'Сервис входа временно недоступен.',en:'Sign-in service temporarily unavailable.'},
 security:{uz:'Himoyalangan kirish',ru:'Защищённый вход',en:'Secure access'},
 back:{uz:'Bosh sahifa',ru:'На главную',en:'Home'},
} as const;

const stories=[
 {
  tone:'night',
  eyebrow:{uz:'XIZMATLAR VA ODAMLAR',ru:'СЕРВИСЫ И ЛЮДИ',en:'PEOPLE & SERVICES'},
  first:{uz:'Shahar',ru:'Город',en:'The city'},
  second:{uz:'yaqinroq.',ru:'ближе.',en:'closer.'},
  third:{uz:'Hammasi bog‘liq.',ru:'Всё связано.',en:'All connected.'},
  subtitle:{uz:'Xizmatlar, hamkorlar va insonlar bir tizimda uchrashadi.',ru:'Люди, сервисы и возможности встречаются в одной системе.',en:'People, services and opportunities meet in one place.'},
 },
 {
  tone:'lime',
  eyebrow:{uz:'YANGI IMKONIYATLAR',ru:'НОВЫЕ ВОЗМОЖНОСТИ',en:'NEW POSSIBILITIES'},
  first:{uz:'Bir yo‘l.',ru:'Один маршрут.',en:'One journey.'},
  second:{uz:'Minglab',ru:'Тысячи',en:'Endless'},
  third:{uz:'imkoniyatlar.',ru:'возможностей.',en:'possibilities.'},
  subtitle:{uz:'Har bir qadam — yangi manzil, yangi imkoniyat.',ru:'Каждый шаг открывает новые маршруты и возможности.',en:'Every step opens a new way forward.'},
 },
 {
  tone:'night',
  eyebrow:{uz:'PLATFORMA BOSHQARUVI',ru:'УПРАВЛЕНИЕ ПЛАТФОРМОЙ',en:'PLATFORM CONTROL'},
  first:{uz:'Muhimni',ru:'Видеть',en:'See what'},
  second:{uz:'ko‘ring.',ru:'главное.',en:'matters.'},
  third:{uz:'Aniq boshqaring.',ru:'Действовать точно.',en:'Move with clarity.'},
  subtitle:{uz:'Barcha xizmatlar va hamkorlar bir nazarda.',ru:'Вся экосистема — перед вами. Решения — в ваших руках.',en:'The whole ecosystem in view. Every decision in your hands.'},
 }
] as const;

function StorySlider({locale}:{locale:Locale}){
 const [current,setCurrent]=useState(0);
 const [paused,setPaused]=useState(false);
 const [visible,setVisible]=useState(true);
 const [reducedMotion,setReducedMotion]=useState(false);
 const startX=useRef<number|null>(null);
 const touchActive=useRef(false);
 const switchTo=(index:number)=>setCurrent((index+stories.length)%stories.length);

 useEffect(()=>{
  const onVisibility=()=>setVisible(!document.hidden);
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotion=()=>setReducedMotion(media.matches);
  onVisibility();onMotion();
  document.addEventListener('visibilitychange',onVisibility);
  media.addEventListener('change',onMotion);
  return()=>{document.removeEventListener('visibilitychange',onVisibility);media.removeEventListener('change',onMotion)};
 },[]);
 useEffect(()=>{
  if(paused||!visible||reducedMotion)return;
  const timer=window.setTimeout(()=>setCurrent(index=>(index+1)%stories.length),6800);
  return()=>window.clearTimeout(timer);
 },[current,paused,visible,reducedMotion]);

 const onPointerDown=(event:ReactPointerEvent<HTMLElement>)=>{
  if(event.pointerType==='touch'||event.pointerType==='pen'){
   startX.current=event.clientX;
   touchActive.current=true;
   setPaused(true);
  }
 };
 const onPointerUp=(event:ReactPointerEvent<HTMLElement>)=>{
  if(startX.current!==null){
   const delta=event.clientX-startX.current;
   if(Math.abs(delta)>42)switchTo(current+(delta<0?1:-1));
  }
  startX.current=null;touchActive.current=false;setPaused(false);
 };
 const onKeyDown=(event:ReactKeyboardEvent<HTMLElement>)=>{
  if(event.target!==event.currentTarget)return;
  if(event.key==='ArrowRight'){event.preventDefault();switchTo(current+1)}
  if(event.key==='ArrowLeft'){event.preventDefault();switchTo(current-1)}
 };

 return <section className={"bq-flow-story bq-flow-story-"+stories[current].tone} aria-label="BIR QADAM" role="region" aria-roledescription="carousel"
   tabIndex={0}
   onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>{if(!touchActive.current)setPaused(false)}}
   onFocusCapture={()=>setPaused(true)}
   onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setPaused(false)}}
   onPointerDown={onPointerDown} onPointerUp={onPointerUp}
   onPointerCancel={()=>{startX.current=null;touchActive.current=false;setPaused(false)}}
   onKeyDown={onKeyDown}>
  <div className="bq-flow-track" style={{transform:'translate3d(-'+(current*100)+'%,0,0)'}}>
   {stories.map((story,index)=><div key={index} className={'bq-flow-slide bq-flow-slide-'+story.tone}
       role="group" aria-roledescription="slide" aria-label={(index+1)+' / '+stories.length}
       aria-hidden={index!==current}>
      <div className="bq-flow-slide-header">
       <Link className="bq-flow-slide-brand" href="/" tabIndex={index===current?0:-1} aria-label="BIR QADAM">
        <Image src={story.tone==='lime'?"/brand/bir-qadam-horizontal.svg":"/brand/bir-qadam-horizontal-inverse.svg"}
         alt="bir qadam" width={182} height={31} priority={index===0} unoptimized/>
       </Link>
       <span className="bq-flow-slide-hq">BIR QADAM / HQ</span>
      </div>
      <div className="bq-flow-slide-glow" aria-hidden="true"/>
      <svg className="bq-flow-route" viewBox="0 0 600 540" aria-hidden="true">
       <ellipse cx="340" cy="255" rx="250" ry="132" transform="rotate(-29 340 255)" />
       <ellipse cx="340" cy="255" rx="180" ry="225" transform="rotate(30 340 255)" />
       <path className="bq-flow-route-path" d="M56 360 C95 90 304 51 450 135 S661 357 524 449 S198 524 75 440"/>
       <circle className="bq-flow-route-node" cx="450" cy="135" r="7"/>
       <circle className="bq-flow-route-node" cx="524" cy="449" r="7"/>
       <circle className="bq-flow-route-traveler" r="5">
        {!reducedMotion&&<animateMotion dur="11s" repeatCount="indefinite" path="M56 360 C95 90 304 51 450 135 S661 357 524 449 S198 524 75 440"/>}
       </circle>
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

export default function AdminLogin(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof copy)=>copy[key][locale];
 const [login,setLogin]=useState('');
 const [phone,setPhone]=useState('');
 const [regional,setRegional]=useState(false);
 const [password,setPassword]=useState('');
 const [showPassword,setShowPassword]=useState(false);
 const [pending,setPending]=useState(false);
 const [error,setError]=useState<'error'|'blocked'|'unavailable'|null>(null);

 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(pending)return;
  setPending(true);setError(null);
  try{
   const response=await fetch('/api/admin/session',{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify(regional?{phone:phone.trim(),password}:{login:login.trim().toLowerCase(),password})
   });
   if(!response.ok){setError(response.status===429?'blocked':response.status>=500?'unavailable':'error');return}
   window.location.assign('/admin');
  }catch{setError('unavailable')}
  finally{setPending(false)}
 };
 return <main className="bq-flow-login">
  <div className="bq-flow-layout">
   <div className="bq-flow-left">
    <StorySlider locale={locale}/>
   </div>
   <div className="bq-flow-portal">
    <header className="bq-flow-portal-header">
     <span className="bq-flow-private">BIR QADAM · PRIVATE ACCESS</span>
     
    </header>
    <div className="bq-flow-form-shell">
     <div className="bq-flow-form">
      <div className="bq-flow-form-role"><span className="bq-flow-form-role-mark"><LayoutDashboard size={19} strokeWidth={1.7} aria-hidden="true"/></span>{t(regional?'regionalRole':'role')}</div>
      <h1>{t('title')}</h1>
      <p className="bq-flow-subtitle">{t('subtitle')}</p>
      <div role="group" aria-label={locale==='ru'?'Тип администратора':locale==='uz'?'Administrator turi':'Administrator type'} style={{display:'flex',gap:8,marginBottom:20,flexWrap:'wrap'}}>
       <button type="button" aria-pressed={!regional} onClick={()=>{setRegional(false);setError(null)}} style={{padding:'10px 12px',borderRadius:10,border:'1px solid var(--border)',background:!regional?'var(--tint)':'var(--surface)',color:'var(--ink)',cursor:'pointer',fontWeight:700}}>{t('ownerMode')}</button>
       <button type="button" aria-pressed={regional} onClick={()=>{setRegional(true);setError(null)}} style={{padding:'10px 12px',borderRadius:10,border:'1px solid var(--border)',background:regional?'var(--tint)':'var(--surface)',color:'var(--ink)',cursor:'pointer',fontWeight:700}}>{t('regionalMode')}</button>
      </div>
      <form onSubmit={submit}>
       <label htmlFor="bq-super-login">{regional?t('phone'):t('username')}</label>
       <div className="bq-flow-input bq-flow-login-input">
        <UserRound size={18} strokeWidth={1.7} aria-hidden="true" className="bq-flow-input-icon"/>
        {regional?<input id="bq-super-login" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)}
          placeholder={t('phonePlaceholder')} pattern="[+]998[0-9]{9}" maxLength={13} required/>:
         <input id="bq-super-login" type="text" autoCapitalize="none" autoComplete="username"
          spellCheck={false} value={login} onChange={e=>setLogin(e.target.value)}
          placeholder={t('usernamePlaceholder')} pattern="[A-Za-z][A-Za-z0-9_.-]{3,31}"
          minLength={4} maxLength={32} required/>}
       </div>
       <label htmlFor="bq-super-pass">{t('password')}</label>
       <div className="bq-flow-input bq-flow-password">
        <KeyRound size={18} strokeWidth={1.7} className="bq-flow-input-icon" aria-hidden="true"/>
        <input id="bq-super-pass" type={showPassword?'text':'password'}
         autoComplete="current-password" placeholder={t('passwordPlaceholder')}
         value={password} onChange={e=>setPassword(e.target.value)} maxLength={256} required/>
        <button type="button" aria-label={showPassword?t('hide'):t('show')} aria-pressed={showPassword}
          onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button>
       </div>
       {error&&<p className="bq-flow-error" role="alert">{t(error)}</p>}
       <button className="bq-flow-submit" type="submit" disabled={pending}>
        <span>{pending?t('loading'):t('submit')}</span>
        <span className="bq-flow-submit-arrow"><ArrowUpRight size={20} strokeWidth={1.8} aria-hidden="true"/></span>
       </button>
      </form>
      <p className="bq-flow-security"><span className="bq-flow-security-mark"><ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true"/></span>{t('security')}</p>
     </div>
    </div>
    <footer className="bq-flow-portal-footer">
     <Link href="/"><ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true"/>{t('back')}</Link>
     <span>© BIR QADAM 2026</span>
    </footer>
   </div>
  </div>
 </main>;
}
