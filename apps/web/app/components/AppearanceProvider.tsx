'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {PALETTES,isHex,themeTokens} from '../lib/theme-colors.mjs';
export {PALETTES,isHex} from '../lib/theme-colors.mjs';
export type Palette=keyof typeof PALETTES;
export type AppearanceMode='light'|'dark'|'system';
type Appearance={palette:Palette;setPalette:(p:Palette)=>void;mode:AppearanceMode;setMode:(m:AppearanceMode)=>void;custom:string;setCustom:(c:string)=>void;customEnabled:boolean;setCustomEnabled:(v:boolean)=>void};
const Context=createContext<Appearance|null>(null);
export function AppearanceProvider({children}:{children:ReactNode}){
 const[palette,setPalette]=useState<Palette>('lime');
 const[mode,setMode]=useState<AppearanceMode>('system');
 const[custom,setCustom]=useState('#C8F31D');
 const[customEnabled,setCustomEnabled]=useState(false);
 const[ready,setReady]=useState(false);
 useEffect(()=>{
  try{
   const p=localStorage.getItem('birqadam-theme');
   if(p&&Object.prototype.hasOwnProperty.call(PALETTES,p))setPalette(p as Palette);
   const m=localStorage.getItem('birqadam-mode');if(m==='light'||m==='dark'||m==='system')setMode(m);
   const c=localStorage.getItem('birqadam-custom-color');if(c&&isHex(c))setCustom(c);
   setCustomEnabled(localStorage.getItem('birqadam-use-custom')==='true');
  }catch{}
  setReady(true);
 },[]);
 useEffect(()=>{
  if(!ready)return;
  const root=document.documentElement;
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  const apply=()=>{
   const dark=mode==='dark'||(mode==='system'&&media.matches);
   const base=customEnabled?custom:PALETTES[palette];
   const tokens=themeTokens(base,dark);
   root.dataset.mode=dark?'dark':'light';
   root.dataset.theme=palette;
   root.style.setProperty('--accent',tokens.accent);
   root.style.setProperty('--accent-on',tokens.onAccent);
   root.style.setProperty('--accent-strong',tokens.accentText);
   root.style.setProperty('--accent-soft',tokens.accentSoft);
   root.style.setProperty('--tint',tokens.tint);
   root.style.setProperty('--focus-color',tokens.accentText);
  };
  apply();
  media.addEventListener('change',apply);
  try{
   localStorage.setItem('birqadam-theme',palette);
   localStorage.setItem('birqadam-mode',mode);
   localStorage.setItem('birqadam-custom-color',custom);
   localStorage.setItem('birqadam-use-custom',String(customEnabled));
  }catch{}
  return()=>media.removeEventListener('change',apply);
 },[palette,mode,custom,customEnabled,ready]);
 return <Context.Provider value={{palette,setPalette,mode,setMode,custom,setCustom,customEnabled,setCustomEnabled}}>{children}</Context.Provider>;
}
export function useAppearance(){
 const value=useContext(Context);
 if(!value)throw new Error('useAppearance must be used within AppearanceProvider');
 return value;
}
