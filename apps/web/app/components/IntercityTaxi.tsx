'use client';

import {useEffect,useMemo,useState} from 'react';
import {ArrowDownUp,CalendarDays,CarFront,ChevronDown,Info,MapPin,Phone,Search,Users} from 'lucide-react';
import {CITIES,isCity} from '../lib/cities';
import {useCity} from './CityProvider';
import {useLanguage,translate,T} from './Language';
import SettingsMenu from './SettingsMenu';

type Locale='uz'|'ru'|'en';
type Location={id:string;uz:string;ru:string;en:string};
type Trip={id:string;name:string;initials:string;vehicle:string;departure:string;arrival:string;price:number;seats:number};
type SortBy='time'|'price';
const locations:Location[]=[
 {id:'asaka',uz:'Asaka tumani',ru:'Асакинский район',en:'Asaka district'},
 {id:'andijon',uz:'Andijon shahri',ru:'Андижан',en:'Andijan'},
 ...CITIES.filter(c=>c.value!=='Andijon').map(c=>({id:'city:'+c.value,uz:c.uz,ru:c.ru,en:c.en}))
];
const sampleTrips:Trip[]=[
 {id:'rustam',name:'Rustam aka',initials:'RA',vehicle:'cobalt',departure:'07:30',arrival:'08:10',price:25000,seats:3},
 {id:'sherzod',name:'Sherzod',initials:'SH',vehicle:'nexia',departure:'09:00',arrival:'09:40',price:25000,seats:1},
 {id:'dilshod',name:'Dilshod T.',initials:'DT',vehicle:'gentra',departure:'10:15',arrival:'10:55',price:23000,seats:4},
 {id:'akmal',name:'Akmal',initials:'AK',vehicle:'cobaltSilver',departure:'11:00',arrival:'11:40',price:25000,seats:0}
];
function tashkentDay(offset=0){
 const d=new Date(Date.now()+offset*86400000);
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tashkent',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 return [parts.year,parts.month,parts.day].join('-');
}
function localizedPlace(id:string,locale:Locale){return locations.find(x=>x.id===id)?.[locale]||id}

export default function IntercityTaxi(){
 const {city}=useCity();
 const {locale}=useLanguage();
 const [from,setFrom]=useState('asaka');
 const [to,setTo]=useState('andijon');
 const [date,setDate]=useState('');
 const [passengers,setPassengers]=useState(1);
 const [sort,setSort]=useState<SortBy>('time');
 const [filtersOpen,setFiltersOpen]=useState(false);
 const [showAll,setShowAll]=useState(true);
 useEffect(()=>{
  setDate(tashkentDay());
  try{
   const district=localStorage.getItem('birqadam-district')||'';
   if(city==='Andijon'){setFrom(district==='Asaka tumani'?'asaka':'andijon');setTo(district==='Asaka tumani'?'andijon':'city:Toshkent')}
   else if(isCity(city)){setFrom('city:'+city);setTo('andijon');}
  }catch{}
 },[city]);
 const today=tashkentDay(), tomorrow=tashkentDay(1);
 const examplesRoute=from==='asaka'&&to==='andijon'&&date===today;
 const shownTrips=useMemo(()=>{
  if(!examplesRoute)return [];
  return sampleTrips
   .filter(t=>showAll||t.seats>=passengers)
   .slice()
   .sort((a,b)=>sort==='price'?(a.price-b.price)||(a.departure.localeCompare(b.departure)):a.departure.localeCompare(b.departure));
 },[examplesRoute,passengers,sort,showAll]);
 const price=(amount:number)=>new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ').format(amount);
 const updateFrom=(next:string)=>{setFrom(next);if(next===to)setTo(from)};
 const updateTo=(next:string)=>{setTo(next);if(next===from)setFrom(to)};
 const swap=()=>{setFrom(to);setTo(from)};
 const seatsText=(seats:number)=>seats===0?translate('intercity.noSeats',locale):translate('intercity.seatCount',locale).replace('{count}',String(seats));

 return <div className="bq-intercity">
  <header className="bq-intercity-heading">
   <div>
    <h1><T k="figma.intercity"/></h1>
    <p><T k="intercity.subtitle"/></p>
   </div>
   <SettingsMenu compact/>
  </header>
  <div className="bq-intercity-route" aria-label={translate('intercity.route',locale)}>
   <div className="bq-intercity-route-line">
    <span className="bq-intercity-route-dot is-origin" aria-hidden="true"/>
    <label htmlFor="intercity-from"><T k="intercity.from"/></label>
    <select id="intercity-from" value={from} onChange={e=>updateFrom(e.target.value)} aria-label={translate('intercity.from',locale)}>
     {locations.map(loc=><option key={loc.id} value={loc.id}>{loc[locale]}</option>)}
    </select>
   </div>
   <button type="button" className="bq-intercity-swap" onClick={swap} aria-label={translate('intercity.swap',locale)}><ArrowDownUp size={19}/></button>
   <div className="bq-intercity-route-divider"/>
   <div className="bq-intercity-route-line">
    <span className="bq-intercity-route-dot is-destination" aria-hidden="true"/>
    <label htmlFor="intercity-to"><T k="intercity.to"/></label>
    <select id="intercity-to" value={to} onChange={e=>updateTo(e.target.value)} aria-label={translate('intercity.to',locale)}>
     {locations.map(loc=><option key={loc.id} value={loc.id}>{loc[locale]}</option>)}
    </select>
   </div>
  </div>

  <div className="bq-intercity-filter-scroll" aria-label={translate('intercity.filters',locale)}>
   <button type="button" className={date===today?'is-selected':''} onClick={()=>setDate(today)}><T k="intercity.today"/></button>
   <button type="button" className={date===tomorrow?'is-selected':''} onClick={()=>setDate(tomorrow)}><T k="intercity.tomorrow"/></button>
   <label className={'bq-intercity-date'+(date!==today&&date!==tomorrow?' is-selected':'')}>
    <CalendarDays size={15} aria-hidden="true"/>
    <span>{date!==today&&date!==tomorrow?date:translate('intercity.chooseDate',locale)}</span>
    <input type="date" min={today} value={date||today} onChange={e=>setDate(e.target.value)} aria-label={translate('intercity.chooseDate',locale)}/>
   </label>
   <button className="bq-intercity-passenger-trigger" type="button" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(v=>!v)}><Users size={15}/>{passengers} <T k="intercity.personShort"/><ChevronDown size={14}/></button>
  </div>
  {filtersOpen&&<div className="bq-intercity-passengers" role="group" aria-label={translate('intercity.passengers',locale)}>
   <span><T k="intercity.passengers"/></span>
   <div>{[1,2,3,4].map(num=><button type="button" key={num} aria-pressed={passengers===num} onClick={()=>{setPassengers(num);setFiltersOpen(false)}}>{num}</button>)}</div>
  </div>}

  <div className="bq-intercity-results-heading">
   <div>
    <strong>{examplesRoute?translate('intercity.demoCount',locale).replace('{count}',String(shownTrips.length)):translate('intercity.noTripsTitle',locale)}</strong>
    <span className="bq-intercity-route-summary"><MapPin size={12}/>{localizedPlace(from,locale)} → {localizedPlace(to,locale)}</span>
   </div>
   <label><span><T k="intercity.sort"/></span>
    <select value={sort} onChange={e=>setSort(e.target.value as SortBy)}>
     <option value="time">{translate('intercity.sortTime',locale)}</option>
     <option value="price">{translate('intercity.sortPrice',locale)}</option>
    </select>
   </label>
  </div>

  <div className="bq-intercity-demo-notice" role="status"><Info size={17} aria-hidden="true"/><p><T k="intercity.demoNotice"/></p></div>

  {examplesRoute&&<div className="bq-intercity-show-all">
   <label><input type="checkbox" checked={showAll} onChange={e=>setShowAll(e.target.checked)}/><span><T k="intercity.showUnavailable"/></span></label>
  </div>}
  {shownTrips.length>0?<div className="bq-intercity-trip-list">
   {shownTrips.map(trip=>{
    const hasSeats=trip.seats>=passengers;
    return <article className={'bq-intercity-trip'+(hasSeats?'':' is-unavailable')} key={trip.id}>
     <div className="bq-intercity-trip-primary">
      <div><strong>{trip.departure} – {trip.arrival}</strong><small><T k="intercity.routeDetails"/></small></div>
      <div className="bq-intercity-trip-price"><strong>{price(trip.price)} <T k="intercity.currency"/></strong><span className={hasSeats?'has-seats':''}>{seatsText(trip.seats)}</span></div>
     </div>
     <div className="bq-intercity-trip-driver">
      <span className="bq-intercity-avatar">{trip.initials}</span>
      <div className="bq-intercity-trip-driver-name"><strong>{trip.name}</strong><small><T k={('intercity.vehicle.'+trip.vehicle) as any}/></small></div>
      <button type="button" disabled title={translate('intercity.demoNotice',locale)}><Phone size={17}/><T k="intercity.call"/></button>
     </div>
    </article>;
   })}
  </div>:<div className="bq-intercity-empty">
   <span className="bq-intercity-empty-icon"><Search size={28} aria-hidden="true"/></span>
   <h2><T k="intercity.emptyTitle"/></h2>
   <p><T k="intercity.emptySubtitle"/></p>
   <div className="bq-intercity-empty-actions"><button type="button" onClick={()=>{setFrom('asaka');setTo('andijon');setDate(today);setPassengers(1);setShowAll(true)}}><T k="intercity.viewExample"/></button></div>
  </div>}
  <p className="bq-intercity-footer"><CarFront size={16}/><T k="intercity.footer"/></p>
 </div>;
}
