'use client';

import {useState,type FormEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowRight,ChevronLeft,LoaderCircle,LockKeyhole,Phone,Send,ShieldCheck} from 'lucide-react';
import {useLanguage} from '../components/Language';
import type {PhoneRole} from '../lib/phone-otp';
import './phone-login.css';

const languages=['uz','ru','en'] as const;
const copy={
 uz:{
  heading:'Xush kelibsiz!',subtitle:'BIR QADAM bilan hammasi yaqinroq.',
  telegram:'Telegram orqali kirish',sms:'Telefon raqami orqali kirish',
  phoneHeading:'Telefon raqamingiz',phoneSubtitle:'Tasdiqlash uchun SMS kod yuboramiz.',
  codeHeading:'SMS kodni kiriting',codeSubtitle:'Telefoningizga yuborilgan bir martalik kodni kiriting.',
  phone:'Telefon raqami',code:'Tasdiqlash kodi',send:'Kod olish',check:'Kirish',
  again:'Raqamni o‘zgartirish',sending:'Yuborilmoqda…',checking:'Tekshirilmoqda…',
  sent:'Agar bu raqamga kirishga ruxsat bo‘lsa, kod yuboriladi.',
  notReady:'SMS xizmati hali ulanmagan. Keyinroq urinib ko‘ring.',
  incorrect:'Kod noto‘g‘ri yoki muddati tugagan.',limited:'Juda ko‘p urinish. Keyinroq urinib ko‘ring.',
  forbidden:'Bu hisobga kirish uchun tasdiq talab etiladi.',
  error:'Kirish amalga oshmadi. Qayta urinib ko‘ring.',
  telegramUnavailable:'Telegram orqali kirish hozircha ulanmagan.',
  telegramFailed:'Telegram orqali kirib bo‘lmadi. Qayta urinib ko‘ring.',
  telegramPhone:'Telegramda tasdiqlangan +998 raqamingizni ulashing yoki SMS tanlang.',
  telegramIneligible:'Bu raqam uchun hali ruxsat berilmagan.',
  back:'Orqaga',backHome:'Bosh sahifa',
  privacy:'Tez va xavfsiz kirish.',methodsUnavailable:'Hamkor kabineti hali ishga tushmagan. Kirish uchun tasdiqlangan SMS yoki Telegram ulanishi kerak.',smsUnavailable:'SMS orqali kirish hali yoqilmagan.',tgUnavailable:'Telegram orqali kirish hali yoqilmagan.',apply:'Hamkor bo‘lish'
 },
 ru:{
  heading:'Добро пожаловать!',subtitle:'С BIR QADAM всё нужное ближе.',
  telegram:'Продолжить через Telegram',sms:'Войти по номеру телефона',
  phoneHeading:'Ваш номер телефона',phoneSubtitle:'Отправим SMS-код для подтверждения.',
  codeHeading:'Введите код',codeSubtitle:'Укажите одноразовый код из SMS.',
  phone:'Номер телефона',code:'Код подтверждения',send:'Получить код',check:'Войти',
  again:'Изменить номер',sending:'Отправляем…',checking:'Проверяем…',
  sent:'Если для номера разрешён вход, на него придёт код.',
  notReady:'SMS пока не подключено. Попробуйте позже.',
  incorrect:'Неправильный или просроченный код.',limited:'Слишком много попыток. Попробуйте позже.',
  forbidden:'Этот аккаунт ещё требует подтверждения.',
  error:'Не получилось войти. Попробуйте ещё раз.',
  telegramUnavailable:'Вход через Telegram пока не подключён.',
  telegramFailed:'Не удалось войти через Telegram. Попробуйте ещё раз.',
  telegramPhone:'Разрешите Telegram передать подтверждённый номер +998 или выберите SMS.',
  telegramIneligible:'Для этого номера доступ пока не подтверждён.',
  back:'Назад',backHome:'На главную',
  privacy:'Быстрый и безопасный вход.',methodsUnavailable:'Кабинет партнёра ещё не открыт. Для входа необходимо подключить проверенную SMS- или Telegram-авторизацию.',smsUnavailable:'Вход по SMS пока недоступен.',tgUnavailable:'Вход через Telegram пока недоступен.',apply:'Стать партнёром'
 },
 en:{
  heading:'Welcome!',subtitle:'Everything you need, one step closer.',
  telegram:'Continue with Telegram',sms:'Sign in with your phone',
  phoneHeading:'Your phone number',phoneSubtitle:'We’ll text you a code to verify your number.',
  codeHeading:'Enter your code',codeSubtitle:'Enter the one-time SMS code.',
  phone:'Phone number',code:'Verification code',send:'Get code',check:'Sign in',
  again:'Change number',sending:'Sending…',checking:'Checking…',
  sent:'If this number has access, a code will be sent.',
  notReady:'SMS sign-in is not connected yet. Please try later.',
  incorrect:'Incorrect or expired code.',limited:'Too many attempts. Please try later.',
  forbidden:'This account still requires approval.',
  error:'Could not sign in. Please try again.',
  telegramUnavailable:'Telegram sign-in is not connected yet.',
  telegramFailed:'Could not sign in with Telegram. Please try again.',
  telegramPhone:'Allow Telegram to share your verified +998 number, or use SMS.',
  telegramIneligible:'Access for this phone number has not been approved.',
  back:'Back',backHome:'Home',
  privacy:'Simple and secure sign-in.',methodsUnavailable:'Partner access has not launched. Verified SMS or Telegram sign-in must be configured first.',smsUnavailable:'SMS sign-in is not available yet.',tgUnavailable:'Telegram sign-in is not available yet.',apply:'Become a partner'
 }
} as const;

export default function PhoneLogin({role,telegramError,availability}:{role:PhoneRole;telegramError?:string;availability?:{sms:boolean;telegram:boolean}}){
 const {locale,setLocale}=useLanguage(),t=copy[locale];
 const [view,setView]=useState<'methods'|'phone'|'code'>('methods');
 const [phone,setPhone]=useState('+998');
 const [code,setCode]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const [disabled,setDisabled]=useState(false);
 // Role comes from the page that opened sign-in, never from an extra user choice.
 // The server independently verifies approved role and account ownership.
 const next=role==='partner'?'/partner':role==='courier'?'/courier':role==='driver'?'/taxi/driver':'/profile';
 const normalized=phone.replace(/[\s()-]/g,'');
 const validPhone=/^\+998[0-9]{9}$/.test(normalized);
 const partnerGate=role==='partner';
 const canTelegram=!partnerGate||availability?.telegram===true;
 const canSms=!partnerGate||availability?.sms===true;
 const telegramMessage=telegramError?(
  telegramError==='unavailable'?t.telegramUnavailable:
  telegramError==='phone'?t.telegramPhone:
  telegramError==='ineligible'?t.telegramIneligible:t.telegramFailed
 ):null;

 const back=()=>{
  setError('');setMessage('');
  if(view==='code'){setView('phone');setCode('');}
  else setView('methods');
 };

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy||disabled||!validPhone||(view==='code'&&!/^[0-9]{4,10}$/.test(code)))return;
  setBusy(true);setError('');
  const checking=view==='code';
  try{
   const response=await fetch('/api/auth/phone/'+(checking?'check':'send'),{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','x-bq-phone-otp':'1'},
    body:JSON.stringify(checking?{phone:normalized,role,code}:{phone:normalized,role})
   });
   const data=await response.json() as {error?:string;next?:string};
   if(!response.ok){
    if(response.status===503&&data.error==='phone_login_not_configured'){
     setDisabled(true);setError(t.notReady);
    }else setError(response.status===429?t.limited:response.status===403?t.forbidden:
     response.status===401?t.incorrect:t.error);
    return;
   }
   if(checking){window.location.assign(data.next||next);return;}
   setMessage(t.sent);setView('code');
  }catch{setError(t.error);}finally{setBusy(false);}
 }

 return <main className="bq-phone-login">
  <header className="bq-login-header">
   <Link href="/" className="bq-login-brand" aria-label="BIR QADAM">
    <Image src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={149} height={31} priority/>
   </Link>
   <div className="bq-login-languages" role="group" aria-label="Til / Язык / Language">
    {languages.map(lang=><button key={lang} type="button" className={locale===lang?'current':''}
     aria-pressed={locale===lang} onClick={()=>setLocale(lang)}>{lang.toUpperCase()}</button>)}
   </div>
  </header>

  <section className="bq-login-main" aria-labelledby="bq-login-heading">
   <div className="bq-login-body">
    {view==='methods'?<>
     <div className="bq-login-emblem" aria-hidden="true"><Image src="/brand/bir-qadam-mark.svg" alt="" width={48} height={48}/></div>
     <h1 id="bq-login-heading">{t.heading}</h1>
     <p className="bq-login-subtitle">{t.subtitle}</p>
     <div className="bq-login-actions">
      {canTelegram?
       <Link className="bq-login-telegram" href={'/api/auth/telegram/start?role='+encodeURIComponent(role)}>
        <span className="bq-login-telegram-icon"><Send size={18} strokeWidth={2.3} aria-hidden="true"/></span>
        <span>{t.telegram}</span><ArrowRight size={19} className="bq-login-end-icon" aria-hidden="true"/>
       </Link>:
       <p className="bq-login-subtitle" role="status">{t.tgUnavailable}</p>}
      {canSms?
       <button className="bq-login-phone-button" type="button" onClick={()=>{
        setView('phone');setError('');setMessage('');
       }}>
        <Phone size={18} strokeWidth={1.9} aria-hidden="true"/>
        <span>{t.sms}</span><ArrowRight size={19} className="bq-login-end-icon" aria-hidden="true"/>
       </button>:
       <p className="bq-login-subtitle" role="status">{t.smsUnavailable}</p>}
      {partnerGate&&!canSms&&!canTelegram&&<>
       <p className="bq-login-subtitle" role="status">{t.methodsUnavailable}</p>
       <Link className="bq-login-phone-button" href="/apply" style={{textDecoration:'none'}}>
        <span>{t.apply}</span><ArrowRight size={19}/>
       </Link>
      </>}
     </div>
     {telegramMessage&&<p className="bq-login-error" role="alert">{telegramMessage}</p>}
    </>:<>
     <button className="bq-login-back" type="button" onClick={back}>
      <ChevronLeft size={19} aria-hidden="true"/>{t.back}
     </button>
     <h1 id="bq-login-heading">{view==='phone'?t.phoneHeading:t.codeHeading}</h1>
     <p className="bq-login-subtitle">{view==='phone'?t.phoneSubtitle:t.codeSubtitle}</p>
     <form className="bq-login-form" onSubmit={event=>void submit(event)}>
      <label htmlFor="bq-login-input">{view==='phone'?t.phone:t.code}</label>
      {view==='phone'?
       <input id="bq-login-input" type="tel" inputMode="tel" name="phone"
        autoComplete="tel" placeholder="+998 90 123 45 67" required maxLength={22}
        value={phone} onChange={event=>setPhone(event.target.value)} disabled={busy}/>:
       <input id="bq-login-input" type="text" inputMode="numeric" name="code"
        autoComplete="one-time-code" placeholder="••••••" required
        pattern="[0-9]{4,10}" minLength={4} maxLength={10}
        value={code} onChange={event=>setCode(event.target.value)} disabled={busy}/>}
      {message&&<p className="bq-login-message" role="status">{message}</p>}
      {error&&<p className="bq-login-error" role="alert">{error}</p>}
      <button className="bq-login-submit" type="submit" disabled={busy||disabled||!validPhone||
        (view==='code'&&!/^[0-9]{4,10}$/.test(code))}>
       {busy?<LoaderCircle className="bq-login-spin" size={18} aria-hidden="true"/>:
        <LockKeyhole size={18} aria-hidden="true"/>}
       {busy?(view==='code'?t.checking:t.sending):view==='code'?t.check:t.send}
       {!busy&&<ArrowRight size={18} className="bq-login-end-icon" aria-hidden="true"/>}
      </button>
      {view==='code'&&<button className="bq-login-change-number" type="button"
       onClick={()=>{setView('phone');setCode('');setError('');setMessage('');}}>{t.again}</button>}
     </form>
    </>}
    <p className="bq-login-privacy"><ShieldCheck size={15} strokeWidth={1.7} aria-hidden="true"/>{t.privacy}</p>
   </div>
  </section>
 </main>;
}
