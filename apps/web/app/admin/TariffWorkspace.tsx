'use client';
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,Wallet,Save,RefreshCw,ShieldCheck} from 'lucide-react';
import {useLanguage} from '../components/Language';
import {UZ_REGIONS,UZ_PLACES} from '../lib/uzbekistan-locations';
import './territories.css';

type Tariff={id:string;serviceCode:string;serviceName:string;kind:string;regionCode:string|null;districtCode:string|null;fixedPriceUzs:string|null;percentBps:number|null;percentageBase:string|null;enabled:boolean};
type Service={code:string;name:string;kind:string;unit:string;enabled:boolean};
const names:Record<string,{ru:string;uz:string;en:string}>={
 partner_connection:{ru:'Подключение партнёра',uz:'Hamkor ulanishi',en:'Partner connection'},
 partner_monthly:{ru:'Ежемесячный процент',uz:'Oylik foiz',en:'Monthly percentage'},
 ad_placement:{ru:'Реклама',uz:'Reklama',en:'Advertising'},
 classified_placement:{ru:'Платное объявление',uz:'Pullik e’lon',en:'Paid classified'}
};
const w={
 heading:{ru:'Тарифы и услуги',uz:'Tariflar va xizmatlar',en:'Tariffs and services'},
 back:{ru:'Панель управления',uz:'Boshqaruv',en:'Dashboard'},
 desc:{ru:'Изменяйте цены с историей версий. Платежи и автоматические списания пока отключены.',uz:'Narxlar tarix bilan saqlanadi. To‘lovlar hozircha o‘chirilgan.',en:'Rates are versioned. Automatic charges are not active yet.'},
 service:{ru:'Услуга',uz:'Xizmat',en:'Service'},
 region:{ru:'Область',uz:'Viloyat',en:'Region'},
 district:{ru:'Район / город',uz:'Tuman / shahar',en:'District / city'},
 global:{ru:'Для всей страны',uz:'Butun mamlakat',en:'Nationwide'},
 entire:{ru:'Вся область',uz:'Butun viloyat',en:'Entire region'},
 sum:{ru:'Стоимость, сум',uz:'Narx, so‘m',en:'Price, UZS'},
 percent:{ru:'Ежемесячный процент',uz:'Oylik foiz',en:'Monthly percent'},
 basis:{ru:'От чего рассчитывать процент',uz:'Foiz nimadan hisoblanadi',en:'Percentage calculation base'},
 order:{ru:'От суммы заказов',uz:'Buyurtmalar summasidan',en:'Order total'},
 revenue:{ru:'От выручки партнёра',uz:'Hamkor tushumidan',en:'Partner revenue'},
 enabled:{ru:'Тариф активен',uz:'Tarif faol',en:'Rate active'},
 save:{ru:'Сохранить тариф',uz:'Tarifni saqlash',en:'Save rate'},
 existing:{ru:'Установленные тарифы',uz:'Belgilangan tariflar',en:'Configured rates'},
 refresh:{ru:'Обновить',uz:'Yangilash',en:'Refresh'},
 empty:{ru:'Тарифов пока нет',uz:'Tariflar hali yo‘q',en:'No rates yet'},
 error:{ru:'Не удалось загрузить или сохранить настройки.',uz:'Sozlamalarni saqlab bo‘lmadi.',en:'Could not load or save settings.'},
 saved:{ru:'Тариф сохранён с историей изменения.',uz:'Tarif tarix bilan saqlandi.',en:'Rate saved with audit history.'},
 serviceOff:{ru:'Услуга ещё не включена для списаний.',uz:'Xizmat to‘lovlari hali faol emas.',en:'Automatic billing is still disabled.'},
 pick:{ru:'Выберите…',uz:'Tanlang…',en:'Select…'}
} as const;
export default function TariffWorkspace({isOwner}:{isOwner:boolean}){
 const {locale}=useLanguage(),t=(key:keyof typeof w)=>w[key][locale];
 const [items,setItems]=useState<Tariff[]>([]);
 const [services,setServices]=useState<Service[]>([]);
 const [serviceCode,setServiceCode]=useState(isOwner?'partner_connection':'ad_placement');
 const [regionCode,setRegionCode]=useState('');
 const [districtCode,setDistrictCode]=useState('');
 const [amount,setAmount]=useState('0');
 const [percentage,setPercentage]=useState('5');
 const [basis,setBasis]=useState<'order_total'|'partner_revenue'>('order_total');
 const [enabled,setEnabled]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 const load=useCallback(async()=>{
  const res=await fetch('/api/admin/tariffs',{credentials:'same-origin',cache:'no-store'});
  if(res.status===401){window.location.assign('/admin/login');return}
  if(!res.ok)throw Error('tariffs');
  const json=await res.json() as {data:Tariff[];services:Service[]};
  setItems(json.data);setServices(json.services);
 },[]);
 useEffect(()=>{load().catch(()=>setError('error'))},[load]);
 const monthly=serviceCode==='partner_monthly';
 const save=async()=>{
  if(busy||(!isOwner&&!regionCode))return;
  const fixed=Number(amount),rate=Number(percentage);
  if(monthly?(!Number.isFinite(rate)||rate<0||rate>100||!Number.isInteger(Math.round(rate*100))):
    (!Number.isSafeInteger(fixed)||fixed<0||fixed>1000000000000)){setError('error');return}
  setBusy(true);setError('');setMessage('');
  try{
   const res=await fetch('/api/admin/tariffs',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({serviceCode,regionCode:regionCode||null,districtCode:districtCode||null,
     fixedPriceUzs:monthly?null:fixed,percentBps:monthly?Math.round(rate*100):null,
     percentageBase:monthly?basis:null,enabled})});
   if(!res.ok)throw Error('save');
   setMessage('saved');await load();
  }catch{setError('error')}finally{setBusy(false)}
 };
 const territory=(x:Tariff)=>{
  const r=UZ_REGIONS.find(p=>p.id===x.regionCode),d=UZ_PLACES.find(p=>p.id===x.districtCode);
  return x.regionCode?[(r?.[locale]||x.regionCode),(d?(locale==='uz'?d.uz:d.en):t('entire'))].join(' · '):t('global');
 };
 const display=(x:Tariff)=>x.percentBps!==null?(x.percentBps/100).toLocaleString(locale==='ru'?'ru-RU':'en-US')+'%':Number(x.fixedPriceUzs||0).toLocaleString(locale==='ru'?'ru-RU':'en-US')+' UZS';
 return <main className="bq-territories">
  <Link className="bq-territories-back" href="/admin"><ArrowLeft size={17}/>{t('back')}</Link>
  <header><div className="bq-territories-eyebrow"><Wallet size={17}/> BIR QADAM / BILLING</div>
   <h1>{t('heading')}</h1><p>{t('desc')}</p></header>
  <div className="bq-territories-grid">
   <section className="bq-territories-panel">
    <h2><Save size={19}/>{t('save')}</h2>
    <label>{t('service')}<select value={serviceCode} onChange={e=>setServiceCode(e.target.value)}>
     {(isOwner?['partner_connection','partner_monthly','ad_placement','classified_placement']:['ad_placement','classified_placement']).map(x=><option key={x} value={x}>{names[x][locale]}</option>)}
    </select></label>
    <label>{t('region')}<select value={regionCode} onChange={e=>{setRegionCode(e.target.value);setDistrictCode('')}}>
     {isOwner&&<option value="">{t('global')}</option>}
     {!isOwner&&<option value="">{t('pick')}</option>}
     {UZ_REGIONS.map(r=><option key={r.id} value={r.id}>{r[locale]}</option>)}
    </select></label>
    {regionCode&&<label>{t('district')}<select value={districtCode} onChange={e=>setDistrictCode(e.target.value)}>
     <option value="">{t('entire')}</option>{UZ_PLACES.filter(p=>p.region===regionCode).map(p=><option key={p.id} value={p.id}>{locale==='uz'?p.uz:p.en}</option>)}
    </select></label>}
    {monthly?<><label>{t('percent')} (%)<input type="number" min="0" max="100" step=".01" value={percentage} onChange={e=>setPercentage(e.target.value)}/></label>
     <label>{t('basis')}<select value={basis} onChange={e=>setBasis(e.target.value as typeof basis)}>
      <option value="order_total">{t('order')}</option><option value="partner_revenue">{t('revenue')}</option>
     </select></label></>:
     <label>{t('sum')}<input type="number" min="0" step="1" value={amount} onChange={e=>setAmount(e.target.value)}/></label>}
    <label className="bq-territories-check"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/>{t('enabled')}</label>
    <p className="bq-territories-muted"><ShieldCheck size={15}/> {t('serviceOff')}</p>
    <button type="button" disabled={busy||(!isOwner&&!regionCode)} onClick={save}>{t('save')}</button>
    {message&&<p role="status" className="bq-territories-muted">{t('saved')}</p>}
    {error&&<p role="alert" className="bq-territories-error">{t('error')}</p>}
   </section>
   <section className="bq-territories-panel">
    <div className="bq-territories-panel-head"><h2>{t('existing')}</h2>
     <button type="button" className="bq-territories-refresh" onClick={()=>load().catch(()=>setError('error'))}><RefreshCw size={16}/>{t('refresh')}</button></div>
    {items.length===0?<p className="bq-territories-muted">{t('empty')}</p>:
     <div className="bq-territories-list">{items.map(x=><article key={x.id}>
      <strong>{names[x.serviceCode]?.[locale]||x.serviceName}</strong>
      <p>{territory(x)} · {display(x)}</p>
      <div className="bq-territories-tags"><span>{x.enabled?'ON':'OFF'}</span>
       {x.percentBps!==null&&<span>{x.percentageBase==='order_total'?t('order'):t('revenue')}</span>}
      </div>
     </article>)}</div>}
   </section>
  </div>
 </main>;
}
