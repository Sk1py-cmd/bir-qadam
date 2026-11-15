'use client';
import {useEffect,useState,type FormEvent,type ChangeEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,CheckCircle2,Handshake,ShieldCheck,Store,UtensilsCrossed,Wrench,Camera,X} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import SettingsMenu from '../components/SettingsMenu';
import {useLanguage} from '../components/Language';
import './apply.css';
const dictionary={
 eyebrow:{ru:'ПАРТНЁРСТВО / BIR QADAM',uz:'HAMKORLIK / BIR QADAM',en:'PARTNERSHIP / BIR QADAM'},
 title:{ru:'Присоединяйтесь к BIR QADAM.',uz:'BIR QADAM hamkori bo‘ling.',en:'Join BIR QADAM.'},
 subtitle:{ru:'Для магазинов, кафе, салонов, мастеров и других независимых компаний по всему Узбекистану.',uz:'Butun O‘zbekiston bo‘ylab do‘kon, kafe, salon, usta va mustaqil bizneslar uchun.',en:'For independent shops, cafés, salons, skilled professionals and businesses across Uzbekistan.'},
 name:{ru:'Название компании или вашей услуги',uz:'Biznesingiz yoki xizmatingiz nomi',en:'Business or service name'},
 contact:{ru:'Контактное лицо',uz:'Bog‘lanish uchun mas’ul shaxs',en:'Contact person'},
 phone:{ru:'Телефон для связи (+998)',uz:'Bog‘lanish telefoni (+998)',en:'Contact phone (+998)'},
 kind:{ru:'Тип деятельности',uz:'Faoliyat turi',en:'Business type'},
 category:{ru:'Направление',uz:'Yo‘nalish',en:'Category'},
 city:{ru:'Город или район',uz:'Shahar yoki tuman',en:'City or district'},
 address:{ru:'Адрес (необязательно)',uz:'Manzil (ixtiyoriy)',en:'Address (optional)'},
 description:{ru:'Расскажите о вашем бизнесе (необязательно)',uz:'Biznesingiz haqida yozing (ixtiyoriy)',en:'About your business (optional)'},
 consent:{ru:'Согласен на обработку указанных контактных данных для рассмотрения заявки и связи со мной. Данные не публикуются автоматически.',uz:'Arizamni ko‘rib chiqish va men bilan bog‘lanish uchun aloqa ma’lumotlarimni qayta ishlashga roziman. Ma’lumotlar avtomatik e’lon qilinmaydi.',en:'I agree to processing my contact details to review my application and contact me. My details will not be published automatically.'},
 submit:{ru:'Отправить заявку',uz:'Ariza yuborish',en:'Submit application'},
 pending:{ru:'Отправляем…',uz:'Yuborilmoqda…',en:'Submitting…'},
 success:{ru:'Заявка отправлена',uz:'Ariza yuborildi',en:'Application submitted'},
 successBody:{ru:'Администратор проверит данные. Если потребуется, с вами свяжутся по указанному телефону. Это ещё не означает подключение к платформе.',uz:'Administrator ma’lumotlarni tekshiradi. Kerak bo‘lsa, telefon orqali bog‘lanadi. Bu hali platformaga ulanish degani emas.',en:'An administrator will review your application and may contact you. This does not yet mean you are approved.'},
 duplicate:{ru:'С этого номера уже есть заявка на рассмотрении.',uz:'Bu raqam bilan tekshirilayotgan ariza mavjud.',en:'There is already a pending application for this phone.'},
 limit:{ru:'Слишком много заявок. Попробуйте позже.',uz:'Arizalar soni ko‘p. Keyinroq urinib ko‘ring.',en:'Too many applications. Try again later.'},
 failed:{ru:'Не удалось отправить заявку. Проверьте данные и попробуйте снова.',uz:'Ariza yuborilmadi. Ma’lumotlarni tekshirib qayta urinib ko‘ring.',en:'Could not submit. Check the form and try again.'},
 back:{ru:'Вернуться на сайт',uz:'Saytga qaytish',en:'Back to site'},
 secure:{ru:'Публикация только после проверки',uz:'Faqat tekshiruvdan keyin e’lon qilinadi',en:'Published only after review'},
 photo:{ru:'Фото заведения или вашей работы',uz:'Joyingiz yoki ishingiz surati',en:'Photo of your business or work'},
 photoHint:{ru:'JPEG, PNG или WebP · до 1 МБ. Не загружайте документы и фотографии удостоверений.',uz:'JPEG, PNG yoki WebP · 1 MB gacha. Hujjat va shaxsiy guvohnoma rasmini yuklamang.',en:'JPEG, PNG or WebP · up to 1 MB. Do not upload IDs or personal documents.'},
 photoSelect:{ru:'Выбрать фото',uz:'Rasm tanlash',en:'Choose photo'},
 photoReplace:{ru:'Заменить',uz:'Almashtirish',en:'Replace'},
 photoRemove:{ru:'Удалить',uz:'O‘chirish',en:'Remove'},
 photoError:{ru:'Подойдёт только JPEG, PNG или WebP размером до 1 МБ.',uz:'Faqat JPEG, PNG yoki WebP, 1 MB gacha.',en:'Only JPEG, PNG or WebP images up to 1 MB are accepted.'},
 photoPrivacy:{ru:'Фото увидит администратор; на сайте оно появится только после одобрения и публикации.',uz:'Rasmni administrator ko‘radi; saytga faqat tasdiqlanib e’lon qilingandan so‘ng chiqadi.',en:'Only an administrator can see your photo until approval and publication.'},
 store:{ru:'Магазин',uz:'Do‘kon',en:'Shop'},
 restaurant:{ru:'Ресторан / кафе',uz:'Restoran / kafe',en:'Restaurant / café'},
 hotel:{ru:'Гостиница',uz:'Mehmonxona',en:'Hotel'},
 service:{ru:'Услуги / специалист',uz:'Xizmat / mutaxassis',en:'Services / professional'},
 other:{ru:'Другое',uz:'Boshqa',en:'Other'},
 barber:{ru:'Парикмахерская',uz:'Sartaroshxona',en:'Barber'},
 beauty:{ru:'Салон красоты',uz:'Go‘zallik saloni',en:'Beauty salon'},
 plumber:{ru:'Сантехник',uz:'Santexnik',en:'Plumber'},
 electrician:{ru:'Электрик',uz:'Elektrik',en:'Electrician'},
 installer:{ru:'Монтажник',uz:'Montajchi',en:'Installer'},
 repairs:{ru:'Ремонт',uz:'Ta’mirlash',en:'Repairs'},
 automotive:{ru:'Автосервис',uz:'Avtoservis',en:'Auto services'},
 medical:{ru:'Медицина',uz:'Tibbiyot',en:'Healthcare'},
 delivery:{ru:'Доставка',uz:'Yetkazib berish',en:'Delivery'},
 cafe:{ru:'Кафе',uz:'Kafe',en:'Café'},
 other_services:{ru:'Другие услуги',uz:'Boshqa xizmatlar',en:'Other services'}
} as const;
const types=['store','restaurant','hotel','service'] as const;
const categories=['other','barber','beauty','plumber','electrician','installer','repairs','automotive','medical','delivery','cafe','other_services'] as const;
type Draft={name:string;contactName:string;phone:string;kind:typeof types[number];category:typeof categories[number];city:string;address:string;description:string;consent:boolean;website:string};
const initial:Draft={name:'',contactName:'',phone:'',kind:'store',category:'other',city:'',address:'',description:'',consent:false,website:''};
export default function PartnerApplication(){
 const {locale}=useLanguage();
 const t=(k:keyof typeof dictionary)=>dictionary[k][locale];
 const [form,setForm]=useState<Draft>(initial);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState<'form'|'success'>('form');
 const [error,setError]=useState('');
 const [photo,setPhoto]=useState<File|null>(null);
 const [previewUrl,setPreviewUrl]=useState<string|null>(null);
 useEffect(()=>{
  if(!photo){setPreviewUrl(null);return}
  const url=URL.createObjectURL(photo);
  setPreviewUrl(url);
  return()=>URL.revokeObjectURL(url);
 },[photo]);
 const choosePhoto=(event:ChangeEvent<HTMLInputElement>)=>{
  const image=event.target.files?.[0];
  event.target.value='';
  if(!image)return;
  if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>1048576||image.size<32){
   setError('photoError');return;
  }
  setPhoto(image);setError('');
 };
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(busy||!form.consent)return;
  setBusy(true);setError('');
  try{
   const payload=new FormData();
   payload.append('application',JSON.stringify(form));
   if(photo)payload.append('photo',photo,photo.name);
   const response=await fetch('/api/partner-applications',{method:'POST',credentials:'same-origin',body:payload});
   if(!response.ok){setError(response.status===409?'duplicate':response.status===429?'limit':'failed');return}
   setStatus('success');
  }catch{setError('failed')}finally{setBusy(false)}
 };
 return <MarketplaceChrome active="services"><div className="bq-apply">
  <div className="bq-apply-header"><Link href="/services"><ArrowLeft size={17}/>{t('back')}</Link><SettingsMenu compact/></div>
  <div className="bq-apply-layout">
   <section className="bq-apply-intro"><div className="bq-apply-eyebrow"><span/>{t('eyebrow')}</div>
    <h1>{t('title')}</h1><p>{t('subtitle')}</p>
    <div className="bq-apply-symbols"><span><Store size={21}/></span><span><UtensilsCrossed size={21}/></span><span><Wrench size={21}/></span><span><Handshake size={21}/></span></div>
    <div className="bq-apply-safe"><ShieldCheck size={18}/>{t('secure')}</div>
   </section>
   {status==='success'?<div className="bq-apply-confirm"><CheckCircle2 size={40}/><h2>{t('success')}</h2><p>{t('successBody')}</p><Link href="/services">{t('back')}<ArrowRight size={17}/></Link></div>:
   <form className="bq-apply-form" onSubmit={submit}>
    <label>{t('name')}<input required minLength={2} maxLength={120} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
    <label>{t('contact')}<input required minLength={2} maxLength={120} value={form.contactName} onChange={e=>setForm({...form,contactName:e.target.value})}/></label>
    <label>{t('phone')}<input required type="tel" inputMode="tel" placeholder="+998901234567" pattern="[+]998[0-9]{9}" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
    <div className="bq-apply-double">
     <label>{t('kind')}<select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value as Draft['kind']})}>{types.map(k=><option value={k} key={k}>{t(k)}</option>)}</select></label>
     <label>{t('category')}<select value={form.category} onChange={e=>setForm({...form,category:e.target.value as Draft['category']})}>{categories.map(k=><option value={k} key={k}>{t(k)}</option>)}</select></label>
    </div>
    <label>{t('city')}<input required minLength={2} maxLength={100} value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label>
    <label>{t('address')}<input maxLength={250} value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
    <label>{t('description')}<textarea rows={3} maxLength={1500} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
    <div className="bq-apply-photo">
     <span className="bq-apply-photo-label">{t('photo')}</span>
     <div className="bq-apply-photo-content">
      <div className="bq-apply-photo-preview">
       {previewUrl?<img src={previewUrl} alt={t('photo')} />:<Camera size={30} strokeWidth={1.5} aria-hidden="true"/>}
      </div>
      <div className="bq-apply-photo-actions">
       <label className="bq-apply-photo-picker"><Camera size={16}/>{photo?t('photoReplace'):t('photoSelect')}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} disabled={busy} />
       </label>
       {photo&&<button type="button" className="bq-apply-photo-remove" onClick={()=>{setPhoto(null);setError('')}} disabled={busy}><X size={15}/>{t('photoRemove')}</button>}
       <small>{t('photoHint')}</small>
      </div>
     </div>
     <small className="bq-apply-photo-private"><ShieldCheck size={15}/>{t('photoPrivacy')}</small>
    </div>
    <div className="bq-apply-honey" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>setForm({...form,website:e.target.value})}/></label></div>
    <label className="bq-apply-consent"><input type="checkbox" required checked={form.consent} onChange={e=>setForm({...form,consent:e.target.checked})}/><span>{t('consent')}</span></label>
    {error&&<p role="alert" className="bq-apply-error">{t(error as 'duplicate'|'limit'|'failed'|'photoError')}</p>}
    <button type="submit" disabled={busy||!form.consent}>{busy?t('pending'):t('submit')}<ArrowRight size={17}/></button>
   </form>}
  </div>
 </div></MarketplaceChrome>;
}