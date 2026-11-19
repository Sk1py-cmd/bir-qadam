'use client';

import {useState} from 'react';
import {Check,Languages,Palette as PaletteIcon,SunMoon,X} from 'lucide-react';
import {useLanguage} from './Language';
import {PALETTES,useAppearance,type Palette,type AppearanceMode} from './AppearanceProvider';
import './partner-preferences.css';

const copy={
 settings:{uz:'Ko‘rinish',ru:'Оформление',en:'Appearance'},
 close:{uz:'Yopish',ru:'Закрыть',en:'Close'},
 language:{uz:'Til',ru:'Язык',en:'Language'},
 theme:{uz:'Rejim',ru:'Тема',en:'Mode'},
 palette:{uz:'Asosiy rang',ru:'Цвет акцента',en:'Accent color'},
 light:{uz:'Yorug‘',ru:'Светлая',en:'Light'},
 dark:{uz:'Qorong‘i',ru:'Тёмная',en:'Dark'},
 system:{uz:'Tizim',ru:'Системная',en:'System'},
 saved:{uz:'Tanlovingiz saqlanadi',ru:'Настройки сохраняются',en:'Preferences are saved'},
 lime:{uz:'Laym',ru:'Лайм',en:'Lime'},
 ocean:{uz:'Moviy',ru:'Океан',en:'Ocean'},
 rose:{uz:'Pushti',ru:'Розовый',en:'Rose'},
 terracotta:{uz:'Terrakota',ru:'Терракота',en:'Terracotta'},
 violet:{uz:'Binafsha',ru:'Фиолетовый',en:'Violet'},
} as const;
const modes:AppearanceMode[]=['light','dark','system'];
const paletteNames=Object.keys(PALETTES) as Palette[];
export default function PartnerPreferences(){
 const {locale,setLocale}=useLanguage();
 const {palette,setPalette,mode,setMode,customEnabled,setCustomEnabled}=useAppearance();
 const [open,setOpen]=useState(false);
 const t=(key:keyof typeof copy)=>copy[key][locale];
 const changePalette=(key:Palette)=>{setCustomEnabled(false);setPalette(key)};
 return <div className="bq-partner-preferences">
  <button type="button" className="bq-partner-pref-trigger"
   aria-expanded={open} aria-controls="bq-partner-preferences-panel" onClick={()=>setOpen(v=>!v)}
   aria-label={t('settings')}>
   <PaletteIcon size={16}/><span>{locale.toUpperCase()}</span><SunMoon size={15}/>
  </button>
  {open&&<div className="bq-partner-pref-panel" id="bq-partner-preferences-panel" role="group" aria-label={t('settings')}>
   <div className="bq-partner-pref-heading"><strong>{t('settings')}</strong>
    <button type="button" onClick={()=>setOpen(false)} aria-label={t('close')}><X size={17}/></button>
   </div>
   <div className="bq-partner-pref-section"><span><Languages size={15}/>{t('language')}</span>
    <div className="bq-partner-pref-segments" role="group" aria-label={t('language')}>
     {(['uz','ru','en'] as const).map(item=><button type="button" key={item}
      aria-pressed={locale===item} onClick={()=>setLocale(item)}>{item.toUpperCase()}</button>)}
    </div>
   </div>
   <div className="bq-partner-pref-section"><span><SunMoon size={15}/>{t('theme')}</span>
    <div className="bq-partner-pref-segments" role="group" aria-label={t('theme')}>
     {modes.map(item=><button type="button" key={item} aria-pressed={mode===item}
      onClick={()=>setMode(item)}>{t(item)}</button>)}
    </div>
   </div>
   <div className="bq-partner-pref-section"><span><PaletteIcon size={15}/>{t('palette')}</span>
    <div className="bq-partner-pref-colors" role="group" aria-label={t('palette')}>
     {paletteNames.map(item=><button type="button" key={item} className="bq-partner-pref-swatch"
      style={{backgroundColor:PALETTES[item]}} title={t(item)} aria-label={t(item)}
      aria-pressed={palette===item&&!customEnabled} onClick={()=>changePalette(item)}>
      {palette===item&&!customEnabled&&<Check size={17} strokeWidth={3} color="#161718"/>}
     </button>)}
    </div>
   </div>
   <p className="bq-partner-pref-foot">{t('saved')}</p>
  </div>}
 </div>;
}
