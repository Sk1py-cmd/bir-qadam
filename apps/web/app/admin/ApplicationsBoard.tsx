'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Check,ClipboardList,Clock3,Handshake,LockKeyhole,MapPin,Phone,RefreshCw,ShieldCheck,Search,ExternalLink,X} from 'lucide-react';
import {useLanguage} from '../components/Language';
import {UZ_REGIONS,UZ_PLACES,placeLabel} from '../lib/uzbekistan-locations';
import './applications.css';

type Application={id:string;name:string;contactName:string;phone:string;kind:string;category:string;city:string;regionCode:string|null;districtCode:string|null;address:string;description:string;status:'pending'|'approved'|'rejected';note:string|null;createdAt:string;reviewedAt:string|null;partnerId:string|null;isPublished:boolean;canPublish:boolean;hasPhoto:boolean;media:{id:string;role:'logo'|'cover'|'gallery';position:number}[]};
const copy={
 title:{ru:'Заявки партнёров',uz:'Hamkorlik arizalari',en:'Partner applications'},
 subtitle:{ru:'Проверяйте новые заявки перед подключением компаний и специалистов.',uz:'Korxona va mutaxassislarni ulashdan oldin arizalarni tekshiring.',en:'Review new applications before onboarding businesses and professionals.'},
 back:{ru:'Центр управления',uz:'Boshqaruv markazi',en:'Control center'},
 preview:{ru:'Просмотр без реальных данных',uz:'Haqiqiy ma’lumotlarsiz namoyish',en:'Demo without real data'},
 secure:{ru:'Только для администраторов',uz:'Faqat administratorlar uchun',en:'Administrators only'},
 all:{ru:'Все',uz:'Barchasi',en:'All'},
 pending:{ru:'На рассмотрении',uz:'Ko‘rib chiqilmoqda',en:'Pending'},
 approved:{ru:'Одобрено',uz:'Tasdiqlangan',en:'Approved'},
 rejected:{ru:'Отклонено',uz:'Rad etilgan',en:'Rejected'},
 total:{ru:'Всего заявок',uz:'Jami arizalar',en:'All applications'},
 waiting:{ru:'Ожидают решения',uz:'Qarorni kutmoqda',en:'Awaiting decision'},
 done:{ru:'Одобрены',uz:'Tasdiqlangan',en:'Approved'},
 empty:{ru:'Заявок пока нет',uz:'Hozircha arizalar yo‘q',en:'No applications yet'},
 emptyDescription:{ru:'Когда предприниматели отправят анкету, заявки появятся здесь.',uz:'Tadbirkorlar anketa yuborganda, arizalar shu yerda ko‘rinadi.',en:'New submissions will appear here.'},
 refresh:{ru:'Обновить',uz:'Yangilash',en:'Refresh'},
 review:{ru:'Рассмотреть',uz:'Ko‘rib chiqish',en:'Review'},
 view:{ru:'Просмотреть',uz:'Ko‘rish',en:'View'},
 approve:{ru:'Одобрить',uz:'Tasdiqlash',en:'Approve'},
 reject:{ru:'Отклонить',uz:'Rad etish',en:'Reject'},
 cancel:{ru:'Закрыть',uz:'Yopish',en:'Close'},
 note:{ru:'Комментарий администратора (необязательно)',uz:'Administrator izohi (ixtiyoriy)',en:'Administrator note (optional)'},
 created:{ru:'Отправлено',uz:'Yuborildi',en:'Submitted'},
 contact:{ru:'Контактное лицо',uz:'Mas’ul shaxs',en:'Contact person'},
 phone:{ru:'Телефон',uz:'Telefon',en:'Phone'},
 description:{ru:'Описание',uz:'Tavsif',en:'Description'},
 photo:{ru:'Фото партнёра',uz:'Hamkor rasmi',en:'Partner photo'},
 gallery:{ru:'Галерея фотографий',uz:'Rasmlar galereyasi',en:'Photo gallery'},
 location:{ru:'Адрес',uz:'Manzil',en:'Address'},
 important:{ru:'Одобрение создаёт неактивный профиль партнёра. Для публикации его необходимо активировать отдельно.',uz:'Tasdiqlash nofaol hamkor profilini yaratadi. E’lon qilish uchun uni alohida faollashtirish kerak.',en:'Approving creates an inactive partner. You must activate the profile separately to publish it.'},
 login:{ru:'Войти',uz:'Kirish',en:'Sign in'},
 error:{ru:'Не удалось загрузить или сохранить заявку.',uz:'Arizani yuklash yoki saqlash imkonsiz.',en:'Could not load or save the application.'},
 store:{ru:'Магазин',uz:'Do‘kon',en:'Shop'},
 restaurant:{ru:'Ресторан / кафе',uz:'Restoran / kafe',en:'Restaurant / café'},
 hotel:{ru:'Гостиница',uz:'Mehmonxona',en:'Hotel'},
 service:{ru:'Услуги',uz:'Xizmatlar',en:'Services'},
 other:{ru:'Другое',uz:'Boshqa',en:'Other'},
 barber:{ru:'Парикмахерская',uz:'Sartaroshxona',en:'Barber'},
 beauty:{ru:'Салон красоты',uz:'Go‘zallik saloni',en:'Beauty salon'},
 plumber:{ru:'Сантехник',uz:'Santexnik',en:'Plumber'},
 electrician:{ru:'Электрик',uz:'Elektrik',en:'Electrician'},
 installer:{ru:'Монтажник',uz:'Montajchi',en:'Installer'},
 repairs:{ru:'Ремонт',uz:'Ta’mirlash',en:'Repairs'},
 automotive:{ru:'Автосервис',uz:'Avtoservis',en:'Auto service'},
 medical:{ru:'Медицина',uz:'Tibbiyot',en:'Healthcare'},
 delivery:{ru:'Доставка',uz:'Yetkazib berish',en:'Delivery'},
 cafe:{ru:'Кафе',uz:'Kafe',en:'Café'},
 search:{ru:'Поиск по названию, городу или телефону',uz:'Nomi, shahar yoki telefon bo‘yicha qidirish',en:'Search by name, city or phone'},
 publish:{ru:'Опубликовать партнёра',uz:'Hamkorni e’lon qilish',en:'Publish partner'},
 publishRestricted:{ru:'Публикация доступна только администратору с правом управления партнёрами в этом районе.',uz:'Nashr qilish huquqi faqat shu tumandagi hamkorlarni boshqaruvchi administratorga berilgan.',en:'Publishing requires permission to manage partners in this district.'},
 published:{ru:'Опубликован в каталоге',uz:'Katalogda e’lon qilingan',en:'Published in catalog'},
 unpublished:{ru:'Ожидает публикации',uz:'E’lon qilinishini kutmoqda',en:'Awaiting publication'},
 publishConfirm:{ru:'Опубликовать этого партнёра в открытом каталоге BIR QADAM?',uz:'Bu hamkorni BIR QADAM ochiq katalogida e’lon qilasizmi?',en:'Publish this partner in the public BIR QADAM catalog?'},
 viewPublic:{ru:'Открыть в каталоге',uz:'Katalogda ko‘rish',en:'View public listing'},
 managePartner:{ru:'Управление партнёрами',uz:'Hamkorlarni boshqarish',en:'Manage partners'},
 contactEmpty:{ru:'Контактные данные не указаны',uz:'Aloqa ma’lumotlari kiritilmagan',en:'Contact details not provided'},
 other_services:{ru:'Другие услуги',uz:'Boshqa xizmatlar',en:'Other services'}
} as const;

export default function ApplicationsBoard({preview=false}:{preview?:boolean}){
 const {locale}=useLanguage(),t=(k:keyof typeof copy)=>copy[k][locale];
 const districtName=(code:string|null)=>{const p=UZ_PLACES.find(x=>x.id===code);return p?placeLabel(p,locale):code??'';};
 const [rows,setRows]=useState<Application[]>([]);
 const [loading,setLoading]=useState(!preview);
 const [error,setError]=useState('');
 const [filter,setFilter]=useState('pending');
 const [search,setSearch]=useState('');
 const [selected,setSelected]=useState<Application|null>(null);
 const [note,setNote]=useState('');
 const [busy,setBusy]=useState(false);
 const label=(k:string)=>t((k in copy?k:'other') as keyof typeof copy);
 const refresh=useCallback(async()=>{
  if(preview)return;
  const res=await fetch('/api/admin/applications',{cache:'no-store',credentials:'same-origin'});
  if(res.status===401){window.location.assign('/admin/login');return}
  if(!res.ok)throw Error('Failed');
  const data=await res.json() as {data:Application[]};
  setRows(data.data);
 },[preview]);
 useEffect(()=>{
  if(preview)return;
  let active=true;
  refresh().catch(()=>{if(active)setError('error')}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[refresh,preview]);
 useEffect(()=>{
  if(!selected)return;
  const old=document.body.style.overflow;document.body.style.overflow='hidden';
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)setSelected(null)};
  window.addEventListener('keydown',onKey);
  return()=>{document.body.style.overflow=old;window.removeEventListener('keydown',onKey)};
 },[selected,busy]);
 const shown=useMemo(()=>rows.filter(x=>(filter==='all'||x.status===filter)&&
  [x.name,x.contactName,x.phone,x.city,x.category].join(' ').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())),[rows,filter,search]);
 const fmt=(d:string)=>new Intl.DateTimeFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ',{timeZone:'Asia/Tashkent',day:'2-digit',month:'short',year:'numeric'}).format(new Date(d));
 const publish=async()=>{
  if(!selected?.partnerId||selected.status!=='approved'||selected.isPublished||!selected.canPublish||busy||preview)return;
  if(!window.confirm(t('publishConfirm')))return;
  setBusy(true);setError('');
  try{
   const res=await fetch('/api/admin/partners/'+selected.partnerId,{method:'PATCH',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},body:JSON.stringify({active:true})});
   if(res.status===401){window.location.assign('/admin/login');return}
   if(!res.ok)throw Error('publish');
   await refresh();setSelected({...selected,isPublished:true});
  }catch{setError('error')}finally{setBusy(false)}
 };
 const decision=async(status:'approved'|'rejected')=>{
  if(!selected||busy||preview)return;
  setBusy(true);setError('');
  try{
   const res=await fetch('/api/admin/applications/'+selected.id,{method:'PATCH',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},body:JSON.stringify({status,note})});
   if(res.status===401){window.location.assign('/admin/login');return}
   if(!res.ok)throw Error('save');
   await refresh();setSelected(null);setNote('');
  }catch{setError('error')}finally{setBusy(false)}
 };
 return <main className="bq-appreview">
  <header className="bq-appreview-top"><Link href={preview?'/admin/demo':'/admin'}><ArrowLeft size={18}/>{t('back')}</Link></header>
  <div className="bq-appreview-inner">
   <div className="bq-appreview-eyebrow"><span/>{preview?t('preview'):t('secure')} / BIR QADAM</div>
   <div className="bq-appreview-heading"><div><h1>{t('title')}</h1><p>{t('subtitle')}</p></div>
    {preview?<Link className="bq-appreview-login" href="/admin/login"><LockKeyhole size={16}/>{t('login')}</Link>:
     <button className="bq-appreview-login" type="button" disabled={loading} onClick={()=>{setLoading(true);refresh().catch(()=>setError('error')).finally(()=>setLoading(false))}}><RefreshCw size={16}/>{t('refresh')}</button>}
   </div>
   <div className="bq-appreview-stats">
    {[{label:'total',value:rows.length,icon:ClipboardList},{label:'waiting',value:rows.filter(x=>x.status==='pending').length,icon:Clock3},{label:'done',value:rows.filter(x=>x.status==='approved').length,icon:Check}].map(({label,value,icon:Icon})=>
     <article key={label}><Icon size={20}/><strong>{preview?'—':value}</strong><span>{t(label as 'total'|'waiting'|'done')}</span></article>)}
   </div>
   <div className="bq-appreview-notice"><ShieldCheck size={19}/>{t('important')}</div>
   <section className="bq-appreview-panel">
    <div className="bq-appreview-filters">{(['pending','all','approved','rejected'] as const).map(key=><button key={key} type="button" aria-pressed={filter===key} onClick={()=>setFilter(key)}>{t(key)}{!preview&&<span>{key==='all'?rows.length:rows.filter(x=>x.status===key).length}</span>}</button>)}</div>
    <label className="bq-appreview-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t('search')} aria-label={t('search')} maxLength={120}/></label>
    {error&&!selected&&<p className="bq-appreview-error" role="alert">{t('error')}</p>}
    {loading?<div className="bq-appreview-empty">…</div>:shown.length===0?<div className="bq-appreview-empty"><Handshake size={31}/><h2>{t('empty')}</h2><p>{t('emptyDescription')}</p></div>:
     <div className="bq-appreview-list">{shown.map(item=><article key={item.id} className="bq-appreview-row">
      <div className="bq-appreview-row-symbol">{item.hasPhoto?<img src={'/api/admin/applications/'+item.id+'/photo'} alt="" loading="lazy"/>:<Handshake size={20}/>}</div>
      <div className="bq-appreview-row-copy"><strong>{item.name}</strong><span>{label(item.kind)} · {label(item.category)} · {item.districtCode?districtName(item.districtCode)+' · ':''}{item.city}</span><small>{fmt(item.createdAt)}</small></div>
      <span className={'bq-appreview-status is-'+item.status}>{t(item.status)}{item.status==='approved'&&<small> · {t(item.isPublished?'published':'unpublished')}</small>}</span>
      <button type="button" onClick={()=>{setSelected(item);setNote(item.note??'');setError('')}}>{item.status==='pending'?t('review'):t('view')}<ArrowRight size={16}/></button>
     </article>)}</div>}
   </section>
  </div>
  {selected&&!preview&&<div className="bq-appreview-overlay" onPointerDown={e=>{if(e.target===e.currentTarget&&!busy)setSelected(null)}}>
   <section className="bq-appreview-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-appreview-dialog-title">
    <div className="bq-appreview-sheet-head"><h2 id="bq-appreview-dialog-title">{selected.name}</h2><button aria-label={t('cancel')} type="button" disabled={busy} onClick={()=>setSelected(null)}><X size={19}/></button></div>
    <div className="bq-appreview-detail">
     <span className={'bq-appreview-status is-'+selected.status}>{t(selected.status)}</span>
     {selected.media?.length>0?<div className="bq-appreview-gallery" aria-label={t('gallery')}>{selected.media.map(image=>
      <div key={image.id}><img loading="lazy" src={'/api/admin/applications/'+selected.id+'/media/'+image.id} alt={image.role+' '+(image.position+1)}/><small>{image.role==='logo'?'Logo':image.role==='cover'?'Cover':String(image.position+1)}</small></div>
     )}</div>:selected.hasPhoto&&<div className="bq-appreview-photo"><img src={'/api/admin/applications/'+selected.id+'/photo'} alt={t('photo')}/></div>}
     <p><strong>{t('contact')}</strong>{selected.contactName}</p>
     <p><strong>{t('phone')}</strong><a href={'tel:'+selected.phone}><Phone size={15}/>{selected.phone}</a></p>
     <p><strong>{t('location')}</strong><span><MapPin size={15}/>{selected.regionCode?UZ_REGIONS.find(x=>x.id===selected.regionCode)?.[locale]+' · ':''}{selected.districtCode?districtName(selected.districtCode)+' · ':''}{selected.city}{selected.address?' · '+selected.address:''}</span></p>
     <p><strong>{t('description')}</strong>{selected.description||'—'}</p>
     {selected.status==='pending'&&<><label>{t('note')}<textarea maxLength={500} rows={3} value={note} onChange={e=>setNote(e.target.value)}/></label>
      <div className="bq-appreview-actions"><button type="button" disabled={busy} onClick={()=>decision('rejected')}><X size={16}/>{t('reject')}</button><button type="button" disabled={busy} onClick={()=>decision('approved')}><Check size={16}/>{t('approve')}</button></div></>}
     {selected.status==='approved'&&selected.partnerId&&<div className="bq-appreview-publication">
      <p><ShieldCheck size={17}/>{t(selected.isPublished?'published':'unpublished')}</p>
      {selected.isPublished?<Link href={'/market/partners/'+selected.partnerId} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/>{t('viewPublic')}</Link>:
       selected.canPublish?<button type="button" disabled={busy} onClick={publish}><Check size={16}/>{t('publish')}</button>:
       <p role="note">{t('publishRestricted')}</p>}
      {selected.canPublish&&<Link href="/admin/partners"><Handshake size={16}/>{t('managePartner')}</Link>}
     </div>}
     {error&&<p role="alert" className="bq-appreview-error">{t('error')}</p>}
     <p className="bq-appreview-reminder"><ShieldCheck size={16}/>{t('important')}</p>
    </div>
   </section>
  </div>}
 </main>;
}