'use client';
import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,CheckCircle2,Handshake,ShieldCheck,Store,UtensilsCrossed,Wrench,Check,Images,ClipboardCheck} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {useLanguage} from '../components/Language';
import './apply.css';
import {UZ_REGIONS,UZ_PLACES,placeLabel} from '../lib/uzbekistan-locations';
import MediaPicker from '../components/MediaPicker';
const dictionary={
 partnerPortal:{ru:'Уже подключены? Кабинет партнёра',uz:'Hamkormisiz? Hamkor kabinetiga o‘ting',en:'Already a partner? Open your workspace'},
 eyebrow:{ru:'ПАРТНЁРСТВО / BIR QADAM',uz:'HAMKORLIK / BIR QADAM',en:'PARTNERSHIP / BIR QADAM'},
 title:{ru:'Присоединяйтесь к BIR QADAM.',uz:'BIR QADAM hamkori bo‘ling.',en:'Join BIR QADAM.'},
 subtitle:{ru:'Для магазинов, кафе, салонов, мастеров и других независимых компаний по всему Узбекистану.',uz:'Butun O‘zbekiston bo‘ylab do‘kon, kafe, salon, usta va mustaqil bizneslar uchun.',en:'For independent shops, cafés, salons, skilled professionals and businesses across Uzbekistan.'},
 name:{ru:'Название компании или вашей услуги',uz:'Biznesingiz yoki xizmatingiz nomi',en:'Business or service name'},
 contact:{ru:'Контактное лицо',uz:'Bog‘lanish uchun mas’ul shaxs',en:'Contact person'},
 phone:{ru:'Телефон для связи (+998)',uz:'Bog‘lanish telefoni (+998)',en:'Contact phone (+998)'},
 kind:{ru:'Тип деятельности',uz:'Faoliyat turi',en:'Business type'},
 category:{ru:'Направление',uz:'Yo‘nalish',en:'Category'},
 region:{ru:'Область или город республиканского подчинения',uz:'Hudud',en:'Region'},
 chooseRegion:{ru:'Выберите регион',uz:'Hududni tanlang',en:'Choose a region'},
 district:{ru:'Район или город в области',uz:'Viloyatdagi tuman yoki shahar',en:'District or city in the region'},
 chooseDistrict:{ru:'Выберите район или город',uz:'Tuman yoki shaharni tanlang',en:'Select district or city'},
 districtHelp:{ru:'По этому району заявка попадёт ответственному администратору. Название села можно указать ниже.',uz:'Ariza shu tuman mas’ul administratoriga yuboriladi. Qishloq nomini pastda kiriting.',en:'This district routes your request to the assigned administrator. Enter a village name below.'},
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
 logo:{ru:'Логотип компании',uz:'Korxona logotipi',en:'Business logo'},
 cover:{ru:'Главная обложка',uz:'Asosiy muqova rasmi',en:'Main cover image'},
 gallery:{ru:'Фотогалерея — до 10 фото',uz:'Fotogalereya — 10 tagacha',en:'Photo gallery — up to 10'},
 mediaLimit:{ru:'Общий размер всех фото не должен превышать 3,2 МБ.',uz:'Barcha rasmlar jami 3,2 MB dan oshmasligi kerak.',en:'Combined images must be below 3.2 MB.'},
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
 other_services:{ru:'Другие услуги',uz:'Boshqa xizmatlar',en:'Other services'},
 education_courses:{ru:'Учебные курсы',uz:'O‘quv kurslari',en:'Courses'},
 education_tutors:{ru:'Репетиторы',uz:'Repetitorlar',en:'Tutors'},
 education_schools:{ru:'Частные школы',uz:'Xususiy maktablar',en:'Private schools'},
 cleaning:{ru:"Клининг",uz:"Tozalash",en:"Cleaning"},
 car_wash:{ru:"Автомойка",uz:"Avtoyuvish",en:"Car wash"},
 laundry:{ru:"Прачечная / химчистка",uz:"Kir yuvish / kimyoviy tozalash",en:"Laundry / dry cleaning"},
 veterinary:{ru:"Ветеринария",uz:"Veterinariya",en:"Veterinary"},
 fitness:{ru:"Фитнес / спорт",uz:"Sport / fitnes",en:"Fitness / sports"},
 stepOne:{ru:'О бизнесе',uz:'Biznes haqida',en:'Business details'},
 stepTwo:{ru:'Фотографии',uz:'Suratlar',en:'Photos'},
 stepThree:{ru:'Проверка',uz:'Tekshirish',en:'Review'},
 step:{ru:'Шаг',uz:'Qadam',en:'Step'},
 continue:{ru:'Продолжить',uz:'Davom etish',en:'Continue'},
 previous:{ru:'Назад',uz:'Orqaga',en:'Back'},
 required:{ru:'Заполните данные, выберите область и район. Телефон должен быть в формате +998XXXXXXXXX.',uz:'Ma’lumotlarni, viloyat va tumanni tanlang. Telefon +998XXXXXXXXX shaklida bo‘lsin.',en:'Complete the details and select the region and district. Use +998XXXXXXXXX for phone.'},
 optionalPhotos:{ru:'Фото можно добавить сейчас или позже. Они помогают представить бизнес.',uz:'Suratlarni hozir yoki keyinroq qo‘shish mumkin.',en:'Add photos now or later to showcase your business.'},
 reviewTitle:{ru:'Проверьте заявку',uz:'Arizani tekshiring',en:'Review your application'},
 reviewHint:{ru:'После отправки данные попадут администратору. Публикация возможна только после проверки.',uz:'Yuborilgach ma’lumotlar administratorga boradi. E’lon faqat tekshiruvdan keyin chiqadi.',en:'An administrator will review your submission before publication.'},
 contacts:{ru:'Контакты',uz:'Aloqa',en:'Contact'},
 mediaSummary:{ru:'Загружено фото',uz:'Yuklangan suratlar',en:'Photos attached'},
 saved:{ru:'Текст анкеты сохраняется в этом браузере. Фотографии после обновления нужно выбрать снова.',uz:'Matn brauzerda saqlanadi. Sahifa yangilangach suratlarni qayta tanlang.',en:'Your text is saved in this browser. Re-select photos after refreshing.'},
} as const;
const types=['store','restaurant','hotel','service'] as const;
const categories=['other','barber','beauty','plumber','electrician','installer','repairs','automotive','medical','delivery','cafe','other_services','education_courses','education_tutors','education_schools','cleaning','car_wash','laundry','veterinary','fitness'] as const;
type Draft={name:string;contactName:string;phone:string;kind:typeof types[number];category:typeof categories[number];regionCode:string;districtCode:string;city:string;address:string;description:string;consent:boolean;website:string};
const categoryChoices:Record<Draft['kind'],readonly Draft['category'][]>={
 store:['other'],restaurant:['cafe','other'],hotel:['other'],
 service:['other_services','barber','beauty','plumber','electrician','installer','repairs','automotive','medical','delivery','education_courses','education_tutors','education_schools','cleaning','car_wash','laundry','veterinary','fitness','other']
};
const defaultCategory:Record<Draft['kind'],Draft['category']>={store:'other',restaurant:'cafe',hotel:'other',service:'other_services'};
const initial:Draft={name:'',contactName:'',phone:'',kind:'store',category:'other',regionCode:'',districtCode:'',city:'',address:'',description:'',consent:false,website:''};
export default function PartnerApplication(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof dictionary)=>dictionary[key][locale];
 const [form,setForm]=useState<Draft>(initial);
 const [step,setStep]=useState(1);
 const [ready,setReady]=useState(false);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState<'form'|'success'>('form');
 const [error,setError]=useState('');
 const [logo,setLogo]=useState<File[]>([]);
 const [cover,setCover]=useState<File[]>([]);
 const [gallery,setGallery]=useState<File[]>([]);
 const [mediaError,setMediaError]=useState(false);
 const mediaTotal=[...logo,...cover,...gallery].reduce((total,file)=>total+file.size,0);
 const photoCount=logo.length+cover.length+gallery.length;
 useEffect(()=>{
  try{
   const stored=localStorage.getItem('bq-partner-application-draft-v1');
   if(stored){
    const parsed=JSON.parse(stored) as Partial<Draft>;
    const validKind=types.includes(parsed.kind as Draft['kind']);
    const validCategory=categories.includes(parsed.category as Draft['category']);
    setForm({...initial,
     name:typeof parsed.name==='string'?parsed.name.slice(0,120):'',
     contactName:typeof parsed.contactName==='string'?parsed.contactName.slice(0,120):'',
     phone:typeof parsed.phone==='string'?parsed.phone.slice(0,20):'',
     regionCode:UZ_REGIONS.find(r=>r.id===parsed.regionCode)?.id??'',
     districtCode:UZ_PLACES.some(place=>place.id===parsed.districtCode&&place.region===parsed.regionCode)?parsed.districtCode as string:'',
     city:typeof parsed.city==='string'?parsed.city.slice(0,100):'',
     address:typeof parsed.address==='string'?parsed.address.slice(0,250):'',
     description:typeof parsed.description==='string'?parsed.description.slice(0,1500):'',
     kind:validKind?parsed.kind as Draft['kind']:initial.kind,
     category:validCategory&&categoryChoices[validKind?parsed.kind as Draft['kind']:initial.kind].includes(parsed.category as Draft['category'])?parsed.category as Draft['category']:defaultCategory[validKind?parsed.kind as Draft['kind']:initial.kind],
     consent:parsed.consent===true,website:''});
   }
  }catch{/* Browser storage may be unavailable. */}
  setReady(true);
 },[]);
 useEffect(()=>{if(!ready||status==='success')return;try{localStorage.setItem('bq-partner-application-draft-v1',JSON.stringify({...form,website:''}))}catch{/* Private mode */}},[form,ready,status]);
 const checkDetails=()=>form.name.trim().length>=2&&form.contactName.trim().length>=2&&
  /^\+998\d{9}$/.test(form.phone)&&form.city.trim().length>=2&&UZ_REGIONS.some(r=>r.id===form.regionCode)&&
  UZ_PLACES.some(place=>place.region===form.regionCode&&place.id===form.districtCode);
 const next=()=>{
  setError('');
  if(step===1&&!checkDetails()){setError('required');return}
  if(step===2&&mediaTotal>3355443){setMediaError(true);return}
  setMediaError(false);
  setStep(value=>Math.min(3,value+1));
  window.scrollTo({top:0,behavior:'smooth'});
 };
 const previous=()=>{setError('');setStep(value=>Math.max(1,value-1));window.scrollTo({top:0,behavior:'smooth'})};
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  if(step!==3){next();return}
  if(busy||!form.consent)return;
  if(!checkDetails()){setStep(1);setError('required');return}
  if(mediaTotal>3355443){setStep(2);setMediaError(true);return}
  setBusy(true);setError('');setMediaError(false);
  try{
   const payload=new FormData();
   payload.append('application',JSON.stringify(form));
   logo.forEach(file=>payload.append('logo',file,file.name));
   cover.forEach(file=>payload.append('cover',file,file.name));
   gallery.forEach(file=>payload.append('gallery',file,file.name));
   const response=await fetch('/api/partner-applications',{method:'POST',credentials:'same-origin',body:payload});
   if(!response.ok){setError(response.status===409?'duplicate':response.status===429?'limit':'failed');return}
   try{localStorage.removeItem('bq-partner-application-draft-v1')}catch{}
   setStatus('success');
  }catch{setError('failed')}finally{setBusy(false)}
 };
 const translate=(key:string)=>t((key in dictionary?key:'other') as keyof typeof dictionary);
 return <MarketplaceChrome active="services"><main className="bq-apply">
  <div className="bq-apply-header"><Link href="/services"><ArrowLeft size={17}/>{t('back')}</Link></div>
  <div className="bq-apply-layout">
   <section className="bq-apply-intro">
    <div className="bq-apply-eyebrow"><span/>{t('eyebrow')}</div>
    <h1>{t('title')}</h1><p>{t('subtitle')}</p>
    <div className="bq-apply-symbols"><span><Store size={20}/></span><span><UtensilsCrossed size={20}/></span><span><Wrench size={20}/></span><span><Handshake size={20}/></span></div>
    <div className="bq-apply-safe"><ShieldCheck size={17}/>{t('secure')}</div>
   </section>
   {status==='success'?<section className="bq-apply-confirm" role="status">
    <CheckCircle2 size={46}/><h2>{t('success')}</h2><p>{t('successBody')}</p><Link href="/services">{t('back')}<ArrowRight size={17}/></Link>
   </section>:
   <form className="bq-apply-form bq-apply-wizard" onSubmit={submit} noValidate>
    <div className="bq-apply-progress">
     <div className="bq-apply-progress-top"><span>{t('step')} {step} / 3</span><strong>{t(step===1?'stepOne':step===2?'stepTwo':'stepThree')}</strong></div>
     <div className="bq-apply-progress-track"><span style={{width:step*100/3+'%'}}/></div>
     <div className="bq-apply-steps">{(['stepOne','stepTwo','stepThree'] as const).map((key,index)=>
      <span className={index+1===step?'is-current':index+1<step?'is-complete':''} key={key}>{index+1<step?<Check size={12}/>:index+1} {t(key)}</span>)}</div>
    </div>
    <div className="bq-apply-stage" key={step}>
    {step===1&&<div className="bq-apply-fields">
     <label>{t('name')}<input required autoComplete="organization" minLength={2} maxLength={120} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
     <label>{t('contact')}<input required autoComplete="name" minLength={2} maxLength={120} value={form.contactName} onChange={e=>setForm({...form,contactName:e.target.value})}/></label>
     <label>{t('phone')}<input required type="tel" inputMode="tel" autoComplete="tel" placeholder="+998901234567" pattern="[+]998[0-9]{9}" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
     <fieldset className="bq-apply-kind">
      <legend>{t('kind')}</legend>
      <div className="bq-apply-kind-options">{types.map(k=><label key={k} className={form.kind===k?'is-selected':''}>
       <input type="radio" name="business-kind" value={k} checked={form.kind===k} onChange={()=>setForm({...form,kind:k,category:defaultCategory[k]})}/>
       <span className="bq-apply-kind-icon">{k==='store'?<Store size={20}/>:k==='restaurant'?<UtensilsCrossed size={20}/>:k==='hotel'?<Handshake size={20}/>:<Wrench size={20}/>}</span>
       <span>{t(k)}</span><CheckCircle2 className="bq-apply-kind-check" size={17}/>
      </label>)}</div>
     </fieldset>
     {categoryChoices[form.kind].length>1&&<label>{t('category')}<select value={form.category} onChange={e=>setForm({...form,category:e.target.value as Draft['category']})}>{categoryChoices[form.kind].map(k=><option value={k} key={k}>{t(k)}</option>)}</select></label>}
     <label>{t('region')}<select required value={form.regionCode} onChange={e=>setForm({...form,regionCode:e.target.value,districtCode:''})}><option value="">{t('chooseRegion')}</option>{UZ_REGIONS.map(region=><option key={region.id} value={region.id}>{region[locale]}</option>)}</select></label>
     <label>{t('district')}<select required disabled={!form.regionCode} value={form.districtCode} onChange={e=>setForm({...form,districtCode:e.target.value})}>
      <option value="">{t('chooseDistrict')}</option>
      {UZ_PLACES.filter(place=>place.region===form.regionCode).sort((a,b)=>placeLabel(a,locale).localeCompare(placeLabel(b,locale))).map(place=>
       <option key={place.id} value={place.id}>{placeLabel(place,locale)}</option>)}
     </select><small>{t('districtHelp')}</small></label>
     <label>{t('city')}<input required minLength={2} maxLength={100} value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label>
     <label>{t('address')}<input maxLength={250} value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
     <label>{t('description')}<textarea rows={3} maxLength={1500} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
    </div>}
    {step===2&&<div className="bq-apply-multi">
     <div className="bq-apply-stage-title"><Images size={21}/><div><h2>{t('stepTwo')}</h2><p>{t('optionalPhotos')}</p></div></div>
     <MediaPicker title={t('logo')} max={1} files={logo} onChange={setLogo} locale={locale} totalBytes={3355443-mediaTotal+logo.reduce((n,f)=>n+f.size,0)}/>
     <MediaPicker title={t('cover')} max={1} files={cover} onChange={setCover} locale={locale} totalBytes={3355443-mediaTotal+cover.reduce((n,f)=>n+f.size,0)}/>
     <MediaPicker title={t('gallery')} max={10} files={gallery} onChange={setGallery} locale={locale} totalBytes={3355443-mediaTotal+gallery.reduce((n,f)=>n+f.size,0)}/>
     <small>{t('photoPrivacy')} {t('mediaLimit')}</small>
     {mediaError&&<p className="bq-apply-error" role="alert">{t('mediaLimit')}</p>}
    </div>}
    {step===3&&<div className="bq-apply-review">
     <div className="bq-apply-stage-title"><ClipboardCheck size={22}/><div><h2>{t('reviewTitle')}</h2><p>{t('reviewHint')}</p></div></div>
     <dl>
      <div><dt>{t('name')}</dt><dd>{form.name}</dd></div>
      <div><dt>{t('contact')}</dt><dd>{form.contactName}</dd></div>
      <div><dt>{t('phone')}</dt><dd>{form.phone}</dd></div>
      <div><dt>{t('kind')} · {t('category')}</dt><dd>{translate(form.kind)} · {translate(form.category)}</dd></div>
      <div><dt>{t('region')}</dt><dd>{UZ_REGIONS.find(r=>r.id===form.regionCode)?.[locale]}</dd></div>
      <div><dt>{t('district')}</dt><dd>{placeLabel(UZ_PLACES.find(place=>place.id===form.districtCode)!,locale)}</dd></div>
      <div><dt>{t('city')}</dt><dd>{form.city}{form.address?' · '+form.address:''}</dd></div>
      {form.description&&<div><dt>{t('description')}</dt><dd>{form.description}</dd></div>}
      <div><dt>{t('mediaSummary')}</dt><dd>{photoCount}</dd></div>
     </dl>
     <label className="bq-apply-consent"><input type="checkbox" required checked={form.consent} onChange={e=>setForm({...form,consent:e.target.checked})}/><span>{t('consent')}</span></label>
    </div>}
    </div>
    <div className="bq-apply-honey" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>setForm({...form,website:e.target.value})}/></label></div>
    {error&&<p role="alert" className="bq-apply-error">{t(error as 'required'|'duplicate'|'limit'|'failed')}</p>}
    <div className="bq-apply-actions">
     {step>1&&<button type="button" className="bq-apply-prev" onClick={previous} disabled={busy}><ArrowLeft size={16}/>{t('previous')}</button>}
     {step<3?<button type="button" className="bq-apply-next" onClick={next}>{t('continue')}<ArrowRight size={17}/></button>:
      <button type="submit" className="bq-apply-next" disabled={busy||!form.consent}>{busy?t('pending'):t('submit')}<ArrowRight size={17}/></button>}
    </div>
    <p className="bq-apply-draft"><ShieldCheck size={14}/>{t('saved')}</p>
   </form>}
  </div>
  <div className="bq-apply-portal-link"><Link href="/partner">{t('partnerPortal')}<ArrowRight size={16}/></Link></div>
 </main></MarketplaceChrome>;
}