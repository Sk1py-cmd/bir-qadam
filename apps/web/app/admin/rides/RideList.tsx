'use client';
import {useLanguage} from '../../components/Language';
import {rideWords} from '../../components/CityDispatch';
import {regionLabel} from '../../lib/uzbekistan-locations';
type Row={id:string;status:'accepted'|'waiting'|'started'|'completed'|'cancelled';pickup:string;destination:string;region_code:string};
export default function RideList({rows}:{rows:Row[]}){
 const {locale}=useLanguage(),t=rideWords[locale];
 return <main style={{maxWidth:800,margin:'2rem auto',padding:'1rem'}}><a href="/admin">← BIR QADAM</a><h1>{t.trips}</h1>{rows.map(r=><article key={r.id} data-trip={r.id}><strong>{t[r.status]}</strong><p>{regionLabel(r.region_code,locale)} · {r.pickup} → {r.destination}</p></article>)}</main>;
}