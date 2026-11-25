'use client';

import {useEffect,useState} from 'react';
import {CheckCircle2,RefreshCw,Truck} from 'lucide-react';
import './partner-courier-assignment.css';

type Locale='uz'|'ru'|'en';
type Courier={id:string;name:string};
type Order={
 id:string;partnerId:string;status:string;
 assignedCourierId?:string|null;assignedCourierName?:string|null
};
const copy={
 ru:{
  title:'Доставка заказа',assigned:'Назначен курьер',select:'Выберите курьера',
  assign:'Назначить на доставку',assigning:'Назначаем…',
  empty:'Пока нет подтверждённых курьеров в регионе заведения.',
  loading:'Ищем доступных курьеров…',
  disabled:'Доставка ещё не запущена: потребуется подтверждение курьеров и телефонов.',
  unauthorised:'Нет доступа к курьерам этого заведения.',
  stale:'Курьер уже назначен или статус заказа изменился. Обновите заказ.',
  failed:'Не удалось назначить курьера. Попробуйте снова.',
  retry:'Повторить',help:'Доступны только подтверждённые курьеры региона вашего заведения.'
 },
 uz:{
  title:'Buyurtmani yetkazish',assigned:'Kuryer biriktirilgan',select:'Kuryerni tanlang',
  assign:'Yetkazishga biriktirish',assigning:'Biriktirilmoqda…',
  empty:'Tashkilotingiz hududida tasdiqlangan kuryerlar hozircha yo‘q.',
  loading:'Mavjud kuryerlar qidirilmoqda…',
  disabled:'Yetkazish hali ishga tushmagan: kuryer va telefon tasdig‘i talab qilinadi.',
  unauthorised:'Bu tashkilot kuryerlarini ko‘rishga ruxsat yo‘q.',
  stale:'Kuryer allaqachon biriktirilgan yoki buyurtma holati o‘zgargan. Yangilang.',
  failed:'Kuryerni biriktirib bo‘lmadi. Qayta urinib ko‘ring.',
  retry:'Qayta urinish',help:'Faqat tashkilotingiz hududidagi tasdiqlangan kuryerlar ko‘rsatiladi.'
 },
 en:{
  title:'Order delivery',assigned:'Courier assigned',select:'Choose a courier',
  assign:'Assign delivery',assigning:'Assigning…',
  empty:'No approved couriers are currently available in this business’s region.',
  loading:'Loading available couriers…',
  disabled:'Delivery is not yet enabled; verified couriers and phone sign-in are required.',
  unauthorised:'You cannot access couriers for this business.',
  stale:'A courier is already assigned or the order has changed. Refresh the order.',
  failed:'Could not assign a courier. Try again.',
  retry:'Retry',help:'Only approved couriers from your business’s region are listed.'
 }
} as const;

export default function PartnerCourierAssignment({
 order,locale,onAssigned
}:{order:Order;locale:Locale;onAssigned:()=>void}){
 const t=copy[locale];
 const [couriers,setCouriers]=useState<Courier[]>([]);
 const [selected,setSelected]=useState('');
 const [state,setState]=useState<'loading'|'ready'|'disabled'|'denied'|'error'>('loading');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [generation,setGeneration]=useState(0);
 const assigned=Boolean(order.assignedCourierId);

 useEffect(()=>{
  if(assigned)return;
  const ac=new AbortController();
  setState('loading');
  fetch('/api/partner/couriers?partnerId='+encodeURIComponent(order.partnerId),{
   credentials:'same-origin',cache:'no-store',signal:ac.signal
  }).then(async response=>{
   if(response.status===503){setState('disabled');return null;}
   if(response.status===401||response.status===403){setState('denied');return null;}
   if(!response.ok)throw Error('directory_unavailable');
   return response.json() as Promise<{data:Courier[]}>;
  }).then(result=>{
   if(ac.signal.aborted||!result)return;
   if(!Array.isArray(result.data))throw Error('invalid_directory');
   setCouriers(result.data);
   setSelected(current=>result.data.some(item=>item.id===current)?current:'');
   setState('ready');
  }).catch(()=>{if(!ac.signal.aborted)setState('error');});
  return()=>ac.abort();
 },[assigned,order.partnerId,generation]);

 async function assign(){
  if(!selected||busy||assigned||order.status!=='preparing')return;
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/partner/orders/'+encodeURIComponent(order.id)+'/courier',{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Partner':'1'},
    body:JSON.stringify({courierId:selected})
   });
   if(!response.ok){
    setError(response.status===409?t.stale:response.status===401||response.status===403?t.unauthorised:t.failed);
    if(response.status===409)onAssigned();
    return;
   }
   onAssigned();
  }catch{setError(t.failed);}finally{setBusy(false);}
 }

 return <section className="bq-partner-courier" aria-label={t.title}>
  <div className="bq-partner-courier-heading"><Truck size={18}/><strong>{t.title}</strong></div>
  {assigned? <div className="bq-partner-courier-assigned"><CheckCircle2 size={18}/>
   <span>{t.assigned}: <strong>{order.assignedCourierName||('#'+order.assignedCourierId!.slice(0,8))}</strong></span>
  </div>:<>
   {state==='loading'?<p role="status">{t.loading}</p>:
    state==='disabled'?<p>{t.disabled}</p>:
    state==='denied'?<p>{t.unauthorised}</p>:
    state==='error'?<button type="button" className="bq-partner-courier-retry" onClick={()=>setGeneration(value=>value+1)}>
     <RefreshCw size={15}/>{t.retry}</button>:
    couriers.length===0?<p>{t.empty}</p>:
    <div className="bq-partner-courier-controls">
     <label htmlFor={'bq-courier-'+order.id}>{t.select}</label>
     <div className="bq-partner-courier-fields">
      <select id={'bq-courier-'+order.id} value={selected} disabled={busy}
       onChange={event=>setSelected(event.target.value)}>
       <option value="">{t.select}</option>
       {couriers.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <button type="button" disabled={!selected||busy} onClick={()=>void assign()}>
       {busy?t.assigning:t.assign}
      </button>
     </div>
     <p>{t.help}</p>
    </div>}
   {error&&<p className="bq-partner-courier-error" role="alert">{error}</p>}
  </>}
 </section>;
}
