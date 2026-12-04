'use client';
import {useEffect,useState} from 'react';
import {BellRing,CheckCircle2,ShieldCheck} from 'lucide-react';
type Locale='ru'|'uz'|'en';
type PartnerReminder={id:string;partnerId:string;eventType:string;deadlineAt:string};
type Agreement={id:string;name:string;active:boolean;trialDays:number|null;commissionBps:number|null;monthlyFeeUzs:string|null;connectionFeeUzs:string|null;contractMonths:number|null;trialEndsAt:string|null;contractEndsAt:string|null;consentConfirmedAt:string|null};
const tr={
 ru:{title:'Мой тариф',trial:'Бесплатно до',comm:'Комиссия после акции',monthly:'Абонплата',connection:'Подключение',term:'Срок договора',months:'мес.',confirm:'Подтверждаю указанные условия',save:'Подтвердить тариф',confirmed:'Условия подтверждены',expired:'Бесплатный период закончился',soon:'Бесплатный период скоро закончится',before:'Осталось дней',notConfigured:'Условия ещё не настроены администратором',decl:'Подтверждение сохраняется в истории. Оно не разрешает автоматические списания.',error:'Не удалось подтвердить. Попробуйте снова.',none:'После активации будет доступен тариф'},
 uz:{title:'Mening tarifim',trial:'Bepul muddatgacha',comm:'Aksiyadan keyin komissiya',monthly:'Oylik to‘lov',connection:'Ulanish',term:'Shartnoma muddati',months:'oy',confirm:'Ko‘rsatilgan shartlarni tasdiqlayman',save:'Tarifni tasdiqlash',confirmed:'Shartlar tasdiqlandi',expired:'Bepul davr tugadi',soon:'Bepul davr yaqin orada tugaydi',before:'Qolgan kun',notConfigured:'Shartlar hali belgilanmagan',decl:'Tasdiq tarixda saqlanadi. Avtomatik to‘lovga ruxsat bermaydi.',error:'Tasdiqlab bo‘lmadi. Qayta urinib ko‘ring.',none:'Faollashtirilgandan so‘ng tarif ko‘rinadi'},
 en:{title:'My rate',trial:'Free until',comm:'Commission after trial',monthly:'Monthly fee',connection:'Connection fee',term:'Contract term',months:'months',confirm:'I agree to the displayed terms',save:'Confirm agreement',confirmed:'Agreement confirmed',expired:'Free trial has ended',soon:'Free trial ending soon',before:'Days left',notConfigured:'Terms not configured yet',decl:'Confirmation is audited and does not authorize automatic payments.',error:'Could not confirm. Please retry.',none:'Terms appear after activation'}
} as const;
export default function PartnerTermsConfirmation({partnerId,locale}:{partnerId:string;locale:Locale}){
 const t=tr[locale];const [item,setItem]=useState<Agreement|null>(null);
 const [reminders,setReminders]=useState<PartnerReminder[]>([]);
 const [checked,setChecked]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{const ac=new AbortController();void fetch('/api/partner/terms',{cache:'no-store',credentials:'same-origin',signal:ac.signal})
  .then(r=>r.ok?r.json():null).then(x=>{if(x?.data)setItem((x.data as Agreement[]).find(p=>p.id===partnerId)??null)}).catch(()=>{});
  void fetch('/api/partner/notifications',{cache:'no-store',credentials:'same-origin',signal:ac.signal})
   .then(r=>r.ok?r.json():null).then(v=>{if(v?.data)setReminders((v.data as PartnerReminder[]).filter(n=>n.partnerId===partnerId))}).catch(()=>{});
  return()=>ac.abort()},[partnerId]);
 if(!item)return null;
 if(item.trialDays===null||item.commissionBps===null)return <div className="bq-terms-partner-consent">{t.notConfigured}</div>;
 const days=item.trialEndsAt?Math.ceil((Date.parse(item.trialEndsAt)-Date.now())/86400000):null;
 const formatted=item.trialEndsAt?new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'Asia/Tashkent'}).format(new Date(item.trialEndsAt)):'—';
 async function confirm(){
  if(!checked||busy)return;setBusy(true);setError('');
  try{
   const r=await fetch('/api/partner/terms',{method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','x-bq-partner':'1'},body:JSON.stringify({partnerId,accept:true})});
   if(!r.ok)throw Error('confirm');
   setItem(current=>current?{...current,consentConfirmedAt:new Date().toISOString()}:current);
  }catch{setError(t.error)}finally{setBusy(false)}
 }
 return <section className="bq-terms-partner-consent" style={{border:'1px solid var(--border,#dedede)',borderRadius:14,padding:14,marginTop:14,display:'grid',gap:9}}>
  <strong style={{display:'flex',gap:7,alignItems:'center'}}><ShieldCheck size={16}/>{t.title}</strong>
  {item.trialDays>0&&<span style={{fontSize:13}}>{t.trial}: <b>{formatted}</b></span>}
  {item.trialDays>0&&days!==null&&days<=7&&<span role="status" style={{fontSize:12,color:'#9b5d18',display:'flex',gap:6}}><BellRing size={15}/>{days<0?t.expired:t.soon+' · '+t.before+': '+days}</span>}
  {reminders.length>0&&<div role="status" style={{display:'grid',gap:5}}>{reminders.slice(0,3).map(n=><span key={n.id} style={{fontSize:12,color:'#9b5d18',display:'flex',gap:7}}><BellRing size={14}/>{n.eventType.replaceAll('_',' ')} · {new Intl.DateTimeFormat(locale==='uz'?'en-GB':locale,{dateStyle:'medium',timeZone:'Asia/Tashkent'}).format(new Date(n.deadlineAt))}</span>)}</div>}
  <span>{t.comm}: <b>{item.commissionBps/100}%</b></span>
  <span>{t.monthly}: <b>{Number(item.monthlyFeeUzs).toLocaleString(locale)} UZS</b></span>
  <span>{t.connection}: <b>{Number(item.connectionFeeUzs).toLocaleString(locale)} UZS</b></span>
  <span>{t.term}: <b>{item.contractMonths} {t.months}</b></span>
  {item.consentConfirmedAt?<p role="status" style={{display:'flex',gap:6,alignItems:'center'}}><CheckCircle2 size={16}/>{t.confirmed}</p>:
    item.active?<><label style={{display:'flex',alignItems:'center',gap:8,fontSize:13}}><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{t.confirm}</label>
    <button type="button" disabled={!checked||busy} onClick={()=>void confirm()} style={{borderRadius:10,padding:'12px 16px',background:'#c8f219',border:0,color:'#17210d',cursor:checked?'pointer':'not-allowed',opacity:checked?1:.5,fontWeight:700}}>{t.save}</button>
    </>:<p>{t.none}</p>}
  <small style={{opacity:.75,lineHeight:1.5}}>{t.decl}</small>
  {error&&<span role="alert" style={{color:'#a33'}}>{error}</span>}
 </section>;
}
