'use client';

import {useState,type FormEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,Check,ChevronDown,ChevronUp,LoaderCircle,LockKeyhole,Send,ShieldCheck} from 'lucide-react';
import {useLanguage} from '../components/Language';
import type {PhoneRole} from '../lib/phone-otp';
import './phone-login.css';

const roles:PhoneRole[]=['customer','driver','courier','partner'];
const languages=['uz','ru','en'] as const;
const copy={
 ru:{
  caption:'BIR QADAM · УЗБЕКИСТАН',hero1:'Всё, что нужно,',hero2:'на расстоянии шага.',
  heroText:'Поездки, любимые места, покупки и услуги. Одна платформа для повседневной жизни.',
  heroFoot:'Одна платформа. Ваш город. Ваш ритм.',
  eyebrow:'ЛИЧНЫЙ КАБИНЕТ',heading:'Войти в BIR QADAM',
  subtitle:'Выберите, как удобно войти. Это займёт всего пару шагов.',
  roleLabel:'Я вхожу как',customer:'Клиент',driver:'Водитель',courier:'Курьер',partner:'Партнёр',
  telegram:'Продолжить с Telegram',telegramHint:'Без SMS и пароля. Telegram попросит доступ к подтверждённому номеру.',
  sms:'Войти по SMS',smsAlt:'Вход по номеру телефона',smsHint:'Мы отправим одноразовый код на номер Узбекистана.',
  phone:'Номер телефона',code:'Код подтверждения',send:'Отправить код',
  confirm:'Подтвердить и войти',change:'Изменить номер',loading:'Проверяем…',
  sending:'Отправляем…',sent:'Если номер имеет доступ к этой роли, на него придёт код.',
  noSms:'SMS-вход пока не подключён. Попробуйте позже.',badCode:'Код неверный или истёк.',
  limited:'Слишком много попыток. Попробуйте позже.',forbidden:'Для этой роли необходимо одобрение администратора.',
  failed:'Не удалось выполнить вход. Попробуйте ещё раз.',
  telegramUnavailable:'Telegram-вход пока настраивается. SMS остаётся запасным вариантом.',
  telegramFailed:'Не удалось подтвердить Telegram. Попробуйте ещё раз.',
  telegramPhone:'Разрешите передать подтверждённый номер +998 или используйте SMS.',
  telegramIneligible:'Этот аккаунт ещё не подтверждён для выбранной роли.',
  privacy:'Защищённый вход. Ваш номер не виден другим пользователям.',
  back:'На главную',roleNote:'Для исполнителей доступ открывается после проверки.',
  authSide:'Вход для клиентов и партнёров'
 },
 uz:{
  caption:'BIR QADAM · O‘ZBEKISTON',hero1:'Kerakli hamma narsa',hero2:'bir qadam narida.',
  heroText:'Yo‘l, sevimli manzillar, xaridlar va xizmatlar. Kundalik hayot uchun yagona platforma.',
  heroFoot:'Bitta platforma. Sizning shahringiz. Sizning ritmingiz.',
  eyebrow:'SHAXSIY KABINET',heading:'BIR QADAMga kirish',
  subtitle:'O‘zingizga qulay kirish usulini tanlang. Bu bir necha qadamdan iborat.',
  roleLabel:'Kim sifatida kirasiz?',customer:'Mijoz',driver:'Haydovchi',courier:'Kuryer',partner:'Hamkor',
  telegram:'Telegram bilan davom etish',telegramHint:'SMS va parolsiz. Telegram tasdiqlangan raqamingizga ruxsat so‘raydi.',
  sms:'SMS orqali kirish',smsAlt:'Telefon raqami orqali kirish',smsHint:'O‘zbekiston raqamingizga bir martalik kod yuboramiz.',
  phone:'Telefon raqami',code:'Tasdiqlash kodi',send:'Kodni yuborish',
  confirm:'Tasdiqlash va kirish',change:'Raqamni o‘zgartirish',loading:'Tekshirilmoqda…',
  sending:'Yuborilmoqda…',sent:'Ushbu rol uchun ruxsat bo‘lsa, raqamingizga kod yuboriladi.',
  noSms:'SMS orqali kirish hali ulanmagan. Keyinroq urinib ko‘ring.',badCode:'Kod noto‘g‘ri yoki muddati tugagan.',
  limited:'Juda ko‘p urinish. Keyinroq urinib ko‘ring.',forbidden:'Bu rol uchun administrator tasdig‘i kerak.',
  failed:'Kirish amalga oshmadi. Qayta urinib ko‘ring.',
  telegramUnavailable:'Telegram orqali kirish sozlanmoqda. SMS zaxira usul sifatida qoladi.',
  telegramFailed:'Telegram orqali kirib bo‘lmadi. Qayta urinib ko‘ring.',
  telegramPhone:'Tasdiqlangan +998 raqamingizni ulashing yoki SMS tanlang.',
  telegramIneligible:'Bu akkaunt tanlangan rol uchun hali tasdiqlanmagan.',
  privacy:'Himoyalangan kirish. Telefoningiz boshqalarga ko‘rsatilmaydi.',
  back:'Bosh sahifa',roleNote:'Ijrochilar uchun kirish tekshiruvdan keyin ochiladi.',
  authSide:'Mijozlar va hamkorlar uchun kirish'
 },
 en:{
  caption:'BIR QADAM · UZBEKISTAN',hero1:'Everyday essentials,',hero2:'one step away.',
  heroText:'Rides, favorite places, shopping and services. One platform for the everyday.',
  heroFoot:'One platform. Your city. Your pace.',
  eyebrow:'YOUR ACCOUNT',heading:'Sign in to BIR QADAM',
  subtitle:'Choose the way you prefer to sign in. It only takes a moment.',
  roleLabel:'Continue as',customer:'Customer',driver:'Driver',courier:'Courier',partner:'Partner',
  telegram:'Continue with Telegram',telegramHint:'No SMS or password. Telegram will request your verified phone number.',
  sms:'Sign in with SMS',smsAlt:'Sign in with phone number',smsHint:'We will send a one-time code to your Uzbekistan number.',
  phone:'Phone number',code:'Verification code',send:'Send code',
  confirm:'Verify and sign in',change:'Change number',loading:'Checking…',
  sending:'Sending…',sent:'If this number is approved for this role, a code will be sent.',
  noSms:'SMS sign-in is not connected yet. Please try later.',badCode:'The code is incorrect or expired.',
  limited:'Too many attempts. Please try later.',forbidden:'Administrator approval is required for this role.',
  failed:'Unable to sign in. Please try again.',
  telegramUnavailable:'Telegram sign-in is being configured. SMS remains the fallback.',
  telegramFailed:'Telegram could not verify your sign-in. Please try again.',
  telegramPhone:'Allow access to your verified +998 number or use SMS.',
  telegramIneligible:'This account is not yet approved for the selected role.',
  privacy:'Protected sign-in. Your phone number is not shown to other users.',
  back:'Home',roleNote:'Provider access requires approval.',
  authSide:'Access for customers and partners'
 }
} as const;

export default function PhoneLogin({role,telegramError}:{role:PhoneRole;telegramError?:string}){
 const {locale,setLocale}=useLanguage(),t=copy[locale];
 const [phone,setPhone]=useState('+998');
 const [code,setCode]=useState('');
 const [stage,setStage]=useState<'phone'|'code'>('phone');
 const [smsOpen,setSmsOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const [disabled,setDisabled]=useState(false);
 const landing=role==='partner'?'/partner':role==='courier'?'/courier':role==='driver'?'/taxi/driver':'/profile';
 const normalized=phone.replace(/[\s()-]/g,'');
 const validPhone=/^\+998[0-9]{9}$/.test(normalized);
 const roleNeedsApproval=role!=='customer';
 const telegramMessage=telegramError?(
  telegramError==='unavailable'?t.telegramUnavailable:
  telegramError==='phone'?t.telegramPhone:
  telegramError==='ineligible'?t.telegramIneligible:t.telegramFailed
 ):null;

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy||disabled||!validPhone||(stage==='code'&&!/^[0-9]{4,10}$/.test(code)))return;
  setBusy(true);setError('');
  const checking=stage==='code';
  try{
   const response=await fetch('/api/auth/phone/'+(checking?'check':'send'),{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','x-bq-phone-otp':'1'},
    body:JSON.stringify(checking?{phone:normalized,role,code}:{phone:normalized,role})
   });
   const data=await response.json() as {error?:string;next?:string};
   if(!response.ok){
    if(response.status===503&&data.error==='phone_login_not_configured'){
     setDisabled(true);setError(t.noSms);
    }else setError(response.status===429?t.limited:response.status===403?t.forbidden:
      response.status===401?t.badCode:t.failed);
    return;
   }
   if(checking){window.location.assign(data.next||landing);return;}
   setNotice(t.sent);setStage('code');
  }catch{setError(t.failed);}finally{setBusy(false);}
 }

 return <main className="bq-phone-login">
  <header className="bq-auth-header">
   <Link className="bq-auth-brand" href="/" aria-label="BIR QADAM — home">
    <Image src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={153} height={32} priority/>
   </Link>
   <div className="bq-auth-toolbar">
    <div className="bq-auth-language" role="group" aria-label="Til / Язык / Language">
     {languages.map(lang=><button key={lang} type="button"
      className={locale===lang?'selected':''} aria-pressed={locale===lang}
      onClick={()=>setLocale(lang)}>{lang.toUpperCase()}</button>)}
    </div>
    <Link href={landing} className="bq-auth-back"><ArrowLeft size={16} aria-hidden="true"/><span>{t.back}</span></Link>
   </div>
  </header>
  <div className="bq-auth-layout">
   <aside className="bq-auth-editorial" aria-label={t.authSide}>
    <div className="bq-auth-editorial-inner">
     <span className="bq-auth-eyebrow"><span className="bq-auth-dot" aria-hidden="true"/>{t.caption}</span>
     <h2>{t.hero1}<span>{t.hero2}</span></h2>
     <p>{t.heroText}</p>
     <div className="bq-auth-editorial-rule" aria-hidden="true"><span/></div>
     <div className="bq-auth-editorial-foot">{t.heroFoot}</div>
    </div>
   </aside>
   <section className="bq-auth-content" aria-labelledby="phone-auth-title">
    <div className="bq-auth-form-wrap">
     <span className="bq-auth-overline">{t.eyebrow}</span>
     <h1 id="phone-auth-title">{t.heading}</h1>
     <p className="bq-auth-intro">{t.subtitle}</p>

     <div className="bq-auth-role-label">{t.roleLabel}</div>
     <div className="bq-auth-role-tabs" role="group" aria-label={t.roleLabel}>
      {roles.map(tab=><Link href={'/phone-login?role='+tab} key={tab}
       aria-current={tab===role?'page':undefined}
       className={tab===role?'active':''}>{t[tab]}{tab===role&&<Check size={14} aria-hidden="true"/>}</Link>)}
     </div>

     <div className="bq-auth-provider">
      <Link className="bq-auth-telegram" href={'/api/auth/telegram/start?role='+encodeURIComponent(role)}>
       <span className="bq-auth-telegram-mark"><Send size={17} strokeWidth={2.25} aria-hidden="true"/></span>
       <span>{t.telegram}</span>
       <ArrowUpRight className="bq-auth-telegram-arrow" size={18} aria-hidden="true"/>
      </Link>
      <p>{t.telegramHint}</p>
      {telegramMessage&&<div className="bq-auth-feedback error" role="alert">{telegramMessage}</div>}
     </div>

     <div className="bq-auth-method-separator" aria-hidden="true"><span/></div>

     <button className="bq-auth-sms-toggle" type="button"
      aria-expanded={smsOpen} aria-controls="bq-auth-sms-form"
      onClick={()=>setSmsOpen(open=>!open)}>
      <span className="bq-auth-sms-toggle-icon"><LockKeyhole size={16} aria-hidden="true"/></span>
      <span className="bq-auth-sms-toggle-text"><strong>{t.sms}</strong><small>{t.smsHint}</small></span>
      {smsOpen?<ChevronUp size={18} aria-hidden="true"/>:<ChevronDown size={18} aria-hidden="true"/>}
     </button>

     {smsOpen&&<div id="bq-auth-sms-form" className="bq-auth-sms-form">
      <form onSubmit={event=>void submit(event)}>
       <label htmlFor="bq-phone">{t.phone}</label>
       <input id="bq-phone" type="tel" name="phone" inputMode="tel" autoComplete="tel" required
        placeholder="+998 90 123 45 67" value={phone}
        onChange={event=>{if(stage==='phone')setPhone(event.target.value)}} maxLength={22}
        disabled={stage==='code'||busy}/>
       {stage==='code'&&<>
        <label htmlFor="bq-phone-code">{t.code}</label>
        <input id="bq-phone-code" name="code" type="text" inputMode="numeric"
         autoComplete="one-time-code" pattern="[0-9]{4,10}" minLength={4} maxLength={10}
         value={code} onChange={event=>setCode(event.target.value)} disabled={busy} required/>
        <button type="button" className="bq-auth-number-change" onClick={()=>{
         setStage('phone');setCode('');setNotice('');setError('');
        }}>{t.change}</button>
       </>}
       {notice&&<div className="bq-auth-feedback" role="status">{notice}</div>}
       {error&&<div className="bq-auth-feedback error" role="alert">{error}</div>}
       <button type="submit" className="bq-auth-sms-submit"
        disabled={busy||disabled||!validPhone||(stage==='code'&&!/^[0-9]{4,10}$/.test(code))}>
        {busy?<LoaderCircle size={17} className="bq-auth-spinner" aria-hidden="true"/>:<ArrowUpRight size={17} aria-hidden="true"/>}
        {busy?(stage==='code'?t.loading:t.sending):(stage==='code'?t.confirm:t.send)}
       </button>
      </form>
     </div>}

     {roleNeedsApproval&&<p className="bq-auth-approval"><ShieldCheck size={15} aria-hidden="true"/>{t.roleNote}</p>}
     <div className="bq-auth-privacy"><ShieldCheck size={15} aria-hidden="true"/><span>{t.privacy}</span></div>
    </div>
   </section>
  </div>
 </main>;
}
