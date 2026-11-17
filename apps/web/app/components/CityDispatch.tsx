'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useLanguage} from './Language';
export const rideWords={
 ru:{book:'Вызвать такси',cancel:'Отменить вызов',online:'Выйти на линию',offline:'Уйти с линии',waiting:'Ищем водителя',accepted:'Водитель назначен',started:'В пути',completed:'Поездка завершена',cancelled:'Вызов отменён',accept:'Принять',start:'Начать поездку',finish:'Завершить поездку',login:'Войдите с подтверждённым телефоном',denied:'Доступ для активных водителей',error:'Не удалось обновить поездку',stale:'Поездка уже изменилась',empty:'Ожидаем заявки',driver:'Кабинет водителя',seats:'Пассажиры',trips:'Поездки'},
 uz:{book:'Taksi chaqirish',cancel:'Bekor qilish',online:'Liniyaga chiqish',offline:'Liniyadan chiqish',waiting:'Haydovchi qidirilmoqda',accepted:'Haydovchi tayinlandi',started:'Yo‘lda',completed:'Safar yakunlandi',cancelled:'Bekor qilindi',accept:'Qabul qilish',start:'Safarni boshlash',finish:'Safarni yakunlash',login:'Tasdiqlangan telefon bilan kiring',denied:'Faol haydovchilar uchun',error:'Safarni yangilab bo‘lmadi',stale:'Safar o‘zgargan',empty:'Buyurtma kutilmoqda',driver:'Haydovchi kabineti',seats:'Yo‘lovchilar',trips:'Safarlar'},
 en:{book:'Request taxi',cancel:'Cancel request',online:'Go online',offline:'Go offline',waiting:'Finding a driver',accepted:'Driver assigned',started:'On the way',completed:'Trip completed',cancelled:'Request cancelled',accept:'Accept',start:'Start trip',finish:'Complete trip',login:'Sign in with a verified phone',denied:'Active drivers only',error:'Could not update trip',stale:'Trip has changed',empty:'Waiting for requests',driver:'Driver workspace',seats:'Passengers',trips:'Trips'}
};
type Status='waiting'|'accepted'|'started'|'completed'|'cancelled';
type Ride={id:string;status:Status;pickup:string;destination:string;seats:number;driver?:string;make?:string;model?:string;plate?:string};
type Draft={area:string;pickup:string;destination:string;seats:number};
export default function CityDispatch({driver=false,draft}:{driver?:boolean;draft?:Draft}){
 const {locale}=useLanguage(),t=rideWords[locale];
 const url='/api/taxi/'+(driver?'driver':'passenger');
 const [data,setData]=useState<{online?:boolean;rides:Ride[]}|null>(null);
 const [issue,setIssue]=useState(0),[busy,setBusy]=useState(false);
 const lock=useRef(false),attempt=useRef({payload:'',key:''}),version=useRef(0);
 const refresh=useCallback(async()=>{
  const seq=++version.current;
  try{
   const r=await fetch(url,{cache:'no-store'});
   const value=r.ok?await r.json():null;
   if(seq!==version.current)return;
   if(value){setData(value);setIssue(0);}else{setIssue(r.status);if(r.status===401||r.status===403)setData(null);}
  }catch{if(seq===version.current)setIssue(503);}
 },[url]);
 useEffect(()=>{
  void refresh();
  const timer=setInterval(()=>{if(document.visibilityState==='visible'&&!lock.current)void refresh();},3000);
  return()=>{clearInterval(timer);version.current++;};
 },[refresh]);
 async function act(action:string,id?:string){
  if(lock.current)return;
  lock.current=true;setBusy(true);
  try{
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
 return <section aria-live="polite">
  {driver&&<h1>{t.driver}</h1>}
  {issue!==0&&<p role="alert">{issue===401?t.login:issue===403?t.denied:issue===409?t.stale:t.error}</p>}
  {data&&driver&&button(data.online?'offline':'online')}
  {data?.rides.map(r=><article key={r.id} data-trip={r.id}><strong>{t[r.status]}</strong><p>{r.pickup} → {r.destination}</p><p>{t.seats}: {r.seats}</p>
   {r.driver&&<p>{r.driver} · {r.make} {r.model} · {r.plate}</p>}
   {r.status==='waiting'&&button(driver?'accept':'cancel',r.id)}
   {driver&&r.status==='accepted'&&button('start',r.id)}
   {driver&&r.status==='started'&&button('finish',r.id)}
  </article>)}
  {data&&driver&&data.online&&!data.rides.length&&<p>{t.empty}</p>}
  {data&&!driver&&!open&&draft&&button('book')}
  {!driver&&<p><a href="/taxi/driver">{t.driver}</a></p>}
 </section>;
}