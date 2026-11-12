'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,Moon,Settings2,Sun,Monitor,X} from 'lucide-react';
import {T,useLanguage,translate} from './Language';
import {useAppearance,PALETTES,isHex} from './AppearanceProvider';
const palettes=Object.entries(PALETTES).map(([id,color])=>({id:id as keyof typeof PALETTES,color}));
const paletteKeys={lime:'settings.palette.lime',ocean:'settings.palette.ocean',rose:'settings.palette.rose',terracotta:'settings.palette.terracotta',violet:'settings.palette.violet'} as const;
export default function SettingsMenu({compact=false}:{compact?:boolean}){
 const {locale,setLocale}=useLanguage();
 const [open,setOpen]=useState(false);
 const ref=useRef<HTMLDivElement>(null);
 const {palette,setPalette,mode,setMode,custom,setCustom,customEnabled,setCustomEnabled}=useAppearance();
 const currentColor=customEnabled?custom:PALETTES[palette];
 const currentColorName=customEnabled?translate('settings.custom',locale):translate(paletteKeys[palette],locale);
 useEffect(()=>{
  if(!open)return;
  const click=(e:PointerEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))setOpen(false);};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};
  window.addEventListener('pointerdown',click);window.addEventListener('keydown',key);
  return()=>{window.removeEventListener('pointerdown',click);window.removeEventListener('keydown',key);};
 },[open]);
 return <div ref={ref} className="bq-settings">
  <button className="bq-settings-trigger" type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={translate('settings.open',locale)} onClick={()=>setOpen(x=>!x)}>
   <Settings2 size={21} strokeWidth={2}/><span><T k="settings.open"/></span>{compact&&<span className="bq-settings-current-language">{locale.toUpperCase()}</span>}
  </button>
  {open&&<div className="bq-settings-panel" role="dialog" aria-label={translate('settings.open',locale)}>
   <div className="bq-settings-heading"><strong><T k="settings.open"/></strong><button type="button" onClick={()=>setOpen(false)} aria-label={translate('settings.close',locale)}><X size={19}/></button></div>
   <div className="bq-settings-group"><span><T k="settings.language"/></span><div className="bq-settings-languages" role="group" aria-label={translate('settings.language',locale)}>{(['uz','ru','en'] as const).map(l=><button type="button" key={l} aria-pressed={locale===l} onClick={()=>setLocale(l)}>{l.toUpperCase()}</button>)}</div></div>
   <div className="bq-settings-group"><span><T k="settings.appearance"/></span><div className="bq-settings-modes">{([{id:'light',icon:Sun,k:'settings.light'},{id:'dark',icon:Moon,k:'settings.dark'},{id:'system',icon:Monitor,k:'settings.system'}] as const).map(v=><button type="button" key={v.id} aria-pressed={mode===v.id} onClick={()=>setMode(v.id)}><v.icon size={17}/><T k={v.k}/></button>)}</div></div>
   <div className="bq-settings-group"><span><T k="settings.colors"/></span>
    <div className="bq-settings-accent-preview"><span className="bq-settings-accent-preview-swatch" style={{background:currentColor}}/><strong>{currentColorName}</strong><code>{currentColor.toUpperCase()}</code></div>
    <div className="bq-settings-palettes">{palettes.map(p=><button type="button" key={p.id} title={translate(paletteKeys[p.id],locale)} aria-label={translate(paletteKeys[p.id],locale)} aria-pressed={!customEnabled&&palette===p.id} onClick={()=>{setPalette(p.id);setCustomEnabled(false)}} style={{'--color':p.color} as React.CSSProperties}>{!customEnabled&&palette===p.id?<Check size={15}/>:null}</button>)}</div>
    <label className="bq-settings-custom"><T k="settings.custom"/><input type="color" aria-label={translate('settings.custom',locale)} value={custom} onChange={e=>{if(isHex(e.target.value)){setCustom(e.target.value);setCustomEnabled(true)}}}/></label>
   </div>
   <p className="bq-settings-footnote"><T k="settings.help"/></p>
  </div>}
 </div>;
}
