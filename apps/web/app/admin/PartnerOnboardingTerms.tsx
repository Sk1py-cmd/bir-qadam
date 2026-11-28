'use client';
import type {Dispatch,SetStateAction} from 'react';
import {CalendarDays,Wallet,Check} from 'lucide-react';
export type OnboardingTerms={trialDays:number;commissionBps:number;monthlyFeeUzs:string;connectionFeeUzs:string;contractMonths:number};
export const initialTerms:OnboardingTerms={trialDays:30,commissionBps:0,monthlyFeeUzs:'0',connectionFeeUzs:'0',contractMonths:12};
type Locale='uz'|'ru'|'en';
export default function PartnerOnboardingTerms({locale,terms,onChange}:{locale:Locale;terms:OnboardingTerms;onChange:Dispatch<SetStateAction<OnboardingTerms>>}){
 const t={
  ru:{title:'Тариф при подключении',intro:'Условия задаются для каждого партнёра отдельно. Отсчёт начинается после активации, списаний без согласия нет.',mode:'Условия',free:'Бесплатный период',paid:'Платный сразу',days:'Бесплатных дней',commission:'Комиссия (%)',monthly:'Абонплата (сум/мес.)',connection:'Подключение (сум)',months:'Договор (месяцев)',freeSummary:'Бесплатно, затем платный тариф после согласия партнёра.',paidSummary:'Без бесплатного периода; оплата возможна только после согласия.'},
  uz:{title:'Ulanish tarifi',intro:'Shartlar har bir hamkor uchun alohida belgilanadi. Muddat faollashtirilgandan boshlanadi, roziliksiz pul yechilmaydi.',mode:'Shartlar',free:'Bepul muddat',paid:'Darhol pulli',days:'Bepul kunlar',commission:'Komissiya (%)',monthly:'Oylik to‘lov (so‘m/oy)',connection:'Ulanish (so‘m)',months:'Shartnoma (oy)',freeSummary:'Bepul, so‘ng rozilikdan keyin pulli tarif.',paidSummary:'Bepul davrsiz, to‘lov faqat rozilikdan keyin.'},
  en:{title:'Onboarding tariff',intro:'Set each partner’s terms individually. Countdown starts on activation, and no payment is charged without consent.',mode:'Plan',free:'Free trial',paid:'Paid immediately',days:'Free days',commission:'Commission (%)',monthly:'Monthly fee (UZS)',connection:'Connection fee (UZS)',months:'Contract (months)',freeSummary:'Free, then paid terms after partner consent.',paidSummary:'No free trial; charges require partner consent.'}
 }[locale];
 const set=<K extends keyof OnboardingTerms>(key:K,value:OnboardingTerms[K])=>onChange(prev=>({...prev,[key]:value}));
 const paid=terms.trialDays===0;
 return <fieldset className="bq-market-form-section">
  <legend><span>05</span>{t.title}</legend>
  <p className="bq-market-form-hint">{t.intro}</p>
  <div className="bq-market-form-grid">
   <fieldset className="bq-market-full bq-market-onboarding-plan">
    <legend>{t.mode}</legend>
    <div className="bq-market-onboarding-options">
     <label className="bq-market-onboarding-option" data-selected={!paid}>
      <input name="bq-onboarding-mode" type="radio" checked={!paid} onChange={()=>set('trialDays',30)}/>
      <span className="bq-market-onboarding-symbol"><CalendarDays size={19}/></span>
      <span className="bq-market-onboarding-name">{t.free}</span>
      {!paid&&<Check className="bq-market-onboarding-check" size={17}/>}
     </label>
     <label className="bq-market-onboarding-option" data-selected={paid}>
      <input name="bq-onboarding-mode" type="radio" checked={paid} onChange={()=>set('trialDays',0)}/>
      <span className="bq-market-onboarding-symbol"><Wallet size={19}/></span>
      <span className="bq-market-onboarding-name">{t.paid}</span>
      {paid&&<Check className="bq-market-onboarding-check" size={17}/>}
     </label>
    </div>
   </fieldset>
   {!paid&&<label>{t.days}<input type="number" min={1} max={90} required value={terms.trialDays} onChange={e=>set('trialDays',Number(e.target.value))}/></label>}
   <label>{t.commission}<input type="number" min={0} max={100} step={0.01} required value={terms.commissionBps/100} onChange={e=>set('commissionBps',Math.round(Number(e.target.value)*100))}/></label>
   <label>{t.monthly}<input inputMode="numeric" pattern="(0|[1-9][0-9]*)" required value={terms.monthlyFeeUzs} onChange={e=>set('monthlyFeeUzs',e.target.value)}/></label>
   <label>{t.connection}<input inputMode="numeric" pattern="(0|[1-9][0-9]*)" required value={terms.connectionFeeUzs} onChange={e=>set('connectionFeeUzs',e.target.value)}/></label>
   <label>{t.months}<input type="number" min={1} max={60} required value={terms.contractMonths} onChange={e=>set('contractMonths',Number(e.target.value))}/></label>
   <p className="bq-market-form-hint bq-market-full" role="status">{paid?t.paidSummary:terms.trialDays+' '+t.freeSummary}</p>
  </div>
 </fieldset>;
}
