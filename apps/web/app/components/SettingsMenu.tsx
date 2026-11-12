'use client';
import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {Check,CheckCheck,Moon,Settings2,Sun,Monitor,X} from 'lucide-react';
import {T,useLanguage,translate} from './Language';
import {useAppearance,PALETTES,isHex} from './AppearanceProvider';

const palettes=Object.entries(PALETTES).map(([id,color])=>({id:id as keyof typeof PALETTES,color}));
const paletteKeys={lime:'settings.palette.lime',ocean:'settings.palette.ocean',rose:'settings.palette.rose',terracotta:'settings.palette.terracotta',violet:'settings.palette.violet'} as const;
const modes=[{id:'light',Icon:Sun,key:'settings.light'},{id:'dark',Icon:Moon,key:'settings.dark'},{id:'system',Icon:Monitor,key:'settings.system'}] as const;

export default function SettingsMenu({compact=false}:{compact?:boolean}){
 const {locale,setLocale}=useLanguage();
 const [open,setOpen]=useState(false);
 const [mounted,setMounted]=useState(false);
 useEffect(()=>setMounted(true),[]);
 const {palette,setPalette,mode,setMode,custom,setCustom,customEnabled,setCustomEnabled}=useAppearance();
 const currentColor=customEnabled?custom:PALETTES[palette];
 const currentName=customEnabled?translate('settings.custom',locale):translate(paletteKeys[palette],locale);
 useEffect(()=>{
  if(!open)return;
  const old=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};
  window.addEventListener('keydown',key);
  return()=>{document.body.style.overflow=old;window.removeEventListener('keydown',key)};
 },[open]);
 return <div className="bq-settings">
  <button type="button" className="bq-settings-trigger" onClick={()=>setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-label={translate('settings.open',locale)}>
   <Settings2 size={20}/>{!compact&&<span><T k="settings.open"/></span>}{compact&&<span className="bq-settings-current-language">{locale.toUpperCase()}</span>}
  </button>
  {open&&mounted&&createPortal(<div className="bq-settings-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
   <section className="bq-settings-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-settings-sheet-title">
    <header className="bq-settings-sheet-head"><div><h2 id="bq-settings-sheet-title"><T k="settings.open"/></h2><p><T k="settings.preferencesHint"/></p></div>
     <button className="bq-settings-sheet-close" type="button" onClick={()=>setOpen(false)} aria-label={translate('settings.close',locale)}><X size={21}/></button>
    </header>
    <div className="bq-settings-sheet-scroll">
     <section className="bq-settings-section" aria-labelledby="bq-language-title">
      <h3 id="bq-language-title"><T k="settings.language"/></h3>
      <div className="bq-settings-language-options" role="group" aria-label={translate('settings.language',locale)}>
       {([{id:'uz',name:"O‘zbekcha"},{id:'ru',name:'Русский'},{id:'en',name:'English'}] as const).map(l=><button type="button" key={l.id} aria-pressed={locale===l.id} onClick={()=>setLocale(l.id)}>
        <strong>{l.id.toUpperCase()}</strong><small>{l.name}</small>{locale===l.id&&<Check size={15}/>}
       </button>)}
      </div>
     </section>
     <section className="bq-settings-section" aria-labelledby="bq-appearance-title">
      <h3 id="bq-appearance-title"><T k="settings.appearance"/></h3>
      <div className="bq-settings-theme-options">
       {modes.map(({id,Icon,key})=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}><Icon size={21}/><span><T k={key}/></span>{mode===id&&<span className="bq-settings-selected-dot"/>}</button>)}
      </div>
     </section>
     <section className="bq-settings-section bq-settings-accent" aria-labelledby="bq-colors-title">
      <h3 id="bq-colors-title"><T k="settings.colors"/></h3>
      <div className="bq-settings-selection">
       <span className="bq-settings-selection-dot" style={{backgroundColor:currentColor}}/>
       <strong>{currentName}</strong><code>{currentColor.toUpperCase()}</code>
      </div>
      <div className="bq-settings-color-options">
       {palettes.map(p=><button type="button" key={p.id} className="bq-settings-color-option" aria-label={translate(paletteKeys[p.id],locale)} aria-pressed={!customEnabled&&palette===p.id} onClick={()=>{setPalette(p.id);setCustomEnabled(false)}}>
        <span className="bq-settings-color-swatch" style={{backgroundColor:p.color}}>{!customEnabled&&palette===p.id&&<Check size={18}/>}</span>
        <small><T k={paletteKeys[p.id]}/></small>
       </button>)}
      </div>
      <label className="bq-settings-custom-input"><span><T k="settings.custom"/></span><span className="bq-settings-custom-control"><span style={{backgroundColor:custom}}/><input type="color" value={custom} aria-label={translate('settings.custom',locale)} onChange={e=>{if(isHex(e.target.value)){setCustom(e.target.value);setCustomEnabled(true)}}}/></span></label>
      <p className="bq-settings-note"><T k="settings.help"/></p>
     </section>
    </div>
    <div className="bq-settings-sheet-footer"><button type="button" onClick={()=>setOpen(false)}><CheckCheck size={19}/><T k="settings.done"/></button></div>
   </section>
  </div>,document.body)}
 </div>;
}
