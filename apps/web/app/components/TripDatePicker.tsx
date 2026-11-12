'use client';

import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {CalendarDays,Check,ChevronLeft,ChevronRight,X} from 'lucide-react';
import {T,useLanguage,translate} from './Language';

type Locale='uz'|'ru'|'en';
type Props={value:string;min:string;onChange:(date:string)=>void};
const BCP47:Record<Locale,string>={uz:'uz-UZ',ru:'ru-RU',en:'en-US'};
const WEEKDAYS:Record<Locale,string[]>={uz:['Du','Se','Ch','Pa','Ju','Sh','Ya'],ru:['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],en:['Mon','Tue','Wed','Thu','Fri','Sat','Sun']};

function parseISO(value:string):Date{
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
 if(!match)return new Date(Date.UTC(2026,0,1));
 const [year,month,day]=match.slice(1).map(Number);
 return new Date(Date.UTC(year,month-1,day));
}
function iso(date:Date){return date.getUTCFullYear()+'-'+String(date.getUTCMonth()+1).padStart(2,'0')+'-'+String(date.getUTCDate()).padStart(2,'0')}
function addMonth(month:string,delta:number){const d=parseISO(month+'-01');return iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+delta,1))).slice(0,7)}
function addDay(day:string,delta:number){const d=parseISO(day);d.setUTCDate(d.getUTCDate()+delta);return iso(d)}
function displayDate(value:string,locale:Locale,style:'short'|'long'='short'){
 if(!/^(\d{4})-(\d{2})-(\d{2})$/.test(value))return translate('intercity.chooseDate',locale);
 return new Intl.DateTimeFormat(BCP47[locale],{timeZone:'UTC',day:'numeric',month:style==='short'?'short':'long',year:style==='long'?'numeric':undefined}).format(parseISO(value));
}
export default function TripDatePicker({value,min,onChange}:Props){
 const {locale}=useLanguage();
 const [open,setOpen]=useState(false);
 const [mounted,setMounted]=useState(false);
 const [month,setMonth]=useState(min.slice(0,7));
 const closeRef=useRef<HTMLButtonElement>(null);
 const max=useMemo(()=>addDay(min,365),[min]);
 const firstMonth=min.slice(0,7),lastMonth=max.slice(0,7);
 const isCustom=!!value&&value!==min&&value!==addDay(min,1);
 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{
  if(!open)return;
  setMonth(value&&value>=min&&value<=max?value.slice(0,7):min.slice(0,7));
  const oldOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  function keydown(event:KeyboardEvent){if(event.key==='Escape')setOpen(false)}
  window.addEventListener('keydown',keydown);
  closeRef.current?.focus();
  return()=>{document.body.style.overflow=oldOverflow;window.removeEventListener('keydown',keydown)};
 },[open,min,value,max]);
 const cells=useMemo(()=>{
  const first=parseISO(month+'-01');
  const offset=(first.getUTCDay()+6)%7;
  const count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  return Array.from({length:Math.ceil((offset+count)/7)*7},(_,index)=>{
   const day=index-offset+1;
   return day>0&&day<=count?iso(new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),day))):'';
  });
 },[month]);
 const title=new Intl.DateTimeFormat(BCP47[locale],{timeZone:'UTC',month:'long',year:'numeric'}).format(parseISO(month+'-01'));
 const choose=(next:string)=>{onChange(next);setOpen(false)};
 return <>
  <button type="button" className={'bq-taxi-date-open'+(isCustom?' is-selected':'')} onClick={()=>setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-label={translate('intercity.chooseDate',locale)}>
   <CalendarDays size={18}/><span>{isCustom?displayDate(value,locale):translate('intercity.chooseDate',locale)}</span><ChevronRight size={15}/>
  </button>
  {open&&mounted&&createPortal(
   <div className="bq-date-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
    <section className="bq-date-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-date-title">
     <header className="bq-date-header">
      <div><h2 id="bq-date-title"><T k="calendar.title"/></h2><p><T k="calendar.hint"/></p></div>
      <button ref={closeRef} type="button" className="bq-date-close" onClick={()=>setOpen(false)} aria-label={translate('settings.close',locale)}><X size={20}/></button>
     </header>
     <div className="bq-date-monthbar">
      <button type="button" onClick={()=>setMonth(m=>addMonth(m,-1))} disabled={month<=firstMonth} aria-label={translate('calendar.prev',locale)}><ChevronLeft size={21}/></button>
      <strong aria-live="polite">{title}</strong>
      <button type="button" onClick={()=>setMonth(m=>addMonth(m,1))} disabled={month>=lastMonth} aria-label={translate('calendar.next',locale)}><ChevronRight size={21}/></button>
     </div>
     <div className="bq-date-weekdays" aria-hidden="true">{WEEKDAYS[locale].map((day,i)=><span key={i}>{day}</span>)}</div>
     <div className="bq-date-grid" role="group" aria-label={title}>
      {cells.map((date,index)=>{
       const disabled=!date||date<min||date>max;
       return date?<button type="button" key={date} className={'bq-date-day'+(date===value?' is-selected':'')+(date===min?' is-today':'')} disabled={disabled} aria-pressed={date===value} aria-label={displayDate(date,locale,'long')} onClick={()=>choose(date)}><span>{parseISO(date).getUTCDate()}</span>{date===value&&<Check size={10}/>}</button>:<span key={'blank-'+index} className="bq-date-blank"/>;
      })}
     </div>
     <div className="bq-date-actions">
      <button type="button" onClick={()=>choose(min)}><T k="intercity.today"/></button>
      <button type="button" onClick={()=>choose(addDay(min,1))}><T k="intercity.tomorrow"/></button>
     </div>
     <p className="bq-date-note"><T k="calendar.limit"/></p>
    </section>
   </div>,document.body
  )}
 </>;
}
