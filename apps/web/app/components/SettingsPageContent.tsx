'use client';

import Link from 'next/link';
import {ArrowLeft,Check,Languages,Monitor,Moon,Palette,Pipette,SlidersHorizontal,Sun} from 'lucide-react';
import {T,useLanguage,translate} from './Language';
import {useAppearance,PALETTES,isHex,type AppearanceMode,type Palette as PaletteType} from './AppearanceProvider';

const languages=[{id:'uz',name:'O‘zbekcha',short:'UZ'},{id:'ru',name:'Русский',short:'RU'},{id:'en',name:'English',short:'EN'}] as const;
const modes=[{id:'light',Icon:Sun,key:'settings.light'},{id:'dark',Icon:Moon,key:'settings.dark'},{id:'system',Icon:Monitor,key:'settings.system'}] as const;
const paletteNames:Record<PaletteType,'settings.palette.lime'|'settings.palette.ocean'|'settings.palette.rose'|'settings.palette.terracotta'|'settings.palette.violet'>={
 lime:'settings.palette.lime',ocean:'settings.palette.ocean',rose:'settings.palette.rose',
 terracotta:'settings.palette.terracotta',violet:'settings.palette.violet'
};

export default function SettingsPageContent(){
 const {locale,setLocale}=useLanguage();
 const {palette,setPalette,mode,setMode,custom,setCustom,customEnabled,setCustomEnabled}=useAppearance();
 const accent=customEnabled?custom:PALETTES[palette];
 const currentColor=customEnabled?translate('settings.custom',locale):translate(paletteNames[palette],locale);
 const currentMode=modes.find(item=>item.id===mode)?.key??'settings.system';
 const selectPalette=(id:PaletteType)=>{setPalette(id);setCustomEnabled(false)};
 const selectMode=(id:AppearanceMode)=>setMode(id);

 return <section className="bq-app-settings bq-settings-modern" aria-labelledby="bq-settings-page-title">
  <Link className="bq-settings-modern-back" href="/profile">
   <ArrowLeft size={16} aria-hidden="true"/><T k="figma.profile"/>
  </Link>
  <header className="bq-settings-modern-header">
   <span className="bq-settings-modern-eyebrow">BIR QADAM</span>
   <h1 id="bq-settings-page-title"><T k="settings.open"/></h1>
   <p><T k="settings.subtitle"/></p>
  </header>

  <div className="bq-settings-modern-summary" aria-live="polite">
   <span className="bq-settings-modern-summary-icon"><SlidersHorizontal size={19} aria-hidden="true"/></span>
   <span className="bq-settings-modern-summary-text">
    <strong><T k="settings.currentStyle"/></strong>
    <small><T k={currentMode}/> · {currentColor}</small>
   </span>
   <span className="bq-settings-modern-summary-accent" style={{backgroundColor:accent}} aria-hidden="true"/>
  </div>

  <div className="bq-settings-modern-grid">
   <section className="bq-settings-modern-panel" aria-labelledby="bq-settings-language-title">
    <header className="bq-settings-modern-panel-title">
     <span className="bq-settings-modern-panel-icon"><Languages size={19} aria-hidden="true"/></span>
     <span><h2 id="bq-settings-language-title"><T k="settings.language"/></h2><p><T k="settings.languageNote"/></p></span>
    </header>
    <div className="bq-settings-modern-language-options" role="group" aria-label={translate('settings.language',locale)}>
     {languages.map(lang=><button type="button" key={lang.id} aria-pressed={locale===lang.id}
      onClick={()=>setLocale(lang.id)} className={locale===lang.id?'is-selected':''}>
      <span>{lang.name}</span><small>{lang.short}</small>
     </button>)}
    </div>
   </section>

   <section className="bq-settings-modern-panel" aria-labelledby="bq-settings-theme-title">
    <header className="bq-settings-modern-panel-title">
     <span className="bq-settings-modern-panel-icon"><Moon size={19} aria-hidden="true"/></span>
     <span><h2 id="bq-settings-theme-title"><T k="settings.appearance"/></h2><p><T k="settings.modeNote"/></p></span>
    </header>
    <div className="bq-settings-modern-mode-options" role="group" aria-label={translate('settings.appearance',locale)}>
     {modes.map(({id,Icon,key})=><button type="button" key={id} aria-pressed={mode===id}
      onClick={()=>selectMode(id)} className={mode===id?'is-selected':''}>
      <Icon size={20} aria-hidden="true"/><span><T k={key}/></span>
     </button>)}
    </div>
   </section>
  </div>

  <section className="bq-settings-modern-panel bq-settings-modern-color-panel" aria-labelledby="bq-settings-colors-title">
   <header className="bq-settings-modern-panel-title">
    <span className="bq-settings-modern-panel-icon"><Palette size={19} aria-hidden="true"/></span>
    <span><h2 id="bq-settings-colors-title"><T k="settings.colorTitle"/></h2><p><T k="settings.paletteNote"/></p></span>
   </header>
   <div className="bq-settings-modern-colors" role="group" aria-label={translate('settings.colorTitle',locale)}>
    {(Object.keys(PALETTES) as PaletteType[]).map(id=><button type="button" key={id}
     aria-label={translate(paletteNames[id],locale)} aria-pressed={!customEnabled&&palette===id}
     className={'bq-settings-modern-color'+(!customEnabled&&palette===id?' is-selected':'')}
     onClick={()=>selectPalette(id)}>
      <span className="bq-settings-modern-color-circle" style={{backgroundColor:PALETTES[id]}}>
       {!customEnabled&&palette===id&&<Check size={19} strokeWidth={2.5} aria-hidden="true"/>}
      </span>
      <small><T k={paletteNames[id]}/></small>
     </button>)}
    <label className={'bq-settings-modern-color bq-settings-modern-custom'+(customEnabled?' is-selected':'')}>
     <span className="bq-settings-modern-color-circle bq-settings-modern-custom-circle" style={{backgroundColor:custom}}>
      <Pipette size={19} aria-hidden="true"/>
     </span>
     <small><T k="settings.custom"/></small>
     <input type="color" value={custom} aria-label={translate('settings.custom',locale)}
      onChange={event=>{if(isHex(event.target.value)){setCustom(event.target.value);setCustomEnabled(true)}}}/>
    </label>
   </div>
  </section>
  <footer className="bq-settings-modern-footer">
   <span><Check size={16} aria-hidden="true"/><T k="settings.autoSaved"/></span>
   <p><T k="settings.help"/></p>
  </footer>
 </section>;
}
