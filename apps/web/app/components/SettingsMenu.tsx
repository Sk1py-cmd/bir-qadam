'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Settings2, Sun, Monitor, X } from 'lucide-react';
import { T, useLanguage, translate } from './Language';

type Palette='lime'|'ocean'|'rose'|'terracotta'|'violet';
type Mode='light'|'dark'|'system';
const palettes:{id:Palette;name:string;color:string}[]=[
 {id:'lime',name:'Lime',color:'#C8F31D'},
 {id:'ocean',name:'Ocean',color:'#74D9ED'},
 {id:'rose',name:'Rose',color:'#FF7AB6'},
 {id:'terracotta',name:'Terracotta',color:'#E9A07D'},
 {id:'violet',name:'Violet',color:'#B5A1F6'}
];
const isColor=(value:string)=>/^#[0-9a-fA-F]{6}$/.test(value);
function contrast(hex:string) {
 const ch=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 return .2126*ch[0]+.7152*ch[1]+.0722*ch[2]>.42?'#101014':'#ffffff';
}
export default function SettingsMenu(){
 const {locale,setLocale}=useLanguage();
 const [open,setOpen]=useState(false);
 const [hydrated,setHydrated]=useState(false);
 const [mode,setMode]=useState<Mode>('system');
 const [palette,setPalette]=useState<Palette>('lime');
 const [custom,setCustom]=useState('#C8F31D');
 const [customEnabled,setCustomEnabled]=useState(false);
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  try {
   const savedMode=localStorage.getItem('birqadam-mode'); if(savedMode==='light'||savedMode==='dark'||savedMode==='system')setMode(savedMode);
   const savedPalette=localStorage.getItem('birqadam-theme'); if(palettes.some(p=>p.id===savedPalette))setPalette(savedPalette as Palette);
   const savedColor=localStorage.getItem('birqadam-custom-color'); if(savedColor&&isColor(savedColor))setCustom(savedColor);
   setCustomEnabled(localStorage.getItem('birqadam-use-custom')==='true');
  }catch{}
  setHydrated(true);
 },[]);
 useEffect(()=>{
  if(!hydrated)return;
  const root=document.documentElement;
  const darkMedia=window.matchMedia('(prefers-color-scheme: dark)');
  const apply=()=>{root.dataset.mode=mode==='system'?(darkMedia.matches?'dark':'light'):mode;};
  apply();
  darkMedia.addEventListener('change',apply);
  root.dataset.theme=palette;
  const hex=customEnabled?custom:palettes.find(p=>p.id===palette)!.color;
  if(customEnabled) {
   root.style.setProperty('--accent',hex);
   root.style.setProperty('--accent-strong',hex);
   root.style.setProperty('--accent-soft',hex);
  }else{
   root.style.removeProperty('--accent');
   root.style.removeProperty('--accent-strong');
   root.style.removeProperty('--accent-soft');
  }
  root.style.setProperty('--accent-on',contrast(hex));
  try{
   localStorage.setItem('birqadam-mode',mode);
   localStorage.setItem('birqadam-theme',palette);
   localStorage.setItem('birqadam-custom-color',custom);
   localStorage.setItem('birqadam-use-custom',String(customEnabled));
  }catch{}
  return()=>darkMedia.removeEventListener('change',apply);
 },[mode,palette,custom,customEnabled,hydrated]);
 useEffect(()=>{
  if(!open)return;
  const click=(e:PointerEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))setOpen(false);};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};
  window.addEventListener('pointerdown',click);window.addEventListener('keydown',key);
  return()=>{window.removeEventListener('pointerdown',click);window.removeEventListener('keydown',key);};
 },[open]);
 return <div ref={ref} className="bq-settings">
  <button className="bq-settings-trigger" type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={translate('settings.open',locale)} onClick={()=>setOpen(x=>!x)}>
   <Settings2 size={21} strokeWidth={2}/><span><T k="settings.open"/></span>
  </button>
  {open&&<div className="bq-settings-panel" role="dialog" aria-label={translate('settings.open',locale)}>
   <div className="bq-settings-heading"><strong><T k="settings.open"/></strong><button type="button" onClick={()=>setOpen(false)} aria-label={translate('settings.close',locale)}><X size={19}/></button></div>
   <div className="bq-settings-group"><span><T k="settings.language"/></span><div className="bq-settings-languages" role="group" aria-label={translate('settings.language',locale)}>{(['uz','ru','en'] as const).map(l=><button type="button" key={l} aria-pressed={locale===l} onClick={()=>setLocale(l)}>{l.toUpperCase()}</button>)}</div></div>
   <div className="bq-settings-group"><span><T k="settings.appearance"/></span><div className="bq-settings-modes">{([{id:'light',icon:Sun,k:'settings.light'},{id:'dark',icon:Moon,k:'settings.dark'},{id:'system',icon:Monitor,k:'settings.system'}] as const).map(v=><button type="button" key={v.id} aria-pressed={mode===v.id} onClick={()=>setMode(v.id)}><v.icon size={17}/><T k={v.k}/></button>)}</div></div>
   <div className="bq-settings-group"><span><T k="settings.colors"/></span><div className="bq-settings-palettes">{palettes.map(p=><button type="button" key={p.id} title={p.name} aria-label={p.name} aria-pressed={!customEnabled&&palette===p.id} onClick={()=>{setPalette(p.id);setCustomEnabled(false)}} style={{'--color':p.color} as React.CSSProperties}>{!customEnabled&&palette===p.id?<Check size={15}/>:null}</button>)}</div><label className="bq-settings-custom"><T k="settings.custom"/><input type="color" value={custom} onChange={e=>{if(isColor(e.target.value)){setCustom(e.target.value);setCustomEnabled(true)}}}/></label></div>
   <p className="bq-settings-footnote"><T k="settings.help"/></p>
  </div>}
 </div>;
}
