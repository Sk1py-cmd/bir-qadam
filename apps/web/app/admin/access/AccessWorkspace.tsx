'use client';

import {useCallback,useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,CheckCircle2,ChevronDown,KeyRound,MapPinned,Plus,ShieldCheck,Trash2,UsersRound,X} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import {UZ_REGIONS} from '../../lib/uzbekistan-locations';
import './access-workspace.css';

type Account={id:string;name:string;phone:string|null};
type Assignment={
 id:string;adminId:string;regionCode:string;
 canManagePartners:boolean;canReviewApplications:boolean;createdAt:string;
};
const translations={
 uz:{
  back:'Boshqaruv paneli',eyebrow:'BIR QADAM / RUXSATLAR',title:'Administratorlar va hududlar',
  description:'Kim qaysi hududni boshqarishini aniq belgilang. Ruxsatsiz hududlarga kirish serverda cheklanadi.',
  grant:'Hududga ruxsat berish',account:'Administrator',region:'Hudud',
  chooseAccount:'Administratorni tanlang',chooseRegion:'Hududni tanlang',
  partners:'Hamkorlarni boshqarish',applications:'Hamkorlik arizalarini ko‘rib chiqish',
  save:'Ruxsatni saqlash',saving:'Saqlanmoqda...',active:'Faol ruxsatlar',
  none:'Hozircha ruxsatlar yo‘q.',noAccounts:'Hozircha administrator hisoblari yo‘q.',
  revoke:'Bekor qilish',cancel:'Qaytish',confirm:'Ushbu hududga ruxsatni bekor qilasizmi?',
  success:'Ruxsat saqlandi.',revoked:'Ruxsat bekor qilindi.',network:'Server bilan aloqa yo‘q. Qayta urinib ko‘ring.',
  invalid:'Administrator, hudud va kamida bitta ruxsatni tanlang.',secure:'Faqat Super Admin',
  footer:'Har bir o‘zgarish tizimda saqlanadi. Tuman darajasidagi ruxsatlarni keyinroq qo‘shamiz.',
  tryAgain:'Qayta urinish',replacing:'Avvalgi ruxsat almashtiriladi.',
 },
 ru:{
  back:'К панели управления',eyebrow:'BIR QADAM / ДОСТУПЫ',title:'Администраторы и регионы',
  description:'Назначайте, кто управляет каким регионом. Доступ к чужим регионам блокируется на сервере.',
  grant:'Назначить регион',account:'Администратор',region:'Регион',
  chooseAccount:'Выберите администратора',chooseRegion:'Выберите регион',
  partners:'Управление партнёрами',applications:'Рассмотрение заявок партнёров',
  save:'Сохранить доступ',saving:'Сохраняем...',active:'Действующие разрешения',
  none:'Активных назначений пока нет.',noAccounts:'Учётных записей администраторов пока нет.',
  revoke:'Отозвать',cancel:'Отмена',confirm:'Отозвать доступ к этому региону?',
  success:'Права сохранены.',revoked:'Доступ отозван.',network:'Нет связи с сервером. Попробуйте ещё раз.',
  invalid:'Выберите администратора, регион и хотя бы одно право.',secure:'Только Super Admin',
  footer:'Изменения сохраняются в истории. Доступ на уровне районов добавим отдельно.',
  tryAgain:'Повторить',replacing:'Предыдущее назначение для региона будет заменено.',
 },
 en:{
  back:'Back to dashboard',eyebrow:'BIR QADAM / ACCESS',title:'Admins and regions',
  description:'Choose who can manage each region. Access to other regions is blocked by the server.',
  grant:'Grant region access',account:'Administrator',region:'Region',
  chooseAccount:'Select an administrator',chooseRegion:'Select a region',
  partners:'Manage partners',applications:'Review partner applications',
  save:'Save access',saving:'Saving...',active:'Active assignments',
  none:'No active grants yet.',noAccounts:'No administrator accounts yet.',
  revoke:'Revoke',cancel:'Cancel',confirm:'Revoke access to this region?',
  success:'Access saved.',revoked:'Access revoked.',network:'Cannot reach the server. Please retry.',
  invalid:'Select an administrator, region and at least one permission.',secure:'Super Admin only',
  footer:'Assignments are kept in the audit history. District-level access is planned separately.',
  tryAgain:'Try again',replacing:'This replaces the existing grant for this region.',
 }
} as const;

export default function AccessWorkspace(){
 const {locale}=useLanguage(),t=translations[locale];
 const [admins,setAdmins]=useState<Account[]>([]);
 const [grants,setGrants]=useState<Assignment[]>([]);
 const [adminId,setAdminId]=useState('');
 const [regionCode,setRegionCode]=useState('');
 const [managePartners,setManagePartners]=useState(true);
 const [reviewApplications,setReviewApplications]=useState(false);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [confirmId,setConfirmId]=useState<string|null>(null);

 const load=useCallback(async()=>{
  setLoading(true);setError('');
  try{
   const response=await fetch('/api/admin/access',{credentials:'same-origin',cache:'no-store'});
   if(response.status===403){setError(t.secure);return;}
   if(!response.ok)throw Error('Request failed');
   const result:unknown=await response.json();
   if(!result||typeof result!=='object'||!('admins' in result)||!('assignments' in result))throw Error('Invalid data');
   const data=result as {admins:Account[];assignments:Assignment[]};
   if(!Array.isArray(data.admins)||!Array.isArray(data.assignments))throw Error('Invalid data');
   setAdmins(data.admins);setGrants(data.assignments);
  }catch{setError(t.network);}
  finally{setLoading(false);}
 },[t.network,t.secure]);
 useEffect(()=>{void load();},[load]);
 const regionName=(code:string)=>UZ_REGIONS.find(item=>item.id===code)?.[locale]||code;
 const accountName=(id:string)=>{const a=admins.find(item=>item.id===id);return a?.name||a?.phone||id;};
 const send=async(body:unknown,method:'POST'|'PATCH')=>{
  const response=await fetch('/api/admin/access',{
   method,credentials:'same-origin',
   headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
   body:JSON.stringify(body),
  });
  if(!response.ok)throw Error('Request failed');
 };
 const grant=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(busy)return;
  if(!adminId||!regionCode||!(managePartners||reviewApplications)){setError(t.invalid);return;}
  setBusy(true);setError('');setNotice('');
  try{
   await send({adminId,regionCode,canManagePartners:managePartners,canReviewApplications:reviewApplications},'POST');
   await load();
   setNotice(t.success);
  }catch{setError(t.network);}
  finally{setBusy(false);}
 };
 const revoke=async(id:string)=>{
  if(busy)return;
  if(confirmId!==id){setConfirmId(id);return;}
  setBusy(true);setError('');setNotice('');
  try{await send({assignmentId:id},'PATCH');await load();setNotice(t.revoked);setConfirmId(null);}
  catch{setError(t.network);}
  finally{setBusy(false);}
 };

 return <main className="bq-access">
  <div className="bq-access-inner">
   <Link className="bq-access-back" href="/admin"><ArrowLeft size={18}/>{t.back}</Link>
   <header className="bq-access-hero">
    <span className="bq-access-eyebrow"><span/>{t.eyebrow}</span>
    <div className="bq-access-h1">
     <div><h1>{t.title}</h1><p>{t.description}</p></div>
     <span className="bq-access-secure"><ShieldCheck size={17}/>{t.secure}</span>
    </div>
   </header>
   {error&&<p className="bq-access-alert" role="alert">{error}</p>}
   {notice&&<p className="bq-access-success" role="status"><CheckCircle2 size={17}/>{notice}</p>}
   <div className="bq-access-grid">
    <section className="bq-access-card">
     <div className="bq-access-card-head"><span className="bq-access-icon"><Plus size={21}/></span><h2>{t.grant}</h2></div>
     <form className="bq-access-form" onSubmit={grant}>
      <label>{t.account}<span className="bq-access-select">
       <select required value={adminId} onChange={e=>setAdminId(e.target.value)} disabled={busy||loading}>
        <option value="" disabled>{t.chooseAccount}</option>
        {admins.map(a=><option key={a.id} value={a.id}>{a.name}{a.phone?' · '+a.phone:''}</option>)}
       </select><ChevronDown size={16}/></span></label>
      <label>{t.region}<span className="bq-access-select">
       <select required value={regionCode} onChange={e=>setRegionCode(e.target.value)} disabled={busy||loading}>
        <option value="" disabled>{t.chooseRegion}</option>
        {UZ_REGIONS.map(region=><option key={region.id} value={region.id}>{region[locale]}</option>)}
       </select><ChevronDown size={16}/></span></label>
      <div className="bq-access-permissions">
       <label><input type="checkbox" checked={managePartners} onChange={e=>setManagePartners(e.target.checked)} disabled={busy}/><span>{t.partners}</span></label>
       <label><input type="checkbox" checked={reviewApplications} onChange={e=>setReviewApplications(e.target.checked)} disabled={busy}/><span>{t.applications}</span></label>
      </div>
      <p className="bq-access-note">{t.replacing}</p>
      <button type="submit" className="bq-access-button" disabled={busy||loading||admins.length===0}>
       {busy?t.saving:t.save}<ShieldCheck size={18}/></button>
      {!loading&&admins.length===0&&<p className="bq-access-muted">{t.noAccounts}</p>}
     </form>
    </section>
    <section className="bq-access-card">
     <div className="bq-access-card-head"><span className="bq-access-icon"><UsersRound size={21}/></span><h2>{t.active}</h2></div>
     {loading?<p className="bq-access-muted">…</p>:grants.length===0?<p className="bq-access-muted">{t.none}</p>:
      <div className="bq-access-grants">{grants.map(g=><article className="bq-access-grant" key={g.id}>
       <div className="bq-access-grant-head"><span className="bq-access-user"><UsersRound size={17}/></span><div><strong>{accountName(g.adminId)}</strong><span><MapPinned size={13}/>{regionName(g.regionCode)}</span></div></div>
       <div className="bq-access-tags">{g.canManagePartners&&<span>{t.partners}</span>}{g.canReviewApplications&&<span>{t.applications}</span>}</div>
       {confirmId===g.id?<div className="bq-access-confirm">
        <p>{t.confirm}</p>
        <button disabled={busy} onClick={()=>void revoke(g.id)}>{t.revoke}</button>
        <button disabled={busy} onClick={()=>setConfirmId(null)}>{t.cancel}</button>
       </div>:<button className="bq-access-revoke" disabled={busy} onClick={()=>setConfirmId(g.id)}><Trash2 size={14}/>{t.revoke}</button>}
      </article>)}</div>}
    </section>
   </div>
   <footer className="bq-access-footer"><KeyRound size={15}/>{t.footer}</footer>
  </div>
 </main>;
}
