'use client';
import {useEffect,useMemo,useState} from 'react';
import {MapPin,ChevronDown,X,Search,Check} from 'lucide-react';
import {useCity} from './CityProvider';
import {useLanguage,translate} from './Language';
import {CITIES} from '../lib/cities';

const districts:Record<string,string[]>={
  'Andijon':['Asaka tumani','Andijon shahri','Marhamat tumani','Shahrixon tumani','Xo‘jaobod tumani','Baliqchi tumani'],
  'Namangan':['Namangan shahri','To‘raqo‘rg‘on tumani','Chust tumani','Chortoq tumani','Pop tumani','Uychi tumani','Uchqo‘rg‘on tumani','Yangiqo‘rg‘on tumani']
};

export default function FigmaDistrictPicker(){
 const {city,setCity}=useCity();
 const {locale}=useLanguage();
 const [open,setOpen]=useState(false);
 const [district,setDistrict]=useState('');
 const [draftCity,setDraftCity]=useState('');
 const [draftDistrict,setDraftDistrict]=useState('');
 const [query,setQuery]=useState('');
 useEffect(()=>{try{setDistrict(localStorage.getItem('birqadam-district')||'')}catch{}},[]);
 const show=()=>{setDraftCity(city);setDraftDistrict(district);setQuery('');setOpen(true)};
 const options=useMemo(()=>districts[draftCity]||[],[draftCity]);
 const shown=options.filter(v=>v.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
 const cityName=CITIES.find(c=>c.value===city)?.[locale];
 const display=district||cityName||translate('figma.chooseLocation',locale);
 const save=()=>{
  setCity(draftCity);
  const value=options.includes(draftDistrict)?draftDistrict:'';
  setDistrict(value);
  try{localStorage.setItem('birqadam-district',value)}catch{}
  setOpen(false);
 };
 useEffect(()=>{if(!open)return;const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[open]);
 return <>
  <button className="bq-figma-district" type="button" onClick={show} aria-haspopup="dialog" aria-expanded={open}>
   <MapPin size={19} aria-hidden="true"/>
   <span><small>{translate('figma.district',locale)}</small><strong>{display}</strong></span>
   <ChevronDown size={17} aria-hidden="true"/>
  </button>
  {open&&<div className="bq-figma-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
   <div className="bq-figma-modal" role="dialog" aria-modal="true" aria-labelledby="bq-figma-location-title">
    <div className="bq-figma-modal-heading"><h2 id="bq-figma-location-title">{translate('figma.chooseLocation',locale)}</h2><button aria-label={translate('settings.close',locale)} onClick={()=>setOpen(false)}><X size={20}/></button></div>
    <p>{translate('figma.districtHelp',locale)}</p>
    <label className="bq-figma-field-label" htmlFor="figma-city">{translate('home.cityLabel',locale)}</label>
    <select id="figma-city" value={draftCity} onChange={e=>{setDraftCity(e.target.value);setDraftDistrict('');setQuery('')}}>
     <option value="">{translate('catalog.allCities',locale)}</option>
     {CITIES.map(c=><option key={c.value} value={c.value}>{c[locale]}</option>)}
    </select>
    {options.length>0&&<><label className="bq-figma-field-label" htmlFor="figma-district-search">{translate('figma.district',locale)}</label>
     <div className="bq-figma-filter"><Search size={17}/><input id="figma-district-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={translate('figma.searchDistrict',locale)}/></div>
     <div className="bq-figma-district-options">
      {shown.map(name=><button type="button" key={name} className={draftDistrict===name?'is-selected':''} onClick={()=>setDraftDistrict(name)}>
       <span>{name}</span>{draftDistrict===name?<Check size={19}/>:<span className="bq-figma-option-circle"/>}
      </button>)}
     </div>
    </>}
    <button className="bq-figma-modal-save" onClick={save}>{translate('figma.continue',locale)}</button>
   </div>
  </div>}
 </>;
}
