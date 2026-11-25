'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,CheckCircle2,Clock3,MapPin,PackageCheck,Phone,RefreshCw,ShieldCheck,Truck} from 'lucide-react';
import {useLanguage} from '../components/Language';
import RolePhoneLink from '../components/RolePhoneLink';
import './courier-workspace.css';

type DeliveryStatus='preparing'|'on_the_way'|'delivered';
type Delivery={
 id:string;status:DeliveryStatus;totalUzs:string;createdAt:string;
 partnerName:string;city:string;pickupAddress:string|null;partnerPhone:string|null;
 deliveryAddress:string;recipientName:string|null;recipientPhone:string|null;pickedUpAt:string|null
};
type State='loading'|'disabled'|'denied'|'error'|'ready';
const translations={
 ru:{
  heading:'Мои доставки',subtitle:'Все назначенные вам заказы BIR QADAM — в одном месте.',
  source:'Заказ через BIR QADAM',order:'Заказ №',received:'Поступил',from:'Забрать у',to:'Доставить',
  recipient:'Получатель',statusPreparing:'Ожидает получения',statusOnWay:'В пути',statusDelivered:'Доставлен',
  pickup:'Подтвердить получение',pickupPending:'Сохраняем…',picked:'Получение подтверждено',
  buyerConfirms:'После передачи заказа клиент подтверждает доставку в своём кабинете.',
  empty:'Назначенных доставок пока нет',emptyInfo:'Когда ресторан или магазин назначит вас курьером, заказ появится здесь автоматически.',
  loading:'Проверяем доступ…',disabled:'Доставка ещё не запущена',disabledInfo:'Для работы требуется проверенный номер телефона и подключённая система авторизации курьеров.',
  denied:'Войдите как подтверждённый курьер',deniedInfo:'В BIR QADAM отображаются только заказы, назначенные именно вам.',
  error:'Не удалось загрузить доставки',retry:'Повторить',pickupError:'Не удалось подтвердить получение. Обновите заказ.',
  back:'На главную',newAssigned:'Новые назначения',dismiss:'Понятно',privacy:'Контакты клиента доступны только назначенному курьеру. Передавайте заказ указанному получателю.'
 },
 uz:{
  heading:'Yetkazmalarim',subtitle:'Sizga biriktirilgan BIR QADAM buyurtmalari bir joyda.',
  source:'BIR QADAM orqali buyurtma',order:'Buyurtma №',received:'Kelgan vaqt',from:'Olib ketish',to:'Yetkazish',
  recipient:'Qabul qiluvchi',statusPreparing:'Olib ketishni kutmoqda',statusOnWay:'Yo‘lda',statusDelivered:'Yetkazildi',
  pickup:'Olib ketganimni tasdiqlash',pickupPending:'Saqlanmoqda…',picked:'Olib ketish tasdiqlandi',
  buyerConfirms:'Buyurtma topshirilgandan keyin mijoz o‘z kabinetida yetkazilganini tasdiqlaydi.',
  empty:'Hali yetkazmalar biriktirilmagan',emptyInfo:'Restoran yoki do‘kon sizni kuryer qilib tayinlasa, buyurtma shu yerda paydo bo‘ladi.',
  loading:'Ruxsat tekshirilmoqda…',disabled:'Yetkazib berish hali ishga tushmagan',disabledInfo:'Ishlash uchun tasdiqlangan telefon va kuryer uchun xavfsiz kirish tizimi kerak.',
  denied:'Tasdiqlangan kuryer sifatida kiring',deniedInfo:'Faqat sizga biriktirilgan buyurtmalar ko‘rinadi.',
  error:'Yetkazmalarni yuklab bo‘lmadi',retry:'Qayta urinish',pickupError:'Olib ketishni tasdiqlab bo‘lmadi. Qayta tekshiring.',
  back:'Bosh sahifa',newAssigned:'Yangi biriktirilgan buyurtmalar',dismiss:'Tushunarli',privacy:'Mijoz kontakti faqat tayinlangan kuryerga beriladi. Buyurtmani ko‘rsatilgan qabul qiluvchiga topshiring.'
 },
 en:{
  heading:'My deliveries',subtitle:'Every BIR QADAM order assigned to you in one place.',
  source:'Order from BIR QADAM',order:'Order #',received:'Received',from:'Collect from',to:'Deliver to',
  recipient:'Recipient',statusPreparing:'Ready for pickup',statusOnWay:'On the way',statusDelivered:'Delivered',
  pickup:'Confirm pickup',pickupPending:'Saving…',picked:'Pickup confirmed',
  buyerConfirms:'After handoff, the customer confirms delivery in their own account.',
  empty:'No assigned deliveries yet',emptyInfo:'When a restaurant or shop assigns you an order, it appears here automatically.',
  loading:'Checking access…',disabled:'Deliveries are not launched yet',disabledInfo:'A verified phone number and trusted courier sign-in are required before launch.',
  denied:'Sign in as a verified courier',deniedInfo:'Only deliveries assigned to you are visible here.',
  error:'Could not load deliveries',retry:'Retry',pickupError:'Could not confirm pickup. Refresh this order.',
  back:'Home',newAssigned:'New assignments',dismiss:'Got it',privacy:'Buyer contacts are visible only to the assigned courier. Hand orders to the named recipient.'
 }
} as const;
export default function CourierWorkspace(){
 const {locale}=useLanguage(),t=translations[locale];
 const [state,setState]=useState<State>('loading');
 const [orders,setOrders]=useState<Delivery[]>([]);
 const [retry,setRetry]=useState(0);
 const [busy,setBusy]=useState<string|null>(null);
 const [actionError,setActionError]=useState(false);
 const [newAssignments,setNewAssignments]=useState(0);
 const knownAssignments=useRef<Set<string>|null>(null);
 const reload=useCallback(()=>setRetry(value=>value+1),[]);
 useEffect(()=>{
  const controller=new AbortController();
  let timeout:ReturnType<typeof setTimeout>;
  async function sync(){
   if(document.visibilityState==='hidden'){timeout=setTimeout(sync,5000);return;}
   let poll=true;
   try{
    const res=await fetch('/api/courier/orders',{credentials:'same-origin',cache:'no-store',signal:controller.signal});
    if(controller.signal.aborted)return;
    if(res.status===503){setState('disabled');poll=false;}
    else if(res.status===401||res.status===403){setState('denied');setOrders([]);poll=false;}
    else if(!res.ok){setState('error');}
    else{
     const json=await res.json() as {data?:Delivery[]};
     if(!Array.isArray(json.data))throw Error('bad_delivery_payload');
     const ids=new Set(json.data.map(order=>order.id));
     if(knownAssignments.current){
      const fresh=json.data.filter(order=>order.status==='preparing'&&!knownAssignments.current!.has(order.id));
      if(fresh.length)setNewAssignments(fresh.length);
     }
     knownAssignments.current=ids;
     setOrders(json.data);setState('ready');
    }
   }catch{if(!controller.signal.aborted)setState('error');}
   if(poll&&!controller.signal.aborted)timeout=setTimeout(sync,5000);
  }
  void sync();
  return()=>{controller.abort();clearTimeout(timeout);};
 },[retry]);
 const date=(iso:string)=>new Intl.DateTimeFormat(locale==='ru'?'ru-RU':locale==='uz'?'uz-UZ':'en-US',
  {timeZone:'Asia/Tashkent',dateStyle:'short',timeStyle:'short'}).format(new Date(iso));
 const pickup=async(order:Delivery)=>{
  if(busy!==null)return;
  setBusy(order.id);setActionError(false);setNewAssignments(0);
  try{
   const response=await fetch('/api/courier/orders/'+encodeURIComponent(order.id)+'/pickup',{
    method:'POST',credentials:'same-origin',headers:{'x-bq-courier':'1'}
   });
   if(!response.ok)throw Error('pickup_failed');
   reload();
  }catch{setActionError(true);}finally{setBusy(null);}
 };
 return <main className="bq-courier-page">
  <header className="bq-courier-bar">
   <Link href="/" aria-label="BIR QADAM"><Image src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={148} height={30}/></Link>
   <Link href="/" className="bq-courier-back"><ArrowLeft size={16}/>{t.back}</Link>
  </header>
  <div className="bq-courier-container">
   <div className="bq-courier-intro"><span><Truck size={16}/> BIR QADAM / COURIER</span>
    <h1>{t.heading}</h1><p>{t.subtitle}</p></div>
   {state==='ready'&&newAssignments>0&&<div className="bq-courier-alert" role="status">
    <strong>{t.newAssigned}: {newAssignments}</strong>
    <button type="button" onClick={()=>setNewAssignments(0)}>{t.dismiss}</button>
   </div>}
   {state!=='ready'?<section className="bq-courier-message" role="status">
    {state==='loading'?<RefreshCw size={26}/>:
     state==='disabled'?<ShieldCheck size={28}/>:<Truck size={28}/>}
    <h2>{state==='loading'?t.loading:state==='disabled'?t.disabled:state==='denied'?t.denied:t.error}</h2>
    {state==='disabled'||state==='denied'?<p>{state==='disabled'?t.disabledInfo:t.deniedInfo}</p>:null}
    {state==='error'&&<button type="button" onClick={reload}><RefreshCw size={16}/>{t.retry}</button>}
    {(state==='denied'||state==='disabled')&&<RolePhoneLink role="courier"/>}
   </section>:<>
    {actionError&&<p role="alert" className="bq-courier-error">{t.pickupError}</p>}
    {orders.length===0?<section className="bq-courier-message">
     <PackageCheck size={31}/><h2>{t.empty}</h2><p>{t.emptyInfo}</p>
    </section>:<div className="bq-courier-list">{orders.map(order=><article className="bq-courier-order" key={order.id}>
     <div className="bq-courier-order-head"><div><span className="bq-courier-source">{t.source}</span>
      <h2>{t.order} {order.id.slice(0,8).toUpperCase()}</h2>
      <small><Clock3 size={13}/>{t.received}: {date(order.createdAt)}</small></div>
      <strong className="bq-courier-status">{order.status==='preparing'?t.statusPreparing:order.status==='on_the_way'?t.statusOnWay:t.statusDelivered}</strong></div>
     <div className="bq-courier-itinerary">
      <div><MapPin size={20}/><section><small>{t.from}</small><strong>{order.partnerName}</strong>
       <p>{order.pickupAddress||order.city}</p>
       {order.partnerPhone&&<a href={'tel:'+order.partnerPhone}><Phone size={14}/>{order.partnerPhone}</a>}</section></div>
      <div><MapPin size={20}/><section><small>{t.to}</small><strong>{order.deliveryAddress}</strong>
       <p>{t.recipient}: {order.recipientName||'—'}</p>
       {order.recipientPhone&&<a href={'tel:'+order.recipientPhone}><Phone size={14}/>{order.recipientPhone}</a>}</section></div>
     </div>
     <div className="bq-courier-order-foot">
      {order.status==='preparing'?<button type="button" disabled={busy!==null} onClick={()=>void pickup(order)}>
       <PackageCheck size={17}/>{busy===order.id?t.pickupPending:t.pickup}</button>:
       <span><CheckCircle2 size={16}/>{order.status==='on_the_way'?t.buyerConfirms:t.statusDelivered}</span>}
     </div>
    </article>)}</div>}
    <p className="bq-courier-privacy"><ShieldCheck size={16}/>{t.privacy}</p>
   </>}
  </div>
 </main>;
}
