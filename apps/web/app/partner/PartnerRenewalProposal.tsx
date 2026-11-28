'use client';
import {useEffect,useState} from 'react';
import {FileCheck2,ShieldCheck} from 'lucide-react';
type L='ru'|'uz'|'en';
type Renewal={id:string;partnerId:string;commissionBps:number;monthlyFeeUzs:string;connectionFeeUzs:string;contractMonths:number;createdAt:string};
const words={
 ru:{title:'Предложение продления',note:'Новый тариф не действует, пока вы не подтвердите его.',commission:'Комиссия',monthly:'Абонплата',connection:'Подключение',months:'Срок договора',monthUnit:'мес.',agree:'Я ознакомился с новыми условиями',accept:'Принять условия',decline:'Отклонить',done:'Ответ сохранён',error:'Не удалось сохранить ответ. Попробуйте снова.',noPayment:'Подтверждение не запускает автоматическое списание денег.'},
 uz:{title:'Muddatni uzaytirish taklifi',note:'Siz tasdiqlamaguningizcha yangi tarif kuchga kirmaydi.',commission:'Komissiya',monthly:'Oylik to‘lov',connection:'Ulanish',months:'Shartnoma muddati',monthUnit:'oy',agree:'Yangi shartlarni o‘qidim',accept:'Qabul qilish',decline:'Rad etish',done:'Javob saqlandi',error:'Javobni saqlab bo‘lmadi. Qayta urinib ko‘ring.',noPayment:'Tasdiqlash avtomatik pul yechmaydi.'},
 en:{title:'Renewal proposal',note:'New rates do not apply until you accept.',commission:'Commission',monthly:'Monthly fee',connection:'Connection fee',months:'Contract duration',monthUnit:'months',agree:'I have read and agree to the new terms',accept:'Accept terms',decline:'Decline',done:'Response saved',error:'Could not save response. Try again.',noPayment:'Acceptance does not authorize automatic payment collection.'}
} as const;
export default function PartnerRenewalProposal({partnerId,locale}:{partnerId:string;locale:L}){
 const t=words[locale];const [proposal,setProposal]=useState<Renewal|null>(null);
 const [checked,setChecked]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
 useEffect(()=>{const ac=new AbortController();void fetch('/api/partner/renewals',{credentials:'same-origin',cache:'no-store',signal:ac.signal})
  .then(r=>r.ok?r.json():null).then(data=>{if(data?.data)setProposal((data.data as Renewal[]).find(row=>row.partnerId===partnerId)??null)}).catch(()=>{});
  return()=>ac.abort();},[partnerId]);
 async function respond(accept:boolean){
  if(busy||(accept&&!checked)||!proposal)return;
  setBusy(true);setError('');
  try{
   const r=await fetch('/api/partner/renewals',{method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','x-bq-partner':'1'},body:JSON.stringify({proposalId:proposal.id,accept})});
   if(!r.ok)throw Error('respond');
   setProposal(null);setDone(true);
  }catch{setError(t.error)}finally{setBusy(false)}
 }
 if(!proposal)return done?<p role="status">{t.done}</p>:null;
 return <section style={{border:'1px solid var(--border,#dce2d7)',borderRadius:14,padding:16,marginTop:14,display:'grid',gap:9}} aria-label={t.title}>
  <strong style={{display:'flex',gap:7,alignItems:'center'}}><FileCheck2 size={18}/>{t.title}</strong>
  <small>{t.note}</small>
  <div>{t.commission}: <b>{proposal.commissionBps/100}%</b></div>
  <div>{t.monthly}: <b>{Number(proposal.monthlyFeeUzs).toLocaleString(locale)} UZS</b></div>
  <div>{t.connection}: <b>{Number(proposal.connectionFeeUzs).toLocaleString(locale)} UZS</b></div>
  <div>{t.months}: <b>{proposal.contractMonths} {t.monthUnit}</b></div>
  <label style={{display:'flex',gap:9,fontSize:12,alignItems:'center'}}><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{t.agree}</label>
  <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
   <button type="button" onClick={()=>void respond(true)} disabled={busy||!checked} style={{padding:'10px 14px',background:'#c8f219',border:0,borderRadius:10,color:'#17210d',fontWeight:700,opacity:checked?1:.5}}><ShieldCheck size={15}/>{t.accept}</button>
   <button type="button" onClick={()=>void respond(false)} disabled={busy} style={{padding:'10px 14px',borderRadius:10,border:'1px solid #ccc',background:'transparent'}}>{t.decline}</button>
  </div>
  <small>{t.noPayment}</small>
  {error&&<p role="alert" style={{color:'#a33'}}>{error}</p>}
 </section>;
}
