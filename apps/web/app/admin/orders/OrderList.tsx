'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {ClipboardList,Search,RefreshCw,Clock3,CheckCircle2,Truck,PackageCheck,ArrowLeft,ArrowRight,AlertTriangle} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import './orders.css';

export type OrderRow={id:string;partner:string;city:string;status:string;total:string;created:Date};

const translations={
 ru:{title:'Заказы',intro:'Все доступные вам заказы партнёров в одном месте.',all:'Все',new:'Новые',active:'В работе',finished:'Завершённые',search:'Поиск по партнёру, городу или номеру',partner:'Партнёр',status:'Статус',amount:'Сумма',created:'Дата',count:'Заказов на странице',empty:'Заказов пока нет',noMatch:'Ничего не найдено',loadFailed:'Не удалось загрузить заказы. Обновите страницу.',previous:'Назад',next:'Далее',page:'Страница',refresh:'Обновить',results:'Показано',filtered:'Результаты относятся только к текущей странице.',pending:'Новый',accepted:'Принят',preparing:'Готовится',on_the_way:'В пути',delivered:'Доставлен',cancelled:'Отменён',ready:'Готов к выдаче',rides:'Поездки'},
 uz:{title:'Buyurtmalar',intro:'Sizga tegishli hamkor buyurtmalarini bir joyda boshqaring.',all:'Barchasi',new:'Yangi',active:'Jarayonda',finished:'Yakunlangan',search:'Hamkor, shahar yoki raqam bo‘yicha qidirish',partner:'Hamkor',status:'Holat',amount:'Summa',created:'Sana',count:'Sahifadagi buyurtmalar',empty:'Hozircha buyurtmalar yo‘q',noMatch:'Hech narsa topilmadi',loadFailed:'Buyurtmalar yuklanmadi. Sahifani yangilang.',previous:'Oldingi',next:'Keyingi',page:'Sahifa',refresh:'Yangilash',results:'Ko‘rsatildi',filtered:'Filtrlar faqat joriy sahifaga qo‘llanadi.',pending:'Yangi',accepted:'Qabul qilindi',preparing:'Tayyorlanmoqda',on_the_way:'Yo‘lda',delivered:'Yetkazildi',cancelled:'Bekor qilindi',ready:'Topshirishga tayyor',rides:'Safarlar'},
 en:{title:'Orders',intro:'Partner orders you can access in one organized workspace.',all:'All',new:'New',active:'In progress',finished:'Finished',search:'Search partner, city or order number',partner:'Partner',status:'Status',amount:'Amount',created:'Date',count:'Orders on this page',empty:'No orders yet',noMatch:'No matches',loadFailed:'Orders could not be loaded. Refresh this page.',previous:'Previous',next:'Next',page:'Page',refresh:'Refresh',results:'Showing',filtered:'Filters apply to the current page only.',pending:'New',accepted:'Accepted',preparing:'Preparing',on_the_way:'On the way',delivered:'Delivered',cancelled:'Cancelled',ready:'Ready for pickup',rides:'Trips'}
} as const;
type Filter='all'|'new'|'active'|'finished';
const statuses=['pending','accepted','preparing','on_the_way','delivered','cancelled','ready'] as const;
const getGroup=(status:string):Filter=>status==='pending'?'new':status==='delivered'||status==='cancelled'?'finished':'active';

export default function OrderList({rows,page,more}:{rows:OrderRow[]|null;page:number;more:boolean}){
 const {locale}=useLanguage();const t=translations[locale];
 const [search,setSearch]=useState('');
 const [filter,setFilter]=useState<Filter>('all');
 const fmt=new Intl.NumberFormat(locale);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tashkent'});
 const filtered=useMemo(()=>rows?.filter(item=>{
  if(filter!=='all'&&getGroup(item.status)!==filter)return false;
  const q=search.trim().toLocaleLowerCase();
  return !q||[item.id,item.partner,item.city].some(v=>v.toLocaleLowerCase().includes(q));
 })??[],[rows,filter,search]);
 const count=(group:Filter)=>rows?.filter(item=>group==='all'||getGroup(item.status)===group).length??0;
 const number=(total:string)=>{try{return fmt.format(BigInt(total))}catch{return '—'}};
 const label=(status:string)=>statuses.includes(status as typeof statuses[number])?t[status as typeof statuses[number]]:status;
 return <main className="bq-orders">
  <div className="bq-orders-heading">
   <div><div className="bq-orders-eyebrow"><PackageCheck size={16}/> BIR QADAM / ADMIN</div>
    <h1>{t.title}</h1><p>{t.intro}</p></div>
   <div className="bq-orders-actions">
    {process.env.NEXT_PUBLIC_BQ_TAXI_ENABLED==='true'&&<Link className="bq-orders-refresh" href="/admin/rides">{t.rides}</Link>}
    <button className="bq-orders-refresh" type="button" onClick={()=>window.location.reload()}><RefreshCw size={17}/>{t.refresh}</button>
   </div>
  </div>
  <div className="bq-orders-stats">
   <div className="bq-orders-stat"><span><ClipboardList size={20}/></span><div><strong>{rows?fmt.format(count('all')):'—'}</strong><small>{t.count}</small></div></div>
   <div className="bq-orders-stat"><span><Clock3 size={20}/></span><div><strong>{rows?fmt.format(count('new')):'—'}</strong><small>{t.new}</small></div></div>
   <div className="bq-orders-stat"><span><Truck size={20}/></span><div><strong>{rows?fmt.format(count('active')):'—'}</strong><small>{t.active}</small></div></div>
   <div className="bq-orders-stat"><span><CheckCircle2 size={20}/></span><div><strong>{rows?fmt.format(count('finished')):'—'}</strong><small>{t.finished}</small></div></div>
  </div>
  <section className="bq-orders-panel">
   <div className="bq-orders-toolbar">
    <label className="bq-orders-search"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t.search} aria-label={t.search}/></label>
    <div className="bq-orders-filters" role="group" aria-label={t.status}>{(['all','new','active','finished'] as const).map(key=><button type="button" key={key} aria-pressed={filter===key} className={filter===key?'is-active':''} onClick={()=>setFilter(key)}>{t[key]}{rows&&<span>{count(key)}</span>}</button>)}</div>
   </div>
   {rows===null?<div className="bq-orders-empty" role="alert"><AlertTriangle size={29}/><h2>{t.loadFailed}</h2></div>:
    filtered.length===0?<div className="bq-orders-empty"><ClipboardList size={30}/><h2>{rows.length?t.noMatch:t.empty}</h2></div>:
    <div className="bq-orders-scroll"><table className="bq-orders-table"><thead><tr><th>{t.partner}</th><th>{t.status}</th><th>{t.amount}</th><th>{t.created}</th></tr></thead><tbody>
    {filtered.map(item=><tr key={item.id}><td><strong>{item.partner}</strong><small>#{item.id.slice(0,8)} · {item.city}</small></td><td><span className={'bq-orders-pill is-'+(statuses.includes(item.status as typeof statuses[number])?item.status:'other')}>{label(item.status)}</span></td><td className="bq-orders-number">{number(item.total)} UZS</td><td>{date.format(new Date(item.created))}</td></tr>)}
    </tbody></table></div>}
   <div className="bq-orders-footer"><span>{t.results}: {fmt.format(filtered.length)} · {t.filtered}</span><nav aria-label={t.page}>
    {page>1&&<Link href={'/admin/orders?page='+(page-1)}><ArrowLeft size={16}/>{t.previous}</Link>}
    <strong>{t.page} {page}</strong>
    {more&&<Link href={'/admin/orders?page='+(page+1)}>{t.next}<ArrowRight size={16}/></Link>}
   </nav></div>
  </section>
 </main>;
}
