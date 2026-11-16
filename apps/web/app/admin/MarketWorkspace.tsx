'use client';
import {useCallback,useEffect,useMemo,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Check,ClipboardList,Handshake,KeyRound,LockKeyhole,Megaphone,Plus,Search,ShieldCheck,X} from 'lucide-react';
import {useLanguage,translate} from '../components/Language';
import {STORE_CATEGORY_IDS} from '../lib/store-categories';
import './admin-market.css';
import PartnerOffers from './PartnerOffers';
import PartnerMedia from './PartnerMedia';
import PartnerInvite from './PartnerInvite';
import {UZ_REGIONS,UZ_PLACES} from '../lib/uzbekistan-locations';

type Partner={id:string;name:string;kind:string;category:string;storeCategories:string[];city:string;regionCode:string|null;districtCode:string|null;address:string|null;active:boolean;ownerPhone:string;description:string;photoUrl:string|null;publicPhone:string|null;createdAt:string};
type Ad={id:string;title:string;description:string;category:string;city:string;phone:string;price:string|null;status:'pending'|'approved'|'rejected';createdAt:string};
type Kind='partners'|'classifieds';
type PForm={name:string;ownerPhone:string;kind:string;category:string;storeCategories:string[];city:string;regionCode:string;districtCode:string;address:string;description:string;photoUrl:string;publicPhone:string};
type AForm={title:string;description:string;category:string;city:string;phone:string;price:string};
const initialPartner:PForm={name:'',ownerPhone:'',kind:'store',category:'other',storeCategories:[],city:'',regionCode:'',districtCode:'',address:'',description:'',photoUrl:'',publicPhone:''};
const initialAd:AForm={title:'',description:'',category:'items',city:'',phone:'',price:''};
const words={
 partners:{ru:'Партнёры',uz:'Hamkorlar',en:'Partners'},
 classifieds:{ru:'Объявления',uz:'E’lonlar',en:'Classifieds'},
 overview:{ru:'Панель управления',uz:'Boshqaruv paneli',en:'Dashboard'},
 demo:{ru:'Демонстрация интерфейса',uz:'Interfeys namoyishi',en:'Interface preview'},
 real:{ru:'Защищённое управление',uz:'Himoyalangan boshqaruv',en:'Secure management'},
 partnersDesc:{ru:'Независимые магазины, кафе, салоны, мастера и другие компании.',uz:'Mustaqil do‘konlar, kafelar, salonlar, ustalar va boshqa korxonalar.',en:'Independent shops, cafés, salons, tradespeople and other businesses.'},
 classifiedsDesc:{ru:'Создание и проверка объявлений перед публикацией.',uz:'E’lonlarni yaratish va chop etishdan oldin tekshirish.',en:'Create and review listings before publication.'},
 noticePartner:{ru:'Новый партнёр добавляется неактивным. Администратор отдельно подтверждает его.',uz:'Yangi hamkor nofaol qo‘shiladi. Uni administrator alohida tasdiqlaydi.',en:'New partners start inactive. An administrator must approve them.'},
 noticeAds:{ru:'Новое объявление попадает на проверку. Одобрение или отказ записываются в историю.',uz:'Yangi e’lon tekshiruvga tushadi. Tasdiqlash va rad etish tarixda saqlanadi.',en:'New ads enter review. Approval and rejection are audited.'},
 preview:{ru:'Демо не показывает реальные записи и не сохраняет изменения.',uz:'Namoyishda haqiqiy ma’lumotlar yo‘q, o‘zgarishlar saqlanmaydi.',en:'Preview hides real records and does not save changes.'},
 addPartner:{ru:'Добавить партнёра',uz:'Hamkor qo‘shish',en:'Add partner'},
 addAd:{ru:'Создать объявление',uz:'E’lon yaratish',en:'Create listing'},
 edit:{ru:'Редактировать',uz:'Tahrirlash',en:'Edit'},
 save:{ru:'Сохранить',uz:'Saqlash',en:'Save'},
 cancel:{ru:'Отмена',uz:'Bekor qilish',en:'Cancel'},
 search:{ru:'Поиск по названию или городу',uz:'Nomi yoki shahar bo‘yicha qidirish',en:'Search name or city'},
 all:{ru:'Все',uz:'Barchasi',en:'All'},
 active:{ru:'Активные',uz:'Faollar',en:'Active'},
 inactive:{ru:'Неактивные',uz:'Nofaollar',en:'Inactive'},
 pending:{ru:'На проверке',uz:'Tekshiruvda',en:'Pending'},
 approved:{ru:'Одобрены',uz:'Tasdiqlangan',en:'Approved'},
 rejected:{ru:'Отклонены',uz:'Rad etilgan',en:'Rejected'},
 approve:{ru:'Одобрить',uz:'Tasdiqlash',en:'Approve'},
 suspend:{ru:'Отключить',uz:'O‘chirish',en:'Disable'},
 reject:{ru:'Отклонить',uz:'Rad etish',en:'Reject'},
 review:{ru:'Вернуть на проверку',uz:'Tekshiruvga qaytarish',en:'Return to review'},
 total:{ru:'Всего',uz:'Jami',en:'Total'},
 live:{ru:'Одобрено / активно',uz:'Tasdiqlangan / faol',en:'Approved / active'},
 waiting:{ru:'Ожидают решения',uz:'Qarorni kutmoqda',en:'Awaiting review'},
 empty:{ru:'Здесь пока нет записей',uz:'Bu yerda hali yozuvlar yo‘q',en:'No records here yet'},
 emptyFilter:{ru:'По этому запросу ничего не найдено',uz:'Bu so‘rov bo‘yicha hech narsa topilmadi',en:'No matching records'},
 network:{ru:'Не удалось загрузить или сохранить данные. Проверьте соединение.',uz:'Ma’lumotni yuklash yoki saqlash imkonsiz. Ulanishni tekshiring.',en:'Could not load or save records. Check your connection.'},
 invalid:{ru:'Проверьте обязательные поля, телефон +998 и длину текста.',uz:'Majburiy maydonlar, +998 telefon va matn uzunligini tekshiring.',en:'Check required fields, +998 phone and text lengths.'},
 name:{ru:'Название компании',uz:'Korxona nomi',en:'Business name'},
 phone:{ru:'Телефон (+998)',uz:'Telefon (+998)',en:'Phone (+998)'},
 kind:{ru:'Тип партнёра',uz:'Hamkor turi',en:'Business type'},
 category:{ru:'Направление',uz:'Yo‘nalish',en:'Category'},
 storeCategories:{ru:'Отделы магазина',uz:'Do‘kon bo‘limlari',en:'Store departments'},
 chooseCategories:{ru:'Отметьте, что продаёт магазин',uz:'Do‘konda nimalar sotilishini belgilang',en:'Select departments the shop actually sells in'},
 city:{ru:'Город',uz:'Shahar',en:'City'},
 region:{ru:'Область / регион',uz:'Viloyat / hudud',en:'Region'},
 district:{ru:'Район / город',uz:'Tuman / shahar',en:'District / city'},
 address:{ru:'Адрес (необязательно)',uz:'Manzil (ixtiyoriy)',en:'Address (optional)'},
 title:{ru:'Заголовок объявления',uz:'E’lon sarlavhasi',en:'Listing title'},
 description:{ru:'Описание',uz:'Tavsif',en:'Description'},
 price:{ru:'Цена, сум (необязательно)',uz:'Narx, so‘m (ixtiyoriy)',en:'Price, UZS (optional)'},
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
 other_services:{ru:'Другие услуги',uz:'Boshqa xizmatlar',en:'Other services'},
 items:{ru:'Товары',uz:'Tovarlar',en:'Goods'},
 services:{ru:'Услуги',uz:'Xizmatlar',en:'Services'},
 jobs:{ru:'Работа',uz:'Ish',en:'Jobs'},
 property:{ru:'Недвижимость',uz:'Ko‘chmas mulk',en:'Property'},
 vehicles:{ru:'Транспорт',uz:'Transport',en:'Vehicles'},
 created:{ru:'Добавлено',uz:'Qo‘shildi',en:'Created'},
 refresh:{ru:'Обновить',uz:'Yangilash',en:'Refresh'},
 login:{ru:'Войти в панель',uz:'Panelga kirish',en:'Sign in'},
 profileDesc:{ru:'Описание партнёра (необязательно)',uz:'Hamkor tavsifi (ixtiyoriy)',en:'Business description (optional)'},
 photoUrl:{ru:'Ссылка на фото (HTTPS, необязательно)',uz:'Rasm havolasi (HTTPS, ixtiyoriy)',en:'Photo link (HTTPS, optional)'},
 publicPhone:{ru:'Публичный телефон (необязательно)',uz:'Ochiq telefon (ixtiyoriy)',en:'Public phone (optional)'},
 offers:{ru:'Предложения',uz:'Takliflar',en:'Offers'},
 invite:{ru:'Пригласить владельца',uz:'Egani taklif qilish',en:'Invite owner'},
 viewProfile:{ru:'Карточка партнёра',uz:'Hamkor kartasi',en:'Business profile'},
 media:{ru:'Фотографии',uz:'Suratlar',en:'Photos'},
}
const kinds=['store','restaurant','hotel','service'] as const;
const categories=['other','barber','beauty','plumber','electrician','installer','repairs','automotive','medical','delivery','cafe','other_services'] as const;
const adCats=['items','services','jobs','property','vehicles','other'] as const;
const validPhone=(v:string)=>/^\+998\d{9}$/.test(v);
const safeNumber=(n:string)=>n.trim()===''?null:Number(n);
const validPhoto=(s:string)=>{if(!s)return true;try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')&&!u.hostname.endsWith('.local')&&s.length<=2048}catch{return false}};

export default function MarketWorkspace({kind,preview=false}:{kind:Kind;preview?:boolean}){
 const {locale}=useLanguage();
 const t=(k:keyof typeof words)=>words[k][locale];
 const [records,setRecords]=useState<(Partner|Ad)[]>([]);
 const [loading,setLoading]=useState(!preview);
 const [error,setError]=useState('');
 const [search,setSearch]=useState('');
 const [filter,setFilter]=useState('all');
 const [formOpen,setFormOpen]=useState(false);
 const [editing,setEditing]=useState<string|null>(null);
 const [partner,setPartner]=useState<PForm>(initialPartner);
 const [ad,setAd]=useState<AForm>(initialAd);
 const [busy,setBusy]=useState(false);
 const [selectedOffers,setSelectedOffers]=useState<Partner|null>(null);
 const [selectedMedia,setSelectedMedia]=useState<Partner|null>(null);
 const [selectedInvite,setSelectedInvite]=useState<Partner|null>(null);
 const isPartner=kind==='partners';
 const base='/api/admin/'+kind;
 const load=useCallback(async()=>{
  if(preview)return;
  const response=await fetch(base,{cache:'no-store',credentials:'same-origin'});
  if(response.status===401){window.location.assign('/admin/login');return;}
  if(!response.ok)throw Error('network');
  const body=await response.json() as {data:(Partner|Ad)[]};
  setRecords(body.data);
 },[base,preview]);
 useEffect(()=>{
  if(preview)return;
  let valid=true;
  load().catch(()=>{if(valid)setError('network')}).finally(()=>{if(valid)setLoading(false)});
  return()=>{valid=false};
 },[load,preview]);
 useEffect(()=>{
  if(!formOpen)return;
  const previous=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)setFormOpen(false)};
  window.addEventListener('keydown',onKey);
  return()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',onKey)};
 },[formOpen,busy]);

 const filtered=useMemo(()=>records.filter(r=>{
  const status=isPartner?((r as Partner).active?'active':'inactive'):(r as Ad).status;
  return(filter==='all'||filter===status)&&
   [isPartner?(r as Partner).name:(r as Ad).title,r.city].join(' ').toLowerCase().includes(search.trim().toLowerCase());
 }),[records,filter,search,isPartner]);
 const approved=records.filter(r=>isPartner?(r as Partner).active:(r as Ad).status==='approved').length;
 const pending=records.filter(r=>isPartner?!(r as Partner).active:(r as Ad).status==='pending').length;
 const options=isPartner?['all','active','inactive']:['all','pending','approved','rejected'];
 const close=()=>{if(!busy){setFormOpen(false);setEditing(null);setError('')}};
 const startNew=()=>{
  setPartner({...initialPartner});setAd({...initialAd});
  setEditing(null);setError('');setFormOpen(true);
 };
 const startEdit=(r:Partner)=>{
  setPartner({name:r.name,ownerPhone:r.ownerPhone??'',kind:r.kind,category:r.category,storeCategories:r.storeCategories??[],city:r.city,regionCode:r.regionCode??'',districtCode:r.districtCode??'',address:r.address??'',description:r.description??'',photoUrl:r.photoUrl??'',publicPhone:r.publicPhone??''});
  setEditing(r.id);setError('');setFormOpen(true);
 };
 const send=async(url:string,method:'POST'|'PUT'|'PATCH',payload:unknown)=>{
  const response=await fetch(url,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},body:JSON.stringify(payload)});
  if(response.status===401){window.location.assign('/admin/login');throw Error('Unauthorized');}
  if(!response.ok)throw Error('server');
  await load();
 };
 const submit=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();if(preview)return;
  let payload:unknown;
  if(isPartner){
   if(partner.name.trim().length<2||partner.city.trim().length<2||!UZ_REGIONS.some(r=>r.id===partner.regionCode)||(partner.districtCode!==''&&!UZ_PLACES.some(p=>p.id===partner.districtCode&&p.region===partner.regionCode))||!validPhone(partner.ownerPhone)||partner.description.length>1500||(partner.publicPhone!==''&&!validPhone(partner.publicPhone))||!validPhoto(partner.photoUrl)){setError('invalid');return}
   payload=partner;
  }else{
   const price=safeNumber(ad.price);
   if(ad.title.trim().length<5||ad.description.trim().length<10||ad.city.trim().length<2||!validPhone(ad.phone)||(price!==null&&(!Number.isSafeInteger(price)||price<0))){setError('invalid');return}
   payload={title:ad.title,description:ad.description,category:ad.category,city:ad.city,phone:ad.phone,price};
  }
  setBusy(true);setError('');
  try{
   await send(editing?base+'/'+editing:base,editing?'PUT':'POST',payload);
   setFormOpen(false);setEditing(null);
  }catch{setError('network')}finally{setBusy(false)}
 };
 const change=async(id:string,value:boolean|'approved'|'rejected'|'pending')=>{
  if(preview)return;
  setBusy(true);setError('');
  try{await send(base+'/'+id,'PATCH',isPartner?{active:value}:{status:value})}
  catch{setError('network')}finally{setBusy(false)}
 };
 const date=(value:string)=>new Intl.DateTimeFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Tashkent'}).format(new Date(value));
 const label=(k:string)=>t((k in words?k:'other') as keyof typeof words);
 return <main className="bq-market">
  <header className="bq-market-top">
   <Link href={preview?'/admin/demo':'/admin'}><ArrowLeft size={18}/>{t('overview')}</Link>
   
  </header>
  <div className="bq-market-inner">
   <div className="bq-market-eyebrow"><span/>{preview?t('demo'):t('real')} / BIR QADAM</div>
   <div className="bq-market-heading">
    <div><h1>{t(kind)}</h1><p>{t((kind+'Desc') as 'partnersDesc'|'classifiedsDesc')}</p></div>
    {preview?<Link className="bq-market-add" href="/admin/login"><LockKeyhole size={17}/>{t('login')}</Link>:
     <button type="button" className="bq-market-add" onClick={startNew}><Plus size={17}/>{t(isPartner?'addPartner':'addAd')}</button>}
   </div>
   <div className="bq-market-notice"><ShieldCheck size={19}/><span>{t(preview?'preview':isPartner?'noticePartner':'noticeAds')}</span></div>
   <div className="bq-market-stats">
    {[{label:'total',value:records.length,icon:ClipboardList},{label:'live',value:approved,icon:Check},{label:'waiting',value:pending,icon:ShieldCheck}].map(({label,value,icon:Icon})=>
     <div className="bq-market-stat" key={label}><Icon size={19}/><strong>{preview?'—':value}</strong><span>{t(label as 'total'|'live'|'waiting')}</span></div>)}
   </div>
   <section className="bq-market-list">
    <div className="bq-market-toolbar">
     <label><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t('search')} aria-label={t('search')}/></label>
     <button className="bq-market-refresh" type="button" disabled={preview||busy||loading} onClick={()=>{setLoading(true);load().catch(()=>setError('network')).finally(()=>setLoading(false))}}><ArrowRight size={17}/>{t('refresh')}</button>
    </div>
    <div className="bq-market-filters" role="group" aria-label={t('category')}>
     {options.map(f=><button type="button" key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{label(f)}</button>)}
    </div>
    {error&&!formOpen&&<p role="alert" className="bq-market-error">{t(error==='invalid'?'invalid':'network')}</p>}
    {loading?<div className="bq-market-empty">…</div>:filtered.length===0?
     <div className="bq-market-empty"><ClipboardList size={27}/><strong>{t(records.length?'emptyFilter':'empty')}</strong><p>{t(preview?'preview':isPartner?'noticePartner':'noticeAds')}</p></div>:
     <div className="bq-market-rows">{filtered.map(row=>{
      const status=isPartner?(row as Partner).active?'active':'inactive':(row as Ad).status;
      const title=isPartner?(row as Partner).name:(row as Ad).title;
      return <article className="bq-market-row" key={row.id}>
       <div className="bq-market-row-icon">{isPartner?<Handshake size={21}/>:<Megaphone size={21}/>}</div>
       <div className="bq-market-row-copy"><strong>{title}</strong>
        <small>{row.city} · {label(isPartner?(row as Partner).kind:(row as Ad).category)} · {date(row.createdAt)}</small>
        {!isPartner&&<p>{(row as Ad).description}</p>}
        {isPartner&&<small>{label((row as Partner).category)} · {(row as Partner).ownerPhone}</small>}
       </div>
       <div className="bq-market-row-actions">
        <span className={'bq-market-status is-'+status}>{label(status)}</span>
        {isPartner?<><button type="button" disabled={busy} onClick={()=>setSelectedMedia(row as Partner)}>{t('media')}</button>
         <button type="button" disabled={busy} onClick={()=>setSelectedOffers(row as Partner)}>{t('offers')}</button>
         {(row as Partner).active&&<button type="button" disabled={busy} onClick={()=>setSelectedInvite(row as Partner)}><KeyRound size={14}/>{t('invite')}</button>}
         <button type="button" disabled={busy} onClick={()=>startEdit(row as Partner)}>{t('edit')}</button>
         <button type="button" disabled={busy} onClick={()=>change(row.id,!(row as Partner).active)}>{(row as Partner).active?t('suspend'):t('approve')}</button></>:
         <>{status!=='approved'&&<button type="button" disabled={busy} onClick={()=>change(row.id,'approved')}>{t('approve')}</button>}
          {status!=='rejected'&&<button type="button" disabled={busy} onClick={()=>change(row.id,'rejected')}>{t('reject')}</button>}
          {status!=='pending'&&<button type="button" disabled={busy} onClick={()=>change(row.id,'pending')}>{t('review')}</button>}</>}
       </div>
      </article>;
     })}</div>}
   </section>
  </div>
  {selectedMedia&&!preview&&<PartnerMedia id={selectedMedia.id} name={selectedMedia.name} onClose={()=>setSelectedMedia(null)} onSaved={()=>{load().catch(()=>setError('network'))}}/>}
  {selectedOffers&&!preview&&<PartnerOffers partnerId={selectedOffers.id} partnerName={selectedOffers.name} onClose={()=>setSelectedOffers(null)}/>}
  {selectedInvite&&!preview&&<PartnerInvite id={selectedInvite.id} name={selectedInvite.name} active={selectedInvite.active} onClose={()=>setSelectedInvite(null)}/>}
  {formOpen&&!preview&&<div className="bq-market-overlay" onPointerDown={e=>{if(e.target===e.currentTarget)close()}}>
   <section className="bq-market-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-market-form-title">
    <div className="bq-market-sheet-head"><h2 id="bq-market-form-title">{t(isPartner?(editing?'edit':'addPartner'):'addAd')}</h2><button type="button" onClick={close} aria-label={t('cancel')} disabled={busy}><X size={19}/></button></div>
    <form onSubmit={submit} className="bq-market-form">
     {isPartner?<><label>{t('name')}<input autoFocus required minLength={2} maxLength={120} value={partner.name} onChange={e=>setPartner({...partner,name:e.target.value})}/></label>
      <label>{t('phone')}<input required type="tel" placeholder="+998901234567" pattern="[+]998[0-9]{9}" value={partner.ownerPhone} onChange={e=>setPartner({...partner,ownerPhone:e.target.value})}/></label>
      <label>{t('kind')}<select value={partner.kind} onChange={e=>setPartner({...partner,kind:e.target.value,storeCategories:e.target.value==='store'?partner.storeCategories:[]})}>{kinds.map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label>
      <label>{t('category')}<select value={partner.category} onChange={e=>setPartner({...partner,category:e.target.value})}>{categories.map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label>
      {partner.kind==='store'&&<details style={{border:'1px solid var(--border)',borderRadius:12,padding:'12px 14px'}}>
       <summary style={{cursor:'pointer',fontWeight:750,fontSize:12}}>{t('storeCategories')} ({partner.storeCategories.length})</summary>
       <p style={{fontSize:11,color:'var(--ui-muted)',margin:'10px 0'}}>{t('chooseCategories')}</p>
       <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8}}>
        {STORE_CATEGORY_IDS.map(k=><label key={k} style={{display:'flex',flexDirection:'row',alignItems:'center',gap:7,fontSize:11}}>
         <input type="checkbox" checked={partner.storeCategories.includes(k)} onChange={e=>setPartner({...partner,storeCategories:e.target.checked?[...partner.storeCategories,k]:partner.storeCategories.filter(c=>c!==k)})}/>
         {translate(('shops.category.'+k) as any,locale)}
        </label>)}
       </div>
      </details>}
      <label>{t('region')}<select required value={partner.regionCode} onChange={e=>setPartner({...partner,regionCode:e.target.value,districtCode:''})}>
       <option value="">—</option>{UZ_REGIONS.map(r=><option value={r.id} key={r.id}>{r[locale]}</option>)}</select></label>
      {partner.regionCode&&<label>{t('district')}<select value={partner.districtCode} onChange={e=>setPartner({...partner,districtCode:e.target.value})}>
       <option value="">—</option>{UZ_PLACES.filter(p=>p.region===partner.regionCode).map(p=><option value={p.id} key={p.id}>{locale==='uz'?p.uz:p.en}</option>)}</select></label>}
      <label>{t('city')}<input required minLength={2} maxLength={100} value={partner.city} onChange={e=>setPartner({...partner,city:e.target.value})}/></label>
      <label>{t('address')}<input maxLength={250} value={partner.address} onChange={e=>setPartner({...partner,address:e.target.value})}/></label>
      <label>{t('profileDesc')}<textarea rows={3} maxLength={1500} value={partner.description} onChange={e=>setPartner({...partner,description:e.target.value})}/></label>
      <label>{t('photoUrl')}<input type="url" placeholder="https://…" maxLength={2048} value={partner.photoUrl} onChange={e=>setPartner({...partner,photoUrl:e.target.value})}/></label>
      <label>{t('publicPhone')}<input type="tel" placeholder="+998901234567" pattern="[+]998[0-9]{9}" value={partner.publicPhone} onChange={e=>setPartner({...partner,publicPhone:e.target.value})}/></label></>:
      <><label>{t('title')}<input autoFocus required minLength={5} maxLength={120} value={ad.title} onChange={e=>setAd({...ad,title:e.target.value})}/></label>
       <label>{t('description')}<textarea required minLength={10} maxLength={2500} rows={4} value={ad.description} onChange={e=>setAd({...ad,description:e.target.value})}/></label>
       <label>{t('category')}<select value={ad.category} onChange={e=>setAd({...ad,category:e.target.value})}>{adCats.map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label>
       <label>{t('city')}<input required minLength={2} maxLength={100} value={ad.city} onChange={e=>setAd({...ad,city:e.target.value})}/></label>
       <label>{t('phone')}<input required type="tel" placeholder="+998901234567" pattern="[+]998[0-9]{9}" value={ad.phone} onChange={e=>setAd({...ad,phone:e.target.value})}/></label>
       <label>{t('price')}<input type="number" min={0} step={1} value={ad.price} onChange={e=>setAd({...ad,price:e.target.value})}/></label></>}
     {error&&<p role="alert" className="bq-market-error">{t(error==='invalid'?'invalid':'network')}</p>}
     <div className="bq-market-form-buttons"><button type="button" onClick={close} disabled={busy}>{t('cancel')}</button><button type="submit" disabled={busy}><Check size={17}/>{t('save')}</button></div>
    </form>
   </section>
  </div>}
 </main>;
}
