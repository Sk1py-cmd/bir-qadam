'use client';
import {useCallback,useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,RotateCcw,Search,Plus,ClipboardList,CheckCircle2,XCircle,Clock3,AlertTriangle,ChevronRight} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../finance/finance.css';
import './refunds.css';

type Refund={id:string;orderId:string;partner:string;amountUzs:string;reason:string;status:'pending'|'in_review'|'approved'|'rejected';reviewNote:string|null;createdAt:string;reviewedAt:string|null};
type Status='all'|'pending'|'in_review'|'approved'|'rejected';
type EligibleOrder={id:string;partner:string;totalUzs:string;status:string};
const words={
 ru:{chooseOrder:'Выберите заказ',noEligible:'Подходящих заказов пока нет. В тестовой базе ещё нет завершённых или отменённых заказов.',ordersUnavailable:'Не удалось получить список заказов.',invalidOrder:'Заказ не найден. Выберите существующий заказ из списка.',notEligible:'Этот заказ не подходит для возврата.',amountTooLarge:'Сумма больше стоимости заказа.',duplicate:'По заказу уже есть открытая заявка.',title:'Заявки на возврат',intro:'Рассмотрение обращений по заказам. Одобрение не переводит деньги.',back:'К финансам',create:'Создать заявку',order:'ID заказа',amount:'Сумма возврата (UZS)',reason:'Причина возврата',save:'Создать',cancel:'Отмена',search:'Поиск по заказу, заявке или партнёру',all:'Все',pending:'Новые',in_review:'На рассмотрении',approved:'Одобрены',rejected:'Отклонены',empty:'Заявок пока нет',noMatch:'Ничего не найдено',unavailable:'Не удалось загрузить заявки. Проверьте подключение тестовой базы.',refresh:'Обновить',details:'Рассмотрение заявки',note:'Комментарий администратора',review:'Начать рассмотрение',approve:'Одобрить',reject:'Отклонить',close:'Закрыть',orderLabel:'Заказ',sum:'Сумма',created:'Дата',partner:'Партнёр',notice:'Одобрение — только административное решение. Денежный возврат не выполняется.',error:'Не удалось выполнить действие.',saved:'Изменение сохранено',needNote:'Для решения нужен комментарий не короче 3 символов.',loading:'Загрузка...',limit:'Показаны последние 100 заявок.'},
 uz:{chooseOrder:'Buyurtmani tanlang',noEligible:'Mos buyurtmalar yo‘q. Test bazasida yakunlangan yoki bekor qilingan buyurtmalar hali mavjud emas.',ordersUnavailable:'Buyurtmalar ro‘yxatini yuklab bo‘lmadi.',invalidOrder:'Buyurtma topilmadi. Ro‘yxatdan mavjud buyurtmani tanlang.',notEligible:'Bu buyurtma qaytarish uchun mos emas.',amountTooLarge:'Summa buyurtma qiymatidan katta.',duplicate:'Bu buyurtma bo‘yicha ochiq ariza bor.',title:'Pul qaytarish so‘rovlari',intro:'Buyurtmalar bo‘yicha murojaatlarni ko‘rib chiqish. Tasdiqlash pul o‘tkazmaydi.',back:'Moliyaga qaytish',create:'So‘rov yaratish',order:'Buyurtma ID',amount:'Qaytarish summasi (UZS)',reason:'Qaytarish sababi',save:'Yaratish',cancel:'Bekor qilish',search:'Buyurtma, ariza yoki hamkor bo‘yicha qidirish',all:'Barchasi',pending:'Yangi',in_review:'Ko‘rib chiqilmoqda',approved:'Tasdiqlangan',rejected:'Rad etilgan',empty:'Hozircha so‘rovlar yo‘q',noMatch:'Hech narsa topilmadi',unavailable:'So‘rovlarni yuklab bo‘lmadi. Test bazasini tekshiring.',refresh:'Yangilash',details:'So‘rovni ko‘rib chiqish',note:'Administrator izohi',review:'Ko‘rib chiqishni boshlash',approve:'Tasdiqlash',reject:'Rad etish',close:'Yopish',orderLabel:'Buyurtma',sum:'Summa',created:'Sana',partner:'Hamkor',notice:'Tasdiqlash faqat administrator qarori. Pul o‘tkazilmaydi.',error:'Amal bajarilmadi.',saved:'O‘zgarish saqlandi',needNote:'Qaror uchun kamida 3 belgili izoh kerak.',loading:'Yuklanmoqda...',limit:'Oxirgi 100 ta so‘rov ko‘rsatiladi.'},
 en:{chooseOrder:'Select an order',noEligible:'No eligible orders yet. The QA database has no delivered or cancelled orders.',ordersUnavailable:'Could not load eligible orders.',invalidOrder:'Order not found. Select an existing order.',notEligible:'This order is not eligible for a refund.',amountTooLarge:'Refund exceeds the order total.',duplicate:'An open refund request already exists for this order.',title:'Refund requests',intro:'Review order refund cases. Approval does not transfer funds.',back:'Back to finances',create:'New request',order:'Order ID',amount:'Refund amount (UZS)',reason:'Reason',save:'Create request',cancel:'Cancel',search:'Search order, case or partner',all:'All',pending:'New',in_review:'In review',approved:'Approved',rejected:'Rejected',empty:'No refund requests yet',noMatch:'No matches',unavailable:'Unable to load refund cases. Check the QA database.',refresh:'Refresh',details:'Review request',note:'Administrator note',review:'Start review',approve:'Approve',reject:'Reject',close:'Close',orderLabel:'Order',sum:'Amount',created:'Created',partner:'Partner',notice:'Approval is an administrative decision only. No money is transferred.',error:'Action failed.',saved:'Saved',needNote:'Decision requires a note of at least 3 characters.',loading:'Loading...',limit:'Showing up to 100 most recent cases.'}
} as const;
const filters=['all','pending','in_review','approved','rejected'] as const;
export default function RefundsInfo(){
 const {locale}=useLanguage();const t=words[locale];
 const [rows,setRows]=useState<Refund[]|null>(null);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [error,setError]=useState(''),[notice,setNotice]=useState('');
 const [filter,setFilter]=useState<Status>('all'),[search,setSearch]=useState('');
 const [selected,setSelected]=useState<Refund|null>(null),[note,setNote]=useState('');
 const [creating,setCreating]=useState(false);
 const [eligible,setEligible]=useState<EligibleOrder[]|null>(null);
 const [eligibleError,setEligibleError]=useState('');
 const [formError,setFormError]=useState('');
 const [orderId,setOrderId]=useState(''),[amount,setAmount]=useState(''),[reason,setReason]=useState('');
 const number=new Intl.NumberFormat(locale);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tashkent'});
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  try{
   const qs=new URLSearchParams({status:filter,q:search.trim()});
   const res=await fetch('/api/admin/refunds?'+qs,{cache:'no-store',credentials:'same-origin'});
   if(!res.ok)throw Error('Unable to load');
   const json=await res.json() as {data:Refund[]};
   setRows(json.data);
  }catch{setRows(null);setError(t.unavailable)}
  finally{setLoading(false)}
 },[filter,search,t.unavailable]);
 useEffect(()=>{void load()},[load]);
 useEffect(()=>{
  if(!creating)return;
  let active=true;
  setEligible(null);setEligibleError('');setFormError('');
  fetch('/api/admin/refunds/eligible-orders',{credentials:'same-origin',cache:'no-store'})
   .then(async response=>{if(!response.ok)throw new Error('Unavailable');return (await response.json()) as {data:EligibleOrder[]};})
   .then(data=>{if(active)setEligible(data.data)})
   .catch(()=>{if(active)setEligibleError(t.ordersUnavailable)});
  return ()=>{active=false};
 },[creating,t.ordersUnavailable]);
 async function create(event:FormEvent){
  event.preventDefault();if(busy)return;
  setFormError('');setNotice('');
  const selectedOrder=eligible?.find(item=>item.id===orderId);
  if(!selectedOrder){setFormError(t.invalidOrder);return}
  if(BigInt(amount)>BigInt(selectedOrder.totalUzs)){setFormError(t.amountTooLarge);return}
  setBusy(true);
  try{
   const res=await fetch('/api/admin/refunds',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},body:JSON.stringify({orderId:orderId.trim(),amountUzs:amount.trim(),reason:reason.trim()})});
   if(!res.ok){
    const d=await res.json().catch(()=>null);
    const errorCode=String(d?.error??'');
    if(res.status===404)throw Error(t.invalidOrder);
    if(res.status===409)throw Error(errorCode.includes('already')?t.duplicate:t.notEligible);
    if(res.status===400&&errorCode.includes('exceeds'))throw Error(t.amountTooLarge);
    throw Error(errorCode||t.error);
   }
   setCreating(false);setOrderId('');setAmount('');setReason('');setNotice(t.saved);await load();
  }catch(e){setFormError(e instanceof Error?e.message:t.error)}finally{setBusy(false)}
 }
 async function decide(status:'in_review'|'approved'|'rejected'){
  if(!selected||busy)return;
  if(status!=='in_review'&&note.trim().length<3){setError(t.needNote);return}
  setBusy(true);setError('');setNotice('');
  try{
   const res=await fetch('/api/admin/refunds/'+encodeURIComponent(selected.id),{method:'PATCH',credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},body:JSON.stringify({status,note:note.trim()})});
   if(!res.ok){const d=await res.json().catch(()=>null);throw Error(d?.error||t.error)}
   setSelected(null);setNote('');setNotice(t.saved);await load();
  }catch(e){setError(e instanceof Error?e.message:t.error)}finally{setBusy(false)}
 }
 const money=(value:string)=>{try{return number.format(BigInt(value))}catch{return '—'}};
 return <main className="bq-finance bq-refunds">
  <div className="bq-finance-heading"><div><span className="bq-finance-kicker">BIR QADAM / ADMIN</span><h1>{t.title}</h1><p>{t.intro}</p></div>
   <div className="bq-refunds-head-actions"><Link className="bq-finance-refund-link" href="/admin/finance"><ArrowLeft size={17}/>{t.back}</Link>
    <button className="bq-refunds-primary" onClick={()=>{setCreating(v=>!v);setError('')}} type="button"><Plus size={17}/>{t.create}</button></div>
  </div>
  <div className="bq-refunds-stats">
   {(['pending','in_review','approved','rejected'] as const).map((status,i)=>{
    const Icon=[Clock3,ClipboardList,CheckCircle2,XCircle][i];
    return <div className="bq-finance-stat" key={status}><span><Icon size={19}/></span><strong>{rows?number.format(rows.filter(r=>r.status===status).length):'—'}</strong><small>{t[status]}</small></div>
   })}
  </div>
  {creating&&<form className="bq-refunds-create" onSubmit={create}>
   <h2>{t.create}</h2><div className="bq-refunds-fields">
    <label>{t.order}<select required disabled={!eligible?.length} value={orderId} onChange={e=>{const selected=eligible?.find(x=>x.id===e.target.value);setOrderId(e.target.value);setAmount(selected?.totalUzs??'');setFormError('')}}><option value="">{t.chooseOrder}</option>{eligible?.map(item=><option value={item.id} key={item.id}>{item.partner} · {item.id.slice(0,8)} · {number.format(BigInt(item.totalUzs))} UZS</option>)}</select></label>
    <label>{t.amount}<input required inputMode="numeric" pattern="[1-9][0-9]*" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    <label className="bq-refunds-wide">{t.reason}<textarea required minLength={10} maxLength={1000} rows={3} value={reason} onChange={e=>setReason(e.target.value)}/></label>
   </div>
   {eligible?.length===0&&<p className="bq-refunds-form-warning" role="status">{t.noEligible}</p>}
   {eligibleError&&<p className="bq-refunds-form-error" role="alert">{eligibleError}</p>}
   {formError&&<p className="bq-refunds-form-error" role="alert">{formError}</p>}
   <div className="bq-refunds-head-actions"><button type="button" onClick={()=>setCreating(false)}>{t.cancel}</button><button type="submit" className="bq-refunds-primary" disabled={busy||!eligible?.length||!orderId}>{busy?t.loading:t.save}</button></div>
  </form>}
  <section className="bq-finance-panel">
   <div className="bq-refunds-toolbar"><label className="bq-finance-search"><Search size={18}/><input aria-label={t.search} placeholder={t.search} value={search} onChange={e=>setSearch(e.target.value)}/></label>
    <div className="bq-refunds-filters" role="group" aria-label={t.title}>{filters.map(status=><button className={filter===status?'is-active':''} aria-pressed={filter===status} key={status} onClick={()=>setFilter(status)} type="button">{t[status]}</button>)}</div>
    <button type="button" className="bq-refunds-reload" onClick={()=>void load()} aria-label={t.refresh}><RotateCcw size={17}/></button>
   </div>
   {(loading||rows===null||rows.length===0)?<div className="bq-finance-empty" role={error?'alert':undefined}>{error?<AlertTriangle size={28}/>:<ClipboardList size={29}/>}<strong>{error|| (loading?t.loading:filter!=='all'||search?t.noMatch:t.empty)}</strong></div>:
   <div className="bq-finance-scroll"><table><thead><tr><th>{t.partner}</th><th>{t.sum}</th><th>{t.created}</th><th>{t.details}</th></tr></thead><tbody>
    {rows.map(r=><tr key={r.id}><td><strong>{r.partner}</strong><small>{t.orderLabel}: {r.orderId.slice(0,8)}</small></td><td>{money(r.amountUzs)} UZS</td><td>{date.format(new Date(r.createdAt))}</td><td><button className="bq-refunds-select" type="button" onClick={()=>{setSelected(r);setNote(r.reviewNote??'');setError('')}}><span className={'bq-refunds-pill is-'+r.status}>{t[r.status]}</span><ChevronRight size={16}/></button></td></tr>)}
   </tbody></table></div>}
   <footer>{t.limit}</footer>
  </section>
  {notice&&<p className="bq-refunds-notice" role="status">{notice}</p>}
  {error&&rows!==null&&<p className="bq-refunds-error" role="alert">{error}</p>}
  {selected&&<div className="bq-refunds-overlay" role="presentation" onClick={()=>setSelected(null)}>
   <section className="bq-refunds-modal" role="dialog" aria-modal="true" aria-label={t.details} onClick={e=>e.stopPropagation()}>
    <div className="bq-refunds-modal-top"><h2>{t.details}</h2><button type="button" onClick={()=>setSelected(null)}>{t.close}</button></div>
    <p><strong>{t.partner}:</strong> {selected.partner}</p><p><strong>{t.orderLabel}:</strong> {selected.orderId}</p><p><strong>{t.sum}:</strong> {money(selected.amountUzs)} UZS</p>
    <p>{selected.reason}</p><p className="bq-refunds-warning">{t.notice}</p>
    {['pending','in_review'].includes(selected.status)&&<><label className="bq-refunds-modal-note">{t.note}<textarea rows={4} maxLength={2000} value={note} onChange={e=>setNote(e.target.value)}/></label>
    <div className="bq-refunds-head-actions">{selected.status==='pending'?<button className="bq-refunds-primary" disabled={busy} type="button" onClick={()=>void decide('in_review')}>{t.review}</button>:<>
     <button type="button" disabled={busy||note.trim().length<3} onClick={()=>void decide('rejected')}>{t.reject}</button>
     <button className="bq-refunds-primary" type="button" disabled={busy||note.trim().length<3} onClick={()=>void decide('approved')}>{t.approve}</button>
    </>}</div></>}
   </section>
  </div>}
 </main>;
}
