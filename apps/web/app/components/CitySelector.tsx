'use client';
import {MapPin,ChevronDown} from 'lucide-react';
import {CITIES} from '../lib/cities';
import {useCity} from './CityProvider';
import {useLanguage,translate} from './Language';
export default function CitySelector({compact=false}:{compact?:boolean}){
 const {city,setCity}=useCity();
 const {locale}=useLanguage();
 return <label className={'bq-city-selector'+(compact?' is-compact':'')}>
  <MapPin size={18} strokeWidth={1.9} aria-hidden="true"/>
  <span className="bq-city-label">{translate('home.cityLabel',locale)}</span>
  <select value={city} onChange={e=>setCity(e.target.value)} aria-label={translate('home.cityLabel',locale)}>
   <option value="">{translate('catalog.allCities',locale)}</option>
   {CITIES.map(c=><option key={c.value} value={c.value}>{c[locale]}</option>)}
  </select>
  <ChevronDown size={15} aria-hidden="true"/>
 </label>;
}
