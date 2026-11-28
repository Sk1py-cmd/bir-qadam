'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {CalendarDays,Clock3,Search,Percent,Save,AlertTriangle,CheckCircle2} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import './partner-terms.css';
type Row={id:string;name:string;kind:string;city:string;active:boolean;trialDays:number;commissionBps:number;monthlyFeeUzs:string;connectionFeeUzs:string;contractMonths:number;activatedAt:string|null;trialEndsAt:string|null;contractEndsAt:string|null;consentConfirmedAt:string|null};
const dict={
 ru:{title:'Тарифы и сроки партнёров',sub:'Укажите комиссию и срок до активации. Бесплатный период начинается после подтверждения партнёра.',search:'Поиск партнёра',all:'Все',upcoming:'Истекают скоро',expired:'Срок закончился',unconfirmed:'Без согласия',activeTrials:'Активные акции',approved:'Условия подтверждены',awaiting:'Ожидает согласия',partner:'Партнёр',select:'Выберите партнёра',trial:'Бесплатный период (дней)',commission:'Комиссия после акции (%)',monthly:'Абонплата после акции (сум/мес.)',connection:'Плата за подключение (сум)',duration:'Срок договора (месяцев)',save:'Сохранить условия',saved:'Условия сохранены',pending:'Не активирован',running:'Бесплатный период',due:'Осталось дней',ended:'Бесплатный срок завершён',noData:'Нет партнёров',active:'Договор активирован',editLocked:'Действующий договор нельзя менять без продления и согласия партнёра.',notice:'Уведомления о сроках видны здесь при открытии панели. Рассылка SMS/Telegram ещё не подключена.',consent:'Платные списания запрещены до отдельного подтверждения партнёра.',view:'Просмотр доступен; изменять ставки может Super Admin.',error:'Не удалось загрузить или сохранить данные',days:'дн.',expires:'Бесплатно до',notStarted:'После активации',terms:'Настройка партнёра',unconfigured:'Срок не настроен'},
 uz:{title:'Hamkor tariflari va muddatlari',sub:'Hamkor tasdiqlanishidan oldin foiz va muddatni belgilang. Bepul davr faollashtirishdan boshlanadi.',search:'Hamkorni qidirish',all:'Barchasi',upcoming:'Tez tugaydi',expired:'Muddati tugagan',unconfirmed:'Tasdiqlanmagan',activeTrials:'Faol bepul davrlar',approved:'Shartlar tasdiqlangan',awaiting:'Rozilik kutilmoqda',partner:'Hamkor',select:'Hamkorni tanlang',trial:'Bepul davr (kun)',commission:'Aksiyadan keyingi komissiya (%)',monthly:'Oylik to‘lov (so‘m/oy)',connection:'Ulanish to‘lovi (so‘m)',duration:'Shartnoma muddati (oy)',save:'Shartlarni saqlash',saved:'Shartlar saqlandi',pending:'Faollashtirilmagan',running:'Bepul davr',due:'Qolgan kun',ended:'Bepul muddat tugagan',noData:'Hamkorlar yo‘q',active:'Shartnoma faollashgan',editLocked:'Amaldagi shartlarni hamkor roziligisiz o‘zgartirib bo‘lmaydi.',notice:'Muddat xabarlari shu sahifada ko‘rinadi. SMS/Telegram xabarlari hali ulanmagan.',consent:'Hamkor roziligisiz pulli yechimlar ishlamaydi.',view:'Ko‘rish mumkin; tarifni faqat bosh administrator o‘zgartiradi.',error:'Ma’lumotni yuklab yoki saqlab bo‘lmadi',days:'kun',expires:'Bepul muddatgacha',notStarted:'Faollashtirilgandan so‘ng',terms:'Hamkor sozlamalari',unconfigured:'Muddat belgilanmagan'},
 en:{title:'Partner rates and terms',sub:'Set rate and term before activation. The free trial starts when a partner is approved.',search:'Search partners',all:'All',upcoming:'Ending soon',expired:'Expired',unconfirmed:'Not agreed',activeTrials:'Active trials',approved:'Terms accepted',awaiting:'Awaiting acceptance',partner:'Partner',select:'Choose partner',trial:'Free trial (days)',commission:'Commission after trial (%)',monthly:'Monthly fee after trial (UZS)',connection:'Connection fee (UZS)',duration:'Contract term (months)',save:'Save terms',saved:'Terms saved',pending:'Not activated',running:'Trial active',due:'Days left',ended:'Trial ended',noData:'No partners',active:'Contract activated',editLocked:'Active contract changes require a renewal and partner consent.',notice:'Expiry reminders appear here when the page is opened. SMS/Telegram delivery is not connected yet.',consent:'No paid charges without separate partner consent.',view:'View only. Super Admin edits commercial terms.',error:'Unable to load or save',days:'days',expires:'Free until',notStarted:'After activation',terms:'Partner terms',unconfigured:'Expiry not configured'}
} as const;
const daysLeft=(date:string|null)=>date?Math.ceil((new Date(date).getTime()-Date.now())/86400000):null;
export default function PartnerTermsBoard(){
 const {locale}=useLanguage();const t=dict[locale];const [rows,setRows]=useState<Row[]>([]);
 const [canEdit,setCanEdit]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [query,setQuery]=useState(''),[filter,setFilter]=useState<'all'|'upcoming'|'expired'|'unconfirmed'>('all'),[id,setId]=useState('');
 const [trial,setTrial]=useState(30),[percent,setPercent]=useState('0'),[monthly,setMonthly]=useState('0'),[connection,setConnection]=useState('0'),[months,setMonths]=useState(1),[saving,setSaving]=useState(false);
 const load=useCallback(async()=>{setLoading(true);try{
   const response=await fetch('/api/admin/partner-terms',{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw Error('load');
   const data=await response.json() as {data:Row[];canEdit:boolean};
   setRows(data.data);setCanEdit(data.canEdit);
   const requested=new URLSearchParams(window.location.search).get('partner');
   setId(current=>data.data.find(row=>row.id===requested)?.id??data.data.find(row=>row.id===current)?.id??data.data[0]?.id??'');
   setError('');
  }catch{setError(t.error)}finally{setLoading(false)}},[t.error]);
 useEffect(()=>{void load()},[load]);
 const selected=rows.find(row=>row.id===id);
 useEffect(()=>{if(!selected)return;setTrial(selected.trialDays);setPercent(String(selected.commissionBps/100));setMonthly(selected.monthlyFeeUzs);setConnection(selected.connectionFeeUzs);setMonths(selected.contractMonths)},[selected?.id,selected?.trialDays,selected?.commissionBps,selected?.monthlyFeeUzs,selected?.connectionFeeUzs,selected?.contractMonths]);
 const shown=useMemo(()=>rows.filter(row=>{
  const left=daysLeft(row.trialEndsAt);
  return row.name.toLowerCase().includes(query.toLowerCase())&&
   (filter==='all'||filter==='upcoming'&&left!==null&&left>=0&&left<=7||
   filter==='expired'&&left!==null&&left<0||
   filter==='unconfirmed'&&row.activatedAt!==null&&!row.consentConfirmedAt);
 }),[rows,query,filter]);
 const upcoming=rows.filter(row=>{const d=daysLeft(row.trialEndsAt);return d!==null&&d>=0&&d<=7;});
 const expired=rows.filter(row=>{const d=daysLeft(row.trialEndsAt);return d!==null&&d<0;});
 const activeTrials=rows.filter(row=>{const d=daysLeft(row.trialEndsAt);return row.active&&d!==null&&d>0;});
 const awaiting=rows.filter(row=>row.activatedAt&&!row.consentConfirmedAt);
 const expires=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'Asia/Tashkent'});
 async function save(){
  if(!selected||!canEdit||saving||selected.active||selected.activatedAt)return;
  setSaving(true);setError('');setNotice('');
  try{
   const pct=Number(percent);
   if(!Number.isFinite(pct)||pct<0||pct>100||!Number.isInteger(pct*100))throw Error(t.error);
   const response=await fetch('/api/admin/partner-terms',{method:'PUT',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({partnerId:id,trialDays:trial,commissionBps:Math.round(pct*100),
     monthlyFeeUzs:monthly,connectionFeeUzs:connection,contractMonths:months})});
   if(!response.ok)throw Error(response.status===409?t.editLocked:t.error);
   setNotice(t.saved);await load();
  }catch(e){setError(e instanceof Error?e.message:t.error)}finally{setSaving(false)}
 }
 return <main className="bq-terms">
  <div className="bq-terms-kicker"><CalendarDays size={16}/> BIR QADAM / ADMIN</div><h1>{t.title}</h1><p className="bq-terms-sub">{t.sub}</p>
  <div className="bq-terms-stats" aria-label={t.title}>
   {([[t.activeTrials,activeTrials.length],[t.upcoming,upcoming.length],[t.expired,expired.length],[t.awaiting,awaiting.length]] as const).map(([label,count])=><div className="bq-terms-stat" key={label}><strong>{count}</strong><span>{label}</span></div>)}
  </div>
  <div className="bq-terms-alert"><AlertTriangle size={20}/><div><strong>{upcoming.length+expired.length} · {t.upcoming} / {t.expired}</strong><p>{t.notice}</p></div></div>
  <div className="bq-terms-grid">
   <section className="bq-terms-card">
    <div className="bq-terms-search"><Search size={17}/><input placeholder={t.search} aria-label={t.search} value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <div className="bq-terms-filters">{(['all','upcoming','expired','unconfirmed'] as const).map(k=><button key={k} type="button" className={filter===k?'selected':''} onClick={()=>setFilter(k)}>{t[k]}</button>)}</div>
    {loading?<p>...</p>:shown.length===0?<p className="bq-terms-empty">{t.noData}</p>:shown.map(row=>{
     const left=daysLeft(row.trialEndsAt);
     return <button key={row.id} type="button" className={'bq-terms-partner'+(id===row.id?' selected':'')} onClick={()=>setId(row.id)}>
       <strong>{row.name}</strong><small>{row.kind} · {row.city}</small>
       <span>{left===null?t.pending:left<0?t.ended:left<=7?t.due+': '+left+' '+t.days:t.running+' · '+left+' '+t.days}</span>
       {row.activatedAt&&<span style={{color:row.consentConfirmedAt?'#31834a':'#9b5d18'}}>{row.consentConfirmedAt?t.approved:t.awaiting}</span>}
      </button>;
    })}
   </section>
   <section className="bq-terms-card bq-terms-editor">
    <h2>{t.terms}</h2>
    {selected?<><h3>{selected.name}</h3>
      <p className="bq-terms-status">{selected.trialEndsAt?t.expires+': '+expires.format(new Date(selected.trialEndsAt)):t.notStarted}</p>
      <div className="bq-terms-fields">
       <label>{t.trial}<input type="number" min={0} max={90} value={trial} disabled={!canEdit||selected.active||Boolean(selected.activatedAt)} onChange={e=>setTrial(Number(e.target.value))}/></label>
       <label>{t.commission}<input type="number" min={0} max={100} step={0.01} value={percent} disabled={!canEdit||selected.active||Boolean(selected.activatedAt)} onChange={e=>setPercent(e.target.value)}/></label>
       <label>{t.monthly}<input type="text" inputMode="numeric" value={monthly} disabled={!canEdit||selected.active||Boolean(selected.activatedAt)} onChange={e=>setMonthly(e.target.value)}/></label>
       <label>{t.connection}<input type="text" inputMode="numeric" value={connection} disabled={!canEdit||selected.active||Boolean(selected.activatedAt)} onChange={e=>setConnection(e.target.value)}/></label>
       <label>{t.duration}<input type="number" min={1} max={60} value={months} disabled={!canEdit||selected.active||Boolean(selected.activatedAt)} onChange={e=>setMonths(Number(e.target.value))}/></label>
      </div>
      {selected.activatedAt&&<p className="bq-terms-footnote" role="status">{selected.consentConfirmedAt?t.approved:t.awaiting}</p>}
      <p className="bq-terms-footnote">{selected.active||selected.activatedAt?t.editLocked:!canEdit?t.view:t.consent}</p>
      {canEdit&&!selected.active&&!selected.activatedAt&&<button className="bq-terms-save" type="button" disabled={saving} onClick={()=>void save()}><Save size={17}/>{t.save}</button>}
     </>:<p>{t.select}</p>}
    {error&&<p role="alert" className="bq-terms-error">{error}</p>}
    {notice&&<p role="status" className="bq-terms-notice"><CheckCircle2 size={16}/>{notice}</p>}
   </section>
  </div>
 </main>;
}
