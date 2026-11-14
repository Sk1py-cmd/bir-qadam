'use client';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {Check,Languages,Monitor,Moon,Palette as PaletteIcon,SlidersHorizontal,Sun,X} from 'lucide-react';
import {useLanguage,translate} from './Language';
import {useAppearance,PALETTES,isHex,type AppearanceMode,type Palette} from './AppearanceProvider';

const labels={
 title:{uz:'Moslashtirish',ru:'Настройки',en:'Personalize'},
 subtitle:{uz:'BIR QADAMni o‘zingizga moslang',ru:'Сделайте BIR QADAM удобным для себя',en:'Make BIR QADAM feel like yours'},
 language:{uz:'Til',ru:'Язык',en:'Language'},
 appearance:{uz:'Ko‘rinish',ru:'Оформление',en:'Appearance'},
 colors:{uz:'Asosiy rang',ru:'Цвет акцента',en:'Accent color'},
 custom:{uz:'O‘z rangingiz',ru:'Свой цвет',en:'Custom color'},
 autoSaved:{uz:'O‘zgarishlar avtomatik saqlanadi',ru:'Изменения сохраняются автоматически',en:'Changes are saved automatically'},
 done:{uz:'Tayyor',ru:'Готово',en:'Done'},
 close:{uz:'Yopish',ru:'Закрыть настройки',en:'Close settings'},
 light:{uz:'Yorug‘',ru:'Светлая',en:'Light'},
 dark:{uz:'Qorong‘i',ru:'Тёмная',en:'Dark'},
 system:{uz:'Tizim',ru:'Системная',en:'System'}
} as const;

const languages=[{id:'uz',name:"O‘zbekcha"},{id:'ru',name:'Русский'},{id:'en',name:'English'}] as const;
const modes=[{id:'light',icon:Sun,key:'light'},{id:'dark',icon:Moon,key:'dark'},{id:'system',icon:Monitor,key:'system'}] as const;
const colorKeys:Record<Palette,'settings.palette.lime'|'settings.palette.ocean'|'settings.palette.rose'|'settings.palette.terracotta'|'settings.palette.violet'>={
 lime:'settings.palette.lime',ocean:'settings.palette.ocean',rose:'settings.palette.rose',terracotta:'settings.palette.terracotta',violet:'settings.palette.violet'
};

export default function SettingsMenu({compact=false}:{compact?:boolean}){
 const {locale,setLocale}=useLanguage();
 const {palette,setPalette,mode,setMode,custom,setCustom,customEnabled,setCustomEnabled}=useAppearance();
 const [open,setOpen]=useState(false);
 const [mounted,setMounted]=useState(false);
 const triggerRef=useRef<HTMLButtonElement>(null);
 const closeRef=useRef<HTMLButtonElement>(null);
 const sheetRef=useRef<HTMLElement>(null);
 const text=(key:keyof typeof labels)=>labels[key][locale];
 const accent=customEnabled?custom:PALETTES[palette];

 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{
  if(!open)return;
  const previousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  closeRef.current?.focus();
  const keydown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();setOpen(false);return;}
   if(event.key!=='Tab')return;
   const focusables=Array.from(sheetRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),a[href]')??[]);
   if(!focusables.length)return;
   const first=focusables[0];
   const last=focusables[focusables.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  };
  document.addEventListener('keydown',keydown);
  return()=>{
   document.body.style.overflow=previousOverflow;
   document.removeEventListener('keydown',keydown);
   triggerRef.current?.focus();
  };
 },[open]);

 const selectPalette=(value:Palette)=>{setPalette(value);setCustomEnabled(false);};
 const selectMode=(value:AppearanceMode)=>setMode(value);

 return <div className="bq-settings">
  <button ref={triggerRef} type="button" className="bq-settings-trigger" aria-haspopup="dialog"
    aria-expanded={open} aria-label={text('title')} onClick={()=>setOpen(true)}>
   <SlidersHorizontal size={19} aria-hidden="true"/>
   <span className="bq-settings-label">{compact?locale.toUpperCase():text('title')}</span>
   <span className="bq-settings-accent" style={{backgroundColor:accent}} aria-hidden="true"/>
  </button>

  {open&&mounted&&createPortal(
   <div className="bq-mini-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setOpen(false)}}>
    <section ref={sheetRef} className="bq-mini-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-mini-title" aria-describedby="bq-mini-subtitle">
     <header className="bq-mini-head">
      <div className="bq-mini-head-icon"><PaletteIcon size={21} aria-hidden="true"/></div>
      <div className="bq-mini-head-copy">
       <h2 id="bq-mini-title">{text('title')}</h2>
       <p id="bq-mini-subtitle">{text('subtitle')}</p>
      </div>
      <button ref={closeRef} className="bq-mini-close" type="button" onClick={()=>setOpen(false)} aria-label={text('close')}><X size={19}/></button>
     </header>

     <div className="bq-mini-body">
      <div className="bq-mini-section">
       <div className="bq-mini-section-title"><Languages size={16} aria-hidden="true"/><span>{text('language')}</span></div>
       <div className="bq-mini-lang-grid" role="group" aria-label={text('language')}>
        {languages.map(language=><button type="button" key={language.id}
          className="bq-mini-language" aria-pressed={locale===language.id}
          onClick={()=>setLocale(language.id)}>
          <span className="bq-mini-language-code">{language.id.toUpperCase()}</span>
          <span className="bq-mini-language-name">{language.name}</span>
         </button>)}
       </div>
      </div>

      <div className="bq-mini-section">
       <div className="bq-mini-section-title"><Sun size={16} aria-hidden="true"/><span>{text('appearance')}</span></div>
       <div className="bq-mini-theme-grid" role="group" aria-label={text('appearance')}>
        {modes.map(({id,icon:Icon,key})=><button key={id} type="button"
          className="bq-mini-theme" aria-pressed={mode===id}
          onClick={()=>selectMode(id)}>
          <Icon size={19} aria-hidden="true"/>
          <span>{text(key)}</span>
          {mode===id&&<Check className="bq-mini-theme-check" size={13} aria-hidden="true"/>}
         </button>)}
       </div>
      </div>

      <div className="bq-mini-section bq-mini-section-color">
       <div className="bq-mini-section-title"><PaletteIcon size={16} aria-hidden="true"/><span>{text('colors')}</span></div>
       <div className="bq-mini-palette-grid" role="group" aria-label={text('colors')}>
        {(Object.keys(PALETTES) as Palette[]).map(color=><button key={color} type="button"
          className="bq-mini-palette" aria-pressed={!customEnabled&&palette===color}
          onClick={()=>selectPalette(color)} aria-label={translate(colorKeys[color],locale)}
          title={translate(colorKeys[color],locale)}>
          <span className="bq-mini-palette-circle" style={{'--bq-palette-color':PALETTES[color]} as CSSProperties}>
           {!customEnabled&&palette===color&&<Check size={16} strokeWidth={2.5} aria-hidden="true"/>}
          </span>
          <span className="bq-mini-palette-name">{translate(colorKeys[color],locale)}</span>
         </button>)}
       </div>
       <label className="bq-mini-custom-row">
        <span>{text('custom')}</span>
        <span className="bq-mini-custom-input">
         <span className="bq-mini-custom-dot" style={{backgroundColor:custom}} aria-hidden="true"/>
         <span className="bq-mini-custom-code">{custom.toUpperCase()}</span>
         <input type="color" value={custom} aria-label={text('custom')}
           onChange={event=>{if(isHex(event.target.value)){setCustom(event.target.value);setCustomEnabled(true);}}}/>
        </span>
       </label>
      </div>
     </div>

     <footer className="bq-mini-footer">
      <span className="bq-mini-save"><Check size={15} aria-hidden="true"/>{text('autoSaved')}</span>
      <button className="bq-mini-done" type="button" onClick={()=>setOpen(false)}>{text('done')}</button>
     </footer>
    </section>
   </div>,document.body)}
 </div>;
}
