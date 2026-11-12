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
 const updateArea=(value:string)=>{setArea(value);setChecked(false);try{localStorage.setItem('birqadam-taxi-city',value)}catch{}};
 return <div className="bq-city-taxi">
  <p className="bq-city-taxi-lead"><T k="taxi.city.subtitle"/></p>
  <section className="bq-city-taxi-form" aria-label={translate('taxi.city.mode',locale)}>
   <RegionLocationPicker value={area} onChange={updateArea} label={translate('taxi.city.area',locale)} placeholder={translate('location.choose',locale)}/>
   <div className="bq-city-taxi-addresses">
    <label className="bq-city-taxi-address" htmlFor="bq-city-pickup">
     <span className="bq-city-taxi-address-icon is-from"><MapPin size={17}/></span>
     <span><strong><T k="intercity.from"/></strong><input id="bq-city-pickup" type="text" autoComplete="off" maxLength={140} value={pickup} placeholder={translate('taxi.city.pickupPlaceholder',locale)} onChange={e=>{setPickup(e.target.value);setChecked(false)}}/></span>
    </label>
    <div className="bq-city-taxi-address-divider"/>
    <label className="bq-city-taxi-address" htmlFor="bq-city-dropoff">
     <span className="bq-city-taxi-address-icon is-to"><MapPin size={17}/></span>
     <span><strong><T k="intercity.to"/></strong><input id="bq-city-dropoff" type="text" autoComplete="off" maxLength={140} value={dropoff} placeholder={translate('taxi.city.dropoffPlaceholder',locale)} onChange={e=>{setDropoff(e.target.value);setChecked(false)}}/></span>
    </label>
   </div>
   <div className="bq-city-taxi-count">
    <span><Users size={18}/><T k="intercity.passengers"/></span>
    <div role="group" aria-label={translate('intercity.passengers',locale)}>
     <button type="button" aria-label={translate('intercity.minusPassenger',locale)} disabled={passengers===1} onClick={()=>{setPassengers(n=>Math.max(1,n-1));setChecked(false)}}>−</button>
     <strong>{passengers}</strong>
     <button type="button" aria-label={translate('intercity.plusPassenger',locale)} disabled={passengers===4} onClick={()=>{setPassengers(n=>Math.min(4,n+1));setChecked(false)}}>+</button>
    </div>
   </div>
   <button type="button" className="bq-city-taxi-find" disabled={!valid} onClick={()=>setChecked(true)}><Search size={19}/><T k="taxi.city.check"/></button>
  </section>
  {checked?<section className="bq-city-taxi-status" role="status">
   <span className="bq-city-taxi-status-icon"><Info size={23}/></span>
   <strong><T k="taxi.city.notAvailableTitle"/></strong>
   <p><T k="taxi.city.notAvailableBody"/></p>
   <div><MapPin size={15}/>{placeFor(area)?placeLabel(placeFor(area)!,locale):''}<ArrowRight size={14}/>{pickup.trim()} → {dropoff.trim()}</div>
  </section>:<section className="bq-city-taxi-intro">
   <span className="bq-city-taxi-status-icon"><MapPin size={22}/></span>
   <h2><T k="taxi.city.readyTitle"/></h2>
   <p><T k="taxi.city.readyHint"/></p>
  </section>}
  <p className="bq-city-taxi-disclaimer"><Info size={15}/><T k="taxi.city.disclaimer"/></p>
 </div>;
}
