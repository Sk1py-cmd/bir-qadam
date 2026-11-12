'use client';
import {useEffect,useMemo,useState} from 'react';
import {ArrowDownUp,CalendarDays,Check,ChevronDown,Info,MapPin,Phone,Search,Users} from 'lucide-react';
import {placeFor,placeLabel} from '../lib/uzbekistan-locations';
import {useLanguage,translate,T} from './Language';
import RegionLocationPicker from './RegionLocationPicker';

type SortBy='time'|'price';
type Trip={id:string;name:string;initials:string;vehicle:string;departure:string;arrival:string;price:number;seats:number};
const sampleTrips:Trip[]=[
 {id:'rustam',name:'Rustam aka',initials:'RA',vehicle:'cobalt',departure:'07:30',arrival:'08:10',price:25000,seats:3},
 {id:'sherzod',name:'Sherzod',initials:'SH',vehicle:'nexia',departure:'09:00',arrival:'09:40',price:25000,seats:1},
 {id:'dilshod',name:'Dilshod T.',initials:'DT',vehicle:'gentra',departure:'10:15',arrival:'10:55',price:23000,seats:4},
 {id:'akmal',name:'Akmal',initials:'AK',vehicle:'cobaltSilver',departure:'11:00',arrival:'11:40',price:25000,seats:0}
];
const ASAKA='UZB001D005';
const ANDIJON='UZB001D014';
function tashkentDay(offset=0){
 const d=new Date(Date.now()+offset*86400000);
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tashkent',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 return [parts.year,parts.month,parts.day].join('-');
}
export default function IntercityTaxi(){
 const {locale}=useLanguage();
 const [from,setFrom]=useState('');
 const [to,setTo]=useState('');
 const [date,setDate]=useState('');
 const [passengers,setPassengers]=useState(1);
 const [sort,setSort]=useState<SortBy>('time');
 const [sortOpen,setSortOpen]=useState(false);
 const [searched,setSearched]=useState(false);
 const [demoMode,setDemoMode]=useState(false);
 const [swapped,setSwapped]=useState(false);
 const today=tashkentDay(),tomorrow=tashkentDay(1);
 useEffect(()=>{
  setDate(tashkentDay());
  try{
   const selected=localStorage.getItem('birqadam-selected-place')||'';
   if(placeFor(selected)&&selected!==ANDIJON)setFrom(selected);
  }catch{}
 },[]);
 useEffect(()=>{
  if(!sortOpen)return;
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setSortOpen(false)};
  window.addEventListener('keydown',key);
  return()=>window.removeEventListener('keydown',key);
 },[sortOpen]);
 const onChangeRoute=(which:'from'|'to',next:string)=>{
  if(which==='from'){if(next===to)setTo(from);setFrom(next)}
  else{if(next===from)setFrom(to);setTo(next)}
  setSearched(false);setDemoMode(false);
 };
 const changeDate=(value:string)=>{setDate(value);setSearched(false);setDemoMode(false)};
 const searchTrips=()=>{setDemoMode(false);setSearched(true);setSortOpen(false)};
 const viewExample=()=>{setFrom(ASAKA);setTo(ANDIJON);setDate(today);setPassengers(1);setDemoMode(true);setSearched(true)};
 const sampleRoute=demoMode&&from===ASAKA&&to===ANDIJON&&date===today;
 const trips=useMemo(()=>sampleRoute?sampleTrips.slice().sort((a,b)=>sort==='price'?(a.price-b.price)||a.departure.localeCompare(b.departure):a.departure.localeCompare(b.departure)):[],[sampleRoute,sort]);
 const money=(amount:number)=>new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ').format(amount);
 const seatsText=(seats:number)=>seats===0?translate('intercity.noSeats',locale):seats<passengers?translate('intercity.notEnoughSeats',locale):translate('intercity.seatCount',locale).replace('{count}',String(seats));
 const currentSort=sort==='time'?'intercity.sortTime':'intercity.sortPrice';
 return <div className="bq-intercity bq-taxi-v2">
  <div className="bq-taxi-section-label"><span className="bq-taxi-step">01</span><T k="taxi.intercity.routeTitle"/></div>
  <section className="bq-taxi-search-card" aria-label={translate('intercity.route',locale)}>
   <div className="bq-taxi-search-fields">
    <RegionLocationPicker value={from} onChange={id=>onChangeRoute('from',id)} label={translate('intercity.from',locale)} exclude={to}/>
    <div className="bq-taxi-search-divider"/>
    <RegionLocationPicker value={to} onChange={id=>onChangeRoute('to',id)} label={translate('intercity.to',locale)} exclude={from}/>
    <button type="button" className={"bq-intercity-swap"+(swapped?" is-swapped":"")} onClick={()=>{setFrom(to);setTo(from);setSearched(false);setDemoMode(false);setSwapped(v=>!v)}} aria-label={translate('intercity.swap',locale)}><ArrowDownUp size={20}/></button>
   </div>
   <div className="bq-taxi-search-filters">
    <div className="bq-taxi-date-choices" aria-label={translate('intercity.chooseDate',locale)}>
     <button type="button" aria-pressed={date===today} onClick={()=>changeDate(today)}><T k="intercity.today"/></button>
     <button type="button" aria-pressed={date===tomorrow} onClick={()=>changeDate(tomorrow)}><T k="intercity.tomorrow"/></button>
     <label className={'bq-taxi-date-custom'+(date&&date!==today&&date!==tomorrow?' is-selected':'')}>
      <CalendarDays size={18}/><span>{date&&date!==today&&date!==tomorrow?date:translate('intercity.chooseDate',locale)}</span>
      <input type="date" min={today} value={date||today} aria-label={translate('intercity.chooseDate',locale)} onChange={e=>changeDate(e.target.value)}/>
     </label>
    </div>
    <div className="bq-taxi-passengers">
     <span><Users size={17}/><T k="intercity.passengers"/></span>
     <div role="group" aria-label={translate('intercity.passengers',locale)}>
      <button type="button" onClick={()=>{setPassengers(p=>Math.max(1,p-1));setSearched(false);setDemoMode(false)}} disabled={passengers===1} aria-label={translate('intercity.minusPassenger',locale)}>−</button>
      <strong key={passengers} className="bq-taxi-number-pop">{passengers}</strong>
      <button type="button" onClick={()=>{setPassengers(p=>Math.min(8,p+1));setSearched(false);setDemoMode(false)}} disabled={passengers===8} aria-label={translate('intercity.plusPassenger',locale)}>+</button>
     </div>
    </div>
   </div>
   <button type="button" className="bq-taxi-find" onClick={searchTrips} disabled={!from||!to||from===to||!date}>
    <Search size={19}/><T k="intercity.findTrips"/><ArrowDownUp className="bq-taxi-button-arrow" size={18}/>
   </button>
  </section>

  {!searched?<div className="bq-taxi-welcome">
   <div className="bq-taxi-welcome-icon"><MapPin size={23}/></div>
   <strong><T k="intercity.readyTitle"/></strong>
   <p><T k="intercity.readyHint"/></p>
  </div>:<section className="bq-taxi-search-results">
   <header className="bq-intercity-results-heading">
    <div><strong>{sampleRoute?translate('intercity.demoCount',locale).replace('{count}',String(trips.length)):translate('intercity.noTripsTitle',locale)}</strong>
     <span className="bq-intercity-route-summary"><MapPin size={13}/>{placeFor(from)?placeLabel(placeFor(from)!,locale):from} → {placeFor(to)?placeLabel(placeFor(to)!,locale):to}</span>
    </div>
    {sampleRoute&&<div className="bq-taxi-sort-wrap">
     <button type="button" className="bq-taxi-sort-trigger" onClick={()=>setSortOpen(o=>!o)} aria-expanded={sortOpen} aria-haspopup="true" aria-label={translate('intercity.sort',locale)}><span><T k={currentSort}/></span><ChevronDown size={16}/></button>
     {sortOpen&&<div className="bq-taxi-sort-popover" role="group" aria-label={translate('intercity.sort',locale)}>
      {(['time','price'] as const).map(option=><button type="button" key={option} aria-pressed={sort===option} onClick={()=>{setSort(option);setSortOpen(false)}}>
       <span><T k={option==='time'?'intercity.sortTime':'intercity.sortPrice'}/></span>{sort===option&&<Check size={17}/>}
      </button>)}
     </div>}
    </div>}
   </header>
   <p className="bq-taxi-demo-label"><Info size={15}/><T k={sampleRoute?'intercity.demoShort':'intercity.noDriversYet'}/></p>
   {trips.length>0?<div className="bq-intercity-trip-list">{trips.map((trip,index)=>{
    const available=trip.seats>=passengers;
    return <article key={trip.id} className={'bq-intercity-trip'+(available?'':' is-unavailable')} style={{animationDelay:`${index*65}ms`}}>
     <div className="bq-intercity-trip-primary">
      <div><strong>{trip.departure} – {trip.arrival}</strong><small><T k="intercity.routeDetails"/></small></div>
      <div className="bq-intercity-trip-price"><strong>{money(trip.price)} <T k="intercity.currency"/></strong><span className={available?'has-seats':'is-full'}>{seatsText(trip.seats)}</span></div>
     </div>
     <div className="bq-intercity-trip-driver">
      <span className="bq-intercity-avatar">{trip.initials}</span>
      <div className="bq-intercity-trip-driver-name"><strong>{trip.name}</strong><small><T k={('intercity.vehicle.'+trip.vehicle) as any}/></small></div>
      <button type="button" disabled title={translate('intercity.demoShort',locale)}><Phone size={16}/><T k="intercity.call"/></button>
     </div>
    </article>})}</div>:<div className="bq-intercity-empty">
    <span className="bq-intercity-empty-icon"><Search size={27}/></span><h2><T k="intercity.emptyTitle"/></h2>
    <p><T k="intercity.noDriversYet"/></p>
    <button type="button" className="bq-taxi-example" onClick={viewExample}><T k="intercity.viewExample"/></button>
   </div>}
  </section>}
 </div>;
}
