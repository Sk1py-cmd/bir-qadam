'use client';
import {useCallback,useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,Check,ClipboardList,ImageOff,LockKeyhole,Megaphone,Plus,RefreshCw,ShieldCheck,X} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {useLanguage} from '../components/Language';
import '../components/account-subpage-header.css';
import './my-classifieds.css';

type Ad={id:string;title:string;description:string;category:string;city:string;phone:string;price:string|null;status:'pending'|'approved'|'rejected'|'closed';createdAt:string;updatedAt:string;photos?:{id:string;url:string}[]};
type FormData={title:string;description:string;category:string;city:string;phone:string;price:string};
const blank:FormData={title:'',description:'',category:'items',city:'',phone:'',price:''};
const categories=['items','services','jobs','property','vehicles','other'] as const;
const labels={
 uz:{back:'Profilga qaytish',title:'E’lonlarim',subtitle:'E’lonlaringizni boshqaring va tekshiruv holatini kuzating.',
  gate:'E’lon joylashtirish hozircha ishga tushmagan. Telefon orqali tasdiqlangan hisob va administrator tekshiruvi ishga tushirilgach ochiladi.',
  login:'E’lonlaringizni boshqarish uchun telefon orqali tasdiqlangan hisob kerak.',loading:'Yuklanmoqda…',
  new:'E’lon qo‘shish',empty:'Hozircha e’lonlaringiz yo‘q',emptyHint:'Birinchi e’loningizni qo‘shing. Administrator tekshirganidan keyin e’lon ommaga ko‘rinadi.',
  review:'Har bir yangi yoki tahrirlangan e’lon administrator tekshiruvidan o‘tadi.',published:'Barcha e’lonlar',
  titleField:'Sarlavha',descriptionField:'Tavsif',category:'Toifa',city:'Shahar yoki tuman',phone:'Telefon +998',price:'Narx (so‘m, ixtiyoriy)',
  save:'Tekshiruvga yuborish',cancel:'Bekor qilish',edit:'Tahrirlash',close:'Yopish',confirmClose:'E’lonni yopasizmi? Uni qayta ochib bo‘lmaydi.',
  yesClose:'Ha, yopish',busy:'Saqlanmoqda…',error:'Saqlab bo‘lmadi. Qayta urinib ko‘ring.',invalid:'Ma’lumotlarni tekshiring: telefon +998, sarlavha 5–120, tavsif 10–2500 belgi.',
  stale:'E’lon boshqa qurilmada o‘zgargan. Ro‘yxatni yangilang.',photos:'Rasm yuklash xavfsiz saqlash tizimi tayyorlangach qo‘shiladi.',
  photoAdd:'Rasmlar qo‘shish',photoRemove:'Barcha rasmlarni o‘chirish',photoRemoveOne:'Rasmni olib tashlash',photoHint:'10 tagacha JPEG, PNG yoki WebP rasm. Har biri 1 MB dan oshmasin.',photoInvalid:'10 tagacha JPEG, PNG yoki WebP rasm yuklang. Har biri 1 MB dan kichik bo‘lsin.',photoUploadError:'E’lon saqlandi, lekin rasmlar saqlanmadi. E’lonni tahrirlab, qayta urinib ko‘ring.',
  demo:'Shaklni ko‘rish (demo)',demoNotice:'Bu faqat demo. Kiritilgan ma’lumotlar serverga yuborilmaydi yoki saqlanmaydi.',demoDisabled:'Sinovda yuborish mumkin emas',
  pending:'Tekshiruvda',approved:'Chop etilgan',rejected:'Rad etilgan',closed:'Yopilgan',refresh:'Yangilash',
  categories:['Tovarlar','Xizmatlar','Ish','Ko‘chmas mulk','Transport','Boshqa']},
 ru:{back:'Назад в профиль',title:'Мои объявления',subtitle:'Управляйте объявлениями и следите за проверкой.',
  gate:'Публикация пока не запущена. Она станет доступна после подключения подтверждённых аккаунтов и проверки администратором.',
  login:'Для управления объявлениями нужен подтверждённый вход по телефону.',loading:'Загрузка…',
  new:'Добавить объявление',empty:'У вас пока нет объявлений',emptyHint:'Создайте первое объявление. После проверки администратором оно появится в каталоге.',
  review:'Каждое новое или изменённое объявление проходит проверку администратором.',published:'Все объявления',
  titleField:'Заголовок',descriptionField:'Описание',category:'Категория',city:'Город или район',phone:'Телефон +998',price:'Цена (сум, необязательно)',
  save:'Отправить на проверку',cancel:'Отмена',edit:'Редактировать',close:'Закрыть',confirmClose:'Закрыть объявление? После этого его нельзя открыть снова.',
  yesClose:'Да, закрыть',busy:'Сохранение…',error:'Не удалось сохранить. Повторите попытку.',invalid:'Проверьте данные: телефон +998, заголовок 5–120, описание 10–2500 символов.',
  stale:'Объявление изменилось на другом устройстве. Обновите список.',photos:'Загрузка фотографий появится после настройки безопасного хранилища.',
  photoAdd:'Добавить фотографии',photoRemove:'Удалить все фотографии',photoRemoveOne:'Убрать фото',photoHint:'До 10 фотографий JPEG, PNG или WebP, не более 1 МБ каждая.',photoInvalid:'Выберите до 10 фото JPEG, PNG или WebP, максимум 1 МБ каждое.',photoUploadError:'Объявление сохранено, но фото не загрузились. Откройте редактирование и повторите.',
  demo:'Посмотреть форму (демо)',demoNotice:'Это демонстрация. Данные не отправляются на сервер и не сохраняются.',demoDisabled:'Отправка недоступна в демо',
  pending:'На проверке',approved:'Опубликовано',rejected:'Отклонено',closed:'Закрыто',refresh:'Обновить',
  categories:['Товары','Услуги','Работа','Недвижимость','Транспорт','Другое']},
 en:{back:'Back to profile',title:'My classifieds',subtitle:'Manage your listings and follow their review status.',
  gate:'Posting is not live yet. It requires verified phone accounts and manual administrator review.',
  login:'Verified phone sign-in is required to manage listings.',loading:'Loading…',
  new:'New listing',empty:'No listings yet',emptyHint:'Create your first listing. It will appear publicly after administrator review.',
  review:'Every new or edited listing must pass administrator review.',published:'Browse classifieds',
  titleField:'Title',descriptionField:'Description',category:'Category',city:'City or district',phone:'Phone +998',price:'Price (UZS, optional)',
  save:'Submit for review',cancel:'Cancel',edit:'Edit',close:'Close listing',confirmClose:'Close this listing permanently?',
  yesClose:'Yes, close',busy:'Saving…',error:'Could not save. Please try again.',invalid:'Check the details: +998 phone, 5–120 character title, 10–2500 character description.',
  stale:'This listing changed on another device. Reload the list.',photos:'Photo uploads will be available after safe storage is configured.',
  photoAdd:'Add photos',photoRemove:'Remove all photos',photoRemoveOne:'Remove photo',photoHint:'Up to 10 JPEG, PNG or WebP photos, 1 MB each.',photoInvalid:'Choose up to 10 JPEG, PNG or WebP photos, 1 MB per file.',photoUploadError:'Listing saved, but photos were not uploaded. Edit the listing to retry.',
  demo:'Preview form (demo)',demoNotice:'Preview only. No data is sent to the server or saved.',demoDisabled:'Submission disabled in demo',
  pending:'Pending review',approved:'Published',rejected:'Rejected',closed:'Closed',refresh:'Refresh',
  categories:['Items','Services','Jobs','Property','Vehicles','Other']}
} as const;
function valid(form:FormData){
 const number=form.price.trim()===''?null:Number(form.price.trim());
 return form.title.trim().length>=5&&form.title.trim().length<=120&&form.description.trim().length>=10&&form.description.trim().length<=2500&&
 form.city.trim().length>=2&&form.city.trim().length<=100&&/^\+998\d{9}$/.test(form.phone.trim())&&
 categories.includes(form.category as typeof categories[number])&&(number===null||(Number.isSafeInteger(number)&&number>=0));
}
export default function MyClassifieds(){
 const {locale}=useLanguage(),t=labels[locale];
 const [state,setState]=useState<'loading'|'gate'|'login'|'ready'|'error'>('loading');
 const [items,setItems]=useState<Ad[]>([]);
 const [editing,setEditing]=useState<Ad|null|undefined>(undefined);
 const [form,setForm]=useState<FormData>(blank);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [closing,setClosing]=useState<string|null>(null);
 const [demo,setDemo]=useState(false);
 const [selectedPhotos,setSelectedPhotos]=useState<File[]>([]);
 const [clearExisting,setClearExisting]=useState(false);
 const [localPreview,setLocalPreview]=useState<string[]>([]);
 useEffect(()=>{
  if(selectedPhotos.length===0){setLocalPreview([]);return;}
  const urls=selectedPhotos.map(file=>URL.createObjectURL(file));
  setLocalPreview(urls);
  return()=>{urls.forEach(url=>URL.revokeObjectURL(url))};
 },[selectedPhotos]);
 const refresh=useCallback(async()=>{
  try{
   const res=await fetch('/api/my-classifieds',{cache:'no-store',credentials:'same-origin'});
   if(res.status===503){
    const body=await res.json().catch(()=>({error:''})) as {error:string};
    setState(body.error==='classifieds_not_launched'?'gate':'error');return
   }
   if(res.status===401){setState('login');return}
   if(!res.ok)throw Error('load_failed');
   const body=await res.json() as {data:Ad[]};
   setItems(body.data);setState('ready');
  }catch{setState('error')}
 },[]);
 useEffect(()=>{
  if(new URLSearchParams(window.location.search).get('demo')==='1'){
   setDemo(true);setState('ready');setEditing(null);return;
  }
  void refresh();
 },[refresh]);
 const openNew=()=>{setForm(blank);setSelectedPhotos([]);setClearExisting(false);setError('');setEditing(null)};
 const openEdit=(ad:Ad)=>{setForm({title:ad.title,description:ad.description,category:ad.category,city:ad.city,phone:ad.phone,price:ad.price??''});setSelectedPhotos([]);setClearExisting(false);setError('');setEditing(ad)};
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(demo){setError(t.demoNotice);return}
  if(busy||!valid(form)) {setError(t.invalid);return}
  setBusy(true);setError('');
  try{
   const data={title:form.title.trim(),description:form.description.trim(),category:form.category,city:form.city.trim(),phone:form.phone.trim(),price:form.price.trim()===''?null:Number(form.price)};
   const updating=editing!==null&&editing!==undefined;
   const response=await fetch(updating?'/api/my-classifieds/'+editing.id:'/api/my-classifieds',{
    method:updating?'PATCH':'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(updating?{action:'edit',expectedUpdatedAt:editing.updatedAt,data}:data)
   });
   if(response.status===409){setError(t.stale);await refresh();return}
   if(!response.ok)throw Error('save_failed');
   const saved=await response.json() as {id:string;updatedAt:string};
   let currentRevision=saved.updatedAt;
   const photoUrl='/api/my-classifieds/'+saved.id+'/photos';
   const priorCount=clearExisting?0:(editing?.photos?.length??0);
   // Each image is a separate 1-MiB request to stay within hosting limits.
   if(clearExisting&&selectedPhotos.length===0&&(editing?.photos?.length??0)>0){
    const result=await fetch(photoUrl,{
     method:'DELETE',credentials:'same-origin',
     headers:{'Content-Type':'application/json'},
     body:JSON.stringify({expectedUpdatedAt:currentRevision})
    });
    if(!result.ok){
     setEditing(undefined);setSelectedPhotos([]);setError(t.photoUploadError);await refresh();return;
    }
    currentRevision=(await result.json() as {updatedAt:string}).updatedAt;
   }
   for(const [index,photo] of selectedPhotos.entries()){
    const upload=new window.FormData();
    upload.append('expectedUpdatedAt',currentRevision);
    upload.append('position',String(priorCount+index));
    upload.append('replace',String(clearExisting&&index===0));
    upload.append('photo',photo);
    const result=await fetch(photoUrl,{
     method:'PUT',credentials:'same-origin',body:upload
    });
    if(!result.ok){
     setEditing(undefined);setSelectedPhotos([]);setError(t.photoUploadError);
     await refresh();return;
    }
    currentRevision=(await result.json() as {updatedAt:string}).updatedAt;
   }
   setEditing(undefined);setSelectedPhotos([]);setClearExisting(false);await refresh();
  }catch{setError(t.error)}finally{setBusy(false)}
 };
 const closeAd=async(ad:Ad)=>{
  if(busy)return;
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/my-classifieds/'+ad.id,{
    method:'PATCH',credentials:'same-origin',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'close',expectedUpdatedAt:ad.updatedAt})
   });
   if(response.status===409){setError(t.stale);await refresh();return}
   if(!response.ok)throw Error('close_failed');
   setClosing(null);await refresh();
  }catch{setError(t.error)}finally{setBusy(false)}
 };
 return <MarketplaceChrome active="profile" figmaHome>
  <section className="bq-my-ads">
   <Link href="/profile" className="bq-subpage-back"><ArrowLeft size={16} aria-hidden="true"/>{t.back}</Link>
   <header className="bq-my-ads-head"><span className="bq-subpage-eyebrow">BIR QADAM</span>
    <h1>{t.title}</h1><p>{t.subtitle}</p></header>
   <div className="bq-my-ads-note"><ShieldCheck size={19} aria-hidden="true"/>{t.review}</div>
   {state==='loading'?<p role="status">{t.loading}</p>:
    state==='gate'||state==='login'?<div className="bq-my-ads-locked"><LockKeyhole size={27} aria-hidden="true"/>
     <p>{state==='gate'?t.gate:t.login}</p><Link href="/my-classifieds?demo=1">{t.demo}<ArrowUpRight size={16}/></Link><Link href="/market/classifieds">{t.published}<ArrowUpRight size={16}/></Link></div>:
    state==='error'?<div className="bq-my-ads-locked"><p>{t.error}</p><button type="button" onClick={()=>void refresh()}><RefreshCw size={17}/>{t.refresh}</button></div>:
    <>
     {demo&&<p className="bq-my-ads-demo-notice" role="status"><LockKeyhole size={17}/>{t.demoNotice}</p>}
     <div className="bq-my-ads-actions"><button type="button" onClick={openNew} disabled={busy}><Plus size={17}/>{t.new}</button>
      {!demo&&<button type="button" onClick={()=>void refresh()} disabled={busy}><RefreshCw size={16}/>{t.refresh}</button>}</div>
     {error&&<p role="alert" className="bq-my-ads-error">{error}</p>}
     {editing!==undefined&&<form className="bq-my-ads-form" onSubmit={e=>void submit(e)}>
      <div className="bq-my-ads-form-grid">
       <label>{t.titleField}<input required maxLength={120} minLength={5} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
       <label>{t.category}<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
        {categories.map((cat,i)=><option key={cat} value={cat}>{t.categories[i]}</option>)}</select></label>
       <label className="bq-my-ads-wide">{t.descriptionField}<textarea required minLength={10} maxLength={2500} rows={4} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
       <label>{t.city}<input required maxLength={100} value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label>
       <label>{t.phone}<input required inputMode="tel" placeholder="+998901234567" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
       <label>{t.price}<input type="number" min={0} max={9007199254740991} step={1} value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label>
      </div>
      <div className="bq-my-ads-gallery">
       <div className="bq-my-ads-gallery-head"><strong>{t.photoAdd}</strong>
        <small>{t.photoHint} · {(clearExisting?0:(editing?.photos?.length??0))+selectedPhotos.length}/10</small>
       </div>
       <div className="bq-my-ads-gallery-grid">
        {!clearExisting&&(editing?.photos??[]).map((photo,index)=>
         <img key={photo.id} src={photo.url} alt={String(index+1)} loading="lazy"/>)}
        {localPreview.map((url,index)=>
         <div className="bq-my-ads-preview" key={url+index}>
          <img src={url} alt={String((clearExisting?0:(editing?.photos?.length??0))+index+1)} loading="lazy"/>
          <button type="button" aria-label={t.photoRemoveOne} onClick={()=>
           setSelectedPhotos(previous=>previous.filter((_,i)=>i!==index))}><X size={15}/></button>
         </div>)}
        {(clearExisting?0:(editing?.photos?.length??0))+selectedPhotos.length<10&&
         <label className="bq-my-ads-photo-add"><ImageOff size={20}/><span>{t.photoAdd}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple
           onChange={event=>{
            const files=Array.from(event.target.files??[]);
            event.target.value='';
            const count=(clearExisting?0:(editing?.photos?.length??0))+selectedPhotos.length;
            if(count+files.length>10||files.some(file=>file.size>1048576||file.size<32||
              !['image/jpeg','image/png','image/webp'].includes(file.type))){
             setError(t.photoInvalid);return;
            }
            setSelectedPhotos(previous=>[...previous,...files]);setError('');
           }}/>
         </label>}
       </div>
       {((!clearExisting&&(editing?.photos?.length??0)>0)||selectedPhotos.length>0)&&
        <button type="button" className="bq-my-ads-photo-clear"
         onClick={()=>{setClearExisting(true);setSelectedPhotos([])}}>{t.photoRemove}</button>}
      </div>
      <div className="bq-my-ads-form-actions"><button type="submit" disabled={busy||demo}><Check size={17}/>{demo?t.demoDisabled:busy?t.busy:t.save}</button>
       <button type="button" disabled={busy} onClick={()=>{setEditing(undefined);setSelectedPhotos([]);setClearExisting(false);setError('')}}><X size={16}/>{t.cancel}</button></div>
     </form>}
     {!demo&&(!items.length?<div className="bq-my-ads-empty"><ClipboardList size={31}/><h2>{t.empty}</h2><p>{t.emptyHint}</p></div>:
      <div className="bq-my-ads-list">{items.map(ad=><article key={ad.id} className="bq-my-ads-item">
       <div className="bq-my-ads-item-copy"><span className={'bq-my-ads-status is-'+ad.status}>{t[ad.status]}</span>
        <h2>{ad.title}</h2><p>{ad.city} · {t.categories[categories.indexOf(ad.category as typeof categories[number])]||ad.category}</p>
       </div>
       {ad.status!=='closed'&&<div className="bq-my-ads-item-actions">
        <button type="button" disabled={busy} onClick={()=>openEdit(ad)}>{t.edit}</button>
        {closing===ad.id?<><span>{t.confirmClose}</span><button type="button" disabled={busy} onClick={()=>void closeAd(ad)}>{t.yesClose}</button>
         <button type="button" onClick={()=>setClosing(null)}>{t.cancel}</button></>:
         <button type="button" disabled={busy} onClick={()=>setClosing(ad.id)}>{t.close}</button>}
       </div>}
      </article>)}</div>)}
    </>}
  </section>
 </MarketplaceChrome>;
}
