'use client';

import {useEffect,useRef,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
 ArrowRight,ArrowUpRight,CarFront,ChevronLeft,ChevronRight,Compass,Handshake,
 LayoutDashboard,LockKeyhole,LogOut,MapPinned,Menu,PackageCheck,Settings2,
 RefreshCw,ShieldCheck,UsersRound,Wallet,X,ClipboardList,Megaphone,ShoppingBag,UtensilsCrossed,Scissors,Wrench,Truck,Hotel,Stethoscope,BusFront,GraduationCap,BookOpen,House,Smartphone,BriefcaseMedical,CarFront as TaxiIcon
} from 'lucide-react';
import {useLanguage} from '../components/Language';
import FirstVisitSlides from './FirstVisitSlides';
import {UZ_REGIONS,UZ_PLACES,placeLabel} from '../lib/uzbekistan-locations';
import './admin-dashboard.css';

export type DashboardStats={
 drivers:number|null;
 activeDrivers:number|null;
 partners:number|null;
 orders:number|null;
 activePartners:number|null;
 openOrders:number|null;
 pendingApplications?:number|null;
 classifieds?:number|null;
 pendingClassifieds?:number|null;
};
type AreaGrant={regionCode:string;districtCode:string|null};
export type RecentDriver={
 id:string;first:string;last:string;region:string;active:boolean;
};
type Props={
 preview?:boolean;
 adminName?:string;
 adminId?:string;
 adminRole?:'super_admin'|'admin';
 managedRegions?:string[];
 reviewRegions?:string[];
 managedTerritories?:AreaGrant[];
 reviewTerritories?:AreaGrant[];
 stats:DashboardStats;
 recentDrivers?:RecentDriver[];
 updatedAt?:string|null;
};

const textByLocale={
 guide:{ru:'Как пользоваться панелью',uz:'Boshqaruv paneli qo‘llanmasi',en:'Dashboard guide'},
 settings:{ru:'Настройки панели',uz:'Panel sozlamalari',en:'Dashboard settings'},
 overview:{ru:'Обзор',uz:'Umumiy ko‘rinish',en:'Overview'},
 drivers:{ru:'Водители',uz:'Haydovchilar',en:'Drivers'},
 regions:{ru:'Регионы',uz:'Hududlar',en:'Regions'},
 partners:{ru:'Партнёры',uz:'Hamkorlar',en:'Partners'},
 applications:{ru:'Заявки партнёров',uz:'Hamkorlik arizalari',en:'Partner applications'},
 classifieds:{ru:'Объявления',uz:'E’lonlar',en:'Classifieds'},
 orders:{ru:'Заказы',uz:'Buyurtmalar',en:'Orders'},
 finances:{ru:'Финансы',uz:'Moliya',en:'Finance'},
 team:{ru:'Администраторы и регионы',uz:'Administratorlar va hududlar',en:'Admins & regions'},
 categories:{ru:'Все направления',uz:'Barcha yo‘nalishlar',en:'All services'},
 categoriesCaption:{ru:'Направления экосистемы',uz:'Ekotizim yo‘nalishlari',en:'Ecosystem services'},
 categoriesDesc:{ru:'BIR QADAM объединяет клиентов с независимыми компаниями и специалистами. Мы предоставляем площадку, а не владеем этими заведениями.',uz:'BIR QADAM mijozlarni mustaqil korxonalar va mutaxassislar bilan bog‘laydi. Biz xizmatlarni birlashtiruvchi platformamiz.',en:'BIR QADAM connects customers with independent businesses and professionals. We operate the platform, not the businesses.'},
 catTaxi:{ru:'Такси',uz:'Taksi',en:'Taxi'},
 catClassifieds:{ru:'Объявления',uz:'E’lonlar',en:'Classifieds'},
 catShops:{ru:'Магазины',uz:'Do‘konlar',en:'Shops'},
 catFood:{ru:'Рестораны и кафе',uz:'Restoran va kafelar',en:'Restaurants & cafés'},
 catBeauty:{ru:'Парикмахерские и салоны',uz:'Sartaroshxona va salonlar',en:'Barbers & salons'},
 catMasters:{ru:'Мастера и специалисты',uz:'Ustalar va mutaxassislar',en:'Home service pros'},
 catDelivery:{ru:'Доставка',uz:'Yetkazib berish',en:'Delivery'},
 catHotels:{ru:'Гостиницы',uz:'Mehmonxonalar',en:'Hotels'},
 catMedical:{ru:'Медицина',uz:'Tibbiyot',en:'Healthcare'},
 catAuto:{ru:'Автосервисы',uz:'Avtoservislar',en:'Auto services'},
 catTransport:{ru:'Транспорт',uz:'Transport',en:'Transport'},
 catEducation:{ru:'Курсы и обучение',uz:'Kurslar va ta’lim',en:'Courses & education'},
 catTutors:{ru:'Репетиторы и частные школы',uz:'Repetitorlar va xususiy maktablar',en:'Tutors & private schools'},
 catRealEstate:{ru:'Недвижимость',uz:'Ko‘chmas mulk',en:'Real estate'},
 catElectronics:{ru:'Электроника',uz:'Elektronika',en:'Electronics'},
 catPharmacy:{ru:'Аптеки',uz:'Dorixonalar',en:'Pharmacies'},
 catClassifiedsDesc:{ru:'Товары, услуги и частные предложения',uz:'Tovarlar, xizmatlar va shaxsiy e’lonlar',en:'Goods, services and local listings'},
 catTaxiDesc:{ru:'Городские и междугородние поездки',uz:'Shahar va shaharlararo safarlar',en:'City and intercity rides'},
 catShopsDesc:{ru:'Продавцы и местные магазины',uz:'Sotuvchilar va mahalliy do‘konlar',en:'Local retailers and stores'},
 catFoodDesc:{ru:'Кафе, рестораны и еда',uz:'Kafe, restoran va taomlar',en:'Cafés, restaurants and food'},
 catBeautyDesc:{ru:'Стрижки, уход и салоны',uz:'Soch olish, parvarish va salonlar',en:'Haircuts, care and salons'},
 catMastersDesc:{ru:'Сантехники, электрики, монтажники и ремонт',uz:'Santexnik, elektrik, montajchi va ta’mirlash',en:'Plumbers, electricians, installers and repairs'},
 catDeliveryDesc:{ru:'Курьеры и перевозка заказов',uz:'Kuryerlar va buyurtma yetkazish',en:'Couriers and order delivery'},
 catHotelsDesc:{ru:'Отели и размещение',uz:'Mehmonxona va turar joy',en:'Hotels and stays'},
 catMedicalDesc:{ru:'Врачи, клиники и аптеки',uz:'Shifokor, klinika va dorixonalar',en:'Doctors, clinics and pharmacies'},
 catAutoDesc:{ru:'Сервис, ремонт и уход за авто',uz:'Avto ta’mir va xizmatlar',en:'Car repair and maintenance'},
 catTransportDesc:{ru:'Маршруты, автобусы и междугородние услуги',uz:'Yo‘nalishlar, avtobuslar va shaharlararo xizmatlar',en:'Routes, buses and intercity services'},
 catEducationDesc:{ru:'Курсы, обучение и учебные центры',uz:'Kurslar, ta’lim va o‘quv markazlari',en:'Courses and learning centers'},
 catTutorsDesc:{ru:'Частные школы и индивидуальные занятия',uz:'Xususiy maktablar va individual darslar',en:'Private schools and individual lessons'},
 catRealEstateDesc:{ru:'Квартиры, дома, аренда и продажа',uz:'Uy-joy, ijara va sotuv',en:'Homes, rentals and sales'},
 catElectronicsDesc:{ru:'Техника, устройства и электроника',uz:'Texnika, qurilmalar va elektronika',en:'Devices and electronics'},
 catPharmacyDesc:{ru:'Аптеки и товары для здоровья',uz:'Dorixonalar va salomatlik mahsulotlari',en:'Pharmacies and health products'},
 servicePlanned:{ru:'В разработке',uz:'Ishlab chiqilmoqda',en:'In development'},
 serviceAdmin:{ru:'Управление в панели',uz:'Panelda boshqarish',en:'Admin tools available'},
 noDriverAccount:{ru:'Водителей добавляет только администратор',uz:'Haydovchilarni faqat administrator qo‘shadi',en:'Only admins add drivers'},
 workspace:{ru:'Рабочее пространство',uz:'Ish maydoni',en:'Workspace'},
 manage:{ru:'Управление',uz:'Boshqaruv',en:'Management'},
 soon:{ru:'Позже',uz:'Tez orada',en:'Soon'},
 menu:{ru:'Открыть меню',uz:'Menyuni ochish',en:'Open menu'},
 closeMenu:{ru:'Закрыть меню',uz:'Menyuni yopish',en:'Close menu'},
 login:{ru:'Войти',uz:'Kirish',en:'Sign in'},
 logout:{ru:'Выйти',uz:'Chiqish',en:'Sign out'},
 accountSecurity:{ru:'Безопасность аккаунта',uz:'Hisob xavfsizligi',en:'Account security'},
 logoutError:{ru:'Не удалось выйти. Попробуйте снова.',uz:'Chiqib bo‘lmadi. Qayta urinib ko‘ring.',en:'Could not sign out. Try again.'},
 reload:{ru:'Обновить данные',uz:'Ma’lumotlarni yangilash',en:'Refresh data'},
 previewLabel:{ru:'Демонстрация интерфейса',uz:'Interfeys namoyishi',en:'Interface preview'},
 liveLabel:{ru:'Защищённая панель',uz:'Himoyalangan panel',en:'Private dashboard'},
 heroTag:{ru:'BIR QADAM / ЦЕНТР ЭКОСИСТЕМЫ',uz:'BIR QADAM / EKOTIZIM MARKAZI',en:'BIR QADAM / ECOSYSTEM HQ'},
 heroTitle:{ru:'Один центр. Все сервисы под рукой.',uz:'Bir markaz. Barcha xizmatlar bir joyda.',en:'One hub. Every service in reach.'},
 heroDescription:{ru:'Такси, объявления, магазины, рестораны и мастера — в одной системе управления.',uz:'Taksi, e’lonlar, do‘konlar, restoranlar va ustalar — yagona boshqaruv tizimida.',en:'Taxi, listings, shops, restaurants and local professionals — all in one workspace.'},
 heroPreview:{ru:'Это демонстрация интерфейса. Реальные данные клиентов здесь недоступны.',uz:'Bu interfeys namoyishi. Mijozlarning haqiqiy ma’lumotlari bu yerda yopiq.',en:'This is a design preview. Real customer data stays private.'},
 heroServices:{ru:'Все направления',uz:'Barcha yo‘nalishlar',en:'Explore services'},
 showcaseLabel:{ru:'НАПРАВЛЕНИЯ ПЛАТФОРМЫ',uz:'PLATFORMA YO‘NALISHLARI',en:'PLATFORM SERVICES'},
 showcaseTaxi:{ru:'Такси и водители',uz:'Taksi va haydovchilar',en:'Taxi & drivers'},
 showcaseTaxiDesc:{ru:'Городские и междугородние поездки. Инструменты администратора для водителей.',uz:'Shahar va shaharlararo safarlar. Haydovchilar uchun administrator boshqaruvi.',en:'City and intercity rides. Admin tools for managing drivers.'},
 showcaseCommerce:{ru:'Магазины и рестораны',uz:'Do‘konlar va restoranlar',en:'Shops & restaurants'},
 showcaseCommerceDesc:{ru:'Независимые партнёры, каталоги и заказы — в планах развития.',uz:'Mustaqil hamkorlar, kataloglar va buyurtmalar — rivojlanish rejasida.',en:'Independent partners, catalogs and orders are on the roadmap.'},
 showcaseLocal:{ru:'Мастера и объявления',uz:'Ustalar va e’lonlar',en:'Pros & classifieds'},
 showcaseLocalDesc:{ru:'Сантехники, электрики, монтажники и частные объявления.',uz:'Santexniklar, elektriklar, montajchilar va shaxsiy e’lonlar.',en:'Plumbers, electricians, installers and local classifieds.'},
 showcaseDriverStatus:{ru:'Панель водителей готова',uz:'Haydovchilar paneli tayyor',en:'Driver admin ready'},
 showcasePlannedStatus:{ru:'В разработке',uz:'Rejalashtirilmoqda',en:'Planned'},
 showcaseChange:{ru:'Показать направление',uz:'Yo‘nalishni ko‘rsatish',en:'Show service'},
 showcaseView:{ru:'Открыть водителей',uz:'Haydovchilarni ochish',en:'View drivers'},
 showcasePreview:{ru:'Только просмотр интерфейса',uz:'Faqat interfeys namoyishi',en:'Design preview only'},
 showcaseSlide:{ru:'Направление',uz:'Yo‘nalish',en:'Service'},
 showcasePrevious:{ru:'Предыдущий слайд',uz:'Oldingi slayd',en:'Previous slide'},
 showcaseNext:{ru:'Следующий слайд',uz:'Keyingi slayd',en:'Next slide'},
 superAdmin:{ru:'Главный администратор',uz:'Bosh administrator',en:'Super administrator'},
 administrator:{ru:'Администратор',uz:'Administrator',en:'Administrator'},
 statsTitle:{ru:'Платформа в цифрах',uz:'Platforma raqamlarda',en:'Platform at a glance'},
 statsNote:{ru:'Актуальные данные из системы',uz:'Tizimdagi joriy ma’lumotlar',en:'Latest system data'},
 statsPreviewNote:{ru:'В демо цифры скрыты',uz:'Namoyishda raqamlar yashirilgan',en:'Numbers hidden in demo'},
 totalDrivers:{ru:'Всего водителей',uz:'Jami haydovchilar',en:'Total drivers'},
 activeDrivers:{ru:'Активных водителей',uz:'Faol haydovchilar',en:'Active drivers'},
 partnerCount:{ru:'Партнёров',uz:'Hamkorlar',en:'Partners'},
 orderCount:{ru:'Заказов',uz:'Buyurtmalar',en:'Orders'},
 noData:{ru:'Недоступно',uz:'Mavjud emas',en:'Unavailable'},
 quickTitle:{ru:'Быстрый доступ',uz:'Tezkor kirish',en:'Quick access'},
 workToday:{ru:'Рабочий день',uz:'Bugungi ishlar',en:'Daily workspace'},
 workTodayDesc:{ru:'Реальные данные и действия — без лишних экранов.',uz:'Haqiqiy ma’lumotlar va kerakli amallar bir joyda.',en:'Real figures and key actions in one place.'},
 urgentAds:{ru:'Объявления на проверке',uz:'Tekshiruvdagi e’lonlar',en:'Listings to review'},
 newPartner:{ru:'Добавить партнёра',uz:'Hamkor qo‘shish',en:'Add partner'},
 newDriver:{ru:'Добавить водителя',uz:'Haydovchi qo‘shish',en:'Add driver'},
 newAd:{ru:'Создать объявление',uz:'E’lon yaratish',en:'Create listing'},
 reviewApplications:{ru:'Проверить заявки',uz:'Arizalarni tekshirish',en:'Review applications'},
 showAllServices:{ru:'Показать все направления',uz:'Barcha yo‘nalishlarni ko‘rsatish',en:'Show all services'},
 hideAllServices:{ru:'Свернуть направления',uz:'Yo‘nalishlarni yopish',en:'Hide services'},
 quickSubtitle:{ru:'Начните с того, что уже работает',uz:'Ishlayotgan bo‘limlardan boshlang',en:'Start with what already works'},
 openDrivers:{ru:'Управлять водителями',uz:'Haydovchilarni boshqarish',en:'Manage drivers'},
 driversDescription:{ru:'Добавляйте, редактируйте и активируйте водителей. Самостоятельной регистрации нет.',uz:'Haydovchilarni qo‘shing, tahrirlang va faollashtiring. Mustaqil ro‘yxatdan o‘tish yo‘q.',en:'Add, edit and activate drivers. No driver self-registration.'},
 openSection:{ru:'Открыть раздел',uz:'Bo‘limni ochish',en:'Open section'},
 signInToManage:{ru:'Войти для управления',uz:'Boshqarish uchun kiring',en:'Sign in to manage'},
 moduleTitle:{ru:'Развитие платформы',uz:'Platformani rivojlantirish',en:'Platform roadmap'},
 moduleSubtitle:{ru:'Следующие модули постепенно появятся здесь',uz:'Keyingi bo‘limlar shu yerda paydo bo‘ladi',en:'Upcoming modules will appear here'},
 partnerText:{ru:'Каталог независимых компаний и сервисов',uz:'Mustaqil hamkorlar va xizmatlar katalogi',en:'Independent business and service listings'},
 regionText:{ru:'Области, города и зоны обслуживания',uz:'Viloyatlar, shaharlar va xizmat hududlari',en:'Regions, cities and service zones'},
 orderText:{ru:'Оформление, статусы и доставка',uz:'Buyurtmalar, holatlar va yetkazish',en:'Checkout, status and delivery'},
 financeText:{ru:'Комиссии партнёров и расчёты',uz:'Hamkor komissiyalari va hisob-kitob',en:'Partner commissions and settlements'},
 activityTitle:{ru:'Последние водители',uz:'So‘nggi haydovchilar',en:'Latest drivers'},
 activitySubtitle:{ru:'Последние добавленные записи',uz:'Oxirgi qo‘shilgan yozuvlar',en:'Recently added records'},
 emptyTitle:{ru:'Здесь пока пусто',uz:'Bu yer hozircha bo‘sh',en:'Nothing here yet'},
 emptyText:{ru:'Когда администратор добавит водителей, они появятся в этом разделе.',uz:'Administrator haydovchi qo‘shganda shu yerda ko‘rinadi.',en:'New drivers will appear here after an administrator adds them.'},
 previewEmpty:{ru:'Данные скрыты в режиме предпросмотра.',uz:'Ma’lumotlar namoyishda yashirilgan.',en:'Data is hidden in preview mode.'},
 assignedRegions:{ru:'Ваши назначенные регионы',uz:'Sizga biriktirilgan hududlar',en:'Your assigned regions'},
 noAssignedRegions:{ru:'Пока нет назначенных регионов. Доступ выдаёт Super Admin.',uz:'Hudud hali biriktirilmagan. Ruxsatni bosh administrator beradi.',en:'No assigned regions yet. Ask the Super Admin for access.'},
 regionPartners:{ru:'Управление партнёрами',uz:'Hamkorlarni boshqarish',en:'Manage partners'},
 regionApplications:{ru:'Заявки на рассмотрение',uz:'Ko‘rib chiqiladigan arizalar',en:'Review applications'},
 regionWorkspace:{ru:'Рабочее пространство региона',uz:'Hududiy ish maydoni',en:'Regional workspace'},
 regionScopeNote:{ru:'Доступ ограничен вашей областью или конкретным районом — на сервере.',uz:'Ruxsat serverda viloyat yoki belgilangan tuman bilan cheklanadi.',en:'Access is enforced on the server for each assigned region or district.'},
 regionWhole:{ru:'Вся область',uz:'Butun viloyat',en:'Entire region'},
 regionWorkTitle:{ru:'Рабочие задачи',uz:'Ish vazifalari',en:'Your work queue'},
 regionWorkHint:{ru:'Начните с заявок на проверке, затем управляйте подключёнными партнёрами.',uz:'Avval tekshirilayotgan arizalar, so‘ng hamkorlarni boshqaring.',en:'Review new applications, then manage approved partner listings.'},
 reviewPending:{ru:'Заявок ожидают проверки',uz:'Ko‘rib chiqiladigan arizalar',en:'Applications awaiting review'},
 manageTerritory:{ru:'Управление партнёрами',uz:'Hamkorlarni boshqarish',en:'Manage partners'},
 reviewTerritory:{ru:'Проверка заявок',uz:'Arizalarni tekshirish',en:'Review applications'},
 regionAdd:{ru:'Открыть партнёров',uz:'Hamkorlarni ochish',en:'Open partners'},
 regionCheck:{ru:'Открыть заявки',uz:'Arizalarni ochish',en:'Open applications'},
 active:{ru:'Активен',uz:'Faol',en:'Active'},
 inactive:{ru:'Отключён',uz:'O‘chirilgan',en:'Disabled'},
 foundationTitle:{ru:'Всё начинается с первого шага',uz:'Hammasi birinchi qadamdan boshlanadi',en:'Everything starts with one step'},
 foundationText:{ru:'Водителей добавляет и активирует администратор — доступ контролируется.',uz:'Haydovchilarni faqat administrator qo‘shadi va faollashtiradi.',en:'Only administrators can add and activate drivers.'},
 seeDrivers:{ru:'К водителям',uz:'Haydovchilarga',en:'View drivers'},
 noStatsHint:{ru:'Счётчики временно недоступны. Данные не подменяются примерными значениями.',uz:'Hisoblagichlar vaqtincha ishlamayapti. Taxminiy sonlar ko‘rsatilmaydi.',en:'Counters are unavailable. No estimated numbers are shown.'},
 controlCenter:{ru:'Центр управления',uz:'Boshqaruv markazi',en:'Control center'},
 footerLabel:{ru:'Платформа Узбекистана',uz:'O‘zbekiston platformasi',en:'Uzbekistan platform'},
 updatedAt:{ru:'Обновлено',uz:'Yangilandi',en:'Updated'},
 tashkentTime:{ru:'Ташкент',uz:'Toshkent',en:'Tashkent'},
 activePartnersNote:{ru:'активных партнёров',uz:'faol hamkor',en:'active partners'},
 openOrdersNote:{ru:'заказов в работе',uz:'jarayondagi buyurtma',en:'orders in progress'},
 activeRatio:{ru:'от всех водителей',uz:'barcha haydovchilardan',en:'of all drivers'},
 refreshing:{ru:'Обновляем…',uz:'Yangilanmoqda…',en:'Refreshing…'},
 unavailableTitle:{ru:'Нет связи с базой',uz:'Baza bilan aloqa yo‘q',en:'Database unavailable'},
 demoInfo:{ru:'Предпросмотр без доступа к данным',uz:'Ma’lumotlarsiz ko‘rish rejimi',en:'Preview with no data access'}
} as const;

const primary=[
 {id:'overview',icon:LayoutDashboard,key:'overview',href:'/admin'},
 {id:'orders',icon:PackageCheck,key:'orders',href:'/admin/orders'},
 {id:'drivers',icon:CarFront,key:'drivers',href:'/admin/drivers'},
 {id:'partners',icon:Handshake,key:'partners',href:'/admin/partners'},
 {id:'applications',icon:ClipboardList,key:'applications',href:'/admin/applications'},
 {id:'classifieds',icon:Megaphone,key:'classifieds',href:'/admin/classifieds'},
 {id:'access',icon:UsersRound,key:'team',href:'/admin/access'},
 {id:'categories',icon:ShoppingBag,key:'categories',href:'#bq-console-services'},
 {id:'settings',icon:Settings2,key:'settings',href:'/admin/settings'}
] as const;
const heroShowcase=[
 {id:'taxi',icon:CarFront,title:'showcaseTaxi',desc:'showcaseTaxiDesc',status:'showcaseDriverStatus',icons:[CarFront,MapPinned,UsersRound]},
 {id:'commerce',icon:ShoppingBag,title:'showcaseCommerce',desc:'showcaseCommerceDesc',status:'showcasePlannedStatus',icons:[ShoppingBag,UtensilsCrossed,PackageCheck]},
 {id:'local',icon:Wrench,title:'showcaseLocal',desc:'showcaseLocalDesc',status:'showcasePlannedStatus',icons:[Wrench,Megaphone,Scissors]}
] as const;
const ecosystem=[
 {id:'taxi',icon:TaxiIcon,key:'catTaxi',desc:'catTaxiDesc'},
 {id:'classifieds',icon:Megaphone,key:'catClassifieds',desc:'catClassifiedsDesc'},
 {id:'shops',icon:ShoppingBag,key:'catShops',desc:'catShopsDesc'},
 {id:'food',icon:UtensilsCrossed,key:'catFood',desc:'catFoodDesc'},
 {id:'beauty',icon:Scissors,key:'catBeauty',desc:'catBeautyDesc'},
 {id:'masters',icon:Wrench,key:'catMasters',desc:'catMastersDesc'},
 {id:'delivery',icon:Truck,key:'catDelivery',desc:'catDeliveryDesc'},
 {id:'hotels',icon:Hotel,key:'catHotels',desc:'catHotelsDesc'},
 {id:'medical',icon:Stethoscope,key:'catMedical',desc:'catMedicalDesc'},
 {id:'auto',icon:CarFront,key:'catAuto',desc:'catAutoDesc'},
 {id:'transport',icon:BusFront,key:'catTransport',desc:'catTransportDesc'},
 {id:'education',icon:GraduationCap,key:'catEducation',desc:'catEducationDesc'},
 {id:'tutors',icon:BookOpen,key:'catTutors',desc:'catTutorsDesc'},
 {id:'realestate',icon:House,key:'catRealEstate',desc:'catRealEstateDesc'},
 {id:'electronics',icon:Smartphone,key:'catElectronics',desc:'catElectronicsDesc'},
 {id:'pharmacy',icon:BriefcaseMedical,key:'catPharmacy',desc:'catPharmacyDesc'}
] as const;
export default function AdminDashboard({preview=false,adminName,adminId,adminRole='super_admin',stats,recentDrivers=[],updatedAt,managedRegions=[],reviewRegions=[],managedTerritories=[],reviewTerritories=[]}:Props){
 const {locale}=useLanguage();
 const router=useRouter();
 const [drawerOpen,setDrawerOpen]=useState(false);
 const [mobileServicesOpen,setMobileServicesOpen]=useState(false);
 const [replayWelcome,setReplayWelcome]=useState(0);
 const [signingOut,setSigningOut]=useState(false);
 const [error,setError]=useState('');
 const [refreshing,startRefresh]=useTransition();
 const [heroSlide,setHeroSlide]=useState(0);
 const showcaseTouch=useRef<number|null>(null);
 const [heroPause,setHeroPause]=useState(false);
 const [heroVisible,setHeroVisible]=useState(true);
 const [heroReducedMotion,setHeroReducedMotion]=useState(false);
 const menuButtonRef=useRef<HTMLButtonElement>(null);
 const closeMenuButtonRef=useRef<HTMLButtonElement>(null);
 const t=(key:keyof typeof textByLocale)=>textByLocale[key][locale];
 const roleLabel=preview?t('demoInfo'):adminRole==='super_admin'?t('superAdmin'):t('administrator');
 const isSuper=preview||adminRole==='super_admin';
 const hasPartnerRights=managedRegions.length>0;
 const hasReviewRights=reviewRegions.length>0;
 const heroPrimary=isSuper
  ?{href:preview?'/admin/demo/drivers':'/admin/drivers',label:t('openDrivers')}
  :hasPartnerRights
   ?{href:'/admin/partners',label:t('regionPartners')}
   :hasReviewRights
    ?{href:'/admin/applications',label:t('regionApplications')}
    :null;
 const accessibleNav=primary.filter(item=>(!preview||item.id!=='orders')&&(isSuper||
  !(['drivers','classifieds','access','regions'].includes(item.id)) &&
  (!['orders','partners'].includes(item.id)||hasPartnerRights) &&
  (item.id!=='applications'||hasReviewRights)));
 const assignedRegions=Array.from(new Set([...managedRegions,...reviewRegions])).sort();
 const assignedGrants=[...managedTerritories.map(g=>({...g,right:'manageTerritory' as const})),
  ...reviewTerritories.map(g=>({...g,right:'reviewTerritory' as const}))];
 const regionTerritoryName=(g:AreaGrant)=>{
  const region=UZ_REGIONS.find(r=>r.id===g.regionCode)?.[locale]??g.regionCode;
  if(!g.districtCode)return region+' · '+t('regionWhole');
  const place=UZ_PLACES.find(p=>p.id===g.districtCode);
  return region+' · '+(place?placeLabel(place,locale):g.districtCode);
 };
 const fmt=(n:number|null)=>n===null?'—':new Intl.NumberFormat(locale==='en'?'en-US':locale==='ru'?'ru-RU':'uz-UZ').format(n);
 const loginHref='/admin/login';
 const regionName=(id:string)=>UZ_REGIONS.find(region=>region.id===id)?.[locale]??id;
 const ratio=stats.drivers!==null&&stats.drivers>0&&stats.activeDrivers!==null?Math.round(stats.activeDrivers/stats.drivers*100):null;
 const snapshotTime=updatedAt?new Intl.DateTimeFormat(locale==='uz'?'uz-UZ':locale==='ru'?'ru-RU':'en-US',{timeZone:'Asia/Tashkent',hour:'2-digit',minute:'2-digit'}).format(new Date(updatedAt)):null;
 const showcased=heroShowcase[heroSlide];
 const ShowcaseIcon=showcased.icon;
 const mobileMetrics=isSuper?[
  {id:'partner',title:t('partnerCount'),count:stats.partners,Icon:Handshake,href:'/admin/partners'},
  {id:'applications',title:t('reviewPending'),count:stats.pendingApplications??null,Icon:ClipboardList,href:'/admin/applications'},
  {id:'ads',title:t('urgentAds'),count:stats.pendingClassifieds??null,Icon:Megaphone,href:'/admin/classifieds'},
  {id:'driver',title:t('totalDrivers'),count:stats.drivers,Icon:CarFront,href:'/admin/drivers'}
 ]:[
  ...(hasPartnerRights?[{id:'partner',title:t('partnerCount'),count:stats.partners,Icon:Handshake,href:'/admin/partners'}]:[]),
  ...(hasReviewRights?[{id:'applications',title:t('reviewPending'),count:stats.pendingApplications??null,Icon:ClipboardList,href:'/admin/applications'}]:[]),
  ...(hasPartnerRights?[{id:'orders',title:t('orderCount'),count:stats.orders,Icon:PackageCheck,href:'/admin/orders'}]:[])
 ];
 const mobileActions=isSuper?[
  {href:'/admin/partners?create=1',label:t('newPartner'),Icon:Handshake},
  {href:'/admin/drivers?create=1',label:t('newDriver'),Icon:CarFront},
  {href:'/admin/classifieds?create=1',label:t('newAd'),Icon:Megaphone},
  {href:'/admin/applications',label:t('reviewApplications'),Icon:ClipboardList}
 ]:[
  ...(hasPartnerRights?[{href:'/admin/partners?create=1',label:t('newPartner'),Icon:Handshake}]:[]),
  ...(hasReviewRights?[{href:'/admin/applications',label:t('reviewApplications'),Icon:ClipboardList}]:[])
 ];
 const statCards=[
  {id:'drivers',icon:CarFront,label:'totalDrivers' as const,count:stats.drivers,detail:null},
  {id:'active',icon:ShieldCheck,label:'activeDrivers' as const,count:stats.activeDrivers,detail:!preview&&ratio!==null?ratio+'% '+t('activeRatio'):null},
  {id:'partners',icon:Handshake,label:'partnerCount' as const,count:stats.partners,detail:!preview&&stats.activePartners!==null?fmt(stats.activePartners)+' '+t('activePartnersNote'):null},
  {id:'orders',icon:PackageCheck,label:'orderCount' as const,count:stats.orders,detail:!preview&&stats.openOrders!==null?fmt(stats.openOrders)+' '+t('openOrdersNote'):null},
  {id:'pending',icon:ClipboardList,label:'reviewPending' as const,count:stats.pendingApplications??null,detail:null}
 ].filter(card=>isSuper?card.id!=='pending':(card.id==='pending'?hasReviewRights:!['drivers','active'].includes(card.id)));
 useEffect(()=>{
  if(!drawerOpen)return;
  const old=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const keydown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();setDrawerOpen(false);menuButtonRef.current?.focus()}
  };
  closeMenuButtonRef.current?.focus();
  window.addEventListener('keydown',keydown);
  return()=>{window.removeEventListener('keydown',keydown);document.body.style.overflow=old};
 },[drawerOpen]);

 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotion=()=>setHeroReducedMotion(media.matches);
  const onVisibility=()=>setHeroVisible(!document.hidden);
  onMotion();onVisibility();
  media.addEventListener('change',onMotion);
  document.addEventListener('visibilitychange',onVisibility);
  return()=>{media.removeEventListener('change',onMotion);document.removeEventListener('visibilitychange',onVisibility)};
 },[]);
 useEffect(()=>{
  if(heroPause||!heroVisible||heroReducedMotion)return;
  const timer=window.setTimeout(()=>setHeroSlide(current=>(current+1)%heroShowcase.length),5100);
  return()=>window.clearTimeout(timer);
 },[heroSlide,heroPause,heroVisible,heroReducedMotion]);


 const changeShowcase=(direction:number)=>setHeroSlide(current=>(current+direction+heroShowcase.length)%heroShowcase.length);
 const doLogout=async()=>{
  if(signingOut)return;
  setSigningOut(true);setError('');
  try{
   const response=await fetch('/api/admin/session',{
    method:'DELETE',credentials:'same-origin',headers:{'X-BQ-Admin':'1'}
   });
   if(!response.ok)throw Error('Logout failed');
   window.location.assign(loginHref);
  }catch{setError(t('logoutError'));setSigningOut(false)}
 };

 return <main className={"bq-console"+(isSuper?"":" is-regional")}>
  {!preview&&adminId&&<FirstVisitSlides role={adminRole} accountId={adminId} replaySignal={replayWelcome}/>}
  {drawerOpen&&<button type="button" className="bq-console-mobile-shade" onClick={()=>setDrawerOpen(false)} aria-label={t('closeMenu')}/>}
  <aside className={'bq-console-sidebar'+(drawerOpen?' is-open':'')} aria-label={t('manage')}>
   <div className="bq-console-brand-row">
    <Link href="/" className="bq-console-logo" aria-label="BIR QADAM">
     <Image className="bq-console-logo-day" src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={172} height={27} priority unoptimized/>
     <Image className="bq-console-logo-night" src="/brand/bir-qadam-horizontal-inverse.svg" alt="" aria-hidden="true" width={172} height={27} priority unoptimized/>
    </Link>
    <button className="bq-console-close-menu" ref={closeMenuButtonRef} type="button" onClick={()=>{setDrawerOpen(false);menuButtonRef.current?.focus()}} aria-label={t('closeMenu')}><X size={19}/></button>
   </div>
   <div className="bq-console-sidebar-subbrand"><span className="bq-console-tiny-dot"/>{t('controlCenter')}</div>
   {!preview&&<Link href="/admin/settings" className="bq-console-nav-link bq-console-quick-settings" onClick={()=>setDrawerOpen(false)}>
    <Settings2 size={18} strokeWidth={1.75}/><span>{t('settings')}</span><ChevronRight size={15} aria-hidden="true"/>
   </Link>}
   <nav className="bq-console-nav" aria-label={t('manage')}>
    <p className="bq-console-nav-caption">{t('workspace')}</p>
    {accessibleNav.map(({id,icon:Icon,key,href})=><Link key={id} href={preview?(id==='drivers'?'/admin/demo/drivers':id==='partners'?'/admin/demo/partners':id==='applications'?'/admin/demo/applications':id==='classifieds'?'/admin/demo/classifieds':id==='access'?'/admin/login':id==='categories'?'#bq-console-services':'/admin/demo'):href}
      className={'bq-console-nav-link'+(id==='overview'?' is-active':'')}
      onClick={()=>setDrawerOpen(false)} aria-current={id==='overview'?'page':undefined}>
      <Icon size={19} strokeWidth={1.75} aria-hidden="true"/><span>{t(key)}</span>
      {id==='drivers'&&<ChevronRight size={15} className="bq-console-nav-chevron" aria-hidden="true"/>}
    </Link>)}
    <p className="bq-console-nav-caption bq-console-nav-caption-second">{t('manage')}</p>

   </nav>
   <div className="bq-console-sidebar-bottom">
    <div className="bq-console-sidebar-security">
     <ShieldCheck size={19} strokeWidth={1.65} aria-hidden="true"/>
     <span>{preview?t('previewLabel'):t('liveLabel')}</span>
    </div>
    {!preview&&adminId&&<button type="button" className="bq-console-nav-link bq-console-security-link" onClick={()=>{setDrawerOpen(false);setReplayWelcome(x=>x+1)}}><Compass size={18} strokeWidth={1.75}/><span>{t('guide')}</span></button>}

    {!preview&&<Link href="/admin/security" className="bq-console-nav-link bq-console-security-link" onClick={()=>setDrawerOpen(false)}>
     <LockKeyhole size={18} strokeWidth={1.75}/><span>{t('accountSecurity')}</span>
    </Link>}
    <div className="bq-console-profile">
     <span className="bq-console-avatar" aria-hidden="true"><Image src="/brand/bir-qadam-mark.svg" alt="" width={25} height={19} unoptimized/></span>
     <span className="bq-console-profile-detail"><strong>{roleLabel}</strong><small>{preview?t('previewLabel'):(adminName||'BIR QADAM / HQ')}</small></span>
    </div>
   </div>
  </aside>

  <div className="bq-console-main">
   <header className="bq-console-topbar">
    <div className="bq-console-topbar-start">
     <button className="bq-console-hamburger" ref={menuButtonRef} type="button" aria-label={t('menu')} aria-expanded={drawerOpen}
      onClick={()=>setDrawerOpen(true)}><Menu size={21}/></button>
     <div className="bq-console-breadcrumb"><span>BIR QADAM</span><ChevronRight size={15}/><strong>{t('overview')}</strong></div>
    </div>
    <div className="bq-console-topbar-actions">
     {!preview&&<Link href="/admin/settings" className="bq-console-refresh bq-console-top-settings"
       aria-label={t('settings')} title={t('settings')}><Settings2 size={18}/></Link>}
     {!preview&&<button type="button" className="bq-console-refresh" disabled={refreshing} onClick={()=>startRefresh(()=>router.refresh())} title={refreshing?t('refreshing'):t('reload')} aria-label={refreshing?t('refreshing'):t('reload')}><RefreshCw className={refreshing?'is-spinning':undefined} size={18}/></button>}
     
     {preview?<Link className="bq-console-top-login" href={loginHref}><LockKeyhole size={16}/><span>{t('login')}</span></Link>:
      <button type="button" disabled={signingOut} className="bq-console-top-login" onClick={doLogout}><LogOut size={16}/><span>{t('logout')}</span></button>}
    </div>
   </header>

   <div className="bq-console-content">
    <div className="bq-console-page-heading">
     <div><span className="bq-console-overline"><span className="bq-console-overline-dot"/>{preview?t('previewLabel'):t('liveLabel')}</span>
      <h1>{t('overview')}<span className="bq-console-title-dot">.</span></h1>
     </div>
     <span className="bq-console-page-role"><ShieldCheck size={16} strokeWidth={1.75}/>{roleLabel}</span>
    </div>
    {error&&<p role="alert" className="bq-console-error">{error}</p>}
    <section className="bq-console-mobile-workspace" aria-labelledby="bq-mobile-workspace-title">
     <div className="bq-console-mobile-workspace-heading">
      <div><h2 id="bq-mobile-workspace-title">{t('workToday')}</h2><p>{t('workTodayDesc')}</p></div>
      {!preview&&<button type="button" onClick={()=>startRefresh(()=>router.refresh())} disabled={refreshing} aria-label={t('reload')}><RefreshCw size={17}/></button>}
     </div>
     <div className="bq-console-mobile-metrics">
      {mobileMetrics.map(({id,title,count,Icon,href})=><Link href={preview?'/admin/login':href} key={id} className="bq-console-mobile-metric">
       <span className="bq-console-mobile-metric-top"><Icon size={19}/><ArrowUpRight size={15}/></span>
       <strong>{preview?'—':fmt(count)}</strong><small>{title}</small>
      </Link>)}
     </div>
     <div className="bq-console-mobile-action-title">{t('quickTitle')}</div>
     <div className="bq-console-mobile-actions">
      {mobileActions.map(({href,label,Icon})=><Link key={href} href={preview?'/admin/login':href} className="bq-console-mobile-action">
       <Icon size={18}/><span>{label}</span><ArrowRight size={15}/>
      </Link>)}
      <Link href="/admin/settings" className="bq-console-mobile-action"><Settings2 size={18}/><span>{t('settings')}</span><ArrowRight size={15}/></Link>
     </div>
    </section>

    {!isSuper&&<section className="bq-region-ops" aria-label={t('regionWorkTitle')}>
     <div className="bq-region-ops-heading"><span><ShieldCheck size={16}/> BIR QADAM / ADMIN</span><h2>{t('regionWorkTitle')}</h2><p>{t('regionWorkHint')}</p></div>
     <div className="bq-region-ops-links">
      {hasReviewRights&&<Link href="/admin/applications" className="bq-region-ops-link">
       <span className="bq-region-ops-symbol"><ClipboardList size={22}/></span>
       <strong>{t('regionApplications')}</strong><small>{stats.pendingApplications!==null&&stats.pendingApplications!==undefined?fmt(stats.pendingApplications)+' · ':''}{t('regionCheck')}</small><ArrowRight size={19}/></Link>}
      {hasPartnerRights&&<Link href="/admin/partners" className="bq-region-ops-link">
       <span className="bq-region-ops-symbol"><Handshake size={22}/></span><strong>{t('regionPartners')}</strong><small>{t('regionAdd')}</small><ArrowRight size={19}/></Link>}
      <Link href="/admin/settings" className="bq-region-ops-link">
       <span className="bq-region-ops-symbol"><Settings2 size={22}/></span><strong>{t('settings')}</strong><small>{t('accountSecurity')}</small><ArrowRight size={19}/></Link>
     </div>
    </section>}
    <section className="bq-console-hero bq-console-hero-v3" aria-label={t('heroTag')}>
     <div className="bq-console-hero-copy">
      <span className="bq-console-hero-kicker"><Compass size={16} strokeWidth={1.8}/>{t('heroTag')}</span>
      <h2>{t('heroTitle')}</h2>
      <p>{t('heroDescription')}</p>
      <div className="bq-console-hero-chips" aria-label={t('categoriesCaption')}>
       {[
        {icon:CarFront,key:'catTaxi'},
        {icon:Megaphone,key:'catClassifieds'},
        {icon:ShoppingBag,key:'catShops'},
        {icon:UtensilsCrossed,key:'catFood'},
        {icon:Wrench,key:'catMasters'}
       ].map(({icon:Icon,key})=><span className="bq-console-hero-chip" key={key}><Icon size={14} strokeWidth={1.8}/>{t(key as keyof typeof textByLocale)}</span>)}
      </div>
      <div className="bq-console-hero-actions">
       {heroPrimary&&<Link href={heroPrimary.href} className="bq-console-hero-action">
        {heroPrimary.label}<ArrowUpRight size={17} strokeWidth={1.8}/>
       </Link>}
       <a href="#bq-console-services" className="bq-console-hero-secondary">
        {t('heroServices')}<ArrowRight size={16} strokeWidth={1.8}/>
       </a>
      </div>
     </div>
     <div className="bq-console-hero-visual"
      onMouseEnter={()=>setHeroPause(true)} onMouseLeave={()=>setHeroPause(false)}
      onFocusCapture={()=>setHeroPause(true)}
      onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHeroPause(false)}}>
      <span className="bq-console-visual-orbit bq-console-visual-orbit-one" aria-hidden="true"/>
      <span className="bq-console-visual-orbit bq-console-visual-orbit-two" aria-hidden="true"/>
      <div className="bq-console-showcase" role="region" aria-roledescription="carousel" aria-label={t('showcaseLabel')}
        tabIndex={0}
        onKeyDown={event=>{
         if(event.target!==event.currentTarget)return;
         if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
          event.preventDefault();
          changeShowcase(event.key==='ArrowRight'?1:-1);
         }
        }}
        onTouchStart={event=>{showcaseTouch.current=event.touches[0]?.clientX??null;setHeroPause(true)}}
        onTouchEnd={event=>{
         const x=event.changedTouches[0]?.clientX;
         if(showcaseTouch.current!==null&&x!==undefined){
          const delta=x-showcaseTouch.current;
          if(Math.abs(delta)>45)changeShowcase(delta<0?1:-1);
         }
         showcaseTouch.current=null;
         setHeroPause(false);
        }}
        onTouchCancel={()=>{showcaseTouch.current=null;setHeroPause(false)}}>
       <div className="bq-console-showcase-top">
        <div className="bq-console-showcase-brand"><span className="bq-console-showcase-brand-dot"/>BIR QADAM <span className="bq-console-showcase-slash">/</span> {t('showcaseLabel')}</div>
        <div className="bq-console-showcase-minimark" aria-hidden="true"><span/><span/><span/></div>
       </div>
       <div key={showcased.id} className="bq-console-showcase-active" role="group" aria-roledescription="slide" aria-label={t('showcaseSlide')+' '+(heroSlide+1)+' / '+heroShowcase.length}>
        <div className="bq-console-showcase-symbol"><ShowcaseIcon size={36} strokeWidth={1.45} aria-hidden="true"/><span className="bq-console-showcase-symbol-orbit"/></div>
        <div className="bq-console-showcase-state"><span className={'bq-console-showcase-state-dot'+(heroSlide===0?' is-ready':'')}/>{t(showcased.status)}</div>
        <h3>{t(showcased.title)}</h3>
        <p>{t(showcased.desc)}</p>
        <div className="bq-console-showcase-icons" aria-hidden="true">
         {showcased.icons.map((Icon,i)=><span key={i}><Icon size={16} strokeWidth={1.7}/></span>)}
        </div>
       </div>
       <div className="bq-console-showcase-footer">
        <span>{preview?t('showcasePreview'):t('categoriesCaption')}</span>
        <div className="bq-console-showcase-controls">
         <button type="button" className="bq-console-showcase-arrow" aria-label={t('showcasePrevious')} onClick={()=>changeShowcase(-1)}><ChevronLeft size={16}/></button>
         <div className="bq-console-showcase-tabs" role="group" aria-label={t('categoriesCaption')}>
          {heroShowcase.map((slide,i)=><button type="button" key={slide.id}
           onClick={()=>setHeroSlide(i)}
           className={'bq-console-showcase-tab'+(heroSlide===i?' is-current':'')}
           aria-label={t('showcaseChange')+': '+t(slide.title)}
           aria-pressed={heroSlide===i}><span/></button>)}
         </div>
         <button type="button" className="bq-console-showcase-arrow" aria-label={t('showcaseNext')} onClick={()=>changeShowcase(1)}><ChevronRight size={16}/></button>
        </div>
       </div>
      </div>
     </div>
    </section>

    <section className="bq-console-stats" aria-labelledby="bq-console-stats-heading">
     <div className="bq-console-section-heading">
      <div><h2 id="bq-console-stats-heading">{t('statsTitle')}</h2><p>{preview?t('statsPreviewNote'):snapshotTime?t('updatedAt')+' '+snapshotTime+' · '+t('tashkentTime'):t('statsNote')}</p></div>
      <span className="bq-console-section-mark"><span className="bq-console-section-mark-dot"/>{preview?t('previewLabel'):t('liveLabel')}</span>
     </div>
     <div className="bq-console-stat-grid">
      {statCards.map(({id,icon:Icon,label,count,detail})=><article className="bq-console-stat" key={id}>
       <div className="bq-console-stat-top"><span className="bq-console-stat-icon"><Icon size={19} strokeWidth={1.65} aria-hidden="true"/></span></div>
       <strong className="bq-console-stat-value">{fmt(count)}</strong>
       <p>{t(label)}</p>
       {detail&&<small className="bq-console-stat-detail">{detail}</small>}
       {id==='active'&&ratio!==null&&!preview&&<div className="bq-console-ratio" role="img" aria-label={ratio+'% '+t('activeRatio')}><span style={{width:ratio+'%'}}/></div>}
      </article>)}
     </div>
     {!preview&&statCards.some(card=>card.count===null)&&<p className="bq-console-unavailable">{t('noStatsHint')}</p>}
    </section>

    {!isSuper&&<section className="bq-console-region-assignments" aria-label={t('assignedRegions')}>
      <div className="bq-console-region-title"><MapPinned size={20}/><div><strong>{t('assignedRegions')}</strong><small>{t('regionScopeNote')}</small></div></div>
      {assignedGrants.length?
       <div className="bq-region-grants">{assignedGrants.map((grant,index)=>
        <div className="bq-region-grant" key={grant.regionCode+'-'+grant.districtCode+'-'+grant.right+'-'+index}>
         <span><MapPinned size={15}/>{regionTerritoryName(grant)}</span>
         <small>{t(grant.right)}</small>
        </div>)}</div>:
       <p className="bq-console-region-empty">{t('noAssignedRegions')}</p>}
     </section>}
    {isSuper?<div className="bq-console-two-col">
     <section className="bq-console-panel" aria-labelledby="bq-console-quick-title">
      <div className="bq-console-section-heading">
       <div><h2 id="bq-console-quick-title">{t('quickTitle')}</h2><p>{t('quickSubtitle')}</p></div>
      </div>
      <Link className="bq-console-driver-row" href={preview?'/admin/demo/drivers':'/admin/drivers'}>
       <span className="bq-console-driver-icon"><CarFront size={24} strokeWidth={1.65}/></span>
       <span className="bq-console-driver-copy"><strong>{t('drivers')}</strong><span>{t('driversDescription')}</span></span>
       <span className="bq-console-driver-arrow"><ArrowRight size={20}/></span>
      </Link>
      <div className="bq-console-quick-note"><ShieldCheck size={16}/><span>{t('foundationText')}</span></div>
     </section>

     <section className="bq-console-panel" aria-labelledby="bq-console-recent-title">
      <div className="bq-console-section-heading">
       <div><h2 id="bq-console-recent-title">{t('activityTitle')}</h2><p>{t('activitySubtitle')}</p></div>
       {!preview&&<Link href="/admin/drivers" className="bq-console-inline-link">{t('seeDrivers')}<ArrowUpRight size={15}/></Link>}
      </div>
      {recentDrivers.length&&!preview? <div className="bq-console-recent-list">
       {recentDrivers.map(driver=><div key={driver.id} className="bq-console-recent-driver">
        <span className="bq-console-recent-icon"><CarFront size={18}/></span>
        <span className="bq-console-recent-names"><strong>{driver.first} {driver.last}</strong><small>{regionName(driver.region)}</small></span>
        <span className={'bq-console-driver-status'+(driver.active?' is-active':'')}>{driver.active?t('active'):t('inactive')}</span>
       </div>)}
      </div>:<div className="bq-console-empty">
       <span className="bq-console-empty-icon"><CarFront size={25} strokeWidth={1.5}/></span>
       <strong>{!preview&&stats.drivers===null?t('unavailableTitle'):t('emptyTitle')}</strong><p>{preview?t('previewEmpty'):stats.drivers===null?t('noStatsHint'):t('emptyText')}</p>
      </div>}
     </section>
    </div>:
     <div className="bq-console-two-col">
      <section className="bq-console-panel">
       <div className="bq-console-section-heading"><div><h2>{t('regionWorkspace')}</h2><p>{t('regionScopeNote')}</p></div></div>
       {hasPartnerRights&&<Link className="bq-console-driver-row" href="/admin/partners">
        <span className="bq-console-driver-icon"><Handshake size={24}/></span>
        <span className="bq-console-driver-copy"><strong>{t('regionPartners')}</strong><span>{managedRegions.map(regionName).join(' · ')}</span></span>
        <span className="bq-console-driver-arrow"><ArrowRight size={20}/></span>
       </Link>}
       {hasReviewRights&&<Link className="bq-console-driver-row" href="/admin/applications">
        <span className="bq-console-driver-icon"><ClipboardList size={24}/></span>
        <span className="bq-console-driver-copy"><strong>{t('regionApplications')}</strong><span>{reviewRegions.map(regionName).join(' · ')}</span></span>
        <span className="bq-console-driver-arrow"><ArrowRight size={20}/></span>
       </Link>}
       {!hasPartnerRights&&!hasReviewRights&&<p className="bq-console-region-empty">{t('noAssignedRegions')}</p>}
      </section>
     </div>}

    <section id="bq-console-services" className="bq-console-services" aria-labelledby="bq-console-services-title">
     <div className="bq-console-section-heading">
      <div><h2 id="bq-console-services-title">{t('categoriesCaption')}</h2><p>{t('categoriesDesc')}</p></div>
     </div>
     <button className="bq-console-mobile-services-toggle" type="button" aria-expanded={mobileServicesOpen} onClick={()=>setMobileServicesOpen(v=>!v)}>
      <span>{t(mobileServicesOpen?'hideAllServices':'showAllServices')}</span><ChevronRight size={18} aria-hidden="true"/>
     </button>
     <div className={'bq-console-service-grid'+(mobileServicesOpen?' is-mobile-open':'')}>
      {ecosystem.map(({id,icon:Icon,key,desc})=><article key={id} className="bq-console-service-card">
       <span className="bq-console-service-icon"><Icon size={21} strokeWidth={1.65} aria-hidden="true"/></span>
       <div className="bq-console-service-copy"><strong>{t(key)}</strong><p>{t(desc)}</p></div>
       {((id==='taxi'||id==='classifieds')?isSuper:hasPartnerRights&&['shops','food','beauty','masters','hotels','medical','auto'].includes(id))?
        <Link className="bq-console-service-status" href={id==='taxi'?'/admin/drivers':id==='classifieds'?'/admin/classifieds':'/admin/partners'}>{t('serviceAdmin')} <ArrowRight size={12}/></Link>:
        <span className="bq-console-service-status">{t('servicePlanned')}</span>}
      </article>)}
     </div>
    </section>
    <section className="bq-console-roadmap" aria-labelledby="bq-console-roadmap-title">
     <div className="bq-console-section-heading">
      <div><h2 id="bq-console-roadmap-title">{t('moduleTitle')}</h2><p>{t('moduleSubtitle')}</p></div>
     </div>
     <div className="bq-console-roadmap-grid">
      {[
       {id:'finances',icon:Wallet,title:'finances',desc:'financeText'}
      ].map(({id,icon:Icon,title,desc})=><article className="bq-console-roadmap-item" key={id}>
       <span className="bq-console-roadmap-icon"><Icon size={21} strokeWidth={1.65}/></span>
       <div><strong>{t(title as keyof typeof textByLocale)}</strong><p>{t(desc as keyof typeof textByLocale)}</p></div>
       <span className="bq-console-roadmap-soon">{t('soon')}</span>
      </article>)}
     </div>
    </section>
    <footer className="bq-console-footer"><span>© BIR QADAM 2026</span><span>{t('controlCenter')} · {t('footerLabel')}</span></footer>
   </div>
  </div>
 </main>;
}

