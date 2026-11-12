'use client';
import {useState} from 'react';
import {ArrowLeft,Check,ChevronRight,Languages,Moon,Monitor,Palette,Sun} from 'lucide-react';
import {T,useLanguage,translate} from './Language';
import {useAppearance,PALETTES,isHex,type AppearanceMode,type Palette as PaletteType} from './AppearanceProvider';

type View='main'|'language'|'appearance'|'colors';
const languages=[{id:'uz',name:"O‘zbekcha"},{id:'ru',name:'Русский'},{id:'en',name:'English'}] as const;
const modes=[{id:'light',Icon:Sun,key:'settings.light'},{id:'dark',Icon:Moon,key:'settings.dark'},{id:'system',Icon:Monitor,key:'settings.system'}] as const;
const paletteKeys:Record<PaletteType,'settings.palette.lime'|'settings.palette.ocean'|'settings.palette.rose'|'settings.palette.terracotta'|'settings.palette.violet'>={
 lime:'settings.palette.lime',ocean:'settings.palette.ocean',rose:'settings.palette.rose',terracotta:'settings.palette.terracotta',violet:'settings.palette.violet'
};
export default function SettingsPageContent(){
 const [view,setView]=useState<View>('main');
 const {locale,setLocale}=useLanguage();
 const {palette,setPalette,mode,setMode,custom,setCustom,customEnabled,setCustomEnabled}=useAppearance();
 const accent=customEnabled?custom:PALETTES[palette];
 const currentColorName=customEnabled?translate('settings.custom',locale):translate(paletteKeys[palette],locale);
 const modeLabel=modes.find(m=>m.id===mode)?.key??'settings.system';
 const title=view==='language'?'settings.language':view==='appearance'?'settings.appearance':view==='colors'?'settings.colorTitle':'settings.open';
 const setLanguage=(value:'uz'|'ru'|'en')=>{setLocale(value);setView('main')};
 const setAppearance=(value:AppearanceMode)=>{setMode(value);setView('main')};
 const setAccent=(value:PaletteType)=>{setPalette(value);setCustomEnabled(false);setView('main')};
 return <section className="bq-app-settings" aria-labelledby="bq-settings-page-title">
  <header className="bq-app-settings-heading">
   {view!=='main'&&<button type="button" className="bq-app-settings-back" onClick={()=>setView('main')} aria-label={translate('settings.back',locale)}><ArrowLeft size={19}/></button>}
   <h1 id="bq-settings-page-title"><T k={title}/></h1>
  </header>
  {view!=='main'&&<p className="bq-app-settings-guide"><T k={view==='language'?'settings.languageGuide':view==='appearance'?'settings.appearanceGuide':'settings.colorGuide'}/></p>}
  {view==='main'&&<>
   <div className="bq-app-settings-list">
    <button type="button" className="bq-app-settings-row" onClick={()=>setView('language')}>
     <span className="bq-app-settings-icon"><Languages size={19}/></span><span className="bq-app-settings-label"><T k="settings.language"/></span>
     <span className="bq-app-settings-value">{languages.find(l=>l.id===locale)?.name}</span><ChevronRight size={17} className="bq-app-settings-chevron"/>
    </button>
    <button type="button" className="bq-app-settings-row" onClick={()=>setView('appearance')}>
     <span className="bq-app-settings-icon"><Moon size={19}/></span><span className="bq-app-settings-label"><T k="settings.appearance"/></span>
     <span className="bq-app-settings-value"><T k={modeLabel}/></span><ChevronRight size={17} className="bq-app-settings-chevron"/>
    </button>
    <button type="button" className="bq-app-settings-row" onClick={()=>setView('colors')}>
     <span className="bq-app-settings-icon"><Palette size={19}/></span><span className="bq-app-settings-label"><T k="settings.colorTitle"/></span>
     <span className="bq-app-settings-value"><span className="bq-app-settings-color-dot" style={{backgroundColor:accent}}/>{currentColorName}</span><ChevronRight size={17} className="bq-app-settings-chevron"/>
    </button>
   </div>
   <p className="bq-app-settings-footnote"><Check size={15}/><T k="settings.autoSaved"/></p>
  </>}
  {view==='language'&&<div className="bq-app-settings-options">
   {languages.map(l=><button type="button" key={l.id} className="bq-app-settings-option" aria-pressed={locale===l.id} onClick={()=>setLanguage(l.id)}>
    <span>{l.name}</span><small>{l.id.toUpperCase()}</small>{locale===l.id&&<Check size={18}/>}
   </button>)}
  </div>}
  {view==='appearance'&&<div className="bq-app-settings-options">
   {modes.map(({id,Icon,key})=><button type="button" key={id} className="bq-app-settings-option" aria-pressed={mode===id} onClick={()=>setAppearance(id)}>
    <Icon size={20}/><span><T k={key}/></span>{mode===id&&<Check size={18}/>}
   </button>)}
  </div>}
  {view==='colors'&&<>
   <div className="bq-app-settings-colors" role="group" aria-label={translate('settings.colors',locale)}>
    {(Object.keys(PALETTES) as PaletteType[]).map(id=><button type="button" key={id} className="bq-app-settings-color" aria-label={translate(paletteKeys[id],locale)} aria-pressed={!customEnabled&&palette===id} onClick={()=>setAccent(id)}>
     <span style={{backgroundColor:PALETTES[id]}}>{!customEnabled&&palette===id&&<Check size={18}/>}</span>
     <small><T k={paletteKeys[id]}/></small>
    </button>)}
   </div>
   <label className="bq-app-settings-custom">
    <span><T k="settings.custom"/></span>
    <span className="bq-app-settings-custom-picker"><span style={{backgroundColor:custom}}/><input type="color" value={custom} aria-label={translate('settings.custom',locale)} onChange={e=>{if(isHex(e.target.value)){setCustom(e.target.value);setCustomEnabled(true)}}}/></span>
   </label>
   <p className="bq-app-settings-footnote"><T k="settings.help"/></p>
   {customEnabled&&<button type="button" className="bq-app-settings-color-return" onClick={()=>setView('main')}><T k="settings.back"/></button>}
  </>}
 </section>;
}
