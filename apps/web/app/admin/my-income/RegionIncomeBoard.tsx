'use client';
import {useMemo,useState} from 'react';
import {Wallet,Search,AlertTriangle} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../finance/finance.css';
export type RegionIncomeRow={id:string;partner:string;regionCode:string;city:string;commissionUzs:string;regionalShareUzs:string;accruedAt:string|null;settledAt:string|null};
const labels={
 ru:{title:'Доход региона',intro:'Учтённая доля региона по заказам, доступным вашему аккаунту. Это не личная зарплата администратора и не подтверждённые выплаты.',regional:'Начислено региону',commission:'Комиссия по заказам',settled:'С датой расчёта',partner:'Партнёр / заказ',search:'Поиск по партнёру',none:'Начислений пока нет',error:'Не удалось загрузить начисления',note:'Показаны до 100 последних заказов. Абонплата и подключение не учитываются без подтверждённого платежа. Фактические переводы администратору пока не интегрированы.',yes:'Расчёт записан',no:'Не рассчитан'},
 uz:{title:'Hudud daromadi',intro:'Sizga biriktirilgan hudud buyurtmalari bo‘yicha hisoblangan ulush. Bu administratorning shaxsiy maoshi yoki to‘langan pul emas.',regional:'Hududga hisoblangan',commission:'Buyurtma komissiyasi',settled:'Hisob-kitob sanasi bor',partner:'Hamkor / buyurtma',search:'Hamkorni qidirish',none:'Hozircha hisoblash yo‘q',error:'Hisoblar yuklanmadi',note:'Eng so‘nggi 100 ta buyurtma. To‘lov tasdiqlanmaguncha abonent va ulanish haqi qo‘shilmaydi. Administratorga haqiqiy to‘lovlar hali ulanmagan.',yes:'Hisob-kitob bor',no:'Hisoblanmagan'},
 en:{title:'Regional income',intro:'Recorded regional shares from orders visible to your assigned territory. Not the administrator’s personal pay or proof of transfer.',regional:'Regional accrual',commission:'Order commissions',settled:'With settlement date',partner:'Partner / order',search:'Search partner',none:'No accruals yet',error:'Could not load accruals',note:'Up to 100 latest orders. Monthly and connection fees are excluded until paid. Actual administrator payouts are not integrated.',yes:'Settlement recorded',no:'Not settled'}
} as const;
export default function RegionIncomeBoard({rows}:{rows:RegionIncomeRow[]|null}){
 const {locale}=useLanguage();const t=labels[locale];const [q,setQ]=useState('');
 const amount=(n:string)=>{try{return new Intl.NumberFormat(locale).format(BigInt(n||'0'))+' UZS'}catch{return '—'}};
 const filtered=useMemo(()=>rows?.filter(r=>r.partner.toLowerCase().includes(q.trim().toLowerCase()))??[],[rows,q]);
 const total=(field:'commissionUzs'|'regionalShareUzs')=>rows?.reduce((sum,r)=>sum+BigInt(r[field]||'0'),BigInt(0)).toString()??'0';
 return <main className="bq-finance">
  <div className="bq-finance-heading"><div><span className="bq-finance-kicker">BIR QADAM / REGION</span><h1>{t.title}</h1><p>{t.intro}</p></div></div>
  <div className="bq-finance-stats">
   <div className="bq-finance-stat"><span><Wallet size={18}/></span><strong>{rows?amount(total('regionalShareUzs')):'—'}</strong><small>{t.regional}</small></div>
   <div className="bq-finance-stat"><span><Wallet size={18}/></span><strong>{rows?amount(total('commissionUzs')):'—'}</strong><small>{t.commission}</small></div>
   <div className="bq-finance-stat"><span><Wallet size={18}/></span><strong>{rows?rows.filter(r=>r.settledAt).length:'—'}</strong><small>{t.settled}</small></div>
  </div>
  <section className="bq-finance-panel">
   <label className="bq-finance-search"><Search size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder={t.search} aria-label={t.search}/></label>
   {rows===null?<div role="alert" className="bq-finance-empty"><AlertTriangle size={22}/>{t.error}</div>:filtered.length===0?
    <div className="bq-finance-empty">{t.none}</div>:
    <div className="bq-finance-scroll"><table><thead><tr><th>{t.partner}</th><th>{t.regional}</th><th>{t.settled}</th></tr></thead>
     <tbody>{filtered.map(r=><tr key={r.id}><td><strong>{r.partner}</strong><small>{r.city} · #{r.id.slice(0,8)}</small></td>
      <td>{amount(r.regionalShareUzs)}</td><td>{r.settledAt?t.yes:t.no}</td></tr>)}</tbody></table></div>}
   <footer>{t.note}</footer>
  </section>
 </main>;
}
