'use client';
import { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
type Theme='lime'|'ocean'|'rose'|'terracotta'|'violet';
const themes:{id:Theme;hex:string;name:string}[]=[
{id:'lime',hex:'#c8f31d',name:'Lime'},
{id:'ocean',hex:'#74d9ed',name:'Ocean'},
{id:'rose',hex:'#ff91ba',name:'Rose'},
{id:'terracotta',hex:'#e9a07d',name:'Terracotta'},
{id:'violet',hex:'#b5a1f6',name:'Violet'}];
export function ThemeSwitcher(){
 const [theme,setTheme]=useState<Theme>('lime');
 useEffect(()=>{const saved=localStorage.getItem('birqadam-theme');if(themes.some(t=>t.id===saved))setTheme(saved as Theme);},[]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('birqadam-theme',theme);},[theme]);
 return <div className="theme-switcher" role="group" aria-label="Theme colors / Цвета / Ranglar"><Palette size={15} aria-hidden="true"/>{themes.map(t=><button key={t.id} type="button" title={t.name} aria-label={t.name} aria-pressed={theme===t.id} onClick={()=>setTheme(t.id)} style={{'--swatch':t.hex} as React.CSSProperties}/>)}</div>;
}