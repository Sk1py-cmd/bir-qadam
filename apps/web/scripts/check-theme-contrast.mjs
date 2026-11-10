import assert from 'node:assert/strict';
import {PALETTES,contrastRatio,themeTokens} from '../app/lib/theme-colors.mjs';

const custom=['#000000','#FFFFFF','#777777','#082A55','#00EE44','#00FFFF','#FF0000','#333333','#999999','#F5F3EC','#17181C','#123ABC'];
let checked=0;
for(const [name,color] of Object.entries({...PALETTES,...Object.fromEntries(custom.map((value,i)=>['custom-'+i,value]))})){
 for(const dark of [false,true]){
  const tokens=themeTokens(color,dark);
  const page=dark?'#17181C':'#F5F3EC';
  const card=dark?'#25262C':'#FFFFFF';
  const foreground=dark?'#F5F3EC':'#101014';
  const muted=dark?'#CCCDD3':'#50525A';
  const checkpoints=[
   ['text on accent',tokens.onAccent,color],
   ['accent text on page',tokens.accentText,page],
   ['accent text on card',tokens.accentText,card],
   ['accent text on tinted area',tokens.accentText,tokens.tint],
   ['normal text on page',foreground,page],
   ['normal text on tinted area',foreground,tokens.tint],
   ['normal text on soft accent',foreground,tokens.accentSoft],
   ['muted text on page',muted,page],
   ['muted text on card',muted,card],
   ['muted text on tinted area',muted,tokens.tint]
  ];
  for(const [label,fg,bg] of checkpoints){
   const ratio=contrastRatio(fg,bg);
   assert.ok(ratio>=4.5, name+' ('+(dark?'dark':'light')+'): '+label+' '+ratio.toFixed(2)+':1');
   checked++;
  }
 }
}
console.log('PASS: '+checked+' AA contrast checks (5 preset palettes + '+custom.length+' custom colors, light/dark).');
