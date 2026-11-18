'use client';
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ChevronDown,ClipboardList,RefreshCw} from 'lucide-react';
import {useLanguage} from '../components/Language';
import './orders.css';

type Row={id:string;status:string;totalUzs:string;createdAt:string;partnerName:string;partnerKind:string;itemCount:number};
type Line={offerId:string|null;productId:string|null;quantity:number;unitPriceUzs:string;name:string};
type Detail={id:string;status:string;items:Line[]};
type Mode='loading'|'ready'|'signIn'|'disabled'|'error';

const labels={
 uz:{back:'Profilga qaytish',title:'Buyurtmalarim',intro:'Buyurtmalar holatini va tafsilotlarini shu yerda ko‘ring.',
  refresh:'Yangilash',retry:'Qayta urinish',more:'Yana ko‘rsatish',empty:'Hozircha buyurtmalar yo‘q.',
  signIn:'Buyurtmalarni ko‘rish uchun telefon orqali tasdiqlangan hisobga kiring. Tasdiqlash tizimi hali ishga tushmagan.',
  disabled:'Buyurtmalarni qabul qilish hali ishga tushmagan.',error:'Buyurtmalarni yuklab bo‘lmadi.',
  details:'Tafsilotlar',close:'Yopish',items:'Mahsulotlar',cancel:'Bekor qilish',confirm:'Haqiqatan ham bekor qilasizmi?',
  yes:'Ha, bekor qilish',no:'Qaytish',cancelling:'Bekor qilinmoqda…',cancelError:'Bekor qilib bo‘lmadi. Buyurtma holatini yangilang.',
  handoff:'Olinganini tasdiqlash',handoffConfirm:'Buyurtma sizga yetkazildimi?',handoffYes:'Ha, oldim',handoffBusy:'Tasdiqlanmoqda…',handoffError:'Topshirishni tasdiqlab bo‘lmadi. Kuryer olib ketganini tekshiring.',
  pending:'Kutilmoqda',accepted:'Qabul qilindi',preparing:'Tayyorlanmoqda',on_the_way:'Yo‘lda',delivered:'Yetkazildi',cancelled:'Bekor qilindi',
  currency:'so‘m',unknown:'Buyurtma'},
 ru:{back:'Назад в профиль',title:'Мои заказы',intro:'История заказов и их актуальные статусы.',
  refresh:'Обновить',retry:'Повторить',more:'Показать ещё',empty:'Пока нет заказов.',
  signIn:'Чтобы видеть заказы, нужен вход с подтверждённым телефоном. Подключение проверки телефона ещё не завершено.',
  disabled:'Оформление заказов ещё не запущено.',error:'Не удалось загрузить историю заказов.',
  details:'Подробнее',close:'Свернуть',items:'Товары',cancel:'Отменить заказ',confirm:'Вы уверены, что хотите отменить заказ?',
  yes:'Да, отменить',no:'Назад',cancelling:'Отменяем…',cancelError:'Не удалось отменить. Обновите статус заказа.',
  handoff:'Подтвердить получение',handoffConfirm:'Вы действительно получили заказ?',handoffYes:'Да, получил(а)',handoffBusy:'Подтверждаем…',handoffError:'Не удалось подтвердить доставку. Проверьте, что курьер забрал заказ.',
  pending:'Ожидает',accepted:'Принят',preparing:'Готовится',on_the_way:'В пути',delivered:'Доставлен',cancelled:'Отменён',
  currency:'сум',unknown:'Заказ'},
 en:{back:'Back to profile',title:'My orders',intro:'Your order history and current statuses.',
  refresh:'Refresh',retry:'Retry',more:'Load more',empty:'No orders yet.',
  signIn:'To view orders, sign in with a verified phone. Phone verification is not available yet.',
  disabled:'Ordering has not launched yet.',error:'Could not load your orders.',
  details:'Details',close:'Collapse',items:'Items',cancel:'Cancel order',confirm:'Are you sure you want to cancel?',
  yes:'Yes, cancel',no:'Back',cancelling:'Cancelling…',cancelError:'Cancellation failed. Refresh the order status.',
  handoff:'Confirm receipt',handoffConfirm:'Have you actually received this order?',handoffYes:'Yes, received',handoffBusy:'Confirming…',handoffError:'Could not confirm handoff. Check that the courier picked it up.',
  pending:'Pending',accepted:'Accepted',preparing:'Preparing',on_the_way:'On the way',delivered:'Delivered',cancelled:'Cancelled',
  currency:'UZS',unknown:'Order'}
} as const;

function modeFor(status:number):Mode{
 return status===401?'signIn':status===503?'disabled':'error';
}
export default function OrdersWorkspace(){
 const {locale}=useLanguage(),t=labels[locale];
 const [mode,setMode]=useState<Mode>('loading');
 const [rows,setRows]=useState<Row[]>([]);
 const [cursor,setCursor]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [expanded,setExpanded]=useState<string|null>(null);
 const [detail,setDetail]=useState<Detail|null>(null);
 const [detailError,setDetailError]=useState(false);
 const [confirm,setConfirm]=useState(false);
 const [cancelling,setCancelling]=useState(false);
 const [cancelError,setCancelError]=useState(false);
 const [receiptConfirm,setReceiptConfirm]=useState(false);
 const [receipting,setReceipting]=useState(false);
 const [receiptError,setReceiptError]=useState(false);
 const format=(value:string)=>{
  try{return new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ').format(BigInt(value));}
  catch{return '—';}
 };
 const date=(value:string)=>{
  const parsed=new Date(value);
  return Number.isNaN(parsed.getTime())?'—':new Intl.DateTimeFormat(locale==='ru'?'ru-RU':locale==='en'?'en-GB':'uz-UZ',
   {timeZone:'Asia/Tashkent',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(parsed);
 };
 const load=useCallback(async(next:string|null=null,append=false,signal?:AbortSignal)=>{
  setBusy(true);
  try{
   const url='/api/orders'+(next?'?cursor='+encodeURIComponent(next):'');
   const response=await fetch(url,{credentials:'same-origin',cache:'no-store',signal});
   if(!response.ok){
    if(!signal?.aborted){setMode(modeFor(response.status));if(!append){setRows([]);setCursor(null);}}
    return;
   }
   const data=await response.json();
   if(!signal?.aborted){
    setRows(current=>append?[...current,...data.data.filter((item:Row)=>!current.some(p=>p.id===item.id))]:data.data);
    setCursor(typeof data.nextCursor==='string'?data.nextCursor:null);
    setMode('ready');
   }
  }catch{if(!signal?.aborted)setMode('error');}
  finally{if(!signal?.aborted)setBusy(false);}
 },[]);
 useEffect(()=>{
  const controller=new AbortController();
  void load(null,false,controller.signal);
  return()=>controller.abort();
 },[load]);
 useEffect(()=>{
  if(!expanded){setDetail(null);return;}
  const controller=new AbortController();
  setDetail(null);setDetailError(false);
  void (async()=>{
   try{
    const response=await fetch('/api/orders/'+expanded,{credentials:'same-origin',cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error('detail unavailable');
    const result=await response.json();
    if(!controller.signal.aborted)setDetail(result.data);
   }catch{if(!controller.signal.aborted)setDetailError(true);}
  })();
  return()=>controller.abort();
 },[expanded]);
 const toggle=(id:string)=>{
  setExpanded(old=>old===id?null:id);
  setConfirm(false);setCancelError(false);setReceiptConfirm(false);setReceiptError(false);
 };
 async function cancel(id:string){
  if(cancelling)return;
  setCancelling(true);setCancelError(false);
  try{
   const response=await fetch('/api/orders/'+id,{method:'PATCH',credentials:'same-origin',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({status:'cancelled'})});
   if(!response.ok)throw Error('cancel rejected');
   setRows(before=>before.map(r=>r.id===id?{...r,status:'cancelled'}:r));
   setDetail(prev=>prev?.id===id?{...prev,status:'cancelled'}:prev);
   setConfirm(false);
  }catch{setCancelError(true);}
  finally{setCancelling(false);}
 }
 async function confirmHandoff(id:string){
  if(receipting)return;
  setReceipting(true);setReceiptError(false);
  try{
   const response=await fetch('/api/orders/'+id+'/receipt',{method:'POST',credentials:'same-origin'});
   if(!response.ok)throw Error('handoff not verified');
   setRows(before=>before.map(row=>row.id===id?{...row,status:'delivered'}:row));
   setDetail(previous=>previous?.id===id?{...previous,status:'delivered'}:previous);
   setReceiptConfirm(false);
  }catch{setReceiptError(true);}
  finally{setReceipting(false);}
 }
 return <section className="bq-order-history" aria-labelledby="bq-order-history-title">
  <Link href="/profile" className="bq-order-history-back"><ArrowLeft size={17}/>{t.back}</Link>
  <header className="bq-order-history-head">
   <div><span className="bq-order-history-kicker">BIR QADAM</span>
    <h1 id="bq-order-history-title">{t.title}</h1><p>{t.intro}</p></div>
   <button type="button" onClick={()=>{setExpanded(null);void load();}} disabled={busy} className="bq-order-history-refresh"><RefreshCw size={16}/>{t.refresh}</button>
  </header>
  {mode==='loading'?<div className="bq-order-history-state" role="status">{t.title}…</div>:
   mode!=='ready'?<div className="bq-order-history-state" role="status">
    <ClipboardList size={25}/><p>{t[mode==='signIn'?'signIn':mode==='disabled'?'disabled':'error']}</p>
    {mode==='error'&&<button onClick={()=>void load()} type="button">{t.retry}</button>}
   </div>:
   rows.length===0?<div className="bq-order-history-state"><ClipboardList size={25}/><p>{t.empty}</p></div>:
   <div className="bq-order-history-list">
    {rows.map(row=><article key={row.id} className="bq-order-history-card">
     <div className="bq-order-history-card-top"><div><strong>{row.partnerName}</strong>
      <small>#{row.id.slice(0,8)} · {date(row.createdAt)}</small></div>
      <span className={'bq-order-history-badge bq-order-history-badge-'+row.status}>{t[row.status as keyof typeof t]??row.status}</span>
     </div>
     <div className="bq-order-history-totals"><span>{row.itemCount} · {t.items}</span><strong>{format(row.totalUzs)} {t.currency}</strong></div>
     <button className="bq-order-history-details" aria-expanded={expanded===row.id}
      onClick={()=>toggle(row.id)} type="button">{expanded===row.id?t.close:t.details}<ChevronDown size={16} aria-hidden="true"/></button>
     {expanded===row.id&&<div className="bq-order-history-detail">
      {detailError?<p role="alert">{t.error}</p>:!detail?<p role="status">{t.details}…</p>:
       <div className="bq-order-history-lines">{detail.items.map((item,index)=><div key={index}>
        <span>{item.name} × {item.quantity}</span><strong>{format(String(BigInt(item.unitPriceUzs)*BigInt(item.quantity)))} {t.currency}</strong>
       </div>)}</div>}
      {row.status==='pending'&&detail&&!confirm&&<button className="bq-order-history-cancel" type="button"
       onClick={()=>setConfirm(true)}>{t.cancel}</button>}
      {row.status==='pending'&&detail&&confirm&&<div className="bq-order-history-confirm">
       <p>{t.confirm}</p><div><button type="button" onClick={()=>void cancel(row.id)} disabled={cancelling}>{cancelling?t.cancelling:t.yes}</button>
       <button type="button" disabled={cancelling} onClick={()=>setConfirm(false)}>{t.no}</button></div>
      </div>}
      {row.status==='on_the_way'&&detail&&!receiptConfirm&&
       <button className="bq-order-history-cancel" type="button" onClick={()=>setReceiptConfirm(true)}>{t.handoff}</button>}
      {row.status==='on_the_way'&&detail&&receiptConfirm&&<div className="bq-order-history-confirm">
       <p>{t.handoffConfirm}</p><div>
        <button type="button" onClick={()=>void confirmHandoff(row.id)} disabled={receipting}>{receipting?t.handoffBusy:t.handoffYes}</button>
        <button type="button" disabled={receipting} onClick={()=>setReceiptConfirm(false)}>{t.no}</button>
       </div>
      </div>}
      {receiptError&&<p role="alert">{t.handoffError}</p>}
      {cancelError&&<p role="alert">{t.cancelError}</p>}
     </div>}
    </article>)}
    {cursor&&<button type="button" className="bq-order-history-more" disabled={busy}
     onClick={()=>void load(cursor,true)}>{busy?t.more+'…':t.more}</button>}
   </div>}
 </section>;
}
