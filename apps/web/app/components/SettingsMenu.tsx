'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,Check,ChevronRight,Languages,Moon,Monitor,Palette as PaletteIcon,Settings2,Sun,X} from 'lucide-react';
import {T,useLanguage,translate} from './Language';
import {useAppearance,PALETTES,isHex,type AppearanceMode,type Palette} from './AppearanceProvider';

const paletteKeys:Record<Palette,'settings.palette.lime'|'settings.palette.ocean'|'settings.palette.rose'|'settings.palette.terracotta'|'settings.palette.violet'>={
 lime:'settings.palette.lime',ocean:'settings.palette.ocean',rose:'settings.palette.rose',terracotta:'settings.palette.terracotta',violet:'settings.palette.violet'
};
const modes=[{id:'light',Icon:Sun,key:'settings.light'},{id:'dark',Icon:Moon,key:'settings.dark'},{id:'system',Icon:Monitor,key:'settings.system'}] as const;
const languages=[{id:'uz',name:"O‘zbekcha"},{id:'ru',name:'Русский'},{id:'en',name:'English'}] as const;
type View='main'|'language'|'appearance'|'colors';

export default function SettingsMenu({compact=false}:{compact?:boolean}){
 const {locale,setLocale}=useLanguage();
 const [open,setOpen]=useState(false);
 const [view,setView]=useState<View>('main');
 const [mounted,setMounted]=useState(false);
 const closeRef=useRef<HTMLButtonElement>(null);
 const {palette,setPalette,mode,setMode,custom,setCustom,customEnabled,setCustomEnabled}=useAppearance();
 const accent=customEnabled?custom:PALETTES[palette];
 const currentColorName=customEnabled?translate('settings.custom',locale):translate(paletteKeys[palette],locale);
 const modeLabel=modes.find(m=>m.id===mode)?.key??'settings.system';
 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{
  if(!open)return;
  const old=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){if(view==='main')setOpen(false);else setView('main')}
  };
  window.addEventListener('keydown',key);
  closeRef.current?.focus();
  return()=>{document.body.style.overflow=old;window.removeEventListener('keydown',key)};
 },[open,view]);
 const close=()=>{setOpen(false);setView('main')};
 const title=view==='language'?'settings.language':view==='appearance'?'settings.appearance':view==='colors'?'settings.colors':'settings.open';
 const setLanguage=(value:'uz'|'ru'|'en')=>{setLocale(value);setView('main')};
 const setAppearance=(value:AppearanceMode)=>{setMode(value);setView('main')};
 const setAccent=(value:Palette)=>{setPalette(value);setCustomEnabled(false);setView('main')};
 return <div className="bq-settings">
  <button type="button" className="bq-settings-trigger" onClick={()=>{setView('main');setOpen(true)}} aria-haspopup="dialog" aria-expanded={open} aria-label={translate('settings.open',locale)}>
   <Settings2 size={20}/>{!compact&&<span><T k="settings.open"/></span>}{compact&&<span className="bq-settings-current-language">{locale.toUpperCase()}</span>}
  </button>
  {open&&mounted&&createPortal(
   <div className="bq-mini-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}>
    <section className="bq-mini-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-mini-title">
     <header className="bq-mini-head">
      {view!=='main'&&<button type="button" className="bq-mini-back" onClick={()=>setView('main')} aria-label={translate('settings.back',locale)}><ArrowLeft size={20}/></button>}
      <h2 id="bq-mini-title"><T k={title}/></h2>
      <button ref={closeRef} type="button" className="bq-mini-close" onClick={close} aria-label={translate('settings.close',locale)}><X size={19}/></button>
     </header>
     <div className="bq-mini-body">
      {view==='main'&&<>
       <div className="bq-mini-rows">
        <button type="button" className="bq-mini-row" onClick={()=>setView('language')}>
         <span className="bq-mini-row-icon"><Languages size={19}/></span><span className="bq-mini-row-label"><T k="settings.language"/></span>
         <span className="bq-mini-value">{languages.find(l=>l.id===locale)?.name}</span><ChevronRight size={17} className="bq-mini-chevron"/>
        </button>
        <button type="button" className="bq-mini-row" onClick={()=>setView('appearance')}>
         <span className="bq-mini-row-icon"><Moon size={19}/></span><span className="bq-mini-row-label"><T k="settings.appearance"/></span>
         <span className="bq-mini-value"><T k={modeLabel}/></span><ChevronRight size={17} className="bq-mini-chevron"/>
        </button>
        <button type="button" className="bq-mini-row" onClick={()=>setView('colors')}>
         <span className="bq-mini-row-icon"><PaletteIcon size={19}/></span><span className="bq-mini-row-label"><T k="settings.colorTitle"/></span>
         <span className="bq-mini-value"><span className="bq-mini-color-dot" style={{backgroundColor:accent}}/>{currentColorName}</span><ChevronRight size={17} className="bq-mini-chevron"/>
        </button>
       </div>
       <p className="bq-mini-hint"><Check size={14}/><T k="settings.autoSaved"/></p>
      </>}
      {view==='language'&&<div className="bq-mini-options">
       {languages.map(l=><button key={l.id} type="button" className="bq-mini-option" aria-pressed={locale===l.id} onClick={()=>setLanguage(l.id)}>
        <span className="bq-mini-option-name">{l.name}</span><small>{l.id.toUpperCase()}</small>{locale===l.id&&<Check size={18} className="bq-mini-selected"/>}
       </button>)}
      </div>}
      {view==='appearance'&&<div className="bq-mini-options">
       {modes.map(({id,Icon,key})=><button key={id} type="button" className="bq-mini-option" aria-pressed={mode===id} onClick={()=>setAppearance(id)}>
        <Icon size={19}/><span className="bq-mini-option-name"><T k={key}/></span>{mode===id&&<Check size={18} className="bq-mini-selected"/>}
       </button>)}
      </div>}
      {view==='colors'&&<>
       <div className="bq-mini-color-grid" role="group" aria-label={translate('settings.colors',locale)}>
        {(Object.keys(PALETTES) as Palette[]).map(id=><button key={id} type="button" className="bq-mini-color-choice" aria-pressed={!customEnabled&&palette===id} onClick={()=>setAccent(id)}>
         <span className="bq-mini-color-swatch" style={{backgroundColor:PALETTES[id]}}>{!customEnabled&&palette===id&&<Check size={17}/>}</span>
         <span><T k={paletteKeys[id]}/></span>
        </button>)}
       </div>
       <label className="bq-mini-custom-row">
        <span><T k="settings.custom"/></span><span className="bq-mini-custom-picker"><span style={{backgroundColor:custom}}/><input type="color" value={custom} aria-label={translate('settings.custom',locale)} onChange={e=>{if(isHex(e.target.value)){setCustom(e.target.value);setCustomEnabled(true)}}}/></span>
       </label>
       <p className="bq-mini-hint"><T k="settings.help"/></p>
      </>}
     </div>
    </section>
   </div>,document.body)}
 </div>;
}
