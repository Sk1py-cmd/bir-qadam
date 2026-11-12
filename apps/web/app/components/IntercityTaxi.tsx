'use client';
import {useEffect,useState} from 'react';
import {ArrowDownUp,ArrowRight,Info,MapPin,Search,Users} from 'lucide-react';
import TripDatePicker from './TripDatePicker';
import {placeFor,placeLabel} from '../lib/uzbekistan-locations';
import {useLanguage,translate,T} from './Language';
import RegionLocationPicker from './RegionLocationPicker';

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
 const [searched,setSearched]=useState(false);
 const [swapped,setSwapped]=useState(false);
 const today=tashkentDay();
 useEffect(()=>{
  setDate(tashkentDay());
  try{
   const selected=localStorage.getItem('birqadam-selected-place')||'';
   if(placeFor(selected))setFrom(selected);
  }catch{}
 },[]);
 const changeRoute=(which:'from'|'to',next:string)=>{
  if(which==='from'){
   if(next===to)setTo(from);
   setFrom(next);
  }else{
   if(next===from)setFrom(to);
   setTo(next);
  }
  setSearched(false);
 };
 const changeDate=(next:string)=>{setDate(next);setSearched(false)};
 const valid=!!from&&!!to&&from!==to&&!!date&&date>=today;
 const swap=()=>{
  setFrom(to);setTo(from);setSearched(false);setSwapped(v=>!v);
 };
 const routeLabel=(id:string)=>{const p=placeFor(id);return p?placeLabel(p,locale):''};
 return <div className="bq-intercity bq-v3-intercity">
  <div className="bq-v3-section-heading">
   <strong><T k="taxi.v3.routeHeading"/></strong>
   <span><T k="taxi.v3.intercityRouteHint"/></span>
  </div>
  <section className="bq-taxi-search-card bq-v3-card" aria-label={translate('intercity.route',locale)}>
   <div className="bq-v3-intercity-route">
    <div className="bq-v3-picker-row">
     <span className="bq-v3-pin bq-v3-pin-from" aria-hidden="true"/>
     <RegionLocationPicker value={from} onChange={id=>changeRoute('from',id)} label={translate('intercity.from',locale)} exclude={to} placeholder={translate('taxi.v3.chooseOrigin',locale)}/>
    </div>
    <div className="bq-v3-route-rule"/>
    <div className="bq-v3-picker-row">
     <span className="bq-v3-pin bq-v3-pin-to" aria-hidden="true"/>
     <RegionLocationPicker value={to} onChange={id=>changeRoute('to',id)} label={translate('intercity.to',locale)} exclude={from} placeholder={translate('taxi.v3.chooseDestination',locale)}/>
    </div>
    <button type="button" className={'bq-v3-swap'+(swapped?' is-swapped':'')} onClick={swap} aria-label={translate('intercity.swap',locale)} disabled={!from&&!to}><ArrowDownUp size={17}/></button>
   </div>
   <div className="bq-v3-details">
    <div className="bq-v3-date-field">
     <span className="bq-v3-meta-label"><T k="taxi.v3.departureDate"/></span>
     <TripDatePicker min={today} value={date} onChange={changeDate}/>
    </div>
    <div className="bq-v3-seats-field">
     <span className="bq-v3-meta-label"><Users size={14}/><T k="intercity.passengers"/></span>
     <div className="bq-v3-seat-stepper" role="group" aria-label={translate('intercity.passengers',locale)}>
      <button type="button" disabled={passengers===1} aria-label={translate('intercity.minusPassenger',locale)} onClick={()=>{setPassengers(p=>Math.max(1,p-1));setSearched(false)}}>−</button>
      <strong key={passengers} className="bq-taxi-number-pop">{passengers}</strong>
      <button type="button" disabled={passengers===8} aria-label={translate('intercity.plusPassenger',locale)} onClick={()=>{setPassengers(p=>Math.min(8,p+1));setSearched(false)}}>+</button>
     </div>
    </div>
   </div>
  </section>
  <button type="button" className="bq-v3-submit bq-taxi-find" disabled={!valid} onClick={()=>setSearched(true)}>
   <Search size={19}/><T k="intercity.findTrips"/><ArrowRight size={18} className="bq-v3-submit-arrow"/>
  </button>
  {!valid&&!searched&&<p className="bq-v3-form-hint"><T k="taxi.v3.fillRoute"/></p>}
  {searched&&<section className="bq-v3-no-results" role="status">
   <div className="bq-v3-status-icon"><Info size={19}/></div>
   <div>
    <strong><T k="taxi.v3.notLiveTitle"/></strong>
    <p><T k="taxi.v3.notLiveText"/></p>
    <small><MapPin size={13}/>{routeLabel(from)} → {routeLabel(to)}</small>
   </div>
  </section>}
  <div className="bq-v3-quiet-note"><Info size={14}/><T k="taxi.v3.intercityDisclaimer"/></div>
 </div>;
}
