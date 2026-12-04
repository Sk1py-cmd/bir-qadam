'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {Search,Wallet,ReceiptText,Clock3,CheckCircle2,ArrowUpRight,AlertTriangle} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import './finance.css';

export type FinanceRow={id:string;partner:string;order_status:string;payment_route:string|null;commission_uzs:string|null;platform_share_uzs:string|null;regional_share_uzs:string|null;accrued_at:string|null;settled_at:string|null};
const copy={
 ru:{title:'Финансы',intro:'Начисления комиссий по заказам. Только просмотр — без проведения платежей.',accrued:'Начисленная комиссия',platform:'Доля платформы',regional:'Региональная доля',settled:'Записей с датой расчёта',search:'Поиск по партнёру и номеру заказа',partner:'Партнёр / заказ',commission:'Комиссия',route:'Способ оплаты',status:'Расчёт',done:'Дата расчёта есть',pending:'Дата расчёта не указана',empty:'Записей начислений пока нет',error:'Не удалось получить финансовые данные',note:'Показаны максимум 100 последних записей. Суммы относятся только к отображённым строкам.',refunds:'Заявки на возврат',paymentUnknown:'Не указан'},
 uz:{title:'Moliya',intro:'Buyurtmalar bo‘yicha komissiya hisoblari. To‘lovlarni amalga oshirmasdan ko‘rish.',accrued:'Hisoblangan komissiya',platform:'Platforma ulushi',regional:'Hudud ulushi',settled:'Hisob-kitob sanasi bor yozuvlar',search:'Hamkor yoki buyurtma raqami',partner:'Hamkor / buyurtma',commission:'Komissiya',route:'To‘lov turi',status:'Hisob-kitob',done:'Hisob-kitob sanasi bor',pending:'Hisob-kitob sanasi yo‘q',empty:'Hozircha yozuvlar yo‘q',error:'Moliyaviy ma’lumot yuklanmadi',note:'Eng so‘nggi 100 tagacha yozuv. Summalar faqat ko‘rsatilgan qatorlarga tegishli.',refunds:'Pul qaytarish so‘rovlari',paymentUnknown:'Ko‘rsatilmagan'},
 en:{title:'Finances',intro:'Order commission ledger. Read-only: no payments or payouts are initiated.',accrued:'Accrued commission',platform:'Platform share',regional:'Regional share',settled:'Rows with settlement date',search:'Search partner or order ID',partner:'Partner / order',commission:'Commission',route:'Payment route',status:'Settlement',done:'Settlement date recorded',pending:'No settlement date',empty:'No commission entries yet',error:'Could not load finance data',note:'Up to 100 most recent entries. Totals include displayed rows only.',refunds:'Refund requests',paymentUnknown:'Not specified'}
} as const;
export default function FinanceBoard({rows}:{rows:FinanceRow[]|null}){
 const {locale}=useLanguage();const t=copy[locale];const [q,setQ]=useState('');
 const nf=new Intl.NumberFormat(locale);const money=(s:string|null)=>{try{return nf.format(BigInt(s??'0'))}catch{return '—'}};
 const totals=useMemo(()=>{
  if(!rows)return null;
  const sum=(field:'commission_uzs'|'platform_share_uzs'|'regional_share_uzs')=>rows.reduce((n,r)=>n+BigInt(r[field]??'0'),BigInt(0));
  return {commission:sum('commission_uzs'),platform:sum('platform_share_uzs'),regional:sum('regional_share_uzs'),settled:rows.filter(r=>r.settled_at).length};
 },[rows]);
 const filtered=useMemo(()=>rows?.filter(r=>[r.id,r.partner].some(s=>s.toLowerCase().includes(q.trim().toLowerCase())))??[],[rows,q]);
 const stats=[
  {label:t.accrued,value:totals?nf.format(totals.commission)+' UZS':'—',Icon:ReceiptText},
  {label:t.platform,value:totals?nf.format(totals.platform)+' UZS':'—',Icon:Wallet},
  {label:t.regional,value:totals?nf.format(totals.regional)+' UZS':'—',Icon:Wallet},
  {label:t.settled,value:totals?nf.format(totals.settled):'—',Icon:CheckCircle2}
 ];
 return <main className="bq-finance">
  <div className="bq-finance-heading"><div><span className="bq-finance-kicker">BIR QADAM / ADMIN</span><h1>{t.title}</h1><p>{t.intro}</p></div><Link className="bq-finance-refund-link" href="/admin/refunds">{t.refunds}<ArrowUpRight size={17}/></Link></div>
  <div className="bq-finance-stats">{stats.map(({label,value,Icon})=><div className="bq-finance-stat" key={label}><span><Icon size={19}/></span><strong>{value}</strong><small>{label}</small></div>)}</div>
  <section className="bq-finance-panel">
   <label className="bq-finance-search"><Search size={18}/><input aria-label={t.search} placeholder={t.search} value={q} onChange={e=>setQ(e.target.value)}/></label>
   {rows===null?<div className="bq-finance-empty" role="alert"><AlertTriangle size={26}/>{t.error}</div>:filtered.length===0?<div className="bq-finance-empty"><Clock3 size={27}/>{t.empty}</div>:
   <div className="bq-finance-scroll"><table><thead><tr><th>{t.partner}</th><th>{t.commission}</th><th>{t.route}</th><th>{t.status}</th></tr></thead><tbody>
    {filtered.map(r=><tr key={r.id}><td><strong>{r.partner}</strong><small>#{r.id.slice(0,8)}</small></td><td>{money(r.commission_uzs)} UZS</td><td>{r.payment_route||t.paymentUnknown}</td><td><span className={'bq-finance-state'+(r.settled_at?' is-settled':'')}>{r.settled_at?t.done:t.pending}</span></td></tr>)}
   </tbody></table></div>}
   <footer>{t.note}</footer>
  </section>
 </main>;
}
