'use client';
import StoreProducts from './StoreProducts';
import PartnerTermsConfirmation from './PartnerTermsConfirmation';
import PartnerRenewalProposal from './PartnerRenewalProposal';
import RolePhoneLink from '../components/RolePhoneLink';
import PartnerCourierAssignment from './PartnerCourierAssignment';

import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,ArrowRight,Building2,CheckCircle2,ClipboardList,Clock3,LockKeyhole,PackageCheck,RefreshCw,ShieldCheck,Store,Truck} from 'lucide-react';
import {useLanguage} from '../components/Language';
import PartnerPreferences from '../components/PartnerPreferences';
import './partner-workspace.css';

type Status='pending'|'accepted'|'preparing'|'on_the_way'|'delivered'|'cancelled';
type Partner={id:string;name:string;kind:string;city:string;active:boolean;offerCount:number};
type Order={id:string;partnerId:string;partnerName:string;status:Status;totalUzs:string;recipientName:string|null;recipientPhone:string|null;deliveryAddress:string;deliveryNote:string;createdAt:string;updatedAt:string;assignedCourierId?:string|null;assignedCourierName?:string|null;items:Array<{name:string;quantity:number;unitPriceUzs:string}>};
type Result={partners:Partner[];orders:Order[]};
const nextStatuses:Record<Status,readonly Status[]>={
 pending:['accepted','cancelled'],accepted:['preparing','cancelled'],preparing:['cancelled'],on_the_way:[],delivered:[],cancelled:[]
};
const tr={
 ru:{
  title:'Кабинет партнёра',back:'На главную',label:'BIR QADAM / ПАРТНЁРАМ',
  subtitle:'Управляйте своими заведениями и заказами в одном месте.',
  loading:'Проверяем доступ…',disabled:'Кабинет партнёра готовится к запуску',
  disabledDetail:'Для безопасного входа необходимо подтвердить владельца через SMS или Telegram и открыть партнёрский кабинет. До этого реальные заказы закрыты.',
  denied:'Требуется подтверждение владельца',deniedDetail:'Вход в кабинет будет доступен после подтверждения телефона, привязанного к организации.',
  unavailable:'Не удалось получить данные',unavailableDetail:'Проверьте соединение и попробуйте снова.',
  retry:'Повторить',apply:'Подключить организацию',
  myPartners:'Мои организации',myOrders:'Заказы',none:'У вас пока нет организаций',noneOrders:'Заказов пока нет',
  active:'Работает',inactive:'Приостановлено',offers:'Активных предложений',total:'Итого',recipient:'Получатель',address:'Доставка',note:'Комментарий',
  pending:'Создан',accepted:'Принят',preparing:'Готовится',on_the_way:'В пути',delivered:'Доставлен',cancelled:'Отменён',
  statusAction:{accepted:'Принять заказ',preparing:'Начать подготовку',cancelled:'Отменить'},
  updating:'Сохраняем…',stale:'Статус уже изменился. Обновите список.',forbidden:'Недостаточно прав для изменения этого заказа.',
  security:'Каждый партнёр видит только собственные заказы. Доставку подтверждает назначенный курьер.',
  details:'Состав заказа',timestamp:'Создан',order:'Заказ',platformSource:'BIR QADAM',orderFlow:'Здесь появляются заказы, оформленные в BIR QADAM для вашего заведения. Проверяйте получателя, адрес и позиции, затем принимайте заказ.',recipientLabel:'Получатель',newOrders:'Новые заказы',dismiss:'Понятно'
 },
 uz:{
  title:'Hamkor kabineti',back:'Bosh sahifa',label:'BIR QADAM / HAMKORLARGA',
  subtitle:'Tashkilotlaringiz va buyurtmalaringizni bir joyda boshqaring.',
  loading:'Ruxsat tekshirilmoqda…',disabled:'Hamkor kabineti ishga tayyorlanmoqda',
  disabledDetail:'Xavfsiz kirish uchun SMS yoki Telegram orqali egani tasdiqlash va hamkor kabinetini ishga tushirish kerak. Hozircha buyurtmalar yopiq.',
  denied:'Eganing tasdig‘i talab qilinadi',deniedDetail:'Tashkilotga biriktirilgan telefon tasdiqlangach, kabinet ochiladi.',
  unavailable:'Ma’lumotlarni olib bo‘lmadi',unavailableDetail:'Internetni tekshirib qayta urinib ko‘ring.',
  retry:'Qayta urinish',apply:'Tashkilotni qo‘shish',
  myPartners:'Tashkilotlarim',myOrders:'Buyurtmalar',none:'Hozircha tashkilot yo‘q',noneOrders:'Buyurtmalar hozircha yo‘q',
  active:'Faol',inactive:'To‘xtatilgan',offers:'Faol takliflar',total:'Jami',recipient:'Qabul qiluvchi',address:'Yetkazib berish',note:'Izoh',
  pending:'Yaratildi',accepted:'Qabul qilindi',preparing:'Tayyorlanmoqda',on_the_way:'Yo‘lda',delivered:'Yetkazildi',cancelled:'Bekor qilindi',
  statusAction:{accepted:'Qabul qilish',preparing:'Tayyorlashni boshlash',cancelled:'Bekor qilish'},
  updating:'Saqlanmoqda…',stale:'Holat o‘zgargan. Ro‘yxatni yangilang.',forbidden:'Bu buyurtmani o‘zgartirishga ruxsat yo‘q.',
  security:'Har bir hamkor faqat o‘z buyurtmalarini ko‘radi. Yetkazishni tayinlangan kuryer tasdiqlaydi.',
  details:'Buyurtma tarkibi',timestamp:'Yaratilgan',order:'Buyurtma',platformSource:'BIR QADAM',orderFlow:'BIR QADAM orqali aynan sizning tashkilotingizga yuborilgan buyurtmalar shu yerda ko‘rinadi. Qabul qiluvchi, manzil va mahsulotlarni tekshirib, buyurtmani qabul qiling.',recipientLabel:'Qabul qiluvchi',newOrders:'Yangi buyurtmalar',dismiss:'Tushunarli'
 },
 en:{
  title:'Partner workspace',back:'Back home',label:'BIR QADAM / PARTNERS',
  subtitle:'Manage your businesses and orders in one place.',
  loading:'Checking access…',disabled:'Partner workspace is being prepared',
  disabledDetail:'Owner verification through SMS or Telegram and partner portal launch are required. Real orders remain protected until then.',
  denied:'Owner verification required',deniedDetail:'Sign-in will work after verifying the phone attached to the partner account.',
  unavailable:'Could not load workspace',unavailableDetail:'Check your connection and retry.',
  retry:'Retry',apply:'Apply as a partner',
  myPartners:'My businesses',myOrders:'Orders',none:'No businesses yet',noneOrders:'No orders yet',
  active:'Active',inactive:'Suspended',offers:'Active offers',total:'Subtotal',recipient:'Recipient',address:'Delivery',note:'Note',
  pending:'Placed',accepted:'Accepted',preparing:'Preparing',on_the_way:'On the way',delivered:'Delivered',cancelled:'Cancelled',
  statusAction:{accepted:'Accept order',preparing:'Start preparing',cancelled:'Cancel order'},
  updating:'Saving…',stale:'Status has changed. Reload to update.',forbidden:'You cannot update this order.',
  security:'Partners see only their own orders. Delivery is confirmed by the assigned courier.',
  details:'Order items',timestamp:'Placed',order:'Order',platformSource:'BIR QADAM',orderFlow:'Orders placed through BIR QADAM for your business appear here. Check the recipient, address and items before accepting.',recipientLabel:'Recipient',newOrders:'New orders',dismiss:'Got it'
 }
} as const;
export default function PartnerWorkspace(){
 const {locale}=useLanguage(),t=tr[locale];
 const [data,setData]=useState<Result|null>(null);
 const [state,setState]=useState<'loading'|'denied'|'disabled'|'error'|'ready'>('loading');
 const [refresh,setRefresh]=useState(0);
 const [busy,setBusy]=useState<string|null>(null);
 const [actionError,setActionError]=useState<string|null>(null);
 const [newOrders,setNewOrders]=useState(0);
 const knownOrderIds=useRef<Set<string>|null>(null);
 const reload=useCallback(()=>setRefresh(v=>v+1),[]);
 useEffect(()=>{
  const ac=new AbortController();
  let timer:ReturnType<typeof setTimeout>;
  async function sync(){
   if(document.visibilityState==='hidden'){timer=setTimeout(sync,5000);return;}
   let repeat=true;
   await fetch('/api/partner/workspace',{credentials:'same-origin',cache:'no-store',signal:ac.signal})
   .then(async r=>{
    if(ac.signal.aborted)return null;
    if(r.status===503){setState('disabled');return null;}
    if(r.status===401||r.status===403){repeat=false;setData(null);setState('denied');return null;}
    if(!r.ok)throw new Error('unavailable');
    return r.json() as Promise<{data:Result}>;
   })
   .then(value=>{
    if(ac.signal.aborted||!value)return;
    if(!value.data||!Array.isArray(value.data.partners)||!Array.isArray(value.data.orders))throw new Error('bad_data');
    const currentIds=new Set(value.data.orders.map(order=>order.id));
    if(knownOrderIds.current){
     const incoming=value.data.orders.filter(order=>order.status==='pending'&&!knownOrderIds.current!.has(order.id));
     if(incoming.length)setNewOrders(incoming.length);
    }
    knownOrderIds.current=currentIds;
    setData(value.data);setState('ready');
   })
   .catch(()=>{if(!ac.signal.aborted)setState('error');});
   if(repeat&&!ac.signal.aborted)timer=setTimeout(sync,5000);
  }
  void sync();
  return()=>{ac.abort();clearTimeout(timer);};
 },[refresh]);
 const money=(v:string)=>new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='uz'?'uz-UZ':'en-US').format(BigInt(v));
 const date=(v:string)=>new Intl.DateTimeFormat(locale==='ru'?'ru-RU':locale==='uz'?'uz-UZ':'en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tashkent'}).format(new Date(v));
 const update=async(order:Order,status:'accepted'|'preparing'|'cancelled')=>{
  if(busy)return;
  setNewOrders(0);
  setBusy(order.id);setActionError(null);
  try{
   const response=await fetch('/api/partner/orders/'+encodeURIComponent(order.id)+'/status',{
    method:'PATCH',credentials:'same-origin',headers:{'Content-Type':'application/json','x-bq-partner':'1'},
    body:JSON.stringify({expectedStatus:order.status,status})
   });
   if(!response.ok){
    if(response.status===409){setActionError(t.stale);reload();return;}
    if(response.status===403||response.status===401){setActionError(t.forbidden);return;}
    throw new Error('update_failed');
   }
   reload();
  }catch{setActionError(t.unavailable);}finally{setBusy(null);}
 };
 return <main className="bq-partner-page">
  <header className="bq-partner-top">
   <Link href="/" aria-label="BIR QADAM"><Image src="/brand/bir-qadam-horizontal.svg" width={156} height={28} alt="BIR QADAM" unoptimized/></Link>
   <div className="bq-partner-top-actions"><PartnerPreferences/><Link href="/" className="bq-partner-back"><ArrowLeft size={16}/>{t.back}</Link></div>
  </header>
  <div className="bq-partner-content">
   <span className="bq-partner-eyebrow"><span/>{t.label}</span>
   <h1>{t.title}</h1><p className="bq-partner-subtitle">{t.subtitle}</p>
   {state==='loading'?<section className="bq-partner-empty" role="status"><RefreshCw size={24} className="bq-partner-spin"/><p>{t.loading}</p></section>:
    state!=='ready'?<section className="bq-partner-empty" role="status">
      <LockKeyhole size={31}/><h2>{state==='disabled'?t.disabled:state==='denied'?t.denied:t.unavailable}</h2>
      <p>{state==='disabled'?t.disabledDetail:state==='denied'?t.deniedDetail:t.unavailableDetail}</p>
      <div className="bq-partner-empty-actions">
       {state==='error'&&<button type="button" onClick={reload}><RefreshCw size={16}/>{t.retry}</button>}
       {state==='denied'&&<RolePhoneLink role="partner"/>}
       <Link href="/apply"><Building2 size={17}/>{t.apply}<ArrowRight size={16}/></Link>
      </div>
    </section>:<div className="bq-partner-sections">
      <section aria-labelledby="bq-partner-orgs">
       <div className="bq-partner-section-header"><h2 id="bq-partner-orgs"><Store size={20}/>{t.myPartners}</h2><span>{data?.partners.length??0}</span></div>
       {data?.partners.length===0?<p className="bq-partner-placeholder">{t.none}</p>:
       <div className="bq-partner-business-grid">{data?.partners.map(partner=><article key={partner.id} className="bq-partner-business">
        <div className="bq-partner-business-icon"><Building2 size={24}/></div><strong>{partner.name}</strong>
        <span className="bq-partner-meta">{partner.city} · {partner.kind}</span>
        <div className="bq-partner-business-footer"><span className={partner.active?'bq-partner-active':'bq-partner-suspended'}>{partner.active?t.active:t.inactive}</span><span>{t.offers}: {partner.offerCount}</span></div>
        <PartnerTermsConfirmation partnerId={partner.id} locale={locale}/>
        <PartnerRenewalProposal partnerId={partner.id} locale={locale}/>
        {partner.active&&['store','restaurant'].includes(partner.kind)&&<StoreProducts store={partner.id} locale={locale}/>}
       </article>)}</div>}
      </section>
      <section aria-labelledby="bq-partner-orders">
       <div className="bq-partner-section-header"><h2 id="bq-partner-orders"><ClipboardList size={20}/>{t.myOrders}</h2><span>{data?.orders.length??0}</span></div>
       <p className="bq-partner-order-guide">{t.orderFlow}</p>
       {newOrders>0&&<div className="bq-partner-order-alert" role="status">
        <strong>{t.newOrders}: {newOrders}</strong>
        <button type="button" onClick={()=>setNewOrders(0)}>{t.dismiss}</button>
       </div>}
       {actionError&&<p className="bq-partner-error" role="alert">{actionError}</p>}
       {data?.orders.length===0?<p className="bq-partner-placeholder">{t.noneOrders}</p>:
       <div className="bq-partner-orders">{data?.orders.map(order=><article key={order.id} className="bq-partner-order">
        <div className="bq-partner-order-head">
         <div><span className="bq-partner-order-source">{t.platformSource}</span>
         <span className="bq-partner-meta">{t.order} № {order.id.slice(0,8).toUpperCase()}</span><h3>{order.partnerName}</h3>
         <span className="bq-partner-meta"><Clock3 size={13}/>{date(order.createdAt)}</span></div>
         <span className={'bq-partner-status bq-partner-status-'+order.status}>{t[order.status]}</span>
        </div>
        <div className="bq-partner-order-body">
         <div className="bq-partner-contact"><strong>{t.recipientLabel}: {order.recipientName||'—'}</strong>
          {order.recipientPhone&&<a href={'tel:'+order.recipientPhone}>{order.recipientPhone}</a>}
           <span>{t.address}: {order.deliveryAddress}</span>
           {order.deliveryNote&&<span>{t.note}: {order.deliveryNote}</span>}</div>
         <div className="bq-partner-order-items"><strong><PackageCheck size={16}/>{t.details}</strong>
          {order.items.map((item,index)=><div key={index}><span>{item.name} × {item.quantity}</span><span>{money(item.unitPriceUzs)} UZS</span></div>)}
         </div>
        </div>
        {(order.status==='preparing'||order.assignedCourierId)&&
         <PartnerCourierAssignment order={order} locale={locale} onAssigned={reload}/>}
        <div className="bq-partner-order-footer"><strong>{t.total}: {money(order.totalUzs)} UZS</strong>
          <div>{nextStatuses[order.status].map(status=><button key={status} type="button" disabled={busy!==null}
            className={status==='cancelled'?'bq-partner-cancel':'bq-partner-action'}
            onClick={()=>void update(order,status as 'accepted'|'preparing'|'cancelled')}>
            {busy===order.id?t.updating:t.statusAction[status as keyof typeof t.statusAction]}
          </button>)}</div>
        </div>
       </article>)}</div>}
      </section>
    </div>}
   <div className="bq-partner-security"><ShieldCheck size={17}/>{t.security}</div>
  </div>
 </main>;
}
