'use client';
import {useCallback,useEffect,useMemo,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,BriefcaseBusiness,CarFront,Check,ClipboardList,Grid2X2,Handshake,House,LockKeyhole,Megaphone,Plus,Search,ShieldCheck,ShoppingBag,Wrench,X} from 'lucide-react';
import {useLanguage,translate} from '../components/Language';
import {STORE_CATEGORY_IDS,type StoreCategory} from '../lib/store-categories';
import {UZ_REGIONS,UZ_PLACES,placeLabel,regionLabel} from '../lib/uzbekistan-locations';
import './admin-market.css';
import PartnerOffers from './PartnerOffers';
import PartnerMedia from './PartnerMedia';
import PartnerOnboardingTerms,{initialTerms,type OnboardingTerms} from './PartnerOnboardingTerms';
import AdminAdMedia from './AdminAdMedia';
import MediaPicker from '../components/MediaPicker';

type Partner={id:string;name:string;kind:string;category:string;logoUrl?:string|null;coverUrl?:string|null;galleryCount?:number;storeCategories?:StoreCategory[];city:string;regionCode:string|null;districtCode:string|null;address:string|null;active:boolean;ownerPhone:string;description:string;photoUrl:string|null;publicPhone:string|null;contactName:string|null;workingHours:string|null;landmark:string|null;websiteUrl:string|null;telegramUrl:string|null;createdAt:string};
type Ad={id:string;title:string;description:string;category:string;city:string;phone:string;price:string|null;status:'pending'|'approved'|'rejected'|'closed';createdAt:string;photos?:{id:string;url:string}[]};
type Kind='partners'|'classifieds';
type PForm={name:string;ownerPhone:string;kind:string;category:string;storeCategories:StoreCategory[];city:string;regionCode:string;districtCode:string;address:string;description:string;photoUrl:string;publicPhone:string;contactName:string;workingHours:string;landmark:string;websiteUrl:string;telegramUrl:string};
type AForm={title:string;description:string;category:string;city:string;phone:string;price:string};
const initialPartner:PForm={name:'',ownerPhone:'',kind:'store',category:'other',storeCategories:[],city:'',regionCode:'',districtCode:'',address:'',description:'',photoUrl:'',publicPhone:'',contactName:'',workingHours:'',landmark:'',websiteUrl:'',telegramUrl:''};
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
 editAd:{ru:'Редактировать объявление',uz:'E’lonni tahrirlash',en:'Edit listing'},
 allCategories:{ru:'Все категории',uz:'Barcha toifalar',en:'All categories'},
 adInfo:{ru:'Описание и категория',uz:'Tavsif va toifa',en:'Listing details'},
 adContact:{ru:'Место и контакты',uz:'Joylashuv va aloqa',en:'Location and contact'},
 adPrice:{ru:'Цена и фотографии',uz:'Narx va suratlar',en:'Price and photos'},
 editingPhotosHint:{ru:'Фотографии можно изменить кнопкой «Фото для проверки» в карточке объявления.',uz:'Rasmlarni e’lon kartasidagi «Tekshiruv uchun rasmlar» tugmasi orqali o‘zgartirish mumkin.',en:'Edit photos from the listing card using the Photos button.'},
 editedAdReview:{ru:'После изменения объявления оно вернётся на ручную проверку.',uz:'E’lon tahrirlangach, qayta qo‘lda tekshiriladi.',en:'Editing a listing sends it back to manual review.'},
 newAdReview:{ru:'После сохранения объявление попадёт на проверку перед публикацией.',uz:'Saqlangan e’lon chop etilishidan avval tekshiriladi.',en:'New listings are reviewed before publication.'},
 edit:{ru:'Редактировать',uz:'Tahrirlash',en:'Edit'},
 save:{ru:'Сохранить',uz:'Saqlash',en:'Save'},
 cancel:{ru:'Отмена',uz:'Bekor qilish',en:'Cancel'},
 search:{ru:'Поиск по названию, телефону или городу',uz:'Nom, telefon yoki shahar bo‘yicha qidirish',en:'Search name, phone or city'},
 allRegions:{ru:'Все области',uz:'Barcha viloyatlar',en:'All regions'},
 allDistricts:{ru:'Все районы и города',uz:'Barcha tuman va shaharlar',en:'All districts and cities'},
 districts:{ru:'Район / город',uz:'Tuman / shahar',en:'District / city'},
 galleryCount:{ru:'Фото заведения',uz:'Muassasa suratlari',en:'Business photos'},
 all:{ru:'Все',uz:'Barchasi',en:'All'},
 active:{ru:'Активные',uz:'Faollar',en:'Active'},
 inactive:{ru:'Неактивные',uz:'Nofaollar',en:'Inactive'},
 pending:{ru:'На проверке',uz:'Tekshiruvda',en:'Pending'},
 approved:{ru:'Одобрены',uz:'Tasdiqlangan',en:'Approved'},
 rejected:{ru:'Отклонены',uz:'Rad etilgan',en:'Rejected'},
 closed:{ru:'Закрыто владельцем',uz:'Egasi yopgan',en:'Closed by owner'},
 photos:{ru:'Фото для проверки',uz:'Tekshiruv uchun rasmlar',en:'Photos to review'},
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
 businessInfo:{ru:'Основная информация',uz:'Asosiy ma’lumotlar',en:'Business information'},
 locationInfo:{ru:'Адрес и расположение',uz:'Manzil va joylashuv',en:'Location and address'},
 contactsInfo:{ru:'Контакты и режим работы',uz:'Aloqa va ish vaqti',en:'Contact details and hours'},
 profileInfo:{ru:'Профиль и фотографии',uz:'Profil va suratlar',en:'Profile and photos'},
 ownerPhoneLabel:{ru:'Номер владельца (+998)',uz:'Egasi telefoni (+998)',en:'Owner phone (+998)'},
 contactName:{ru:'Контактное лицо',uz:'Mas’ul shaxs',en:'Contact person'},
 workingHours:{ru:'График работы',uz:'Ish vaqti',en:'Opening hours'},
 workingHoursHint:{ru:'Например: Пн–Вс, 09:00–21:00',uz:'Masalan: Du–Ya, 09:00–21:00',en:'e.g. Mon–Sun, 09:00–21:00'},
 websiteUrl:{ru:'Сайт компании (HTTPS)',uz:'Kompaniya sayti (HTTPS)',en:'Business website (HTTPS)'},
 telegramUrl:{ru:'Telegram (ссылка https://t.me/...)',uz:'Telegram (https://t.me/... havola)',en:'Telegram link (https://t.me/...)'},
 landmark:{ru:'Ориентир, здание, вход',uz:'Mo‘ljal, bino va kirish',en:'Landmark and entrance'},
 findPlace:{ru:'Поиск города или района',uz:'Shahar yoki tumanni qidirish',en:'Search city or district'},
 missingPlace:{ru:'Нет нужного города или населённого пункта?',uz:'Kerakli shahar yoki aholi punkti yo‘qmi?',en:'Cannot find the town or settlement?'},
 enterPlace:{ru:'Указать место вручную',uz:'Joy nomini qo‘lda kiritish',en:'Enter a place manually'},
 customLocality:{ru:'Город, посёлок или село',uz:'Shahar, shaharcha yoki qishloq',en:'City, town or village'},
 optionalDistrict:{ru:'Район (если есть в списке)',uz:'Tuman (ro‘yxatda bo‘lsa)',en:'District (when listed)'},
 noPlaceFound:{ru:"В справочнике нет такого названия. Нажмите «Указать место вручную» — введённое название сохранится.",uz:"Bu joy ro‘yxatda yo‘q. «Joy nomini qo‘lda kiritish» tugmasini bosing — kiritilgan nom saqlanadi.",en:"No matching place in the directory. Choose “Enter a place manually”; your search will be kept."},
 placeCoverage:{ru:"Городов и районов в выбранной области",uz:"Tanlangan viloyatdagi shahar va tumanlar",en:"Cities and districts in the selected region"},
 noDistrict:{ru:'Район не указан',uz:'Tuman ko‘rsatilmagan',en:'District not specified'},
 backToPlaces:{ru:'Выбрать из справочника',uz:'Ro‘yxatdan tanlash',en:'Select from directory'},
 customPlaceNote:{ru:'Населённый пункт будет привязан к выбранной области и проверен администратором до публикации.',uz:'Manzil tanlangan viloyatga biriktiriladi va e’lon qilishdan oldin tekshiriladi.',en:'The locality is linked to your chosen region and reviewed before publication.'},
 verifiedPlacesNote:{ru:'14 регионов и города/районы из справочника. Небольшие населённые пункты можно указать вручную.',uz:'14 hudud va ro‘yxatdagi shahar/tumanlar. Boshqa joylarni qo‘lda kiriting.',en:'14 regions and catalogued cities/districts. Smaller settlements can be entered manually.'},
 photoHelp:{ru:'Выберите фотографии с телефона или компьютера. После сохранения карточки откроется галерея для подтверждения загрузки.',uz:'Telefon yoki kompyuterdan rasmlarni tanlang. Saqlagach suratlarni yuklash uchun galereya ochiladi.',en:'Choose photos from your phone or computer. After saving, confirm them in the gallery.'},
 photoFromDevice:{ru:'Фото с телефона или компьютера',uz:'Telefon yoki kompyuterdan rasmlar',en:'Photos from phone or computer'},
 galleryOnEdit:{ru:'Уже загруженные фото сохранятся. Чтобы их удалить или заменить, откройте «Фотографии» у партнёра.',uz:'Yuklangan suratlar saqlanadi. Ularni almashtirish yoki o‘chirish uchun «Suratlar»ni oching.',en:'Existing photos stay saved. To replace or remove them, open Photos on the partner card.'},
 partnerPhotoLogo:{ru:'Логотип',uz:'Logotip',en:'Logo'},
 partnerPhotoCover:{ru:'Обложка',uz:'Muqova',en:'Cover'},
 partnerPhotoGallery:{ru:'Фотографии заведения — до 6',uz:'Muassasa suratlari — 6 tagacha',en:'Business gallery — up to 6'},
 photoUpload:{ru:'Фото объявления — до 6',uz:'E’lon rasmlari — 6 tagacha',en:'Listing photos — up to 6'},
 photoUploadHint:{ru:'Выберите до 6 фотографий. После создания объявления они будут готовы к загрузке в безопасном окне. До одобрения покупатели их не увидят.',uz:'6 tagacha foto tanlang. E’lon yaratilgach xavfsiz yuklash oynasi ochiladi. Tekshiruvdan avval hech kim ko‘rmaydi.',en:'Select up to 6 photos. A secure upload window opens after creating the listing. They stay private until approval.'},

 phone:{ru:'Телефон (+998)',uz:'Telefon (+998)',en:'Phone (+998)'},
 kind:{ru:'Тип партнёра',uz:'Hamkor turi',en:'Business type'},
 category:{ru:'Направление',uz:'Yo‘nalish',en:'Category'},
 city:{ru:'Город',uz:'Shahar',en:'City'},
 place:{ru:'Город или район',uz:'Shahar yoki tuman',en:'City or district'},
 storeCategories:{ru:'Разделы магазина',uz:'Do‘kon bo‘limlari',en:'Store departments'},
 chooseStoreCategory:{ru:'Выберите хотя бы один раздел, иначе магазин не появится в нужной категории.',uz:'Kamida bitta bo‘limni tanlang, aks holda do‘kon kerakli toifada ko‘rinmaydi.',en:'Select at least one department so shoppers can find this store.'},
 choosePlace:{ru:'Сначала выберите область, затем город или район',uz:'Avval viloyatni, keyin shahar yoki tumanni tanlang',en:'Choose a region, then a city or district'},
 region:{ru:'Область / регион',uz:'Viloyat / hudud',en:'Region'},
 chooseRegion:{ru:'Выберите регион',uz:'Hududni tanlang',en:'Choose a region'},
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
 education_courses:{ru:'Учебные курсы',uz:'O‘quv kurslari',en:'Courses'},
 education_tutors:{ru:'Репетиторы',uz:'Repetitorlar',en:'Tutors'},
 education_schools:{ru:'Частные школы',uz:'Xususiy maktablar',en:'Private schools'},
 cleaning:{ru:"Клининг",uz:"Tozalash",en:"Cleaning"},
 car_wash:{ru:"Автомойка",uz:"Avtoyuvish",en:"Car wash"},
 laundry:{ru:"Прачечная / химчистка",uz:"Kir yuvish / kimyoviy tozalash",en:"Laundry / dry cleaning"},
 veterinary:{ru:"Ветеринария",uz:"Veterinariya",en:"Veterinary"},
 fitness:{ru:"Фитнес / спорт",uz:"Sport / fitnes",en:"Fitness / sports"},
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
 viewProfile:{ru:'Карточка партнёра',uz:'Hamkor kartasi',en:'Business profile'},
 media:{ru:'Фотографии',uz:'Suratlar',en:'Photos'},
}
const kinds=['store','restaurant','hotel','service'] as const;
const categories=['other','barber','beauty','plumber','electrician','installer','repairs','automotive','medical','delivery','cafe','other_services','education_courses','education_tutors','education_schools','cleaning','car_wash','laundry','veterinary','fitness'] as const;
const serviceCategories=categories.filter(k=>k!=='cafe');
const adCats=['items','services','jobs','property','vehicles','other'] as const;
const adCategoryIcons={items:ShoppingBag,services:Wrench,jobs:BriefcaseBusiness,property:House,vehicles:CarFront,other:Grid2X2} as const;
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
 const [adCategoryFilter,setAdCategoryFilter]=useState('all');
 const [regionFilter,setRegionFilter]=useState('');
 const [districtFilter,setDistrictFilter]=useState('');
 const [formOpen,setFormOpen]=useState(false);
 const [editing,setEditing]=useState<string|null>(null);
 const [partner,setPartner]=useState<PForm>(initialPartner);
 const [isSuperAdmin,setIsSuperAdmin]=useState(false);
 const [onboardingTerms,setOnboardingTerms]=useState<OnboardingTerms>(initialTerms);
 const [customLocality,setCustomLocality]=useState(false);
 const [placeQuery,setPlaceQuery]=useState('');
 const [ad,setAd]=useState<AForm>(initialAd);
 const [adPhotos,setAdPhotos]=useState<File[]>([]);
 const [partnerLogo,setPartnerLogo]=useState<File[]>([]);
 const [partnerCover,setPartnerCover]=useState<File[]>([]);
 const [partnerGallery,setPartnerGallery]=useState<File[]>([]);
 const [partnerMediaDraft,setPartnerMediaDraft]=useState<{logo:File[];cover:File[];gallery:File[]}|undefined>();
 const [selectedAdMedia,setSelectedAdMedia]=useState<{id:string;title:string;files:File[]}|null>(null);
 const [busy,setBusy]=useState(false);
 const [selectedOffers,setSelectedOffers]=useState<Partner|null>(null);
 const [selectedMedia,setSelectedMedia]=useState<Partner|null>(null);
 const isPartner=kind==='partners';

 const regionPlaces=UZ_PLACES.filter(p=>p.region===partner.regionCode)
  .sort((a,b)=>Number(b.kind==='city')-Number(a.kind==='city')||placeLabel(a,locale).localeCompare(placeLabel(b,locale)));
 const areaChoices=regionPlaces.filter(p=>!placeQuery.trim()||p.id===partner.districtCode||
  [p.uz,p.en,placeLabel(p,locale)].join(' ').toLowerCase().includes(placeQuery.trim().toLowerCase()));
 const noMatchingPlace=Boolean(partner.regionCode&&placeQuery.trim()&&!regionPlaces.some(p=>
  [p.uz,p.en,placeLabel(p,locale)].join(' ').toLowerCase().includes(placeQuery.trim().toLowerCase())));
 const selectedKnownPlace=regionPlaces.find(p=>p.id===partner.districtCode&&p.uz===partner.city);
 const selectedPlaceValid=customLocality?
  partner.city.trim().length>=2&&partner.city.trim().length<=100:
  Boolean(selectedKnownPlace);
 const base='/api/admin/'+kind;
 useEffect(()=>{
  if(preview||!isPartner)return;
  const ac=new AbortController();
  fetch('/api/admin/capabilities',{credentials:'same-origin',cache:'no-store',signal:ac.signal})
   .then(r=>r.ok?r.json():null).then(data=>setIsSuperAdmin(data?.role==='super_admin')).catch(()=>{});
  return()=>ac.abort();
 },[preview,isPartner]);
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
  if(filter!=='all'&&filter!==status)return false;
  if(isPartner&&regionFilter&&(r as Partner).regionCode!==regionFilter)return false;
  if(isPartner&&districtFilter&&(r as Partner).districtCode!==districtFilter)return false;
  if(!isPartner&&adCategoryFilter!=='all'&&(r as Ad).category!==adCategoryFilter)return false;
  const p=r as Partner;
  const place=UZ_PLACES.find(item=>item.id===p.districtCode);
  const searchable=isPartner?[p.name,p.city,p.ownerPhone,p.publicPhone,p.contactName,p.address,
   p.regionCode?regionLabel(p.regionCode,locale):'',place?placeLabel(place,locale):'']:
   [(r as Ad).title,(r as Ad).description,r.city,(r as Ad).phone,(r as Ad).category];
  return searchable.filter(Boolean).join(' ').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
 }),[records,filter,search,isPartner,regionFilter,districtFilter,adCategoryFilter,locale]);
 const approved=records.filter(r=>isPartner?(r as Partner).active:(r as Ad).status==='approved').length;
 const pending=records.filter(r=>isPartner?!(r as Partner).active:(r as Ad).status==='pending').length;
 const options=isPartner?['all','active','inactive']:['all','pending','approved','rejected','closed'];
 const close=()=>{if(!busy){setFormOpen(false);setEditing(null);setError('')}};
 useEffect(()=>{
  if(!preview&&new URLSearchParams(window.location.search).get('create')==='1'){
   setPartner({...initialPartner});setOnboardingTerms({...initialTerms});setAd({...initialAd});setEditing(null);setError('');setFormOpen(true);
  }
 },[preview]);
 const startNew=()=>{
  setOnboardingTerms({...initialTerms});
  setPartner({...initialPartner});setAd({...initialAd});setAdPhotos([]);setPartnerLogo([]);setPartnerCover([]);setPartnerGallery([]);setCustomLocality(false);setPlaceQuery('');
  setEditing(null);setError('');setFormOpen(true);
 };
 const startAdEdit=(r:Ad)=>{
  if(r.status==='closed')return;
  setAd({title:r.title,description:r.description,category:r.category,city:r.city,phone:r.phone,price:r.price??''});
  setAdPhotos([]);setEditing(r.id);setError('');setFormOpen(true);
 };
 const startEdit=(r:Partner)=>{
  const matched=UZ_PLACES.find(p=>p.region===r.regionCode&&p.uz===r.city);
  setCustomLocality(!matched);setPlaceQuery('');
  setPartner({name:r.name,ownerPhone:r.ownerPhone??'',kind:r.kind,category:r.kind==='restaurant'?'cafe':r.category,
   storeCategories:(r.storeCategories??[]).filter(c=>STORE_CATEGORY_IDS.includes(c)),
   city:r.city,regionCode:r.regionCode??'',districtCode:r.districtCode??matched?.id??'',
   address:r.address??'',description:r.description??'',photoUrl:r.photoUrl??'',
   publicPhone:r.publicPhone??'',contactName:r.contactName??'',
   workingHours:r.workingHours??'',landmark:r.landmark??'',
   websiteUrl:r.websiteUrl??'',telegramUrl:r.telegramUrl??''});
  setPartnerLogo([]);setPartnerCover([]);setPartnerGallery([]);
  setEditing(r.id);setError('');setFormOpen(true);
 };
 const send=async(url:string,method:'POST'|'PUT'|'PATCH',payload:unknown)=>{
  const response=await fetch(url,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},body:JSON.stringify(payload)});
  if(response.status===401){window.location.assign('/admin/login');throw Error('Unauthorized');}
  if(!response.ok)throw Error('server');
  const result=await response.json() as {id?:string;ok?:boolean};
  await load();
  return result;
 };
 const submit=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();if(preview)return;
  let payload:unknown;
  if(isPartner){
   if(partner.name.trim().length<2||!selectedPlaceValid||!UZ_REGIONS.some(region=>region.id===partner.regionCode)||
    (partner.districtCode&&!regionPlaces.some(place=>place.id===partner.districtCode))||
    (partner.kind==='store'&&!partner.storeCategories.length)||!validPhone(partner.ownerPhone)||
    partner.description.length>1500||[...partnerLogo,...partnerCover,...partnerGallery].reduce((n,file)=>n+file.size,0)>3355443||
    (partner.publicPhone!==''&&!validPhone(partner.publicPhone))||
    !validPhoto(partner.photoUrl)||!validPhoto(partner.websiteUrl)||
    (partner.telegramUrl!==''&&!/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\/?$/.test(partner.telegramUrl))){setError('invalid');return}
   if(!editing&&isSuperAdmin){
    const x=onboardingTerms;
    if(!Number.isInteger(x.trialDays)||x.trialDays<0||x.trialDays>90||
       !Number.isInteger(x.commissionBps)||x.commissionBps<0||x.commissionBps>10000||
       !Number.isInteger(x.contractMonths)||x.contractMonths<1||x.contractMonths>60||
       !/^(0|[1-9][0-9]{0,13})$/.test(x.monthlyFeeUzs)||
       !/^(0|[1-9][0-9]{0,13})$/.test(x.connectionFeeUzs)){setError('invalid');return}
    payload={...partner,onboardingTariff:x};
   }else payload=partner;
  }else{
   const price=safeNumber(ad.price);
   if(ad.title.trim().length<5||ad.description.trim().length<10||ad.city.trim().length<2||!validPhone(ad.phone)||(price!==null&&(!Number.isSafeInteger(price)||price<0))){setError('invalid');return}
   payload={title:ad.title,description:ad.description,category:ad.category,city:ad.city,phone:ad.phone,price};
  }
  setBusy(true);setError('');
  try{
   const saved=await send(editing?base+'/'+editing:base,editing?'PUT':'POST',payload);
   setFormOpen(false);
   if(isPartner&&(!editing&&saved?.id||editing)){
    const partnerId=editing||saved?.id;
    if(partnerId&&(!editing||partnerLogo.length>0||partnerCover.length>0||partnerGallery.length>0)){
     setPartnerMediaDraft({logo:partnerLogo,cover:partnerCover,gallery:partnerGallery});
     setSelectedMedia({...(partner as Omit<Partner,'id'|'active'|'createdAt'>),id:partnerId,active:false,createdAt:new Date().toISOString()});
    }
    setPartnerLogo([]);setPartnerCover([]);setPartnerGallery([]);
   }
   if(!isPartner&&!editing&&saved?.id){
    setSelectedAdMedia({id:saved.id,title:ad.title,files:adPhotos});
    setAdPhotos([]);
   }
   setEditing(null);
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
    {!isPartner&&<div className="bq-market-location-filters bq-market-ad-category-filter">
      <label>{t('category')}<select value={adCategoryFilter} onChange={e=>setAdCategoryFilter(e.target.value)}>
       <option value="all">{t('allCategories')}</option>
       {adCats.map(category=><option key={category} value={category}>{label(category)}</option>)}
      </select></label>
     </div>}
     {isPartner&&<div className="bq-market-location-filters" role="group" aria-label={t('region')}>
      <label>{t('region')}<select value={regionFilter} onChange={e=>{setRegionFilter(e.target.value);setDistrictFilter('')}}>
       <option value="">{t('allRegions')}</option>
       {UZ_REGIONS.map(region=><option key={region.id} value={region.id}>{region[locale]}</option>)}
      </select></label>
      <label>{t('districts')}<select value={districtFilter} disabled={!regionFilter} onChange={e=>setDistrictFilter(e.target.value)}>
       <option value="">{t('allDistricts')}</option>
       {UZ_PLACES.filter(place=>place.region===regionFilter).map(place=><option key={place.id} value={place.id}>{placeLabel(place,locale)}</option>)}
      </select></label>
     </div>}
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
       {isPartner?<div className="bq-market-partner-visual" aria-hidden="true">
         {(row as Partner).coverUrl?<img className="bq-market-partner-cover" src={(row as Partner).coverUrl!} alt="" loading="lazy"/>:
          <div className="bq-market-partner-cover-empty"><Handshake size={22}/></div>}
         <span className="bq-market-partner-logo">
          {(row as Partner).logoUrl?<img src={(row as Partner).logoUrl!} alt="" loading="lazy"/>:<Handshake size={19}/>}
         </span>
        </div>:<div className="bq-market-ad-visual">
         {(row as Ad).photos?.[0]?.url?<img src={(row as Ad).photos![0].url} alt="" loading="lazy"/>:
          <Megaphone size={25}/>}
         <span className="bq-market-ad-count">{(row as Ad).photos?.length??0}/6</span>
        </div>}
       <div className="bq-market-row-copy"><strong>{title}</strong>
        <small>{isPartner?(()=>{const record=row as Partner;const place=UZ_PLACES.find(p=>p.region===record.regionCode&&p.uz===record.city);
         return (record.regionCode?regionLabel(record.regionCode,locale)+' · ':'')+(place?placeLabel(place,locale):record.city);
        })():row.city} · {label(isPartner?(row as Partner).kind:(row as Ad).category)} · {date(row.createdAt)}</small>
        {!isPartner&&<p>{(row as Ad).description}</p>}
        {!isPartner&&<div className="bq-market-ad-meta">
         <span>{(row as Ad).phone}</span>
         {(row as Ad).price!==null&&<strong>{new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ').format(Number((row as Ad).price))} UZS</strong>}
         <span>{(row as Ad).photos?.length??0}/6 {t('photos')}</span>
        </div>}
        {!isPartner&&Boolean((row as Ad).photos?.length)&&<div className="bq-admin-ad-photos" aria-label={t('photos')}>
         {(row as Ad).photos!.slice(1).map((photo,i)=><a href={photo.url} key={photo.id} target="_blank" rel="noopener noreferrer" aria-label={t('photos')+' '+(i+2)}>
          <img src={photo.url} alt={title+' · '+(i+2)} loading="lazy"/>
         </a>)}
        </div>}
        {isPartner&&<small>{label((row as Partner).category)} · {(row as Partner).ownerPhone}</small>}
        {isPartner&&<div className="bq-market-partner-summary">
         {(row as Partner).contactName&&<span>{t('contactName')}: {(row as Partner).contactName}</span>}
         {(row as Partner).workingHours&&<span>{(row as Partner).workingHours}</span>}
         {(row as Partner).address&&<span>{(row as Partner).address}</span>}
         {(row as Partner).publicPhone&&<span>{(row as Partner).publicPhone}</span>}
         <span>{t('galleryCount')}: {Math.max(0,(row as Partner).galleryCount??0)}/6</span>
        </div>}
       </div>
       <div className="bq-market-row-actions">
        <span className={'bq-market-status is-'+status}>{label(status)}</span>
        {isPartner?<><Link href={'/admin/partner-terms?partner='+encodeURIComponent(row.id)}>{locale==='ru'?'Тариф и срок':locale==='uz'?'Tarif va muddat':'Rate & term'}</Link><button type="button" disabled={busy} onClick={()=>setSelectedMedia(row as Partner)}>{t('media')}</button>
         <button type="button" disabled={busy} onClick={()=>setSelectedOffers(row as Partner)}>{t('offers')}</button>
         <button type="button" disabled={busy} onClick={()=>startEdit(row as Partner)}>{t('edit')}</button>
         <button type="button" disabled={busy} onClick={()=>change(row.id,!(row as Partner).active)}>{(row as Partner).active?t('suspend'):t('approve')}</button></>:
         <><button type="button" disabled={busy||status==='closed'} onClick={()=>startAdEdit(row as Ad)}>{t('edit')}</button>
          <button type="button" disabled={busy||status==='closed'} onClick={()=>setSelectedAdMedia({id:row.id,title:(row as Ad).title,files:[]})}>{t('photos')}</button>
          {status!=='closed'&&status!=='approved'&&<button type="button" disabled={busy} onClick={()=>change(row.id,'approved')}>{t('approve')}</button>}
          {status!=='closed'&&status!=='rejected'&&<button type="button" disabled={busy} onClick={()=>change(row.id,'rejected')}>{t('reject')}</button>}
          {status!=='closed'&&status!=='pending'&&<button type="button" disabled={busy} onClick={()=>change(row.id,'pending')}>{t('review')}</button>}</>}
       </div>
      </article>;
     })}</div>}
   </section>
  </div>
  {selectedMedia&&!preview&&<PartnerMedia id={selectedMedia.id} name={selectedMedia.name} initialFiles={partnerMediaDraft} onClose={()=>{setSelectedMedia(null);setPartnerMediaDraft(undefined)}} onSaved={()=>{load().catch(()=>setError('network'))}}/>}
  {selectedAdMedia&&!preview&&<AdminAdMedia id={selectedAdMedia.id} title={selectedAdMedia.title} initialFiles={selectedAdMedia.files} onClose={()=>{setSelectedAdMedia(null);void load().catch(()=>setError('network'))}} onSaved={()=>{void load().catch(()=>setError('network'))}}/>}
  {selectedOffers&&!preview&&<PartnerOffers partnerId={selectedOffers.id} partnerName={selectedOffers.name} onClose={()=>setSelectedOffers(null)}/>}
  {formOpen&&!preview&&<div className="bq-market-overlay" onPointerDown={e=>{if(e.target===e.currentTarget)close()}}>
   <section className="bq-market-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-market-form-title">
    <div className="bq-market-sheet-head"><h2 id="bq-market-form-title">{t(isPartner?(editing?'edit':'addPartner'):(editing?'editAd':'addAd'))}</h2><button type="button" onClick={close} aria-label={t('cancel')} disabled={busy}><X size={19}/></button></div>
    <form onSubmit={submit} className="bq-market-form">
     {isPartner?<>
      {!editing&&!isSuperAdmin&&<p className="bq-market-form-hint">{locale==='ru'?'Коммерческие условия задаёт главный администратор.':locale==='uz'?'Tijorat shartlarini bosh administrator belgilaydi.':'Super Admin sets the commercial terms.'}</p>}
      <fieldset className="bq-market-form-section">
       <legend><span>01</span>{t('businessInfo')}</legend>
       <div className="bq-market-form-grid">
        <label>{t('name')}<input autoFocus required minLength={2} maxLength={120} value={partner.name}
         onChange={e=>setPartner({...partner,name:e.target.value})} placeholder={t('name')}/></label>
        <label>{t('kind')}<select value={partner.kind} onChange={e=>setPartner({...partner,kind:e.target.value,
         category:e.target.value==='restaurant'?'cafe':e.target.value==='service'?'other_services':'other',
         storeCategories:e.target.value==='store'?partner.storeCategories:[]})}>
         {kinds.map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label>
        {partner.kind==='store'?<fieldset className="bq-market-store-departments bq-market-full">
         <legend>{t('storeCategories')}</legend><p>{t('chooseStoreCategory')}</p>
         <div>{STORE_CATEGORY_IDS.map(category=><label key={category}>
          <input type="checkbox" checked={partner.storeCategories.includes(category)} onChange={e=>setPartner({
           ...partner,storeCategories:e.target.checked?[...partner.storeCategories,category]:partner.storeCategories.filter(c=>c!==category)
          })}/><span>{translate(('shops.category.'+category) as any,locale)}</span></label>)}</div>
        </fieldset>:partner.kind==='service'?<label className="bq-market-full">{t('category')}<select value={partner.category}
         onChange={e=>setPartner({...partner,category:e.target.value})}>
         {serviceCategories.map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label>:
         <p className="bq-market-form-hint bq-market-full">{label(partner.kind)} · {label(partner.kind==='restaurant'?'cafe':'other')}</p>}
        <label>{t('contactName')}<input maxLength={120} value={partner.contactName}
         onChange={e=>setPartner({...partner,contactName:e.target.value})}/></label>
        <label>{t('ownerPhoneLabel')}<input required type="tel" placeholder="+998901234567"
         pattern="[+]998[0-9]{9}" value={partner.ownerPhone}
         onChange={e=>setPartner({...partner,ownerPhone:e.target.value})}/></label>
       </div>
      </fieldset>
      <fieldset className="bq-market-form-section">
       <legend><span>02</span>{t('locationInfo')}</legend>
       <p className="bq-market-form-hint">{t('verifiedPlacesNote')}</p>
       <div className="bq-market-form-grid">
        <label>{t('region')}<select required value={partner.regionCode} onChange={e=>{
         setPartner({...partner,regionCode:e.target.value,city:'',districtCode:''});setPlaceQuery('')}}>
         <option value="" disabled>{t('chooseRegion')}</option>
         {UZ_REGIONS.map(region=><option key={region.id} value={region.id}>{region[locale]}</option>)}
        </select></label>
        {!customLocality?<label>{t('findPlace')}<input type="search" value={placeQuery}
         disabled={!partner.regionCode} onChange={e=>setPlaceQuery(e.target.value)}
         placeholder={t('findPlace')}/></label>:<label>{t('customLocality')}<input
         required minLength={2} maxLength={100} value={partner.city} disabled={!partner.regionCode}
         onChange={e=>setPartner({...partner,city:e.target.value})}
         placeholder={t('customLocality')}/></label>}
        {!customLocality?<label className="bq-market-full">{t('place')}<select required
         disabled={!partner.regionCode} value={selectedKnownPlace?partner.districtCode:''}
         onChange={e=>{
          const place=regionPlaces.find(item=>item.id===e.target.value);
          setPartner({...partner,city:place?.uz??'',districtCode:place?.id??''});
         }}>
         <option value="" disabled>{t('choosePlace')}</option>
         {areaChoices.map(item=><option key={item.id} value={item.id}>{placeLabel(item,locale)}</option>)}
        </select></label>:<label className="bq-market-full">{t('optionalDistrict')}<select
         disabled={!partner.regionCode} value={partner.districtCode}
         onChange={e=>setPartner({...partner,districtCode:e.target.value})}>
         <option value="">{t('noDistrict')}</option>
         {regionPlaces.map(item=><option key={item.id} value={item.id}>{placeLabel(item,locale)}</option>)}
        </select></label>}
        <div className="bq-market-location-actions bq-market-full">
         <button type="button" disabled={!partner.regionCode} onClick={()=>{
          const typedPlace=noMatchingPlace?placeQuery.trim().slice(0,100):'';
          setCustomLocality(!customLocality);
          setPartner({...partner,city:customLocality?'':typedPlace,districtCode:''});setPlaceQuery('');
         }}>{customLocality?t('backToPlaces'):t('enterPlace')}</button>
         {!customLocality&&<small>{t('missingPlace')}</small>}
        </div>
        {!customLocality&&partner.regionCode&&<p className="bq-market-location-status bq-market-full" role="status">
         {noMatchingPlace?t('noPlaceFound'):t('placeCoverage')} · {regionPlaces.length}
        </p>}
        {customLocality&&<p className="bq-market-form-hint bq-market-full">{t('customPlaceNote')}</p>}
        <label className="bq-market-full">{t('address')}<input maxLength={250}
         value={partner.address} onChange={e=>setPartner({...partner,address:e.target.value})}/></label>
        <label className="bq-market-full">{t('landmark')}<input maxLength={160}
         value={partner.landmark} onChange={e=>setPartner({...partner,landmark:e.target.value})}/></label>
       </div>
      </fieldset>
      <fieldset className="bq-market-form-section">
       <legend><span>03</span>{t('contactsInfo')}</legend>
       <div className="bq-market-form-grid">
        <label>{t('publicPhone')}<input type="tel" placeholder="+998901234567"
         pattern="[+]998[0-9]{9}" value={partner.publicPhone}
         onChange={e=>setPartner({...partner,publicPhone:e.target.value})}/></label>
        <label>{t('workingHours')}<input maxLength={120} value={partner.workingHours}
         onChange={e=>setPartner({...partner,workingHours:e.target.value})}
         placeholder={t('workingHoursHint')}/></label>
        <label>{t('websiteUrl')}<input type="url" placeholder="https://example.uz"
         maxLength={2048} value={partner.websiteUrl}
         onChange={e=>setPartner({...partner,websiteUrl:e.target.value})}/></label>
        <label>{t('telegramUrl')}<input type="url" placeholder="https://t.me/business_name"
         maxLength={128} value={partner.telegramUrl}
         onChange={e=>setPartner({...partner,telegramUrl:e.target.value})}/></label>
       </div>
      </fieldset>
      <fieldset className="bq-market-form-section">
       <legend><span>04</span>{t('profileInfo')}</legend>
       <div className="bq-market-form-grid">
        <label className="bq-market-full">{t('profileDesc')}<textarea rows={4}
         maxLength={1500} value={partner.description}
         onChange={e=>setPartner({...partner,description:e.target.value})}/></label>
        <p className="bq-market-form-hint bq-market-full">{t('photoHelp')}</p>
        {editing&&<p className="bq-market-form-hint bq-market-full">{t('galleryOnEdit')}</p>}
        <div className="bq-market-full bq-market-staged-photos" aria-label={t('photoFromDevice')}>
         <MediaPicker title={t('partnerPhotoLogo')} max={1} files={partnerLogo} onChange={setPartnerLogo} locale={locale}/>
         <MediaPicker title={t('partnerPhotoCover')} max={1} files={partnerCover} onChange={setPartnerCover} locale={locale}/>
         <MediaPicker title={t('partnerPhotoGallery')} max={6} files={partnerGallery} onChange={setPartnerGallery} locale={locale}/>
        </div>
       </div>
      </fieldset>
      {!editing&&isSuperAdmin&&<PartnerOnboardingTerms locale={locale} terms={onboardingTerms} onChange={setOnboardingTerms}/>}
     </>:

      <>
       <p className="bq-market-form-hint bq-market-ad-review-hint"><ShieldCheck size={17}/>{t(editing?'editedAdReview':'newAdReview')}</p>
       <fieldset className="bq-market-form-section">
        <legend><span>01</span>{t('adInfo')}</legend>
        <div className="bq-market-form-grid">
         <label className="bq-market-full">{t('title')}<input autoFocus required minLength={5} maxLength={120} value={ad.title} onChange={e=>setAd({...ad,title:e.target.value})}/></label>
         <fieldset className="bq-market-ad-categories bq-market-full">
          <legend>{t('category')}</legend>
          <div className="bq-market-ad-category-grid" role="radiogroup" aria-label={t('category')}>
           {adCats.map(k=>{const Icon=adCategoryIcons[k];return <label key={k} className="bq-market-ad-category" data-selected={ad.category===k}>
            <input type="radio" name="ad-category" value={k} checked={ad.category===k}
             onChange={()=>setAd({...ad,category:k})}/>
            <span className="bq-market-ad-category-icon"><Icon size={19} strokeWidth={1.8}/></span>
            <span className="bq-market-ad-category-name">{label(k)}</span>
            {ad.category===k&&<Check size={15} className="bq-market-ad-category-check" aria-hidden="true"/>}
           </label>})}
          </div>
         </fieldset>
         <label className="bq-market-full">{t('description')}<textarea required minLength={10} maxLength={2500} rows={5} value={ad.description} onChange={e=>setAd({...ad,description:e.target.value})}/></label>
        </div>
       </fieldset>
       <fieldset className="bq-market-form-section">
        <legend><span>02</span>{t('adContact')}</legend>
        <div className="bq-market-form-grid">
         <label>{t('city')}<input required minLength={2} maxLength={100} value={ad.city} onChange={e=>setAd({...ad,city:e.target.value})}/></label>
         <label>{t('phone')}<input required type="tel" placeholder="+998901234567" pattern="[+]998[0-9]{9}" value={ad.phone} onChange={e=>setAd({...ad,phone:e.target.value})}/></label>
        </div>
       </fieldset>
       <fieldset className="bq-market-form-section">
        <legend><span>03</span>{t('adPrice')}</legend>
        <div className="bq-market-form-grid">
         <label className="bq-market-full">{t('price')}<input type="number" min={0} step={1} value={ad.price} onChange={e=>setAd({...ad,price:e.target.value})}/></label>
         {editing?<p className="bq-market-form-hint bq-market-full">{t('editingPhotosHint')}</p>:<div className="bq-market-full">
          <MediaPicker title={t('photoUpload')} max={6} files={adPhotos} onChange={setAdPhotos} locale={locale}/>
          <p className="bq-market-form-hint">{t('photoUploadHint')}</p>
         </div>}
        </div>
       </fieldset>
      </>}
     {error&&<p role="alert" className="bq-market-error">{t(error==='invalid'?'invalid':'network')}</p>}
     <div className="bq-market-form-buttons"><button type="button" onClick={close} disabled={busy}>{t('cancel')}</button><button type="submit" disabled={busy}><Check size={17}/>{t('save')}</button></div>
    </form>
   </section>
  </div>}
 </main>;
}
