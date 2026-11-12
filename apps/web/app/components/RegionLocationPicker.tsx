'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,Check,ChevronDown,MapPin,Search,X} from 'lucide-react';
import {UZ_PLACES,UZ_REGIONS,placeFor,placeLabel,regionFor,regionLabel,latinToCyrillic} from '../lib/uzbekistan-locations';
import {useLanguage,translate} from './Language';

type Props={value:string;onChange:(id:string)=>void;label:string;exclude?:string;placeholder?:string;className?:string};
type Locale='uz'|'ru'|'en';
const match=(v:string,q:string)=>v.toLocaleLowerCase().includes(q.toLocaleLowerCase());
function findMatches(query:string,locale:Locale,regionId:string){
 const q=query.trim();
 const results=UZ_PLACES.filter(p=>
  (!regionId||p.region===regionId)&&(!q||[p.uz,p.en,placeLabel(p,'ru'),placeLabel(p,'uz'),regionLabel(p.region,locale),latinToCyrillic(p.uz)].some(v=>match(v,q)))
 );
 return results.sort((a,b)=>Number(b.kind==='city')-Number(a.kind==='city')||placeLabel(a,locale).localeCompare(placeLabel(b,locale)));
}
export default function RegionLocationPicker({value,onChange,label,exclude,placeholder,className=''}:Props){
 const {locale}=useLanguage();
 const [open,setOpen]=useState(false);
 const [mounted,setMounted]=useState(false);
 useEffect(()=>setMounted(true),[]);
 const [regionId,setRegionId]=useState('');
 const [query,setQuery]=useState('');
 const [step,setStep]=useState<'regions'|'places'>('regions');
 const input=useRef<HTMLInputElement>(null);
 const place=placeFor(value);
 const display=place?placeLabel(place,locale):(placeholder||translate('location.choose',locale));
 const pickedRegion=regionFor(place?.region??'');
 const matches=useMemo(()=>findMatches(query,locale,step==='places'?regionId:''),[query,locale,step,regionId]);
 const show=()=>{setOpen(true);setQuery('');setRegionId(place?.region||'');setStep('regions');};
 const choose=(id:string)=>{onChange(id);setOpen(false)};
 useEffect(()=>{
  if(!open)return;
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};
  document.addEventListener('keydown',onKey);
  const previous=document.body.style.overflow;
  document.body.style.overflow='hidden';
  return()=>{document.removeEventListener('keydown',onKey);document.body.style.overflow=previous};
 },[open]);
 useEffect(()=>{if(open)input.current?.focus()},[open]);
 return <>
  <button type="button" className={'bq-location-trigger '+className} onClick={show} aria-haspopup="dialog" aria-expanded={open}>
   <MapPin size={18} aria-hidden="true"/>
   <span><small>{label}</small><strong>{display}</strong>{pickedRegion&&<em>{pickedRegion[locale]}</em>}</span>
   <ChevronDown size={17} aria-hidden="true"/>
  </button>
  {open&&mounted&&createPortal(<div className="bq-location-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
   <section role="dialog" aria-modal="true" aria-label={translate('location.choose',locale)} className="bq-location-sheet">
    <header className="bq-location-header">
     {step==='places'&&<button type="button" className="bq-location-back" aria-label={translate('location.backRegions',locale)} onClick={()=>{setStep('regions');setQuery('')}}><ArrowLeft size={20}/></button>}
     <div><h2>{step==='places'?regionLabel(regionId,locale):translate('location.choose',locale)}</h2><p>{step==='places'?translate('location.selectPlace',locale):translate('location.selectRegion',locale)}</p></div>
     <button type="button" className="bq-location-close" aria-label={translate('settings.close',locale)} onClick={()=>setOpen(false)}><X size={20}/></button>
    </header>
    <div className="bq-location-search"><Search size={19}/><input ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder={translate('location.search',locale)} maxLength={70} aria-label={translate('location.search',locale)}/>{query&&<button type="button" aria-label={translate('location.clear',locale)} onClick={()=>setQuery('')}><X size={16}/></button>}</div>
    <div className="bq-location-results">
     {query.trim()?<>{matches.filter(x=>x.id!==exclude).length===0&&<p className="bq-location-empty">{translate('location.noMatch',locale)}</p>}
      {matches.filter(x=>x.id!==exclude).map(p=><button type="button" key={p.id} className={'bq-location-option'+(p.id===value?' is-current':'')} onClick={()=>choose(p.id)}>
       <span className="bq-location-option-icon"><MapPin size={17}/></span>
       <span className="bq-location-option-copy"><strong>{placeLabel(p,locale)}</strong><small>{regionLabel(p.region,locale)}</small></span>
       {p.id===value&&<Check size={19} className="bq-location-check"/>}
      </button>)}</>:
      step==='regions'?<>{UZ_REGIONS.map(r=><button type="button" key={r.id} className="bq-location-region" onClick={()=>{setRegionId(r.id);setStep('places')}}>
       <span className="bq-location-region-icon"><MapPin size={18}/></span>
       <span><strong>{r[locale]}</strong><small>{UZ_PLACES.filter(p=>p.region===r.id).length} {translate('location.areas',locale)}</small></span>
       <ChevronDown size={17} className="bq-location-chevron"/>
      </button>)}</>:
      <>{matches.filter(p=>p.id!==exclude).map(p=><button type="button" key={p.id} className={'bq-location-option'+(p.id===value?' is-current':'')} onClick={()=>choose(p.id)}>
       <span className="bq-location-option-icon"><MapPin size={17}/></span>
       <span className="bq-location-option-copy"><strong>{placeLabel(p,locale)}</strong><small>{p.kind==='city'?translate('location.city',locale):translate('location.district',locale)}</small></span>
       {p.id===value&&<Check size={19} className="bq-location-check"/>}
      </button>)}</>}
    </div>
    <footer className="bq-location-footnote">{translate('location.sourceNote',locale)}</footer>
   </section>
  </div>,document.body)}
 </>;
}
