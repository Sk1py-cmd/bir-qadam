'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {CalendarDays,Search,Save,AlertTriangle,CheckCircle2,RefreshCw} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import './partner-terms.css';
type Row={id:string;name:string;kind:string;city:string;active:boolean;trialDays:number;commissionBps:number;monthlyFeeUzs:string;connectionFeeUzs:string;contractMonths:number;activatedAt:string|null;trialEndsAt:string|null;contractEndsAt:string|null;consentConfirmedAt:string|null};
type TermNotice={id:string;partnerId:string;partnerName:string;eventType:string;deadlineAt:string;createdAt:string};
type Renewal={id:string;partnerId:string;commissionBps:number;monthlyFeeUzs:string;connectionFeeUzs:string;contractMonths:number;status:string;createdAt:string;respondedAt:string|null};
const monthUz=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
const dateLabel=(value:string,locale:'ru'|'uz'|'en')=>{
 const d=new Date(value);
 if(locale==='uz'){
  const parts=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'numeric',year:'numeric',timeZone:'Asia/Tashkent'}).formatToParts(d);
  const v=(type:string)=>Number(parts.find(x=>x.type===type)?.value||0);
  return v('day')+'-'+monthUz[v('month')-1]+' '+v('year');
 }
 return new Intl.DateTimeFormat(locale==='ru'?'ru-RU':'en-US',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Tashkent'}).format(d);
};
const dict={
 ru:{title:'Тарифы и сроки партнёров',sub:'Укажите комиссию и срок до активации. Бесплатный период начинается после подтверждения партнёра.',search:'Поиск партнёра',all:'Все',upcoming:'Истекают скоро',expired:'Срок закончился',unconfirmed:'Без согласия',activeTrials:'Активные акции',approved:'Условия подтверждены',awaiting:'Ожидает согласия',partner:'Партнёр',select:'Выберите партнёра',trial:'Бесплатный период (дней)',commission:'Комиссия после акции (%)',monthly:'Абонплата после акции (сум/мес.)',connection:'Плата за подключение (сум)',duration:'Срок договора (месяцев)',save:'Сохранить условия',saved:'Условия сохранены',pending:'Не активирован',running:'Бесплатный период',due:'Осталось дней',ended:'Бесплатный срок завершён',noData:'Нет партнёров',active:'Договор активирован',editLocked:'Действующий договор нельзя менять без продления и согласия партнёра.',notice:'Уведомления о сроках видны здесь при открытии панели. Рассылка SMS/Telegram ещё не подключена.',consent:'Платные списания запрещены до отдельного подтверждения партнёра.',view:'Просмотр доступен; изменять ставки может Super Admin.',error:'Не удалось загрузить или сохранить данные',days:'дн.',expires:'Бесплатно до',notStarted:'После активации',terms:'Настройка партнёра',unconfigured:'Срок не настроен',noTrial:'Без бесплатного периода',quiet:'Нет срочных уведомлений по срокам.',contractStatus:'Статус договора',freeStatus:'Бесплатный период',paidStatus:'Платные условия подтверждены',suspended:'Приостановлен',renewTitle:'Предложить продление',renewHint:'Новые условия вступят в силу только после согласия владельца. Автоматических списаний нет.',renewButton:'Отправить предложение',renewSaved:'Предложение отправлено партнёру',renewPending:'Предложение ожидает ответа',renewAccepted:'Продление принято',renewDeclined:'Продление отклонено',renewSuperseded:'Предложение заменено',renewStatus:'История продлений'},
 uz:{title:'Hamkor tariflari va muddatlari',sub:'Hamkor tasdiqlanishidan oldin foiz va muddatni belgilang. Bepul davr faollashtirishdan boshlanadi.',search:'Hamkorni qidirish',all:'Barchasi',upcoming:'Tez tugaydi',expired:'Muddati tugagan',unconfirmed:'Tasdiqlanmagan',activeTrials:'Faol bepul davrlar',approved:'Shartlar tasdiqlangan',awaiting:'Rozilik kutilmoqda',partner:'Hamkor',select:'Hamkorni tanlang',trial:'Bepul davr (kun)',commission:'Aksiyadan keyingi komissiya (%)',monthly:'Oylik to‘lov (so‘m/oy)',connection:'Ulanish to‘lovi (so‘m)',duration:'Shartnoma muddati (oy)',save:'Shartlarni saqlash',saved:'Shartlar saqlandi',pending:'Faollashtirilmagan',running:'Bepul davr',due:'Qolgan kun',ended:'Bepul muddat tugagan',noData:'Hamkorlar yo‘q',active:'Shartnoma faollashgan',editLocked:'Amaldagi shartlarni hamkor roziligisiz o‘zgartirib bo‘lmaydi.',notice:'Muddat xabarlari shu sahifada ko‘rinadi. SMS/Telegram xabarlari hali ulanmagan.',consent:'Hamkor roziligisiz pulli yechimlar ishlamaydi.',view:'Ko‘rish mumkin; tarifni faqat bosh administrator o‘zgartiradi.',error:'Ma’lumotni yuklab yoki saqlab bo‘lmadi',days:'kun',expires:'Bepul muddatgacha',notStarted:'Faollashtirilgandan so‘ng',terms:'Hamkor sozlamalari',unconfigured:'Muddat belgilanmagan',noTrial:'Bepul davrsiz',quiet:'Muddat bo‘yicha shoshilinch xabar yo‘q.',contractStatus:'Shartnoma holati',freeStatus:'Bepul davr',paidStatus:'Pulli shartlar tasdiqlangan',suspended:'To‘xtatilgan',renewTitle:'Muddatni uzaytirishni taklif qilish',renewHint:'Yangi shartlar faqat hamkor roziligidan so‘ng kuchga kiradi. Avtomatik to‘lov yo‘q.',renewButton:'Taklifni yuborish',renewSaved:'Taklif hamkorga yuborildi',renewPending:'Rozilik kutilmoqda',renewAccepted:'Uzaytirish qabul qilindi',renewDeclined:'Taklif rad etildi',renewSuperseded:'Taklif yangilandi',renewStatus:'Uzaytirish tarixi'},
 en:{title:'Partner rates and terms',sub:'Set rate and term before activation. The free trial starts when a partner is approved.',search:'Search partners',all:'All',upcoming:'Ending soon',expired:'Expired',unconfirmed:'Not agreed',activeTrials:'Active trials',approved:'Terms accepted',awaiting:'Awaiting acceptance',partner:'Partner',select:'Choose partner',trial:'Free trial (days)',commission:'Commission after trial (%)',monthly:'Monthly fee after trial (UZS)',connection:'Connection fee (UZS)',duration:'Contract term (months)',save:'Save terms',saved:'Terms saved',pending:'Not activated',running:'Trial active',due:'Days left',ended:'Trial ended',noData:'No partners',active:'Contract activated',editLocked:'Active contract changes require a renewal and partner consent.',notice:'Expiry reminders appear here when the page is opened. SMS/Telegram delivery is not connected yet.',consent:'No paid charges without separate partner consent.',view:'View only. Super Admin edits commercial terms.',error:'Unable to load or save',days:'days',expires:'Free until',notStarted:'After activation',terms:'Partner terms',unconfigured:'Expiry not configured',noTrial:'No free trial',quiet:'No urgent expiry reminders.',contractStatus:'Agreement status',freeStatus:'Free trial',paidStatus:'Paid terms confirmed',suspended:'Suspended',renewTitle:'Propose renewal',renewHint:'New terms take effect only after the owner accepts. No automatic charges.',renewButton:'Send proposal',renewSaved:'Proposal sent to partner',renewPending:'Awaiting partner response',renewAccepted:'Renewal accepted',renewDeclined:'Renewal declined',renewSuperseded:'Proposal replaced',renewStatus:'Renewal history'}
} as const;
const daysLeft=(date:string|null)=>date?Math.ceil((new Date(date).getTime()-Date.now())/86400000):null;
export default function PartnerTermsBoard(){
 const {locale}=useLanguage();const t=dict[locale];const [rows,setRows]=useState<Row[]>([]);
 const [canEdit,setCanEdit]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [renewals,setRenewals]=useState<Renewal[]>([]);
 const [reminders,setReminders]=useState<TermNotice[]>([]);
 const [checkingReminders,setCheckingReminders]=useState(false);
 const [renewRate,setRenewRate]=useState('0'),[renewMonthly,setRenewMonthly]=useState('0'),[renewConnection,setRenewConnection]=useState('0'),[renewMonths,setRenewMonths]=useState(12);
 const [query,setQuery]=useState(''),[filter,setFilter]=useState<'all'|'upcoming'|'expired'|'unconfirmed'>('all'),[id,setId]=useState('');
 const [trial,setTrial]=useState(30),[percent,setPercent]=useState('0'),[monthly,setMonthly]=useState('0'),[connection,setConnection]=useState('0'),[months,setMonths]=useState(1),[saving,setSaving]=useState(false);
 const load=useCallback(async()=>{setLoading(true);try{
   const response=await fetch('/api/admin/partner-terms',{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw Error('load');
   const data=await response.json() as {data:Row[];canEdit:boolean};
   setRows(data.data);setCanEdit(data.canEdit);
   const renewResponse=await fetch('/api/admin/partner-renewals',{cache:'no-store',credentials:'same-origin'});
   if(renewResponse.ok){const renewData=await renewResponse.json() as {data:Renewal[]};setRenewals(renewData.data)}
   const noticesResponse=await fetch('/api/admin/partner-notifications',{cache:'no-store',credentials:'same-origin'});
   if(noticesResponse.ok){const notices=await noticesResponse.json() as {data:TermNotice[]};setReminders(notices.data)}

   const requested=new URLSearchParams(window.location.search).get('partner');
   setId(current=>data.data.find(row=>row.id===requested)?.id??data.data.find(row=>row.id===current)?.id??data.data[0]?.id??'');
   setError('');
  }catch{setError(t.error)}finally{setLoading(false)}},[t.error]);
 useEffect(()=>{void load()},[load]);
 const selected=rows.find(row=>row.id===id);
 useEffect(()=>{if(!selected)return;
 setTrial(selected.trialDays);setPercent(String(selected.commissionBps/100));setMonthly(selected.monthlyFeeUzs);setConnection(selected.connectionFeeUzs);setMonths(selected.contractMonths);
 setRenewRate(String(selected.commissionBps/100));setRenewMonthly(selected.monthlyFeeUzs);setRenewConnection(selected.connectionFeeUzs);setRenewMonths(selected.contractMonths);
},[selected?.id,selected?.trialDays,selected?.commissionBps,selected?.monthlyFeeUzs,selected?.connectionFeeUzs,selected?.contractMonths]);
 const shown=useMemo(()=>rows.filter(row=>{
  const left=daysLeft(row.trialEndsAt);
  return row.name.toLowerCase().includes(query.toLowerCase())&&
   (filter==='all'||filter==='upcoming'&&row.trialDays>0&&left!==null&&left>=0&&left<=7||
   filter==='expired'&&row.trialDays>0&&left!==null&&left<0||
   filter==='unconfirmed'&&row.activatedAt!==null&&!row.consentConfirmedAt);
 }),[rows,query,filter]);
 const upcoming=rows.filter(row=>{const d=daysLeft(row.trialEndsAt);return row.trialDays>0&&d!==null&&d>=0&&d<=7;});
 const expired=rows.filter(row=>{const d=daysLeft(row.trialEndsAt);return row.trialDays>0&&d!==null&&d<0;});
 const activeTrials=rows.filter(row=>{const d=daysLeft(row.trialEndsAt);return row.active&&row.trialDays>0&&d!==null&&d>0;});
 const awaiting=rows.filter(row=>row.activatedAt&&!row.consentConfirmedAt);
 const selectedRenewals=renewals.filter(r=>r.partnerId===id);
 const latestRenewal=selectedRenewals[0];
 const status=(row:Row)=>{
  if(!row.activatedAt)return t.pending;
  if(!row.active)return t.suspended;
  if(!row.consentConfirmedAt)return t.awaiting;
  const left=daysLeft(row.trialEndsAt);
  return row.trialDays>0&&left!==null&&left>0?t.freeStatus:t.paidStatus;
 };
 async function propose(){
  if(!canEdit||!selected?.activatedAt||saving)return;
  const p=Number(renewRate);
  if(!Number.isFinite(p)||p<0||p>100||!Number.isInteger(p*100)){setError(t.error);return}
  setSaving(true);setError('');setNotice('');
  try{
   const response=await fetch('/api/admin/partner-renewals',{method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({partnerId:id,commissionBps:Math.round(p*100),monthlyFeeUzs:renewMonthly,
     connectionFeeUzs:renewConnection,contractMonths:renewMonths})});
   if(!response.ok)throw Error(t.error);
   setNotice(t.renewSaved);await load();
  }catch{setError(t.error)}finally{setSaving(false)}
 }

 async function checkReminders(){
  if(!canEdit||checkingReminders)return;
  setCheckingReminders(true);setError('');setNotice('');
  try{
   const response=await fetch('/api/admin/partner-notifications',{method:'POST',credentials:'same-origin',headers:{'X-BQ-Admin':'1'}});
   if(!response.ok)throw Error(t.error);
   const data=await response.json() as {inserted:number};
   setNotice(locale==='ru'?'Проверено. Новых уведомлений: '+data.inserted:locale==='uz'?'Tekshirildi. Yangi eslatmalar: '+data.inserted:'Checked. New reminders: '+data.inserted);
   await load();
  }catch{setError(t.error)}finally{setCheckingReminders(false)}
 }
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
  {(upcoming.length+expired.length)>0?<div className="bq-terms-alert" role="status"><AlertTriangle size={20}/><div><strong>{upcoming.length} · {t.upcoming} / {expired.length} · {t.expired}</strong><p>{t.notice}</p></div></div>:
   <p className="bq-terms-quiet"><CheckCircle2 size={17}/>{t.quiet}</p>}
  <section className="bq-terms-card bq-terms-reminders">
   <div className="bq-terms-reminders-head">
    <h2>{locale==='ru'?'Журнал уведомлений':locale==='uz'?'Eslatmalar tarixi':'Reminder history'}</h2>
    {canEdit&&<button type="button" className="bq-terms-reminders-refresh" onClick={()=>void checkReminders()} disabled={checkingReminders}>
     <RefreshCw size={15}/>{locale==='ru'?'Проверить сроки':locale==='uz'?'Muddatlarni tekshirish':'Check deadlines'}</button>}
   </div>
   <p className="bq-terms-footnote">{locale==='ru'?'Уведомления внутри панели сохраняются без повторов. SMS/Telegram пока не отправляются.':locale==='uz'?'Panel ichidagi eslatmalar takrorlanmaydi. SMS/Telegram hali yuborilmaydi.':'In-app events are deduplicated; external messaging is not enabled.'}</p>
   {reminders.length===0?<p className="bq-terms-empty">{locale==='ru'?'Уведомлений пока нет':locale==='uz'?'Hozircha eslatma yo‘q':'No reminders yet'}</p>:
    <div className="bq-terms-reminder-list">{reminders.slice(0,12).map(n=><div key={n.id}>
     <strong>{n.partnerName}</strong><span>{n.eventType.replaceAll('_',' ')} · {dateLabel(n.deadlineAt,locale)}</span>
    </div>)}</div>}
  </section>
  <div className="bq-terms-grid">
   <section className="bq-terms-card">
    <div className="bq-terms-search"><Search size={17}/><input placeholder={t.search} aria-label={t.search} value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <div className="bq-terms-filters">{(['all','upcoming','expired','unconfirmed'] as const).map(k=><button key={k} type="button" className={filter===k?'selected':''} onClick={()=>setFilter(k)}>{t[k]}</button>)}</div>
    {loading?<p>...</p>:shown.length===0?<p className="bq-terms-empty">{t.noData}</p>:shown.map(row=>{
     const left=daysLeft(row.trialEndsAt);
     return <button key={row.id} type="button" className={'bq-terms-partner'+(id===row.id?' selected':'')} onClick={()=>setId(row.id)}>
       <strong>{row.name}</strong><small>{row.kind} · {row.city}</small>
       <span>{row.trialDays===0?t.noTrial:left===null?t.pending:left<0?t.ended:left<=7?t.due+': '+left+' '+t.days:t.running+' · '+left+' '+t.days}</span>
       <span style={{color:row.consentConfirmedAt?'#31834a':'#9b5d18'}}>{status(row)}</span>
       {renewals.some(r=>r.partnerId===row.id&&r.status==='pending')&&<span>{t.renewPending}</span>}
      </button>;
    })}
   </section>
   <section className="bq-terms-card bq-terms-editor">
    <h2>{t.terms}</h2>
    {selected?<><h3>{selected.name}</h3>
      <p className="bq-terms-status">{selected.trialDays===0?t.noTrial:selected.trialEndsAt?t.expires+': '+dateLabel(selected.trialEndsAt,locale):t.notStarted}</p>
      <p className="bq-terms-current-status"><strong>{t.contractStatus}:</strong> {status(selected)}</p>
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
      {selected.activatedAt&&<section className="bq-terms-renewal">
        <h3>{t.renewTitle}</h3>
        <p className="bq-terms-footnote">{t.renewHint}</p>
        {canEdit&&<div className="bq-terms-fields">
          <label>{t.commission}<input type="number" min="0" max="100" step="0.01" value={renewRate} onChange={e=>setRenewRate(e.target.value)}/></label>
          <label>{t.monthly}<input type="text" inputMode="numeric" value={renewMonthly} onChange={e=>setRenewMonthly(e.target.value)}/></label>
          <label>{t.connection}<input type="text" inputMode="numeric" value={renewConnection} onChange={e=>setRenewConnection(e.target.value)}/></label>
          <label>{t.duration}<input type="number" min="1" max="60" value={renewMonths} onChange={e=>setRenewMonths(Number(e.target.value))}/></label>
         </div>}
        {canEdit&&<button className="bq-terms-save" type="button" disabled={saving} onClick={()=>void propose()}><RefreshCw size={17}/>{t.renewButton}</button>}
        {latestRenewal&&<p className="bq-terms-footnote">{t.renewStatus}: {latestRenewal.status==='pending'?t.renewPending:latestRenewal.status==='accepted'?t.renewAccepted:latestRenewal.status==='declined'?t.renewDeclined:t.renewSuperseded}</p>}
       </section>}
     </>:<p>{t.select}</p>}
    {error&&<p role="alert" className="bq-terms-error">{error}</p>}
    {notice&&<p role="status" className="bq-terms-notice"><CheckCircle2 size={16}/>{notice}</p>}
   </section>
  </div>
 </main>;
}
