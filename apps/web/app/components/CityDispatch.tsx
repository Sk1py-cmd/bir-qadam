'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useLanguage} from './Language';
import './ride-source.css';
export const rideWords={
 ru:{book:'Вызвать такси',cancel:'Отменить вызов',online:'Выйти на линию',offline:'Уйти с линии',waiting:'Ищем водителя',accepted:'Водитель назначен',started:'В пути',completed:'Поездка завершена',cancelled:'Вызов отменён',accept:'Принять',start:'Начать поездку',finish:'Завершить поездку',login:'Войдите с подтверждённым телефоном',denied:'Доступ для активных водителей',error:'Не удалось обновить поездку',stale:'Поездка уже изменилась',empty:'Ожидаем заявки',driver:'Кабинет водителя',seats:'Пассажиры',trips:'Поездки',source:'Заказ через BIR QADAM',orderId:'Заказ №',receivedAt:'Поступил',customer:'Клиент',profileName:'Имя в профиле',verifiedCustomer:'Клиент с подтверждённым телефоном',privacy:'Имя клиента видно только назначенному водителю.',newRequests:'Новые заявки',dismiss:'Понятно',flow:'Заявки появляются от клиентов вашего региона. Примите заявку, затем начинайте поездку.'},
 uz:{book:'Taksi chaqirish',cancel:'Bekor qilish',online:'Liniyaga chiqish',offline:'Liniyadan chiqish',waiting:'Haydovchi qidirilmoqda',accepted:'Haydovchi tayinlandi',started:'Yo‘lda',completed:'Safar yakunlandi',cancelled:'Bekor qilindi',accept:'Qabul qilish',start:'Safarni boshlash',finish:'Safarni yakunlash',login:'Tasdiqlangan telefon bilan kiring',denied:'Faol haydovchilar uchun',error:'Safarni yangilab bo‘lmadi',stale:'Safar o‘zgargan',empty:'Buyurtma kutilmoqda',driver:'Haydovchi kabineti',seats:'Yo‘lovchilar',trips:'Safarlar',source:'BIR QADAM orqali buyurtma',orderId:'Buyurtma №',receivedAt:'Kelgan vaqt',customer:'Mijoz',profileName:'Profildagi ism',verifiedCustomer:'Telefon raqami tasdiqlangan mijoz',privacy:'Mijoz ismi faqat tayinlangan haydovchiga ko‘rsatiladi.',newRequests:'Yangi so‘rovlar',dismiss:'Tushunarli',flow:'Hududingizdagi mijozlar so‘rovlari shu yerda chiqadi. Qabul qiling va safarni boshlang.'},
 en:{book:'Request taxi',cancel:'Cancel request',online:'Go online',offline:'Go offline',waiting:'Finding a driver',accepted:'Driver assigned',started:'On the way',completed:'Trip completed',cancelled:'Request cancelled',accept:'Accept',start:'Start trip',finish:'Complete trip',login:'Sign in with a verified phone',denied:'Active drivers only',error:'Could not update trip',stale:'Trip has changed',empty:'Waiting for requests',driver:'Driver workspace',seats:'Passengers',trips:'Trips',source:'Request from BIR QADAM',orderId:'Request #',receivedAt:'Received',customer:'Customer',profileName:'Profile name',verifiedCustomer:'Phone-verified customer',privacy:'Customer profile names are shown only to the assigned driver.',newRequests:'New requests',dismiss:'Got it',flow:'Requests from customers in your region appear here. Accept before starting the trip.'}
};
type Status='waiting'|'accepted'|'started'|'completed'|'cancelled';
type Ride={id:string;status:Status;pickup:string;destination:string;seats:number;createdAt?:string;customerName?:string|null;driver?:string;make?:string;model?:string;plate?:string};
type Draft={area:string;pickup:string;destination:string;seats:number};
export default function CityDispatch({driver=false,draft}:{driver?:boolean;draft?:Draft}){
 const {locale}=useLanguage(),t=rideWords[locale];
 const url='/api/taxi/'+(driver?'driver':'passenger');
 const [data,setData]=useState<{online?:boolean;rides:Ride[]}|null>(null);
 const [issue,setIssue]=useState(0),[busy,setBusy]=useState(false),[newRequests,setNewRequests]=useState(0);
 const lock=useRef(false),attempt=useRef({payload:'',key:''}),version=useRef(0);
 const knownWaiting=useRef<Set<string>|null>(null);
 const refresh=useCallback(async()=>{
  const seq=++version.current;
  try{
   const r=await fetch(url,{cache:'no-store'});
   const value=r.ok?await r.json():null;
   if(seq!==version.current)return;
   if(value){
    if(driver&&Array.isArray(value.rides)){
     const waiting=value.rides.filter((ride:Ride)=>ride.status==='waiting').map((ride:Ride)=>ride.id);
     if(knownWaiting.current){
      const fresh=waiting.filter((id:string)=>!knownWaiting.current!.has(id));
      if(fresh.length)setNewRequests(fresh.length);
     }
     knownWaiting.current=new Set(waiting);
    }
    setData(value);setIssue(0);
   }else{setIssue(r.status);if(r.status===401||r.status===403){setData(null);knownWaiting.current=null;setNewRequests(0);}}
  }catch{if(seq===version.current)setIssue(503);}
 },[url,driver]);
 useEffect(()=>{
  void refresh();
  const timer=setInterval(()=>{if(document.visibilityState==='visible'&&!lock.current)void refresh();},3000);
  return()=>{clearInterval(timer);version.current++;};
 },[refresh]);
 async function act(action:string,id?:string){
  if(lock.current)return;
  lock.current=true;setBusy(true);
  try{
   setNewRequests(0);
   let body:object={action,id};
   if(action==='book'){
    const payload=JSON.stringify(draft);
    if(attempt.current.payload!==payload)attempt.current={payload,key:crypto.randomUUID()};
    body={action,...draft,key:attempt.current.key};
   }
   const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(r.ok&&action==='book')attempt.current={payload:'',key:''};
   await refresh();
   if(!r.ok)setIssue(r.status);
  }catch{setIssue(503);}finally{lock.current=false;setBusy(false);}
 }
 const button=(action:'book'|'online'|'offline'|'cancel'|'accept'|'start'|'finish',id?:string)=><button type="button" data-action={action} disabled={busy} className="bq-v3-submit" onClick={()=>void act(action,id)}>{t[action]}</button>;
 const open=data?.rides.some(r=>!['completed','cancelled'].includes(r.status));
 const date=(value?:string)=>value?new Intl.DateTimeFormat(locale==='ru'?'ru-RU':locale==='uz'?'uz-UZ':'en-US',
  {timeZone:'Asia/Tashkent',dateStyle:'short',timeStyle:'short'}).format(new Date(value)):null;
 return <section className="bq-ride-board" aria-live="polite">
  {driver&&<><h1>{t.driver}</h1><p className="bq-ride-explain">{t.flow}</p></>}
  {driver&&newRequests>0&&<div className="bq-ride-alert" role="status">
   <strong>{t.newRequests}: {newRequests}</strong>
   <button type="button" onClick={()=>setNewRequests(0)}>{t.dismiss}</button>
  </div>}
  {issue!==0&&<p role="alert">{issue===401?t.login:issue===403?t.denied:issue===409?t.stale:t.error}</p>}
  {data&&driver&&button(data.online?'offline':'online')}
  {data?.rides.map(r=><article className="bq-ride-card" key={r.id} data-trip={r.id}>
   <div className="bq-ride-card-header"><div><span className="bq-ride-source">{t.source}</span>
    <span className="bq-ride-id">{t.orderId} {r.id.slice(0,8).toUpperCase()}</span></div>
    <strong className="bq-ride-status">{t[r.status]}</strong></div>
   <p className="bq-ride-route">{r.pickup} <span aria-hidden="true">→</span> {r.destination}</p>
   <div className="bq-ride-facts"><span>{t.seats}: {r.seats}</span>{r.createdAt&&<span>{t.receivedAt}: {date(r.createdAt)}</span>}</div>
   {driver&&<p className="bq-ride-customer">{r.customerName?t.profileName+': '+r.customerName:t.verifiedCustomer}</p>}
   {r.driver&&<p className="bq-ride-vehicle">{r.driver} · {r.make} {r.model} · {r.plate}</p>}
   <div className="bq-ride-actions">
    {r.status==='waiting'&&button(driver?'accept':'cancel',r.id)}
    {driver&&r.status==='accepted'&&button('start',r.id)}
    {driver&&r.status==='started'&&button('finish',r.id)}
   </div>
  </article>)}
  {data&&driver&&data.online&&!data.rides.length&&<p className="bq-ride-empty">{t.empty}</p>}
  {data&&!driver&&!open&&draft&&button('book')}
  {driver&&<p className="bq-ride-privacy">{t.privacy}</p>}
  {!driver&&<p><a href="/taxi/driver">{t.driver}</a></p>}
 </section>;
}