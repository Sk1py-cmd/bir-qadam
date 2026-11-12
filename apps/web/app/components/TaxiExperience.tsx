'use client';
import {useEffect,useState} from 'react';
import {CarFront,Navigation2,Route} from 'lucide-react';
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
 return <section className="bq-taxi-mode-host bq-taxi-elegant" aria-labelledby="bq-taxi-title">
  <header className="bq-taxi-mode-heading">
   <span className="bq-taxi-kicker"><Navigation2 size={14}/><T k="taxi.hero.kicker"/></span>
   <h1 id="bq-taxi-title"><T k="taxi.hero.title"/></h1>
   <p><T k="taxi.mode.helper"/></p>
  </header>
  <div className="bq-taxi-mode-switch" data-mode={mode} role="group" aria-label={translate('taxi.mode.helper',locale)}>
   <button type="button" className={mode==='city'?'is-active':''} aria-pressed={mode==='city'} onClick={()=>change('city')}>
    <CarFront size={19}/><T k="taxi.city.mode"/>
   </button>
   <button type="button" className={mode==='intercity'?'is-active':''} aria-pressed={mode==='intercity'} onClick={()=>change('intercity')}>
    <Route size={19}/><T k="taxi.intercity.mode"/>
   </button>
  </div>
  <div key={mode} className="bq-taxi-stage">
   {mode==='city'?<CityTaxi/>:<IntercityTaxi/>}
  </div>
 </section>;
}
