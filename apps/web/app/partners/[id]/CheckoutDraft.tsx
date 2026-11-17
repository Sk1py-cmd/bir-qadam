'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,CheckCircle2,Info,MapPin,Phone,UserRound} from 'lucide-react';
import {useLanguage} from '../../components/Language';

type Quote={subtotalUzs:string;items:{offerId?:string;name:string;quantity:number;unitPriceUzs:string;lineSubtotalUzs:string}[]};
const translations={
 uz:{
  title:'Buyurtma ma’lumotlari',description:'Kelajakdagi buyurtma uchun ma’lumotlarni tekshiring. Hozircha yuborilmaydi.',
  preview:'Sinov bosqichi: haqiqiy buyurtma yaratilmaydi.',
  customer:'Ism va familiya',phone:'Telefon raqami',address:'Yetkazib berish manzili',note:'Izoh (ixtiyoriy)',
  customerHint:'Kamida 2 ta belgi',phoneHint:'+998 90 123 45 67',addressHint:'Viloyat, shahar, ko‘cha va uy',
  next:'Ma’lumotlarni ko‘rish',back:'Tahrirlash',summary:'Buyurtma loyihasi',
  total:'Mahsulotlar jami',delivery:'Yetkazib berish narxi hali hisoblanmagan.',
  pending:'Yaratildi',accepted:'Qabul qilindi',preparing:'Tayyorlanmoqda',onTheWay:'Yo‘lda',delivered:'Yetkazildi',
  stages:'Kelajakdagi buyurtma bosqichlari',
  notSubmitted:'Bu loyihaning o‘zi buyurtma emas. Telefon tasdiqlash, hamkor kabineti va to‘lov jarayoni ulanmaguncha buyurtma qabul qilinmaydi.',
  local:'Kiritilgan kontakt ma’lumotlari serverga yuborilmaydi va saqlanmaydi.',
  invalid:'Ism, telefon va yetkazib berish manzilini tekshiring.',
  currency:'so‘m'
 },
 ru:{
  title:'Данные для заказа',description:'Подготовьте данные для будущего заказа. Отправка пока отключена.',
  preview:'Тестовый этап: настоящий заказ не создаётся.',
  customer:'Имя и фамилия',phone:'Номер телефона',address:'Адрес доставки',note:'Комментарий (необязательно)',
  customerHint:'Минимум 2 символа',phoneHint:'+998 90 123 45 67',addressHint:'Область, город, улица, дом',
  next:'Проверить данные',back:'Изменить',summary:'Черновик заказа',
  total:'Стоимость товаров',delivery:'Стоимость доставки ещё не рассчитана.',
  pending:'Создан',accepted:'Принят',preparing:'Готовится',onTheWay:'В пути',delivered:'Доставлен',
  stages:'Будущие этапы заказа',
  notSubmitted:'Это черновик, не настоящий заказ. Приём заказов откроется после подключения проверки телефона, кабинета партнёра и платёжного процесса.',
  local:'Контактные данные остаются на этом экране: они не отправляются и не сохраняются на сервере.',
  invalid:'Проверьте имя, телефон и адрес доставки.',
  currency:'сум'
 },
 en:{
  title:'Checkout details',description:'Prepare your future order details. Submission is not available yet.',
  preview:'Preview only: no real order is placed.',
  customer:'Full name',phone:'Phone number',address:'Delivery address',note:'Note (optional)',
  customerHint:'At least 2 characters',phoneHint:'+998 90 123 45 67',addressHint:'Region, city, street and building',
  next:'Review details',back:'Edit details',summary:'Order draft',
  total:'Items subtotal',delivery:'Delivery costs are not calculated yet.',
  pending:'Placed',accepted:'Accepted',preparing:'Preparing',onTheWay:'On the way',delivered:'Delivered',
  stages:'Future order stages',
  notSubmitted:'This is a draft, not a real order. Ordering will require verified phone login, the partner portal and a payment process.',
  local:'Contact details stay on this screen; they are not sent to or stored on the server.',
  invalid:'Please check your name, phone and delivery address.',
  currency:'UZS'
 }
} as const;
const validName=(s:string)=>s.trim().length>=2&&s.trim().length<=80;
const validPhone=(s:string)=>/^\+998\d{9}$/.test(s.replace(/[\s()\-]/g,''));
const validAddress=(s:string)=>s.trim().length>=10&&s.trim().length<=240;
export default function CheckoutDraft({quote,partnerId}:{quote:Quote;partnerId?:string}){
 const {locale}=useLanguage(),t=translations[locale];
 const [step,setStep]=useState<'details'|'review'>('details');
 const [name,setName]=useState(''),[phone,setPhone]=useState(''),[address,setAddress]=useState(''),[note,setNote]=useState('');
 const [invalid,setInvalid]=useState(false);
 const messages={
  ru:{cancel:'Отменить заказ',cancelling:'Отменяем…',cancelError:'Не удалось отменить. Обновите статус и повторите.',tooLate:'Партнёр уже принял заказ. Отмена здесь недоступна.',refresh:'Обновить статус',trackingError:'Не удалось обновить статус. Проверьте соединение или вход.',submit:'Оформить заказ',success:'Заказ создан',verify:'Для заказа нужен вход с подтверждённым телефоном.',error:'Не удалось подтвердить заказ. Попробуйте ещё раз.',stale:'Обновите расчёт: выбранные позиции изменились.'},
  uz:{cancel:'Buyurtmani bekor qilish',cancelling:'Bekor qilinmoqda…',cancelError:'Bekor qilib bo‘lmadi. Holatni yangilab qayta urinib ko‘ring.',tooLate:'Hamkor buyurtmani qabul qilgan. Bu yerda bekor qilib bo‘lmaydi.',refresh:'Holatni yangilash',trackingError:'Holat yangilanmadi. Internet yoki hisobga kirishni tekshiring.',submit:'Buyurtma berish',success:'Buyurtma yaratildi',verify:'Buyurtma berish uchun tasdiqlangan telefon bilan kiring.',error:'Buyurtma tasdiqlanmadi. Qayta urinib ko‘ring.',stale:'Tanlangan mahsulotlar o‘zgardi. Summani qayta hisoblang.'},
  en:{cancel:'Cancel order',cancelling:'Cancelling…',cancelError:'Could not cancel. Refresh the status and retry.',tooLate:'The partner has accepted this order. Cancellation is no longer available here.',refresh:'Refresh status',trackingError:'Could not refresh status. Check your connection or sign-in.',submit:'Place order',success:'Order placed',verify:'Sign in with a verified phone to order.',error:'Could not confirm the order. Try again.',stale:'Recalculate your total. The selected items have changed.'}
 }[locale];
 const [busy,setBusy]=useState(false),[receipt,setReceipt]=useState<{id:string;totalUzs:string}|null>(null);
 const [problem,setProblem]=useState<'verify'|'error'|'stale'|null>(null);
 const attempt=useRef({payload:'',key:''});
 const submitting=useRef(false);
 async function submit(){
  if(!partnerId||submitting.current||receipt)return;
  submitting.current=true;setBusy(true);setProblem(null);
  try{
   const payload={partnerId,items:quote.items.map(({offerId,quantity,unitPriceUzs})=>({offerId,quantity,expectedUnitPriceUzs:unitPriceUzs})),recipientName:name.trim(),recipientPhone:phone.replace(/[\s()-]/g,''),deliveryAddress:address.trim(),deliveryNote:note.trim()};
   const serialized=JSON.stringify(payload);
   if(attempt.current.payload!==serialized)attempt.current={payload:serialized,key:crypto.randomUUID()};
   const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,idempotencyKey:attempt.current.key})});
   if(!response.ok){setProblem(response.status===401?'verify':response.status===409?'stale':'error');return;}
   const result=await response.json();
   setStatus(result.status);
   setReceipt({id:result.id,totalUzs:result.totalUzs});
  }catch{setProblem('error');}finally{submitting.current=false;setBusy(false);}
 }
 const [status,setStatus]=useState('pending');
 const [trackingError,setTrackingError]=useState(false),[refresh,setRefresh]=useState(0);
 const [cancelProblem,setCancelProblem]=useState<'cancelError'|'tooLate'|'verify'|null>(null);
 const cancelling=useRef(false);
 async function cancel(){
  if(!receipt||cancelling.current||status!=='pending')return;
  cancelling.current=true;setBusy(true);setCancelProblem(null);
  try{
   const response=await fetch('/api/orders/'+receipt.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:'cancelled'})});
   if(!response.ok){setCancelProblem(response.status===409?'tooLate':response.status===401?'verify':'cancelError');return;}
   setStatus('cancelled');
  }catch{setCancelProblem('cancelError');}
  finally{cancelling.current=false;setBusy(false);setRefresh(v=>v+1);}
 }

 useEffect(()=>{
  if(!receipt)return;
  const controller=new AbortController();
  let timer:ReturnType<typeof setTimeout>;
  async function sync(id:string){
   let repeat=true;
   try{
    if(document.visibilityState==='visible'){
     const response=await fetch('/api/orders/'+id,{signal:controller.signal,cache:'no-store'});
     if(response.ok){
      const {data}=await response.json();
      if(!controller.signal.aborted&&data.id===id){
       setStatus(data.status);setTrackingError(false);
       repeat=!['cancelled','delivered'].includes(data.status);
      }
     }else {setTrackingError(true);if(response.status===401||response.status===404)repeat=false;}
    }
   }catch{if(!controller.signal.aborted)setTrackingError(true);}
   if(repeat&&!controller.signal.aborted)timer=setTimeout(()=>void sync(id),5000);
  }
  void sync(receipt.id);
  return()=>{controller.abort();clearTimeout(timer);};
 },[receipt,refresh]);
 const labels:Record<string,string>={pending:t.pending,accepted:t.accepted,preparing:t.preparing,on_the_way:t.onTheWay,delivered:t.delivered,
  ready:{uz:'Topshirishga tayyor',ru:'Готов к выдаче',en:'Ready for pickup'}[locale],
  cancelled:{uz:'Bekor qilindi',ru:'Отменён',en:'Cancelled'}[locale]};
 const format=(value:string)=>new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ').format(BigInt(value));
 const review=()=>{
  if(!validName(name)||!validPhone(phone)||!validAddress(address)){setInvalid(true);return;}
  setInvalid(false);setStep('review');
 };
 if(receipt)return <section className="bq-checkout-draft" role="status"><strong>{messages.success} #{receipt.id.slice(0,8)}</strong><p>{labels[status]??status}</p><p>{t.total}: {format(receipt.totalUzs)} {t.currency}</p>
  {trackingError&&<p role="alert">{messages.trackingError}</p>}
  {cancelProblem&&<p role="alert">{messages[cancelProblem]}</p>}
  {status==='pending'&&<button type="button" className="bq-estimate-action" disabled={busy} onClick={cancel}>{busy?messages.cancelling:messages.cancel}</button>}
  <button type="button" className="bq-estimate-draft-toggle" disabled={busy} onClick={()=>setRefresh(v=>v+1)}>{messages.refresh}</button>
 </section>;
 return <section className="bq-checkout-draft" aria-labelledby="bq-checkout-title">
  <div className="bq-checkout-heading">
   <span className="bq-checkout-icon"><MapPin size={20}/></span>
   <div><h4 id="bq-checkout-title">{t.title}</h4>{!partnerId&&<p>{t.description}</p>}</div>
  </div>
  {!partnerId&&<div className="bq-checkout-preview"><Info size={17}/><span>{t.preview}</span></div>}
  {step==='details'?<div className="bq-checkout-fields">
   <label><span><UserRound size={15}/>{t.customer}</span><input value={name} onChange={e=>{setName(e.target.value);setInvalid(false)}} maxLength={80} autoComplete="name" placeholder={t.customerHint}/></label>
   <label><span><Phone size={15}/>{t.phone}</span><input value={phone} onChange={e=>{setPhone(e.target.value);setInvalid(false)}} maxLength={24} type="tel" inputMode="tel" autoComplete="tel" placeholder={t.phoneHint}/></label>
   <label><span><MapPin size={15}/>{t.address}</span><textarea value={address} onChange={e=>{setAddress(e.target.value);setInvalid(false)}} maxLength={240} rows={2} autoComplete="street-address" placeholder={t.addressHint}/></label>
   <label><span>{t.note}</span><textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={400} rows={2}/></label>
   {invalid&&<p className="bq-checkout-invalid" role="alert">{t.invalid}</p>}
   <button type="button" className="bq-estimate-action" onClick={review}>{t.next}<ArrowRight size={17}/></button>
  </div>:<div className="bq-checkout-review">
    <div className="bq-checkout-review-head"><strong>{partnerId?t.title:t.summary}</strong><button type="button" disabled={busy} onClick={()=>setStep('details')}><ArrowLeft size={15}/>{t.back}</button></div>
    <div className="bq-checkout-contact">
     <span><UserRound size={15}/>{name.trim()}</span>
     <span><Phone size={15}/>{phone.trim()}</span>
     <span><MapPin size={15}/>{address.trim()}</span>
     {note.trim()&&<span>{note.trim()}</span>}
    </div>
    <div className="bq-checkout-lines">{quote.items.map((item,i)=><div key={i}><span>{item.name} × {item.quantity}</span><strong>{format(item.lineSubtotalUzs)} {t.currency}</strong></div>)}</div>
    <div className="bq-checkout-total"><span>{t.total}</span><strong>{format(quote.subtotalUzs)} {t.currency}</strong></div>
    <p className="bq-checkout-muted">{t.delivery}</p>
    {partnerId?<><button type="button" className="bq-estimate-action" disabled={busy} onClick={submit}>{messages.submit}</button>{problem&&<p role="alert">{messages[problem]}</p>}</>:<><div className="bq-checkout-stages"><strong>{t.stages}</strong><div>{[t.pending,t.accepted,t.preparing,t.onTheWay,t.delivered].map((label,index)=><span key={label}><span className="bq-checkout-stage-dot">{index+1}</span>{label}</span>)}</div></div>
    <p className="bq-checkout-not-submitted"><Info size={18}/>{t.notSubmitted}</p></>}
  </div>}
  {!partnerId&&<p className="bq-checkout-private"><CheckCircle2 size={15}/>{t.local}</p>}
 </section>;
}

