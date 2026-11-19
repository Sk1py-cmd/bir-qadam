'use client';

import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,CheckCircle2,Eye,EyeOff,KeyRound,LockKeyhole,ShieldCheck} from 'lucide-react';
import {useLanguage} from '../components/Language';
import './admin-security.css';

const translations={
 title:{ru:'Безопасность аккаунта',uz:'Hisob xavfsizligi',en:'Account security'},
 subtitle:{ru:'Измените свой пароль и завершите сеансы на других устройствах.',uz:'Parolingizni yangilang va boshqa qurilmalardagi seanslarni yakunlang.',en:'Change your password and sign out other devices.'},
 back:{ru:'В панель управления',uz:'Boshqaruv paneliga',en:'Back to dashboard'},
 current:{ru:'Текущий пароль',uz:'Amaldagi parol',en:'Current password'},
 next:{ru:'Новый пароль',uz:'Yangi parol',en:'New password'},
 repeat:{ru:'Повторите новый пароль',uz:'Yangi parolni tasdiqlang',en:'Confirm new password'},
 rule:{ru:'Не меньше 12 символов. Используйте уникальный пароль.',uz:'Kamida 12 belgi. Noyob paroldan foydalaning.',en:'At least 12 characters. Use a unique password.'},
 caution:{ru:'После изменения остальные устройства будут отключены. Текущая сессия останется активной.',uz:'Parol o‘zgargach boshqa qurilmalar chiqadi. Joriy seans faol qoladi.',en:'Other devices will be signed out. This session stays active.'},
 submit:{ru:'Сменить пароль',uz:'Parolni almashtirish',en:'Change password'},
 submitting:{ru:'Сохраняем…',uz:'Saqlanmoqda…',en:'Saving…'},
 success:{ru:'Пароль изменён. Остальные сеансы завершены.',uz:'Parol o‘zgartirildi. Boshqa seanslar yakunlandi.',en:'Password updated. Other sessions have been signed out.'},
 mismatch:{ru:'Новые пароли не совпадают.',uz:'Yangi parollar mos kelmadi.',en:'New passwords do not match.'},
 short:{ru:'Пароль должен содержать минимум 12 символов.',uz:'Parol kamida 12 belgidan iborat bo‘lishi kerak.',en:'Password must have at least 12 characters.'},
 incorrect:{ru:'Неверный текущий пароль.',uz:'Amaldagi parol noto‘g‘ri.',en:'Current password is incorrect.'},
 rate:{ru:'Слишком много попыток. Повторите позже.',uz:'Urinishlar ko‘p. Keyinroq qayta urining.',en:'Too many attempts. Try again later.'},
 failure:{ru:'Не удалось сохранить изменения. Попробуйте ещё раз.',uz:'O‘zgarishlarni saqlab bo‘lmadi. Qayta urining.',en:'Could not save changes. Please try again.'},
 show:{ru:'Показать пароль',uz:'Parolni ko‘rsatish',en:'Show password'},
 hide:{ru:'Скрыть пароль',uz:'Parolni yashirish',en:'Hide password'},
 username:{ru:'Логин администратора',uz:'Administrator logini',en:'Admin username'},
 superRole:{ru:'Главный администратор',uz:'Bosh administrator',en:'Head administrator'},
 regionalRole:{ru:'Региональный администратор',uz:'Hudud administratori',en:'Regional administrator'}
} as const;

export default function AdminSecurity({username,role}:{username:string;role:'super_admin'|'admin'}){
 const {locale}=useLanguage();
 const t=(key:keyof typeof translations)=>translations[key][locale];
 const [current,setCurrent]=useState('');
 const [next,setNext]=useState('');
 const [repeat,setRepeat]=useState('');
 const [visible,setVisible]=useState(false);
 const [busy,setBusy]=useState(false);
 const [success,setSuccess]=useState(false);
 const [error,setError]=useState<''|'mismatch'|'short'|'incorrect'|'rate'|'failure'>('');
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(busy)return;
  if(next.length<12||next.length>256){setError('short');return}
  if(next!==repeat){setError('mismatch');return}
  setBusy(true);setError('');setSuccess(false);
  try{
   const response=await fetch('/api/admin/password',{method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({currentPassword:current,newPassword:next})});
   if(response.status===401){
    const body=await response.json().catch(()=>({error:''}));
    if(body.error==='Unauthorized'){window.location.assign('/admin/login');return}
    setError('incorrect');return;
   }
   if(response.status===429){setError('rate');return}
   if(!response.ok){setError('failure');return}
   setCurrent('');setNext('');setRepeat('');setSuccess(true);
  }catch{setError('failure')}finally{setBusy(false)}
 };
 return <main className="bq-admin-sec">
  <div className="bq-admin-sec-top"><Link href="/admin"><ArrowLeft size={18}/>{t('back')}</Link><ShieldCheck size={20}/></div>
  <div className="bq-admin-sec-main">
   <div className="bq-admin-sec-kicker"><span/>BIR QADAM / {t(role==='super_admin'?'superRole':'regionalRole')}</div>
   <h1>{t('title')}</h1>
   <p className="bq-admin-sec-subtitle">{t('subtitle')}</p>
   <section className="bq-admin-sec-card">
    <div className="bq-admin-sec-identity"><div className="bq-admin-sec-icon"><LockKeyhole size={22}/></div>
     <div><span>{t('username')}</span><strong>{username}</strong></div>
    </div>
    <form onSubmit={submit}>
     <label htmlFor="bq-admin-current">{t('current')}</label>
     <input id="bq-admin-current" type={visible?'text':'password'} autoComplete="current-password"
      value={current} onChange={e=>setCurrent(e.target.value)} required maxLength={256}/>
     <label htmlFor="bq-admin-new">{t('next')}</label>
     <input id="bq-admin-new" type={visible?'text':'password'} autoComplete="new-password"
      value={next} onChange={e=>setNext(e.target.value)} required minLength={12} maxLength={256}/>
     <label htmlFor="bq-admin-repeat">{t('repeat')}</label>
     <input id="bq-admin-repeat" type={visible?'text':'password'} autoComplete="new-password"
      value={repeat} onChange={e=>setRepeat(e.target.value)} required minLength={12} maxLength={256}/>
     <button type="button" className="bq-admin-sec-toggle" onClick={()=>setVisible(v=>!v)}>
      {visible?<EyeOff size={16}/>:<Eye size={16}/>}
      {visible?t('hide'):t('show')}
     </button>
     <p className="bq-admin-sec-hint"><KeyRound size={16}/>{t('rule')}</p>
     <p className="bq-admin-sec-hint"><ShieldCheck size={16}/>{t('caution')}</p>
     {error&&<p className="bq-admin-sec-error" role="alert">{t(error)}</p>}
     {success&&<p className="bq-admin-sec-success" role="status"><CheckCircle2 size={18}/>{t('success')}</p>}
     <button className="bq-admin-sec-submit" disabled={busy} type="submit">{busy?t('submitting'):t('submit')}</button>
    </form>
   </section>
  </div>
 </main>;
}
