'use client';
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Eye,EyeOff,KeyRound,LockKeyhole,ShieldCheck} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../portal.css';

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
 processing:{ru:'Проверяем…',uz:'Tekshirilmoqda…',en:'Checking…'}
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
 return <main className="bq-portal-login">
  <div className="bq-portal-login-layout">
   <section className="bq-portal-login-intro">
    <Link href="/" className="bq-portal-mark">BIR QADAM<span>.</span></Link>
    <div className="bq-portal-login-message">
     <span className="bq-portal-kicker"><ShieldCheck size={17}/> BIR QADAM / PARTNER</span>
     <h1>{t('workspace')}</h1><p>{t('about')}</p>
    </div>
    <Link className="bq-portal-back" href="/"><ArrowLeft size={16}/>{t('home')}</Link>
   </section>
   <section className="bq-portal-login-formwrap">
    <div className="bq-portal-login-card">
     <span className="bq-portal-kicker"><KeyRound size={16}/>{t('workspace')}</span>
     <h2>{activation?t('activation'):t('login')}</h2>
     <div className="bq-portal-switch" role="group" aria-label={t('workspace')}>
      <button type="button" aria-pressed={!activation} className={!activation?'selected':''} onClick={()=>{setActivation(false);setError(null)}}>{t('login')}</button>
      <button type="button" aria-pressed={activation} className={activation?'selected':''} onClick={()=>{setActivation(true);setError(null)}}>{t('activation')}</button>
     </div>
     <form onSubmit={submit}>
      <label>{t('phone')}<input value={phone} onChange={e=>setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel"
       pattern="[+]998[0-9]{9}" placeholder="+998901234567" minLength={13} maxLength={13} required/></label>
      {activation&&<label>{t('code')}<input value={code} onChange={e=>setCode(e.target.value)} autoCapitalize="none" autoComplete="off" spellCheck={false}
       pattern="[a-fA-F0-9]{48}" minLength={48} maxLength={48} required/></label>}
      <label>{activation?t('newPassword'):t('password')}
       <div className="bq-portal-password">
        <input value={password} onChange={e=>setPassword(e.target.value)} type={visible?'text':'password'}
         autoComplete={activation?'new-password':'current-password'} minLength={activation?12:1} maxLength={256} required/>
        <button type="button" onClick={()=>setVisible(x=>!x)} aria-label={t(visible?'hide':'show')}>
         {visible?<EyeOff size={17}/>:<Eye size={17}/>}
        </button>
       </div>
      </label>
      <p className="bq-portal-help">{t(activation?'returning':'first')}</p>
      {error&&<p role="alert" className="bq-portal-error">{t(error)}</p>}
      <button className="bq-portal-primary" disabled={busy} type="submit">
       <LockKeyhole size={17}/>{busy?t('processing'):t(activation?'submitActivate':'submitLogin')}<ArrowRight size={18}/>
      </button>
     </form>
     <p className="bq-portal-security"><ShieldCheck size={16}/>{t('safety')}</p>
    </div>
   </section>
  </div>
 </main>;
}
