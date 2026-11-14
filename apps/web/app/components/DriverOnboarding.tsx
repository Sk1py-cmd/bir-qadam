'use client';

import {useState, type ChangeEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft, ArrowRight, CarFront, Check, CheckCircle2, ChevronRight, FileText, MapPin, ShieldCheck, UserRound, UploadCloud} from 'lucide-react';
import {useLanguage} from './Language';
import {UZ_REGIONS} from '../lib/uzbekistan-locations';

const words = {
 entry:{uz:'Haydovchi bo‘lish',ru:'Стать водителем',en:'Become a driver'},
 title:{uz:'Haydovchi bo‘lish',ru:'Стать водителем',en:'Become a driver'},
 subtitle:{uz:'BIR QADAM hamkori bo‘lish uchun ma’lumotlaringizni tayyorlang.',ru:'Заполните короткую анкету для работы с BIR QADAM.',en:'Prepare your details to become a BIR QADAM driver partner.'},
 draft:{uz:'Anketa namunasi',ru:'Предварительная анкета',en:'Registration preview'},
 step:{uz:'Bosqich',ru:'Шаг',en:'Step'},
 personal:{uz:'Shaxsiy ma’lumotlar',ru:'Личные данные',en:'Personal details'},
 personalDesc:{uz:'O‘zingiz va ishlaydigan hududingiz haqida.',ru:'Расскажите о себе и регионе работы.',en:'Tell us about yourself and your region.'},
 car:{uz:'Avtomobil',ru:'Автомобиль',en:'Vehicle'},
 carDesc:{uz:'Yo‘lovchilarni tashish uchun avtomobil ma’lumotlari.',ru:'Данные автомобиля для поездок.',en:'Details of the vehicle for rides.'},
 documents:{uz:'Hujjatlar va xizmatlar',ru:'Документы и услуги',en:'Documents and services'},
 docsDesc:{uz:'Hujjatlarni tanlang va yo‘nalishlarni belgilang.',ru:'Выберите документы и направления работы.',en:'Select documents and the rides you want to offer.'},
 review:{uz:'Ma’lumotlarni tekshirish',ru:'Проверка анкеты',en:'Review application'},
 reviewDesc:{uz:'Davom etishdan oldin ma’lumotlarni tekshiring.',ru:'Проверьте данные перед отправкой.',en:'Check your details before submission.'},
 first:{uz:'Ism',ru:'Имя',en:'First name'},
 last:{uz:'Familiya',ru:'Фамилия',en:'Last name'},
 phone:{uz:'Telefon raqami',ru:'Номер телефона',en:'Phone number'},
 region:{uz:'Ishlash hududi',ru:'Регион работы',en:'Working region'},
 regionPlaceholder:{uz:'Viloyatni tanlang',ru:'Выберите регион',en:'Select a region'},
 make:{uz:'Avtomobil markasi',ru:'Марка автомобиля',en:'Vehicle make'},
 model:{uz:'Model',ru:'Модель',en:'Model'},
 year:{uz:'Ishlab chiqarilgan yil',ru:'Год выпуска',en:'Year of manufacture'},
 plate:{uz:'Davlat raqami',ru:'Госномер',en:'License plate'},
 services:{uz:'Qayerda ishlamoqchisiz?',ru:'Какие поездки хотите выполнять?',en:'Which rides would you like to offer?'},
 city:{uz:'Shahar ichida',ru:'По городу',en:'City rides'},
 cityDesc:{uz:'Shahar bo‘ylab buyurtmalar',ru:'Заказы внутри города',en:'Rides within the city'},
 intercity:{uz:'Shaharlararo',ru:'Междугородние',en:'Intercity rides'},
 intercityDesc:{uz:'Shaharlar va viloyatlar o‘rtasida',ru:'Между городами и регионами',en:'Between cities and regions'},
 license:{uz:'Haydovchilik guvohnomasi',ru:'Водительское удостоверение',en:'Driver license'},
 registration:{uz:'Avtomobil texnik pasporti',ru:'Техпаспорт автомобиля',en:'Vehicle registration'},
 chooseFile:{uz:'Faylni tanlash',ru:'Выбрать файл',en:'Choose file'},
 fileHint:{uz:'JPG, PNG yoki PDF · 8 MB gacha',ru:'JPG, PNG или PDF · до 8 МБ',en:'JPG, PNG or PDF · up to 8 MB'},
 localOnly:{uz:'Hozir fayllar faqat qurilmangizda qoladi. Serverga yuborilmaydi.',ru:'Сейчас файлы остаются только на вашем устройстве и не загружаются на сервер.',en:'For now, files stay on your device and are not uploaded.'},
 next:{uz:'Davom etish',ru:'Продолжить',en:'Continue'},
 back:{uz:'Orqaga',ru:'Назад',en:'Back'},
 errorPersonal:{uz:'Ism, familiya, telefon va hududni to‘g‘ri kiriting. Telefon: +998 va 9 ta raqam.',ru:'Проверьте имя, фамилию, регион и телефон (+998 и 9 цифр).',en:'Check name, surname, region and phone (+998 and 9 digits).'},
 errorCar:{uz:'Marka, model, yil va davlat raqamini tekshiring.',ru:'Проверьте марку, модель, год выпуска и госномер.',en:'Check vehicle make, model, year and license plate.'},
 errorService:{uz:'Kamida bitta xizmatni tanlang.',ru:'Выберите хотя бы один тип поездок.',en:'Choose at least one ride type.'},
 errorDocs:{uz:'Ikkala hujjatni tanlang.',ru:'Выберите оба документа.',en:'Select both documents.'},
 errorFile:{uz:'Faqat JPG, PNG yoki 8 MB gacha PDF faylini tanlang.',ru:'Выберите JPG, PNG или PDF размером до 8 МБ.',en:'Choose a JPG, PNG or PDF of up to 8 MB.'},
 notSent:{uz:'Ariza yuborilmadi',ru:'Заявка ещё не отправлена',en:'Application not submitted'},
 notLive:{uz:'Hujjatlarni xavfsiz yuborish va tekshirish tizimi ulanmaguncha arizalar qabul qilinmaydi.',ru:'Отправка станет доступна после подключения защищённой регистрации и проверки администратором. Сейчас это рабочий прототип формы.',en:'Submission will be available after secure registration and administrator review are connected. This is a functional form preview.'},
 waiting:{uz:'Yuborish hali mavjud emas',ru:'Отправка пока недоступна',en:'Submission not available yet'},
 privacy:{uz:'Haqiqiy hujjatlarni yuklash majburiy emas: sayt hali sinov rejimida.',ru:'Не используйте реальные документы для тестирования: платформа пока в разработке.',en:'Avoid using real documents while the platform is in development.'},
 home:{uz:'Profilga qaytish',ru:'Вернуться в профиль',en:'Back to profile'},
 completed:{uz:'Tekshirishga tayyor',ru:'Готово к проверке',en:'Ready for review'}
} as const;
type Phrase=keyof typeof words;
type DriverFields={first:string;last:string;phone:string;region:string;make:string;model:string;year:string;plate:string};
const initial:DriverFields={first:'',last:'',phone:'',region:'',make:'',model:'',year:'',plate:''};
const maxFileSize=8*1024*1024;
const allowedExtensions=/\.(jpe?g|png|pdf)$/i;

function TextField({id,label,value,onChange,placeholder,type='text',maxLength}:{
 id:string;label:string;value:string;onChange:(value:string)=>void;placeholder?:string;type?:string;maxLength?:number
}){
 return <label className="bq-driver-field" htmlFor={'bq-driver-'+id}>
  <span>{label}</span>
  <input id={'bq-driver-'+id} autoComplete="off" type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength}/>
 </label>;
}

export function DriverEntryLink(){
 const {locale}=useLanguage();
 return <Link className="bq-profile-page-link" href="/driver/register"><CarFront size={21} aria-hidden="true"/><span>{words.entry[locale]}</span><ChevronRight size={19} aria-hidden="true"/></Link>;
}

export default function DriverOnboarding(){
 const {locale}=useLanguage();
 const t=(key:Phrase)=>words[key][locale];
 const [step,setStep]=useState(0);
 const [form,setForm]=useState<DriverFields>(initial);
 const [city,setCity]=useState(true);
 const [intercity,setIntercity]=useState(false);
 const [licenseFile,setLicenseFile]=useState<File|null>(null);
 const [registrationFile,setRegistrationFile]=useState<File|null>(null);
 const [error,setError]=useState('');
 const fields=(key:keyof DriverFields,value:string)=>{setForm(previous=>({...previous,[key]:value}));setError('');};
 const phoneDigits=form.phone.replace(/\D/g,'');
 const validPhone=/^(998)?\d{9}$/.test(phoneDigits);
 const numberForReview=phoneDigits.length===9?'+998'+phoneDigits:'+'+phoneDigits;
 const region=UZ_REGIONS.find(item=>item.id===form.region);
 const years=new Date().getFullYear();

 const pickFile=(event:ChangeEvent<HTMLInputElement>,which:'license'|'registration')=>{
  const file=event.target.files?.[0];
  if(!file)return;
  if(file.size>maxFileSize||!allowedExtensions.test(file.name)){
   setError(t('errorFile'));
   event.target.value='';
   return;
  }
  if(which==='license')setLicenseFile(file);
  else setRegistrationFile(file);
  setError('');
  event.target.value='';
 };
 const next=()=>{
  setError('');
  if(step===0){
   if(form.first.trim().length<2||form.last.trim().length<2||!validPhone||!region){setError(t('errorPersonal'));return;}
  }
  if(step===1){
   const y=Number(form.year);
   if(form.make.trim().length<2||form.model.trim().length<1||!Number.isInteger(y)||y<1980||y>years+1||form.plate.replace(/[\s-]/g,'').length<6){
    setError(t('errorCar'));return;
   }
  }
  if(step===2){
   if(!city&&!intercity){setError(t('errorService'));return;}
   if(!licenseFile||!registrationFile){setError(t('errorDocs'));return;}
  }
  setStep(current=>Math.min(3,current+1));
 };
 const previous=()=>{setError('');setStep(current=>Math.max(0,current-1));};
 const labels=[t('personal'),t('car'),t('documents'),t('review')];
 return <section className="bq-driver-onboarding">
  <Link href="/profile" className="bq-driver-backlink"><ArrowLeft size={16} aria-hidden="true"/>{t('home')}</Link>
  <header className="bq-driver-heading">
   <div className="bq-driver-eyebrow"><CarFront size={15} aria-hidden="true"/> BIR QADAM · {t('draft')}</div>
   <h1>{t('title')}</h1>
   <p>{t('subtitle')}</p>
  </header>
  <div className="bq-driver-progress" aria-label={t('step')+' '+(step+1)+' / 4'}>
   {labels.map((label,index)=><div className={'bq-driver-progress-item'+(index<=step?' is-current':'')} key={label} title={label} aria-current={index===step?'step':undefined}><span/></div>)}
  </div>
  <div className="bq-driver-step-indicator">{t('step')} {step+1} / 4 <span>{labels[step]}</span></div>
  <div className="bq-driver-panel" key={step}>
   <div className="bq-driver-section-head">
    <div className="bq-driver-section-icon">{step===0?<UserRound size={21}/>:step===1?<CarFront size={21}/>:step===2?<FileText size={21}/>:<CheckCircle2 size={21}/>}</div>
    <div><h2>{labels[step]}</h2><p>{t((['personalDesc','carDesc','docsDesc','reviewDesc'] as const)[step])}</p></div>
   </div>
   {step===0&&<div className="bq-driver-fields">
    <div className="bq-driver-two">
     <TextField id="first" label={t('first')} value={form.first} onChange={v=>fields('first',v)} maxLength={70}/>
     <TextField id="last" label={t('last')} value={form.last} onChange={v=>fields('last',v)} maxLength={70}/>
    </div>
    <TextField id="phone" label={t('phone')} type="tel" placeholder="+998 90 123 45 67" value={form.phone} onChange={v=>fields('phone',v)} maxLength={22}/>
    <label className="bq-driver-field" htmlFor="bq-driver-region"><span>{t('region')}</span>
     <select id="bq-driver-region" value={form.region} onChange={e=>fields('region',e.target.value)}>
      <option value="">{t('regionPlaceholder')}</option>
      {UZ_REGIONS.map(item=><option value={item.id} key={item.id}>{item[locale]}</option>)}
     </select>
    </label>
   </div>}
   {step===1&&<div className="bq-driver-fields">
    <div className="bq-driver-two">
     <TextField id="make" label={t('make')} placeholder="Chevrolet" value={form.make} onChange={v=>fields('make',v)} maxLength={50}/>
     <TextField id="model" label={t('model')} placeholder="Cobalt" value={form.model} onChange={v=>fields('model',v)} maxLength={50}/>
    </div>
    <div className="bq-driver-two">
     <TextField id="year" label={t('year')} type="number" placeholder="2022" value={form.year} onChange={v=>fields('year',v)} />
     <TextField id="plate" label={t('plate')} placeholder="01 A 123 BC" value={form.plate} onChange={v=>fields('plate',v)} maxLength={16}/>
    </div>
   </div>}
   {step===2&&<div className="bq-driver-fields">
    <p className="bq-driver-field-title"><MapPin size={16} aria-hidden="true"/>{t('services')}</p>
    <div className="bq-driver-service-list">
     <label className="bq-driver-service"><input type="checkbox" checked={city} onChange={e=>{setCity(e.target.checked);setError('');}}/><span><strong>{t('city')}</strong><small>{t('cityDesc')}</small></span><Check size={18} aria-hidden="true"/></label>
     <label className="bq-driver-service"><input type="checkbox" checked={intercity} onChange={e=>{setIntercity(e.target.checked);setError('');}}/><span><strong>{t('intercity')}</strong><small>{t('intercityDesc')}</small></span><Check size={18} aria-hidden="true"/></label>
    </div>
    <div className="bq-driver-upload-list">
     {([{key:'license',label:t('license'),file:licenseFile},{key:'registration',label:t('registration'),file:registrationFile}] as const).map(item=><label className="bq-driver-upload" key={item.key}>
      <UploadCloud size={20} aria-hidden="true"/><span><strong>{item.label}</strong><small>{item.file?item.file.name:t('chooseFile')}</small></span>
      {item.file?<CheckCircle2 size={18} aria-hidden="true"/>:<ChevronRight size={18} aria-hidden="true"/>}
      <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={e=>pickFile(e,item.key)} aria-label={item.label}/>
     </label>)}
     <p className="bq-driver-file-note">{t('fileHint')}</p>
    </div>
    <div className="bq-driver-privacy"><ShieldCheck size={17} aria-hidden="true"/><p>{t('localOnly')} {t('privacy')}</p></div>
   </div>}
   {step===3&&<div className="bq-driver-review">
    <div className="bq-driver-summary">
     <div><small>{t('first')} / {t('last')}</small><strong>{form.first.trim()} {form.last.trim()}</strong></div>
     <div><small>{t('phone')}</small><strong>{numberForReview}</strong></div>
     <div><small>{t('region')}</small><strong>{region?.[locale]}</strong></div>
     <div><small>{t('car')}</small><strong>{form.make} {form.model} · {form.year}</strong></div>
     <div><small>{t('plate')}</small><strong>{form.plate.toUpperCase()}</strong></div>
     <div><small>{t('services')}</small><strong>{[city?t('city'):'',intercity?t('intercity'):''].filter(Boolean).join(' · ')}</strong></div>
     <div><small>{t('documents')}</small><strong>{licenseFile?.name} · {registrationFile?.name}</strong></div>
    </div>
    <div className="bq-driver-notlive" role="status"><ShieldCheck size={20} aria-hidden="true"/><div><strong>{t('notSent')}</strong><p>{t('notLive')}</p></div></div>
   </div>}
  </div>
  {error&&<p className="bq-driver-error" role="alert">{error}</p>}
  <div className="bq-driver-actions">
   {step>0&&<button type="button" className="bq-driver-secondary" onClick={previous}><ArrowLeft size={16} aria-hidden="true"/>{t('back')}</button>}
   {step<3?<button type="button" className="bq-driver-primary" onClick={next}>{t('next')}<ArrowRight size={17} aria-hidden="true"/></button>:<button type="button" className="bq-driver-primary" disabled title={t('notLive')}>{t('waiting')}</button>}
  </div>
 </section>;
}
