'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {isCity} from '../lib/cities';
type SelectedCity={city:string;setCity:(city:string)=>void};
const CityContext=createContext<SelectedCity|null>(null);
export function CityProvider({children}:{children:ReactNode}){
 const [city,setSelected]=useState('');
 useEffect(()=>{
  try{const saved=localStorage.getItem('birqadam-city')??'';if(isCity(saved))setSelected(saved);}catch{}
 },[]);
 useEffect(()=>{
  const onStorage=(e:StorageEvent)=>{if(e.key==='birqadam-city')setSelected(e.newValue&&isCity(e.newValue)?e.newValue:'');};
  window.addEventListener('storage',onStorage);
  return()=>window.removeEventListener('storage',onStorage);
 },[]);
 const setCity=(value:string)=>{
  const next=value&&isCity(value)?value:'';
  setSelected(next);
  try{localStorage.setItem('birqadam-city',next);}catch{}
 };
 return <CityContext.Provider value={{city,setCity}}>{children}</CityContext.Provider>;
}
export function useCity(){const c=useContext(CityContext);if(!c)throw Error('CityProvider missing');return c;}
