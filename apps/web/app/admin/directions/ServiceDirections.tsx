'use client';
import Link from 'next/link';
import {useMemo,useState} from 'react';
import {CarFront,Megaphone,ShoppingBag,UtensilsCrossed,Scissors,Wrench,Truck,Hotel,Stethoscope,BusFront,GraduationCap,BookOpen,House,Smartphone,BriefcaseMedical,ArrowUpRight,Search,Layers3} from 'lucide-react';
import {useLanguage} from '../../components/Language';
export type CategoryCount={count:number|null;unit:'partners'|'drivers'|'classifieds'};
import './directions.css';

const categories:{id:string;icon:typeof CarFront;n:readonly string[];href?:string;live:boolean}[]=[
 {id:'taxi',icon:CarFront,n:['Такси и водители','Taksi va haydovchilar','Taxi & drivers'],href:'/admin/drivers',live:true},
 {id:'classifieds',icon:Megaphone,n:['Объявления','E’lonlar','Classifieds'],href:'/admin/classifieds',live:true},
 {id:'shops',icon:ShoppingBag,n:['Магазины','Do‘konlar','Shops'],href:'/admin/partners',live:true},
 {id:'food',icon:UtensilsCrossed,n:['Рестораны и кафе','Restoran va kafelar','Restaurants & cafés'],href:'/admin/partners',live:true},
 {id:'beauty',icon:Scissors,n:['Салоны красоты','Go‘zallik salonlari','Beauty salons'] ,live:false},
 {id:'masters',icon:Wrench,n:['Мастера и специалисты','Ustalar va mutaxassislar','Service professionals'] ,live:false},
 {id:'delivery',icon:Truck,n:['Доставка','Yetkazib berish','Delivery'] ,live:false},
 {id:'hotels',icon:Hotel,n:['Гостиницы','Mehmonxonalar','Hotels'] ,live:false},
 {id:'medical',icon:Stethoscope,n:['Медицинские услуги','Tibbiy xizmatlar','Medical services'] ,live:false},
 {id:'auto',icon:CarFront,n:['Автосервисы','Avtoservislar','Auto services'] ,live:false},
 {id:'transport',icon:BusFront,n:['Междугородний транспорт','Shaharlararo transport','Intercity transport'] ,live:false},
 {id:'education',icon:GraduationCap,n:['Курсы и обучение','Kurslar va ta’lim','Courses & education'] ,live:false},
 {id:'tutors',icon:BookOpen,n:['Репетиторы и частные школы','Repetitorlar va xususiy maktablar','Tutors & schools'] ,live:false},
 {id:'realestate',icon:House,n:['Недвижимость','Ko‘chmas mulk','Real estate'] ,live:false},
 {id:'electronics',icon:Smartphone,n:['Электроника','Elektronika','Electronics'] ,live:false},
 {id:'pharmacy',icon:BriefcaseMedical,n:['Аптеки','Dorixonalar','Pharmacies'] ,live:false},
];

const word={
 ru:{title:'Все направления',subtitle:'Единый каталог услуг BIR QADAM. Управление доступно только там, где уже реализованы инструменты.',search:'Найти направление',all:'Все',managed:'С управлением',catalog:'Каталог',enabled:'Есть инструменты управления',planned:'Управление ещё не подключено',manage:'Перейти к управлению',unavailable:'Счётчик не подключён',partners:'партнёров',drivers:'водителей',classifieds:'объявлений',total:'направлений',count:'Записей'},
 uz:{title:'Barcha yo‘nalishlar',subtitle:'BIR QADAM xizmatlarining yagona katalogi. Boshqaruv faqat tayyor bo‘limlarda mavjud.',search:'Yo‘nalishni qidirish',all:'Barchasi',managed:'Boshqaruv mavjud',catalog:'Katalog',enabled:'Boshqaruv vositalari mavjud',planned:'Boshqaruv hali ulanmagan',manage:'Boshqarishga o‘tish',unavailable:'Hisoblagich ulanmagan',partners:'hamkor',drivers:'haydovchi',classifieds:'e’lon',total:'yo‘nalish',count:'Yozuvlar'},
 en:{title:'All service directions',subtitle:'One BIR QADAM catalog. Only implemented management tools are linked.',search:'Search services',all:'All',managed:'Manageable',catalog:'Catalog',enabled:'Management available',planned:'Management not yet connected',manage:'Open management',unavailable:'Counter not connected',partners:'partners',drivers:'drivers',classifieds:'classifieds',total:'directions',count:'Records'}
} as const;
export default function ServiceDirections({counts}:{counts:Record<string,CategoryCount>}){
 const {locale}=useLanguage();
 const t=word[locale];
 const index=locale==='ru'?0:locale==='uz'?1:2;
 const [search,setSearch]=useState('');
 const [filter,setFilter]=useState<'all'|'managed'|'catalog'>('all');
 const visible=useMemo(()=>categories.filter(item=>{
  if(filter==='managed'&&!item.live)return false;
  if(filter==='catalog'&&item.live)return false;
  return item.n.some(name=>name.toLowerCase().includes(search.trim().toLowerCase()));
 }),[search,filter]);
 return <main className="bq-directions">
  <div className="bq-directions-head">
   <div className="bq-directions-overline"><Layers3 size={16}/> BIR QADAM / ADMIN</div>
   <h1>{t.title}</h1><p>{t.subtitle}</p>
  </div>
  <div className="bq-directions-toolbar">
   <label className="bq-directions-search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t.search} aria-label={t.search}/></label>
   <div className="bq-directions-filters" role="group" aria-label={t.title}>
    {(['all','managed','catalog'] as const).map(value=><button type="button" key={value} onClick={()=>setFilter(value)} aria-pressed={filter===value} className={filter===value?'is-active':''}>{t[value]}</button>)}
   </div>
  </div>
  <div className="bq-directions-count"><strong>{visible.length}</strong> {t.total}</div>
  <div className="bq-directions-grid">
   {visible.map(item=>{
    const Icon=item.icon;
    const datum=counts[item.id];
    return <article className="bq-directions-card" key={item.id}>
     <div className="bq-directions-card-top"><span className="bq-directions-icon"><Icon size={22} strokeWidth={1.8}/></span><span className={'bq-directions-status'+(item.live?' is-managed':'')}>{item.live?t.managed:t.catalog}</span></div>
     <h2>{item.n[index]}</h2>
     <p>{item.live?t.enabled:t.planned}</p>
     <div className="bq-directions-card-footer">
      <div className="bq-directions-figure"><strong>{datum?.count??'—'}</strong><small>{datum?.count!=null?t[datum.unit]:t.unavailable}</small></div>
      {item.live&&item.href&&<Link href={item.href} className="bq-directions-open" aria-label={t.manage+' '+item.n[index]}><ArrowUpRight size={19}/></Link>}
     </div>
    </article>;
   })}
  </div>
 </main>;
}
