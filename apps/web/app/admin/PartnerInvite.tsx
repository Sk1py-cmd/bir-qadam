'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Check,Copy,KeyRound,ShieldCheck,X} from 'lucide-react';
import {useLanguage} from '../components/Language';
const dict={
 title:{ru:'Приглашение партнёра',uz:'Hamkorni taklif qilish',en:'Partner invitation'},
 description:{ru:'Выдайте владельцу одноразовый код для создания личного кабинета.',uz:'Egaga shaxsiy kabinet uchun bir martalik kod bering.',en:'Issue a single-use code for the business owner to activate their account.'},
 issue:{ru:'Создать одноразовый код',uz:'Bir martalik kod yaratish',en:'Create one-time code'},
 code:{ru:'Код активации',uz:'Faollashtirish kodi',en:'Activation code'},
 copy:{ru:'Копировать код',uz:'Kodni nusxalash',en:'Copy code'},
 copied:{ru:'Скопировано',uz:'Nusxalandi',en:'Copied'},
 phone:{ru:'Телефон владельца',uz:'Egasining telefoni',en:'Owner phone'},
 security:{ru:'Код показывается только сейчас и действует 7 дней. Передайте лично или защищённым способом. Новый код отменяет предыдущий.',uz:'Kod faqat hozir ko‘rsatiladi va 7 kun amal qiladi. Xavfsiz yuboring. Yangi kod eskisini bekor qiladi.',en:'This code is shown only once, expires after 7 days, and must be shared securely. Issuing another revokes the previous code.'},
 notApproved:{ru:'Сначала подтвердите и опубликуйте компанию.',uz:'Avval kompaniyani tasdiqlang.',en:'Approve and publish the company first.'},
 close:{ru:'Закрыть',uz:'Yopish',en:'Close'},
 login:{ru:'Открыть кабинет партнёра',uz:'Hamkor kabinetini ochish',en:'Open partner portal'},
 error:{ru:'Не удалось выдать приглашение. Проверьте доступ и статус компании.',uz:'Taklifni yaratib bo‘lmadi. Ruxsatlarni tekshiring.',en:'Could not issue invitation. Check access and company status.'}
} as const;
export default function PartnerInvite({id,name,active,onClose}:{id:string;name:string;active:boolean;onClose:()=>void}){
 const {locale}=useLanguage();const t=(key:keyof typeof dict)=>dict[key][locale];
 const [busy,setBusy]=useState(false);
 const [invite,setInvite]=useState<{code:string;phone:string}|null>(null);
 const [copied,setCopied]=useState(false);
 const [error,setError]=useState(false);
 const issue=async()=>{
  setBusy(true);setError(false);
  try{
   const res=await fetch('/api/admin/partners/'+encodeURIComponent(id)+'/invite',{
    method:'POST',credentials:'same-origin',headers:{'X-BQ-Admin':'1'}
   });
   if(res.status===401){window.location.assign('/admin/login');return}
   if(!res.ok)throw Error('Failed');
   const json=await res.json() as {code:string;phone:string};
   setInvite(json);setCopied(false);
  }catch{setError(true)}finally{setBusy(false)}
 };
 const copy=async()=>{
  if(!invite)return;
  try{await navigator.clipboard.writeText(invite.code);setCopied(true)}catch{setCopied(false)}
 };
 return <div className="bq-market-overlay" onPointerDown={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}>
  <section className="bq-market-sheet bq-offer-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-invite-title">
   <div className="bq-market-sheet-head"><div><h2 id="bq-invite-title">{t('title')}</h2><small>{name}</small></div>
    <button type="button" aria-label={t('close')} onClick={onClose} disabled={busy}><X size={19}/></button></div>
   <div className="bq-offers-body">
    <p className="bq-offers-subtitle">{t('description')}</p>
    <p className="bq-market-notice"><ShieldCheck size={18}/>{t('security')}</p>
    {!active?<p className="bq-market-error">{t('notApproved')}</p>:!invite?
     <button type="button" className="bq-market-add" disabled={busy} onClick={issue}><KeyRound size={17}/>{t('issue')}</button>:
     <div style={{display:'grid',gap:12}}>
      <p><strong>{t('phone')}:</strong> {invite.phone}</p>
      <label style={{display:'grid',gap:7,fontSize:12,fontWeight:700}}>{t('code')}
       <input type="text" readOnly value={invite.code} onFocus={e=>e.target.select()}
        style={{width:'100%',padding:'12px',borderRadius:12,border:'1px solid var(--border)',fontFamily:'monospace',fontSize:12,letterSpacing:'.02em',background:'var(--surface)',color:'var(--ink)'}}/>
      </label>
      <button type="button" className="bq-market-add" onClick={copy}>{copied?<Check size={16}/>:<Copy size={16}/>} {t(copied?'copied':'copy')}</button>
      <Link href="/partner/login" target="_blank" rel="noopener noreferrer">{t('login')}</Link>
     </div>}
    {error&&<p role="alert" className="bq-market-error">{t('error')}</p>}
   </div>
  </section>
 </div>;
}
