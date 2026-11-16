'use client';
import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {useLanguage} from '../../components/Language';
import '../portal.css';
import './showcase.css';

const dict={
 workspace:{ru:'Кабинет партнёра',uz:'Hamkor kabineti',en:'Partner workspace'},
 about:{ru:'Управляйте товарами и услугами вашей компании. Публикацию подтверждает региональный администратор.',uz:'Kompaniyangiz tovar va xizmatlarini boshqaring. E’lonni hududiy administrator tasdiqlaydi.',en:'Manage your business offerings. Regional administrators approve publication.'},
 login:{ru:'Войти',uz:'Kirish',en:'Sign in'},
 activation:{ru:'Первый вход',uz:'Birinchi kirish',en:'First-time setup'},
 code:{ru:'Одноразовый код от администратора',uz:'Administratordan bir martalik kod',en:'One-time code from admin'},
 phone:{ru:'Телефон владельца',uz:'Egasi telefoni',en:'Owner phone'},
 password:{ru:'Пароль',uz:'Parol',en:'Password'},
 newPassword:{ru:'Придумайте пароль (12+ символов)',uz:'Parol yarating (12+ belgi)',en:'Create password (12+ characters)'},
 submitLogin:{ru:'Войти в кабинет',uz:'Kabinetga kirish',en:'Sign in'},
 submitActivate:{ru:'Создать кабинет',uz:'Kabinet yaratish',en:'Activate account'},
 returning:{ru:'Уже получили доступ? Войдите по телефону и паролю.',uz:'Kirish huquqingiz bormi? Telefon va parol orqali kiring.',en:'Already activated? Sign in with phone and password.'},
 first:{ru:'Ещё нет пароля? Получите код у регионального администратора.',uz:'Parolingiz yo‘qmi? Kodni hududiy administratordan oling.',en:'No password yet? Ask your regional administrator for an invitation.'},
 error:{ru:'Не удалось войти. Проверьте телефон, пароль или код. Возможно, приглашение истекло.',uz:'Kirish imkonsiz. Telefon, parol yoki kodni tekshiring.',en:'Sign-in failed. Check your phone, password or invitation code.'},
 blocked:{ru:'Слишком много попыток входа. Повторите позже.',uz:'Urinishlar soni ko‘p. Keyinroq urinib ko‘ring.',en:'Too many attempts. Try again later.'},
 unavailable:{ru:'Сервис временно недоступен.',uz:'Xizmat vaqtincha ishlamayapti.',en:'Service temporarily unavailable.'},
 safety:{ru:'Защищённый доступ · Ваши предложения видите только вы и уполномоченный администратор.',uz:'Himoyalangan kirish · takliflaringizga faqat siz va vakolatli administrator kira oladi.',en:'Private access · Only you and authorized administrators can manage your offers.'},
 home:{ru:'На главную',uz:'Bosh sahifa',en:'Home'},
 show:{ru:'Показать пароль',uz:'Parolni ko‘rsatish',en:'Show password'},
 hide:{ru:'Скрыть пароль',uz:'Parolni yashirish',en:'Hide password'},
 processing:{ru:'Проверяем…',uz:'Tekshirilmoqda…',en:'Checking…'},
 kicker:{ru:'Пространство для бизнеса',uz:'Biznes uchun qulay makon',en:'Made for local businesses'},
 introTitle:{ru:'Ваш бизнес.\nВаши возможности.',uz:'Biznesingiz.\nImkoniyatlaringiz.',en:'Your business.\nYour possibilities.'},
 introSubtitle:{ru:'Все предложения вашей компании — в одном удобном кабинете.',uz:'Kompaniyangizning barcha takliflari bitta qulay kabinetda.',en:'Your business listings in one beautifully simple workspace.'},
 step1:{ru:'Управляйте компанией',uz:'Kompaniyani boshqaring',en:'Manage your business'},
 step2:{ru:'Добавляйте предложения',uz:'Takliflarni qo‘shing',en:'Add products and services'},
 step3:{ru:'Публикуйте после проверки',uz:'Tasdiqdan so‘ng e’lon qiling',en:'Publish after approval'},
 welcome:{ru:'С возвращением',uz:'Xush kelibsiz',en:'Welcome back'},
 welcomeFirst:{ru:'Начните работу',uz:'Ishni boshlang',en:'Get started'},
 formSubtitle:{ru:'Войдите, чтобы управлять своими предложениями.',uz:'Takliflaringizni boshqarish uchun tizimga kiring.',en:'Sign in to manage your listings.'},
 formSubtitleFirst:{ru:'Активируйте приглашение от администратора.',uz:'Administrator taklifini faollashtiring.',en:'Activate your invitation from an administrator.'},
 switchPrompt:{ru:'Впервые здесь?',uz:'Birinchi martami?',en:'New here?'},
 signinPrompt:{ru:'Уже есть аккаунт?',uz:'Akkauntingiz bormi?',en:'Already have an account?'},
 slideOne:{ru:'Компания под вашим контролем',uz:'Kompaniya nazoratingizda',en:'Your business in your hands'},
 slideOneDesc:{ru:'Одна панель для компаний, товаров и услуг — без лишней сложности.',uz:'Kompaniya, tovar va xizmatlar uchun bitta qulay boshqaruv paneli.',en:'One beautiful workspace for your businesses, products, and services.'},
 slideTwo:{ru:'Ваши предложения — в центре внимания',uz:'Takliflaringiz diqqat markazida',en:'Let your offers stand out'},
 slideTwoDesc:{ru:'Добавляйте фотографии, обновляйте цены и создавайте привлекательный каталог.',uz:'Surat qo‘shing, narxlarni yangilang va chiroyli katalog yarating.',en:'Add photos, update prices, and create a beautiful catalog.'},
 slideThree:{ru:'От идеи до публикации',uz:'G‘oyadan e’longacha',en:'From idea to published'},
 slideThreeDesc:{ru:'Отправляйте предложения на проверку и управляйте их статусом.',uz:'Takliflaringizni tekshiruvga yuboring va holatini kuzating.',en:'Send offers for approval and follow their status.'},
 preview:{ru:'Пример интерфейса',uz:'Interfeys namunasi',en:'Interface preview'},
 sampleCompany:{ru:'Моя компания',uz:'Mening kompaniyam',en:'My business'},
 sampleOverview:{ru:'Обзор',uz:'Umumiy ko‘rinish',en:'Overview'},
 sampleOffers:{ru:'Предложения',uz:'Takliflar',en:'Offers'},
 samplePublished:{ru:'Опубликовано',uz:'Chop etilgan',en:'Published'},
 sampleReview:{ru:'На проверке',uz:'Tekshiruvda',en:'In review'},
 sampleReady:{ru:'Готово к публикации',uz:'E’longa tayyor',en:'Ready for publishing'},
 sampleMenu:{ru:'Каталог компании',uz:'Kompaniya katalogi',en:'Business catalog'},
 slidePrevious:{ru:'Предыдущий слайд',uz:'Oldingi slayd',en:'Previous slide'},
 slideNext:{ru:'Следующий слайд',uz:'Keyingi slayd',en:'Next slide'},
 slideGo:{ru:'Показать слайд',uz:'Slaydni ko‘rsatish',en:'Show slide'}
} as const;

export default function PartnerLogin(){
 const {locale}=useLanguage();const t=(key:keyof typeof dict)=>dict[key][locale];
 const [activation,setActivation]=useState(false);
 const [phone,setPhone]=useState('');
 const [code,setCode]=useState('');
 const [password,setPassword]=useState('');
 const [visible,setVisible]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<'error'|'blocked'|'unavailable'|null>(null);
 const [slide,setSlide]=useState(0);
 const [paused,setPaused]=useState(false);
 const [reduceMotion,setReduceMotion]=useState(true);
 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>setReduceMotion(media.matches);
  sync();media.addEventListener('change',sync);
  return()=>media.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{
  if(paused||reduceMotion||document.visibilityState==='hidden')return;
  const timer=window.setInterval(()=>setSlide(s=>(s+1)%3),5400);
  return()=>window.clearInterval(timer);
 },[paused,reduceMotion,slide]);
 const submit=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();if(busy)return;
  setBusy(true);setError(null);
  try{
   const res=await fetch('/api/partner/'+(activation?'activate':'session'),{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Partner':'1'},
    body:JSON.stringify(activation?{phone:phone.trim(),code:code.trim().toLowerCase(),password}:{phone:phone.trim(),password})
   });
   if(!res.ok){setError(res.status===429?'blocked':res.status>=500?'unavailable':'error');return}
   window.location.assign('/partner');
  }catch{setError('unavailable')}
  finally{setBusy(false)}
 };
 const slides=[
  {title:t('slideOne'),description:t('slideOneDesc'),label:t('step1')},
  {title:t('slideTwo'),description:t('slideTwoDesc'),label:t('step2')},
  {title:t('slideThree'),description:t('slideThreeDesc'),label:t('step3')}
 ];
 const current=slides[slide];
 const selectSlide=(index:number)=>setSlide((index+slides.length)%slides.length);
 return <main className="bq-portal-login bq-showcase">
  <div className="bq-showcase-shell">
   <header className="bq-showcase-header">
    <Link href="/" className="bq-showcase-brand">BIR QADAM<span>.</span></Link>
    <Link href="/" className="bq-showcase-home">{t('home')}</Link>
   </header>
   <div className="bq-showcase-grid">
    <section className="bq-showcase-stage" aria-label={t('workspace')}
     onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}
     onFocusCapture={()=>setPaused(true)}
     onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false)}}>
     <div className="bq-showcase-topline"><span className="bq-showcase-overline">BIR QADAM / BUSINESS</span><span className="bq-showcase-counter">0{slide+1} <span>/ 03</span></span></div>
     <div className="bq-showcase-slides" aria-live="off">
      <div key={slide} className="bq-showcase-slide">
       <div className="bq-showcase-slide-heading">
        <span className="bq-showcase-kicker">{t('kicker')}</span>
        <h1>{current.title}</h1>
        <p>{current.description}</p>
       </div>
       <div className="bq-showcase-art" aria-hidden="true">
        {slide===0?<div className="bq-showcase-preview">
         <div className="bq-showcase-preview-top"><span>BIR QADAM</span><span>{t('preview')}</span></div>
         <div className="bq-showcase-preview-title">{t('sampleCompany')}</div>
         <div className="bq-showcase-preview-columns">
          <div><small>01</small><strong>{t('sampleOverview')}</strong><span className="bq-showcase-rule"/><span className="bq-showcase-rule short"/></div>
          <div><small>02</small><strong>{t('sampleOffers')}</strong><span className="bq-showcase-rule"/><span className="bq-showcase-rule short"/></div>
         </div>
        </div>:slide===1?<div className="bq-showcase-preview bq-showcase-preview-catalog">
         <div className="bq-showcase-preview-top"><span>BIR QADAM</span><span>{t('preview')}</span></div>
         <div className="bq-showcase-preview-title">{t('sampleMenu')}</div>
         <div className="bq-showcase-catalog-line"><span>01</span><strong>{t('sampleOffers')}</strong><span className="bq-showcase-catalog-pill"/></div>
         <div className="bq-showcase-catalog-line"><span>02</span><strong>{t('step2')}</strong><span className="bq-showcase-catalog-pill"/></div>
        </div>:<div className="bq-showcase-preview bq-showcase-preview-status">
         <div className="bq-showcase-preview-top"><span>BIR QADAM</span><span>{t('preview')}</span></div>
         <div className="bq-showcase-preview-title">{t('step3')}</div>
         <div className="bq-showcase-status-flow">
          <div><span>01</span><strong>{t('sampleOffers')}</strong></div>
          <div><span>02</span><strong>{t('sampleReview')}</strong></div>
          <div><span>03</span><strong>{t('samplePublished')}</strong></div>
         </div>
        </div>}
       </div>
      </div>
     </div>
     <div className="bq-showcase-stage-bottom">
      <div className="bq-showcase-dots" role="group" aria-label={t('workspace')}>
       {slides.map((item,i)=><button key={i} type="button"
        aria-label={t('slideGo')+' '+(i+1)+': '+item.label}
        aria-current={slide===i?'step':undefined}
        className={slide===i?'active':''}
        onClick={()=>selectSlide(i)}>
        <span className="bq-showcase-progress-base"><span className="bq-showcase-progress-fill" style={slide===i?{animationPlayState:paused||reduceMotion?'paused':'running'}:undefined}/></span>
        <span className="bq-showcase-step-num">0{i+1}</span>
       </button>)}
      </div>
      <span className="bq-showcase-step-caption">{current.label}</span>
     </div>
    </section>
    <section className="bq-showcase-auth">
     <div className="bq-showcase-auth-inner">
      <div className="bq-showcase-form-heading">
       <span className="bq-showcase-auth-kicker">{t('workspace')}</span>
       <h2>{t(activation?'welcomeFirst':'welcome')}</h2>
       <p>{t(activation?'formSubtitleFirst':'formSubtitle')}</p>
      </div>
      <div className="bq-showcase-tabs" role="group" aria-label={t('workspace')}>
       <span className={'bq-showcase-tab-indicator'+(activation?' right':'')} aria-hidden="true"/>
       <button type="button" aria-pressed={!activation} onClick={()=>{setActivation(false);setError(null)}}>{t('login')}</button>
       <button type="button" aria-pressed={activation} onClick={()=>{setActivation(true);setError(null)}}>{t('activation')}</button>
      </div>
      <form className="bq-showcase-form" onSubmit={submit}>
       <label>{t('phone')}<input type="tel" inputMode="tel" autoComplete="tel"
        pattern="[+]998[0-9]{9}" placeholder="+998901234567" minLength={13} maxLength={13}
        value={phone} onChange={e=>setPhone(e.target.value)} required/></label>
       {activation&&<label className="bq-showcase-activation-code">{t('code')}
        <input type="text" autoCapitalize="none" autoComplete="off" spellCheck={false}
         pattern="[a-fA-F0-9]{48}" minLength={48} maxLength={48}
         value={code} onChange={e=>setCode(e.target.value)} required/></label>}
       <label>{activation?t('newPassword'):t('password')}
        <div className="bq-showcase-pass">
         <input type={visible?'text':'password'} autoComplete={activation?'new-password':'current-password'}
          minLength={activation?12:1} maxLength={256}
          value={password} onChange={e=>setPassword(e.target.value)} required/>
         <button type="button" aria-label={t(visible?'hide':'show')} onClick={()=>setVisible(x=>!x)}>{t(visible?'hide':'show')}</button>
        </div>
       </label>
       {error&&<p className="bq-showcase-error" role="alert">{t(error)}</p>}
       <button className="bq-showcase-submit" type="submit" disabled={busy}>{busy?t('processing'):t(activation?'submitActivate':'submitLogin')}</button>
      </form>
      <div className="bq-showcase-switch"><span>{t(activation?'signinPrompt':'switchPrompt')}</span>
       <button type="button" onClick={()=>{setActivation(!activation);setError(null)}}>{t(activation?'login':'activation')}</button>
      </div>
      <p className="bq-showcase-safe">{t('safety')}</p>
     </div>
    </section>
   </div>
   <footer className="bq-showcase-footer"><span>© BIR QADAM</span><span>UZ / RU / EN</span></footer>
  </div>
 </main>;
}
