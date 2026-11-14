'use client';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {Check,Monitor,MoonStar,Pipette,SlidersHorizontal,SunMedium,X} from 'lucide-react';
import {useLanguage,translate} from './Language';
import {useAppearance,PALETTES,isHex,type AppearanceMode,type Palette} from './AppearanceProvider';

const words={
 title:{uz:'Sozlamalar',ru:'Настройки',en:'Preferences'},
 language:{uz:'Til',ru:'Язык',en:'Language'},
 theme:{uz:'Mavzu',ru:'Тема',en:'Appearance'},
 color:{uz:'Rang',ru:'Цвет',en:'Color'},
 custom:{uz:'O‘zingizniki',ru:'Свой',en:'Custom'},
 light:{uz:'Yorug‘',ru:'Светлая',en:'Light'},
 dark:{uz:'Qorong‘i',ru:'Тёмная',en:'Dark'},
 system:{uz:'Tizim',ru:'Авто',en:'Auto'},
 saved:{uz:'Avtomatik saqlanadi',ru:'Сохраняется автоматически',en:'Saved automatically'},
 close:{uz:'Yopish',ru:'Закрыть',en:'Close'},
} as const;
const locales=[{key:'uz',name:'UZ'},{key:'ru',name:'RU'},{key:'en',name:'EN'}] as const;
const modes=[{key:'light',Icon:SunMedium},{key:'dark',Icon:MoonStar},{key:'system',Icon:Monitor}] as const;
const names:Record<Palette,'settings.palette.lime'|'settings.palette.ocean'|'settings.palette.rose'|'settings.palette.terracotta'|'settings.palette.violet'>={
 lime:'settings.palette.lime',ocean:'settings.palette.ocean',rose:'settings.palette.rose',terracotta:'settings.palette.terracotta',violet:'settings.palette.violet'
};

export default function SettingsMenu({compact=false}:{compact?:boolean}){
 const {locale,setLocale}=useLanguage();
 const {palette,setPalette,mode,setMode,custom,setCustom,customEnabled,setCustomEnabled}=useAppearance();
 const [open,setOpen]=useState(false);
 const [mounted,setMounted]=useState(false);
 const [position,setPosition]=useState({top:74,left:16});
 const triggerRef=useRef<HTMLButtonElement>(null);
 const sheetRef=useRef<HTMLElement>(null);
 const closeRef=useRef<HTMLButtonElement>(null);
 const t=(key:keyof typeof words)=>words[key][locale];
 const selectedColor=customEnabled?custom:PALETTES[palette];

 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{
  if(!open)return;
  const positionSheet=()=>{
   const rect=triggerRef.current?.getBoundingClientRect();
   if(!rect)return;
   const width=340;
   setPosition({
    top:Math.max(10,Math.min(rect.bottom+12,window.innerHeight-350)),
    left:Math.max(10,Math.min(rect.right-width,window.innerWidth-width-10))
   });
  };
  positionSheet();
  const previousOverflow=document.body.style.overflow;
  // Stop page scrolling only on touch-width sheets.
  const mobile=window.matchMedia('(max-width:600px)');
  if(mobile.matches)document.body.style.overflow='hidden';
  closeRef.current?.focus();
  const onKey=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();setOpen(false);return}
   if(e.key!=='Tab')return;
   const controls=Array.from(sheetRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),a[href]')??[]);
   if(!controls.length)return;
   const first=controls[0],last=controls[controls.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  };
  const onResize=()=>positionSheet();
  document.addEventListener('keydown',onKey);
  window.addEventListener('resize',onResize);
  window.addEventListener('scroll',onResize,true);
  return()=>{
   document.body.style.overflow=previousOverflow;
   document.removeEventListener('keydown',onKey);
   window.removeEventListener('resize',onResize);
   window.removeEventListener('scroll',onResize,true);
   triggerRef.current?.focus();
  };
 },[open]);

 const chooseColor=(key:Palette)=>{setPalette(key);setCustomEnabled(false)};
 const chooseMode=(key:AppearanceMode)=>setMode(key);

 return <div className="bq-settings bq-pref">
  <button ref={triggerRef} type="button" className="bq-settings-trigger bq-pref-trigger"
   aria-label={t('title')} aria-haspopup="dialog" aria-expanded={open}
   onClick={()=>setOpen(true)}>
   <SlidersHorizontal size={18} strokeWidth={1.7} aria-hidden="true"/>
   <span className="bq-pref-trigger-lang">{locale.toUpperCase()}</span>
   <span className="bq-pref-trigger-dot" style={{backgroundColor:selectedColor}} aria-hidden="true"/>
   {!compact&&<span className="bq-pref-trigger-text">{t('title')}</span>}
  </button>
  {mounted&&open&&createPortal(
   <div className="bq-pref-overlay" onPointerDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
    <section className="bq-pref-panel" ref={sheetRef} role="dialog" aria-modal="true"
     aria-labelledby="bq-pref-title" style={{top:position.top,left:position.left} as CSSProperties}>
     <div className="bq-pref-top">
      <h2 id="bq-pref-title">{t('title')}</h2>
      <button type="button" className="bq-pref-close" ref={closeRef} onClick={()=>setOpen(false)} aria-label={t('close')}><X size={18}/></button>
     </div>
     <div className="bq-pref-section">
      <span className="bq-pref-label">{t('language')}</span>
      <div className="bq-pref-language" role="group" aria-label={t('language')}>
       {locales.map(item=><button key={item.key} type="button"
         aria-pressed={locale===item.key} onClick={()=>setLocale(item.key)}>{item.name}</button>)}
      </div>
     </div>
     <div className="bq-pref-section">
      <span className="bq-pref-label">{t('theme')}</span>
      <div className="bq-pref-themes" role="group" aria-label={t('theme')}>
       {modes.map(({key,Icon})=><button key={key} type="button" aria-pressed={mode===key}
         onClick={()=>chooseMode(key)}><Icon size={17} aria-hidden="true"/><span>{t(key)}</span></button>)}
      </div>
     </div>
     <div className="bq-pref-section bq-pref-section-colors">
      <span className="bq-pref-label">{t('color')}</span>
      <div className="bq-pref-colors" role="group" aria-label={t('color')}>
       {(Object.keys(PALETTES) as Palette[]).map(key=><button key={key} type="button"
         className="bq-pref-color-choice" aria-label={translate(names[key],locale)}
         title={translate(names[key],locale)} aria-pressed={!customEnabled&&palette===key}
         onClick={()=>chooseColor(key)}>
         <span style={{backgroundColor:PALETTES[key]}}>{!customEnabled&&palette===key&&<Check size={17} aria-hidden="true"/>}</span>
        </button>)}
       <label className={'bq-pref-custom'+(customEnabled?' is-active':'')}
         title={t('custom')}>
        <span className="bq-pref-custom-swatch" style={{backgroundColor:custom}} aria-hidden="true"/><Pipette className="bq-pref-custom-icon" size={13} strokeWidth={1.8} aria-hidden="true"/>
        <span className="bq-pref-custom-text">{t('custom')}</span>
        <input type="color" aria-label={t('custom')} value={custom}
         onChange={e=>{if(isHex(e.target.value)){setCustom(e.target.value);setCustomEnabled(true)}}}/>
       </label>
      </div>
     </div>
     <div className="bq-pref-bottom"><Check size={14} aria-hidden="true"/>{t('saved')}</div>
    </section>
   </div>,document.body)}
 </div>;
}
