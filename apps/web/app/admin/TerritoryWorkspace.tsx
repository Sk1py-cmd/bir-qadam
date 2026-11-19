'use client';
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,MapPinned,ShieldCheck,Trash2,Plus,RefreshCw} from 'lucide-react';
import {useLanguage} from '../components/Language';
import {UZ_REGIONS,UZ_PLACES} from '../lib/uzbekistan-locations';
import './territories.css';

type Account={id:string;name:string;phone:string};
type Grant={id:string;adminId:string;adminName:string|null;adminPhone:string|null;regionCode:string;districtCode:string|null;canReviewApplications:boolean;canManagePartners:boolean;canManageLocalPrices:boolean;createdAt:string};
const wording={
 title:{ru:'Доступ по регионам',uz:'Hududiy ruxsatlar',en:'Regional permissions'},
 subtitle:{ru:'Назначайте администраторов на область или район и выдавайте только нужные права.',uz:'Administratorlarga viloyat yoki tumanni belgilang va faqat kerakli huquqlarni bering.',en:'Assign administrators to regions or districts with explicit permissions.'},
 back:{ru:'Панель управления',uz:'Boshqaruv paneli',en:'Dashboard'},
 administrator:{ru:'Администратор',uz:'Administrator',en:'Administrator'},
 region:{ru:'Область',uz:'Viloyat',en:'Region'},
 district:{ru:'Район / город (вся область, если не выбран)',uz:'Tuman / shahar (tanlanmasa butun viloyat)',en:'District / city (blank means entire region)'},
 entire:{ru:'Вся область',uz:'Butun viloyat',en:'Entire region'},
 review:{ru:'Рассмотрение заявок',uz:'Arizalarni tekshirish',en:'Review applications'},
 partners:{ru:'Управление партнёрами',uz:'Hamkorlarni boshqarish',en:'Manage partners'},
 pricing:{ru:'Изменение местных тарифов',uz:'Mahalliy narxlarni o‘zgartirish',en:'Edit local pricing'},
 save:{ru:'Выдать доступ',uz:'Ruxsat berish',en:'Grant access'},
 granted:{ru:'Назначенные права',uz:'Berilgan huquqlar',en:'Active permissions'},
 remove:{ru:'Отозвать',uz:'Bekor qilish',en:'Revoke'},
 refresh:{ru:'Обновить',uz:'Yangilash',en:'Refresh'},
 empty:{ru:'Назначений пока нет',uz:'Hozircha ruxsatlar yo‘q',en:'No assignments yet'},
 noAccounts:{ru:'Сначала создайте обычного администратора с паролем. Аккаунты без доступа не отображаются.',uz:'Avval parolli administrator yarating. Ruxsatsiz hisoblar ko‘rinmaydi.',en:'Create an administrator with credentials first.'},
 failed:{ru:'Не удалось выполнить операцию. Проверьте данные и соединение.',uz:'Amal bajarilmadi. Ma’lumot va ulanishni tekshiring.',en:'Operation failed. Check data and connectivity.'},
 select:{ru:'Выберите…',uz:'Tanlang…',en:'Select…'},
 confirmation:{ru:'Отозвать доступ администратора к этой территории?',uz:'Bu hududga ruxsat bekor qilinsinmi?',en:'Revoke the administrator’s access to this territory?'},
 createAccount:{ru:'Создать администратора',uz:'Administrator yaratish',en:'Create administrator'},
 accountName:{ru:'Имя сотрудника',uz:'Xodim ismi',en:'Staff name'},
 accountPhone:{ru:'Телефон (+998)',uz:'Telefon (+998)',en:'Phone (+998)'},
 accountPassword:{ru:'Пароль (не менее 14 символов)',uz:'Parol (kamida 14 belgi)',en:'Password (at least 14 characters)'},
 accountHint:{ru:'После создания назначьте область и права. Пароль передайте сотруднику по защищённому каналу.',uz:'Keyin hudud va ruxsatlarni belgilang. Parolni xavfsiz yuboring.',en:'Assign territory after creation. Share the password securely.'},
 accountDone:{ru:'Администратор создан. Теперь назначьте ему регион.',uz:'Administrator yaratildi. Endi hudud belgilang.',en:'Administrator created. Assign a territory.'}
} as const;

export default function TerritoryWorkspace(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof wording)=>wording[key][locale];
 const [accounts,setAccounts]=useState<Account[]>([]);
 const [staffName,setStaffName]=useState('');
 const [staffPhone,setStaffPhone]=useState('');
 const [staffPassword,setStaffPassword]=useState('');
 const [accountMessage,setAccountMessage]=useState('');
 const [grants,setGrants]=useState<Grant[]>([]);
 const [adminId,setAdminId]=useState('');
 const [regionCode,setRegionCode]=useState('');
 const [districtCode,setDistrictCode]=useState('');
 const [review,setReview]=useState(true);
 const [manage,setManage]=useState(true);
 const [pricing,setPricing]=useState(false);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const load=useCallback(async()=>{
  const [accountsResponse,grantsResponse]=await Promise.all([
   fetch('/api/admin/admin-accounts',{credentials:'same-origin',cache:'no-store'}),
   fetch('/api/admin/territories',{credentials:'same-origin',cache:'no-store'})
  ]);
  if(accountsResponse.status===401||grantsResponse.status===401){window.location.assign('/admin/login');return}
  if(!accountsResponse.ok||!grantsResponse.ok)throw Error('load');
  const [a,g]=await Promise.all([accountsResponse.json(),grantsResponse.json()]);
  setAccounts(a.data);setGrants(g.data);
 },[]);
 useEffect(()=>{load().catch(()=>setError('failed')).finally(()=>setLoading(false))},[load]);
 const createStaff=async()=>{
  if(busy||staffName.trim().length<2||!/^\+998\d{9}$/.test(staffPhone)||staffPassword.length<14)return;
  setBusy(true);setError('');setAccountMessage('');
  try{
   const response=await fetch('/api/admin/admin-accounts',{method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({name:staffName.trim(),phone:staffPhone,password:staffPassword})});
   if(!response.ok)throw Error('create');
   const data=await response.json() as {id:string};
   setStaffPassword('');setStaffName('');setStaffPhone('');
   await load();setAdminId(data.id);setAccountMessage('accountDone');
  }catch{setError('failed')}finally{setBusy(false)}
 };
 const assign=async()=>{
  if(!adminId||!regionCode||(!review&&!manage&&!pricing)||busy)return;
  setBusy(true);setError('');
  try{
   const res=await fetch('/api/admin/territories',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({adminId,regionCode,districtCode:districtCode||null,canReviewApplications:review,canManagePartners:manage,canManageLocalPrices:pricing})});
   if(!res.ok)throw Error('grant');
   await load();
  }catch{setError('failed')}finally{setBusy(false)}
 };
 const revoke=async(id:string)=>{
  if(busy||!window.confirm(t('confirmation')))return;
  setBusy(true);setError('');
  try{
   const res=await fetch('/api/admin/territories/'+id,{method:'DELETE',credentials:'same-origin',headers:{'X-BQ-Admin':'1'}});
   if(!res.ok)throw Error('revoke');
   await load();
  }catch{setError('failed')}finally{setBusy(false)}
 };
 const location=(r:string,d:string|null)=>{
  const region=UZ_REGIONS.find(x=>x.id===r);
  const district=UZ_PLACES.find(x=>x.id===d);
  return [region?.[locale]||r,district?(locale==='uz'?district.uz:district.en):t('entire')].join(' · ');
 };
 return <main className="bq-territories">
  <Link className="bq-territories-back" href="/admin"><ArrowLeft size={17}/>{t('back')}</Link>
  <header><div className="bq-territories-eyebrow"><MapPinned size={17}/> BIR QADAM / ADMIN</div>
   <h1>{t('title')}</h1><p>{t('subtitle')}</p></header>
  <div className="bq-territories-grid">
   <section className="bq-territories-panel">
    <h2><Plus size={18}/>{t('createAccount')}</h2>
    <label>{t('accountName')}<input type="text" autoComplete="name" maxLength={100} value={staffName} onChange={e=>setStaffName(e.target.value)}/></label>
    <label>{t('accountPhone')}<input type="tel" autoComplete="tel" placeholder="+998901234567" maxLength={13} value={staffPhone} onChange={e=>setStaffPhone(e.target.value)}/></label>
    <label>{t('accountPassword')}<input type="password" autoComplete="new-password" minLength={14} maxLength={256} value={staffPassword} onChange={e=>setStaffPassword(e.target.value)}/></label>
    <p className="bq-territories-muted">{t('accountHint')}</p>
    <button type="button" disabled={busy||staffName.trim().length<2||!/^\+998\d{9}$/.test(staffPhone)||staffPassword.length<14} onClick={createStaff}>{t('createAccount')}</button>
    {accountMessage&&<p role="status" className="bq-territories-muted">{t('accountDone')}</p>}
    {error&&<p role="alert" className="bq-territories-error">{t('failed')}</p>}
   </section>
   <section className="bq-territories-panel">
    <h2><Plus size={18}/>{t('save')}</h2>
    <label>{t('administrator')}<select value={adminId} onChange={e=>setAdminId(e.target.value)}>
     <option value="">{t('select')}</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name} · {a.phone}</option>)}
    </select></label>
    {!loading&&accounts.length===0&&<p className="bq-territories-muted">{t('noAccounts')}</p>}
    <label>{t('region')}<select value={regionCode} onChange={e=>{setRegionCode(e.target.value);setDistrictCode('')}}>
     <option value="">{t('select')}</option>{UZ_REGIONS.map(r=><option value={r.id} key={r.id}>{r[locale]}</option>)}
    </select></label>
    <label>{t('district')}<select disabled={!regionCode} value={districtCode} onChange={e=>setDistrictCode(e.target.value)}>
     <option value="">{t('entire')}</option>{UZ_PLACES.filter(x=>x.region===regionCode).map(p=><option key={p.id} value={p.id}>{locale==='uz'?p.uz:p.en}</option>)}
    </select></label>
    <fieldset><legend>{locale==='ru'?'Разрешения':locale==='uz'?'Ruxsatlar':'Permissions'}</legend>
     <label className="bq-territories-check"><input type="checkbox" checked={review} onChange={e=>setReview(e.target.checked)}/>{t('review')}</label>
     <label className="bq-territories-check"><input type="checkbox" checked={manage} onChange={e=>setManage(e.target.checked)}/>{t('partners')}</label>
     <label className="bq-territories-check"><input type="checkbox" checked={pricing} onChange={e=>setPricing(e.target.checked)}/>{t('pricing')}</label>
    </fieldset>
    <button type="button" onClick={assign} disabled={busy||!adminId||!regionCode||(!review&&!manage&&!pricing)}>{t('save')}</button>
    {error&&<p role="alert" className="bq-territories-error">{t('failed')}</p>}
   </section>
   <section className="bq-territories-panel">
    <div className="bq-territories-panel-head"><h2><ShieldCheck size={18}/>{t('granted')}</h2>
     <button type="button" className="bq-territories-refresh" onClick={()=>load().catch(()=>setError('failed'))} disabled={busy}><RefreshCw size={16}/>{t('refresh')}</button></div>
    {loading?<p>…</p>:grants.length===0?<p className="bq-territories-muted">{t('empty')}</p>:
     <div className="bq-territories-list">{grants.map(g=><article key={g.id}>
      <strong>{g.adminName||g.adminPhone||g.adminId}</strong>
      <p>{location(g.regionCode,g.districtCode)}</p>
      <div className="bq-territories-tags">
       {g.canReviewApplications&&<span>{t('review')}</span>}
       {g.canManagePartners&&<span>{t('partners')}</span>}
       {g.canManageLocalPrices&&<span>{t('pricing')}</span>}
      </div>
      <button type="button" onClick={()=>revoke(g.id)} disabled={busy}><Trash2 size={15}/>{t('remove')}</button>
     </article>)}</div>}
   </section>
  </div>
 </main>;
}
