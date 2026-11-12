'use client';
import {useEffect,useState} from 'react';
import {ArrowRight,Info,MapPin,Search,Users} from 'lucide-react';
import {placeFor,placeLabel} from '../lib/uzbekistan-locations';
import RegionLocationPicker from './RegionLocationPicker';
import {useLanguage,translate,T} from './Language';

export default function CityTaxi(){
 const {locale}=useLanguage();
 const [area,setArea]=useState('');
 const [pickup,setPickup]=useState('');
 const [dropoff,setDropoff]=useState('');
 const [passengers,setPassengers]=useState(1);
 const [checked,setChecked]=useState(false);
 useEffect(()=>{
  try{
   const p=localStorage.getItem('birqadam-selected-place')||'';
   const saved=localStorage.getItem('birqadam-taxi-city')||'';
   if(placeFor(saved))setArea(saved);
   else if(placeFor(p))setArea(p);
  }catch{}
 },[]);
 const valid=!!area&&pickup.trim().length>=3&&dropoff.trim().length>=3&&pickup.trim().toLowerCase()!==dropoff.trim().toLowerCase();
 const updateArea=(value:string)=>{
  setArea(value);setChecked(false);
  try{localStorage.setItem('birqadam-taxi-city',value)}catch{}
 };
 return <div className="bq-city-taxi bq-v3-city">
  <div className="bq-v3-section-heading">
   <strong><T k="taxi.v3.routeHeading"/></strong>
   <span><T k="taxi.v3.cityRouteHint"/></span>
  </div>
  <section className="bq-city-taxi-form bq-v3-card" aria-label={translate('taxi.city.mode',locale)}>
   <div className="bq-v3-region">
    <span className="bq-v3-subheading"><T k="taxi.city.area"/></span>
    <RegionLocationPicker value={area} onChange={updateArea} label={translate('taxi.city.area',locale)} placeholder={translate('location.choose',locale)}/>
   </div>
   <div className="bq-city-taxi-addresses bq-v3-route">
    <label className="bq-city-taxi-address" htmlFor="bq-city-pickup">
     <span className="bq-v3-pin bq-v3-pin-from" aria-hidden="true"/>
     <span className="bq-v3-field-copy"><small><T k="intercity.from"/></small>
      <input id="bq-city-pickup" type="text" autoComplete="street-address" maxLength={140} value={pickup} placeholder={translate('taxi.city.pickupPlaceholder',locale)} onChange={e=>{setPickup(e.target.value);setChecked(false)}}/>
     </span>
    </label>
    <div className="bq-city-taxi-address-divider"/>
    <label className="bq-city-taxi-address" htmlFor="bq-city-dropoff">
     <span className="bq-v3-pin bq-v3-pin-to" aria-hidden="true"/>
     <span className="bq-v3-field-copy"><small><T k="intercity.to"/></small>
      <input id="bq-city-dropoff" type="text" autoComplete="off" maxLength={140} value={dropoff} placeholder={translate('taxi.city.dropoffPlaceholder',locale)} onChange={e=>{setDropoff(e.target.value);setChecked(false)}}/>
     </span>
    </label>
   </div>
   <div className="bq-city-taxi-count bq-v3-passengers">
    <span><Users size={18}/><T k="intercity.passengers"/></span>
    <div role="group" aria-label={translate('intercity.passengers',locale)}>
     <button type="button" aria-label={translate('intercity.minusPassenger',locale)} disabled={passengers===1} onClick={()=>{setPassengers(n=>Math.max(1,n-1));setChecked(false)}}>−</button>
     <strong key={passengers} className="bq-taxi-number-pop">{passengers}</strong>
     <button type="button" aria-label={translate('intercity.plusPassenger',locale)} disabled={passengers===4} onClick={()=>{setPassengers(n=>Math.min(4,n+1));setChecked(false)}}>+</button>
    </div>
   </div>
  </section>
  <button type="button" className="bq-city-taxi-find bq-v3-submit" disabled={!valid} onClick={()=>setChecked(true)}>
   <Search size={19}/><T k="taxi.city.check"/><ArrowRight size={18} className="bq-v3-submit-arrow"/>
  </button>
  {!valid&&!checked&&<p className="bq-v3-form-hint"><T k="taxi.v3.fillRoute"/></p>}
  {checked&&<section className="bq-v3-no-results" role="status">
   <div className="bq-v3-status-icon"><Info size={19}/></div>
   <div>
    <strong><T k="taxi.v3.notLiveTitle"/></strong>
    <p><T k="taxi.v3.notLiveText"/></p>
    <small>{placeFor(area)?placeLabel(placeFor(area)!,locale):''} · {pickup.trim()} → {dropoff.trim()}</small>
   </div>
  </section>}
  <div className="bq-v3-quiet-note"><Info size={14}/><T k="taxi.city.disclaimer"/></div>
 </div>;
}
