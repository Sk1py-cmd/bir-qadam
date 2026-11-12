'use client';
import {useEffect,useState} from 'react';
import {useCity} from './CityProvider';
import {useLanguage,translate} from './Language';
import {UZ_PLACES,placeFor} from '../lib/uzbekistan-locations';
import RegionLocationPicker from './RegionLocationPicker';

const regionCenters:Record<string,string>={
 UZB001:'Andijon',UZB002:'Buxoro',UZB003:'Jizzax',UZB004:'Qarshi',UZB005:'Navoiy',
 UZB006:'Namangan',UZB007:'Samarqand',UZB008:'Termiz',UZB009:'Guliston',
 UZB010:'Toshkent',UZB011:'Nurafshon',UZB012:'Farg‘ona',UZB013:'Urganch',UZB014:'Nukus'
};
export default function FigmaDistrictPicker(){
 const {city,setCity}=useCity();
 const {locale}=useLanguage();
 const [value,setValue]=useState('');
 useEffect(()=>{
  try{
   const selected=localStorage.getItem('birqadam-selected-place')||'';
   if(placeFor(selected)){setValue(selected);return}
   const district=localStorage.getItem('birqadam-district')||'';
   const legacy=UZ_PLACES.find(p=>district.startsWith(p.uz)&&regionCenters[p.region]===city);
   if(legacy)setValue(legacy.id);
  }catch{}
 },[city]);
 const onChange=(next:string)=>{
  const place=placeFor(next);
  if(!place)return;
  setValue(next);
  setCity(regionCenters[place.region]||'');
  try{
   localStorage.setItem('birqadam-selected-place',next);
   localStorage.setItem('birqadam-district',place.uz+(place.kind==='city'?' shahri':' tumani'));
  }catch{}
 };
 return <RegionLocationPicker value={value} onChange={onChange} label={translate('location.yourArea',locale)} placeholder={translate('location.choose',locale)} className="bq-figma-location-trigger"/>;
}
