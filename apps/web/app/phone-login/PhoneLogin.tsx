'use client';

import {useState,type FormEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,CheckCircle2,LockKeyhole,RefreshCw,ShieldCheck,Smartphone,Send} from 'lucide-react';
import {useLanguage} from '../components/Language';
import type {PhoneRole} from '../lib/phone-otp';
import './phone-login.css';

const tr={
 ru:{
  heading:'Вход по телефону',subtitle:'Один подтверждённый номер для безопасного доступа к BIR QADAM.',
  customer:'Клиент',driver:'Водитель',courier:'Курьер',partner:'Партнёр',
  number:'Номер телефона',code:'Код из SMS',send:'Получить код',check:'Подтвердить и войти',
  again:'Изменить номер',sending:'Отправляем…',checking:'Проверяем…',
  sent:'Если номер имеет доступ к этой роли, на него придёт код подтверждения.',
  notReady:'SMS-вход готовится к запуску. Пока провайдер не подключён, вход по коду отключён.',
  incorrect:'Неправильный или просроченный код.',limited:'Слишком много попыток. Повторите позднее.',
  forbidden:'Для этой роли требуется одобрение администратора.',
  error:'Не получилось войти. Проверьте подключение и повторите.',
  privacy:'Код подтверждения нужен только для входа. Никому его не сообщайте.',
  telegram:'Продолжить через Telegram',telegramHint:'Бесплатно. Telegram попросит разрешение подтвердить номер телефона.',orSms:'Или используйте SMS-код',
  telegramUnavailable:'Вход через Telegram пока не подключён. Можно использовать SMS.',telegramFailed:'Не удалось подтвердить вход через Telegram. Попробуйте ещё раз.',
  telegramPhone:'Разрешите Telegram передать подтверждённый номер +998 или выберите SMS.',telegramIneligible:'Этот номер пока не допущен для выбранной роли.',
  back:'Вернуться',hint:'Формат: +998 90 123 45 67',service:'BIR QADAM / ДОСТУП'
 },
 uz:{
  heading:'Telefon orqali kirish',subtitle:'BIR QADAM tizimiga xavfsiz kirish uchun tasdiqlangan telefon raqamingizdan foydalaning.',
  customer:'Mijoz',driver:'Haydovchi',courier:'Kuryer',partner:'Hamkor',
  number:'Telefon raqami',code:'SMS kodi',send:'Kod olish',check:'Tasdiqlash va kirish',
  again:'Raqamni o‘zgartirish',sending:'Yuborilmoqda…',checking:'Tekshirilmoqda…',
  sent:'Ushbu rol uchun ruxsat bo‘lsa, raqamingizga tasdiqlash kodi yuboriladi.',
  notReady:'SMS orqali kirish ishga tayyorlanmoqda. Provayder ulanmaguncha kod bilan kirish yopiq.',
  incorrect:'Kod noto‘g‘ri yoki muddati tugagan.',limited:'Juda ko‘p urinish. Keyinroq qayta urinib ko‘ring.',
  forbidden:'Bu rol uchun administrator tasdig‘i kerak.',
  error:'Kirish amalga oshmadi. Ulanishni tekshirib qayta urinib ko‘ring.',
  privacy:'SMS kod faqat kirish uchun. Uni hech kimga bermang.',
  telegram:'Telegram orqali davom etish',telegramHint:'Bepul. Telegram tasdiqlangan telefon raqamingizni ulashishga ruxsat so‘raydi.',orSms:'Yoki SMS kodidan foydalaning',
  telegramUnavailable:'Telegram orqali kirish hali ulanmagan. SMS orqali kirishingiz mumkin.',telegramFailed:'Telegram orqali kirish tasdiqlanmadi. Qayta urinib ko‘ring.',
  telegramPhone:'Telegramda tasdiqlangan +998 raqamingizga ruxsat bering yoki SMS tanlang.',telegramIneligible:'Bu raqam tanlangan rol uchun hali tasdiqlanmagan.',
  back:'Orqaga',hint:'Format: +998 90 123 45 67',service:'BIR QADAM / KIRISH'
 },
 en:{
  heading:'Sign in by phone',subtitle:'Use a verified phone number to access your BIR QADAM workspace.',
  customer:'Customer',driver:'Driver',courier:'Courier',partner:'Partner',
  number:'Phone number',code:'SMS code',send:'Get code',check:'Verify and sign in',
  again:'Change number',sending:'Sending…',checking:'Checking…',
  sent:'If this number is approved for the role, you will receive a verification code.',
  notReady:'SMS login is being prepared. Verification stays disabled until a provider is connected.',
  incorrect:'Incorrect or expired code.',limited:'Too many attempts. Try again later.',
  forbidden:'This role requires administrator approval.',
  error:'Could not sign in. Check your connection and retry.',
  privacy:'Verification codes are only for signing in. Never share your code.',
  telegram:'Continue with Telegram',telegramHint:'Free. Telegram will ask permission to share your verified phone number.',orSms:'Or use an SMS code',
  telegramUnavailable:'Telegram sign-in is not configured yet. You can use SMS.',telegramFailed:'Telegram could not verify the login. Please try again.',
  telegramPhone:'Allow Telegram to share your verified +998 number, or choose SMS.',telegramIneligible:'This phone number is not yet approved for the selected role.',
  back:'Back',hint:'Format: +998 90 123 45 67',service:'BIR QADAM / ACCESS'
 }
} as const;

export default function PhoneLogin({role,telegramError}:{role:PhoneRole;telegramError?:string}){
 const {locale}=useLanguage(),t=tr[locale];
 const [phone,setPhone]=useState('+998');
 const [code,setCode]=useState('');
 const [stage,setStage]=useState<'phone'|'code'>('phone');
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const [disabled,setDisabled]=useState(false);
 const landing=role==='partner'?'/partner':role==='courier'?'/courier':role==='driver'?'/taxi/driver':'/profile';
 const normalized=phone.replace(/\s|\(|\)|-/g,'');
 const validPhone=/^\+998[0-9]{9}$/.test(normalized);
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
     setDisabled(true);setError(t.notReady);
    }else setError(response.status===429?t.limited:response.status===403?t.forbidden:
      response.status===401?t.incorrect:t.error);
    return;
   }
   if(checking){window.location.assign(data.next||landing);return;}
   setNotice(t.sent);setStage('code');
  }catch{setError(t.error);}finally{setBusy(false);}
 }
 return <main className="bq-phone-login">
  <div className="bq-phone-login-top">
   <Link href="/" aria-label="BIR QADAM"><Image src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={156} height={30}/></Link>
   <Link href={landing} className="bq-phone-login-back"><ArrowLeft size={16}/>{t.back}</Link>
  </div>
  <section className="bq-phone-login-card" aria-labelledby="phone-auth-title">
   <span className="bq-phone-login-overline"><ShieldCheck size={16}/>{t.service}</span>
   <div className="bq-phone-login-symbol"><Smartphone size={29}/></div>
   <h1 id="phone-auth-title">{t.heading}</h1>
   <p className="bq-phone-login-subtitle">{t.subtitle}</p>
   <div className="bq-phone-login-role"><CheckCircle2 size={16}/>{t[role]}</div>
   <div className="bq-phone-login-telegram">
    <Link href={'/api/auth/telegram/start?role='+encodeURIComponent(role)}
     className="bq-phone-login-telegram-button"><Send size={19}/>{t.telegram}</Link>
    <p>{t.telegramHint}</p>
    {telegramError&&<p className="bq-phone-login-error" role="alert">{
      telegramError==='unavailable'?t.telegramUnavailable:
      telegramError==='phone'?t.telegramPhone:
      telegramError==='ineligible'?t.telegramIneligible:t.telegramFailed
    }</p>}
   </div>
   <div className="bq-phone-login-divider"><span>{t.orSms}</span></div>
   <form onSubmit={event=>void submit(event)}>
    <label htmlFor="bq-phone">{t.number}</label>
    <input id="bq-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" value={phone}
      onChange={event=>{if(stage==='phone')setPhone(event.target.value)}} disabled={busy||stage==='code'}
      placeholder="+998 90 123 45 67" maxLength={22} required/>
    {stage==='phone'&&<p className="bq-phone-login-hint">{t.hint}</p>}
    {stage==='code'&&<>
     <label htmlFor="bq-phone-code">{t.code}</label>
     <input id="bq-phone-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
      pattern="[0-9]{4,10}" minLength={4} maxLength={10} value={code} onChange={event=>setCode(event.target.value)}
      disabled={busy} required/>
     <button type="button" className="bq-phone-login-secondary" onClick={()=>{
      setStage('phone');setCode('');setNotice('');setError('');
     }}>{t.again}</button>
    </>}
    {notice&&<p className="bq-phone-login-notice" role="status">{notice}</p>}
    {error&&<p className="bq-phone-login-error" role="alert">{error}</p>}
    <button className="bq-phone-login-primary" type="submit"
      disabled={busy||disabled||!validPhone||(stage==='code'&&!/^[0-9]{4,10}$/.test(code))}>
     {busy?<RefreshCw size={18} className="bq-phone-spin"/>:<LockKeyhole size={18}/>}
     {busy?(stage==='code'?t.checking:t.sending):stage==='code'?t.check:t.send}
    </button>
   </form>
   <p className="bq-phone-login-security"><ShieldCheck size={16}/>{t.privacy}</p>
  </section>
 </main>;
}
