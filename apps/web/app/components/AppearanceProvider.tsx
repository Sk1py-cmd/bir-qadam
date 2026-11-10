'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';

export const PALETTES={
 lime:'#C8F31D',
 ocean:'#74D9ED',
 rose:'#FF7AB6',
 terracotta:'#E9A07D',
 violet:'#B5A1F6'
} as const;
export type Palette=keyof typeof PALETTES;
export type AppearanceMode='light'|'dark'|'system';
type Appearance={palette:Palette;setPalette:(p:Palette)=>void;mode:AppearanceMode;setMode:(m:AppearanceMode)=>void;custom:string;setCustom:(c:string)=>void;customEnabled:boolean;setCustomEnabled:(v:boolean)=>void};
const Context=createContext<Appearance|null>(null);
export const isHex=(s:string)=>/^#[0-9a-fA-F]{6}$/.test(s);
type RGB=[number,number,number];
const rgb=(hex:string):RGB=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)) as RGB;
const hex=(v:RGB)=>'#'+v.map(n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')).join('');
const mix=(a:string,b:string,t:number)=>hex(rgb(a).map((n,i)=>n+(rgb(b)[i]-n)*t) as RGB);
const luminance=(c:string)=>{const v=rgb(c).map(n=>{const s=n/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
export const contrastRatio=(a:string,b:string)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
export function themeTokens(accent:string,dark:boolean){
 if(!isHex(accent))throw new Error('Invalid accent color');
 const surface=dark?'#17181C':'#F5F3EC';
 const card=dark?'#25262C':'#FFFFFF';
 const tint=mix(dark?'#303139':'#ECEAE5',accent,dark?.10:.115);
 const onAccent=contrastRatio(accent,'#000000')>=contrastRatio(accent,'#FFFFFF')?'#000000':'#FFFFFF';
 // Text and icons must contrast against BOTH the page and raised cards.
 let accentText=accent;
 const toward=dark?'#FFFFFF':'#101014';
 for(let i=0;i<=100;i++){const candidate=mix(accent,toward,i/100);if(contrastRatio(candidate,surface)>=4.5&&contrastRatio(candidate,card)>=4.5&&contrastRatio(candidate,tint)>=4.5){accentText=candidate;break}}
 return {accent,onAccent,accentText,accentSoft:mix(card,accent,dark?.19:.16),tint};
}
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
