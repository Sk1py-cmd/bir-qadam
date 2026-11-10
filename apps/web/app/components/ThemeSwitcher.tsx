'use client';
import { useEffect, useState } from 'react';
import { Palette, Sun, Moon, Monitor } from 'lucide-react';
import { T } from './Language';
type Theme='lime'|'ocean'|'rose'|'terracotta'|'violet';
type Mode='light'|'dark'|'system';
const themes:{id:Theme;hex:string;name:string}[]=[
{id:'lime',hex:'#c8f31d',name:'Lime'},
{id:'ocean',hex:'#74d9ed',name:'Ocean'},
{id:'rose',hex:'#ff91ba',name:'Rose'},
{id:'terracotta',hex:'#e9a07d',name:'Terracotta'},
{id:'violet',hex:'#b5a1f6',name:'Violet'}];
const validHex=(s:string)=>/^#[0-9a-fA-F]{6}$/.test(s);
export function ThemeSwitcher(){
 const [theme,setTheme]=useState<Theme>('lime');
 const [mode,setMode]=useState<Mode>('system');
 const [custom,setCustom]=useState('#c8f31d');
 const [useCustom,setUseCustom]=useState(false);
 const [open,setOpen]=useState(false);
 useEffect(()=>{
  try {
   const t=localStorage.getItem('birqadam-theme');if(themes.some(x=>x.id===t))setTheme(t as Theme);
   const m=localStorage.getItem('birqadam-mode');if(m==='light'||m==='dark'||m==='system')setMode(m);
   const c=localStorage.getItem('birqadam-custom-color');if(c&&validHex(c))setCustom(c);
   setUseCustom(localStorage.getItem('birqadam-use-custom')==='true');
  }catch{}
 },[]);
 useEffect(()=>{
  const root=document.documentElement;
  root.dataset.theme=theme;
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  const apply=()=>{root.dataset.mode=mode==='system'?(media.matches?'dark':'light'):mode;};
  apply();media.addEventListener('change',apply);
  try{localStorage.setItem('birqadam-theme',theme);localStorage.setItem('birqadam-mode',mode);localStorage.setItem('birqadam-custom-color',custom);localStorage.setItem('birqadam-use-custom',String(useCustom));}catch{}
  if(useCustom){root.style.setProperty('--accent',custom);root.style.setProperty('--accent-soft',custom);root.style.setProperty('--accent-strong',custom);}else{root.style.removeProperty('--accent');root.style.removeProperty('--accent-soft');root.style.removeProperty('--accent-strong');}
  return ()=>media.removeEventListener('change',apply);
 },[theme,mode,custom,useCustom]);
 return <div className="appearance-picker">
  <button type="button" className="appearance-trigger" aria-label="Appearance / Оформление / Ko‘rinish" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><Palette size={17}/><span><T k="settings.colors"/></span></button>
  {open&&<div className="appearance-panel">
   <strong><T k="settings.mode"/></strong>
   <div className="appearance-modes">
    {([{id:'light',icon:Sun,key:'settings.light'},{id:'dark',icon:Moon,key:'settings.dark'},{id:'system',icon:Monitor,key:'settings.system'}] as const).map(x=><button type="button" key={x.id} aria-pressed={mode===x.id} onClick={()=>setMode(x.id)}><x.icon size={16}/><T k={x.key}/></button>)}
   </div>
   <strong><T k="settings.colors"/></strong>
   <div className="appearance-swatches">{themes.map(t=><button key={t.id} type="button" title={t.name} aria-label={t.name} aria-pressed={!useCustom&&theme===t.id} onClick={()=>{setTheme(t.id);setUseCustom(false)}} style={{'--swatch':t.hex} as React.CSSProperties}/>)}</div>
   <label className="appearance-custom"><T k="settings.custom"/><input type="color" value={custom} onChange={e=>{if(validHex(e.target.value)){setCustom(e.target.value);setUseCustom(true)}}}/></label>
  </div>}
 </div>;
}