'use client';
import {useEffect,useState} from 'react';
import {CarFront,Route} from 'lucide-react';
import CityTaxi from './CityTaxi';
import IntercityTaxi from './IntercityTaxi';
import {T,useLanguage,translate} from './Language';

type Mode='city'|'intercity';

export default function TaxiExperience(){
 const {locale}=useLanguage();
 const [mode,setMode]=useState<Mode>('city');
 useEffect(()=>{
  try{if(new URL(window.location.href).searchParams.get('mode')==='intercity')setMode('intercity')}catch{}
 },[]);
 const change=(next:Mode)=>{
  if(next===mode)return;
  setMode(next);
  try{
   const u=new URL(window.location.href);
   if(next==='intercity')u.searchParams.set('mode','intercity');
   else u.searchParams.delete('mode');
   window.history.replaceState(null,'',u.pathname+u.search+u.hash);
  }catch{}
 };
 return <section className="bq-taxi-mode-host bq-taxi-next" aria-labelledby="bq-taxi-title">
  <header className="bq-taxi-v3-header">
   <div className="bq-taxi-v3-eyebrow"><T k="taxi.v3.headerLabel"/></div>
   <h1 id="bq-taxi-title"><T k="taxi.hero.title"/></h1>
   <p><T k="taxi.v3.subtitle"/></p>
  </header>
  <div className="bq-taxi-v3-tabs" data-mode={mode} role="group" aria-label={translate('taxi.mode.helper',locale)}>
   <button type="button" aria-pressed={mode==='city'} className={mode==='city'?'is-active':''} onClick={()=>change('city')}>
    <CarFront size={18}/><T k="taxi.city.mode"/>
   </button>
   <button type="button" aria-pressed={mode==='intercity'} className={mode==='intercity'?'is-active':''} onClick={()=>change('intercity')}>
    <Route size={18}/><T k="taxi.intercity.mode"/>
   </button>
  </div>
  <div className="bq-taxi-v3-stage" hidden={mode!=='city'}><CityTaxi/></div>
  <div className="bq-taxi-v3-stage" hidden={mode!=='intercity'}><IntercityTaxi/></div>
 </section>;
}
