export const PALETTES=Object.freeze({
 lime:'#C8F31D',
 ocean:'#74D9ED',
 rose:'#FF7AB6',
 terracotta:'#E9A07D',
 violet:'#B5A1F6'
});
export const isHex=s=>/^#[0-9a-fA-F]{6}$/.test(s);
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const toHex=values=>'#'+values.map(n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const av=rgb(a),bv=rgb(b);return toHex(av.map((n,i)=>n+(bv[i]-n)*t))};
const luminance=c=>{const v=rgb(c).map(n=>{const s=n/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
export const contrastRatio=(a,b)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
export function themeTokens(accent,dark){
 if(!isHex(accent))throw new Error('Invalid accent color');
 const surface=dark?'#17181C':'#F5F3EC';
 const card=dark?'#25262C':'#FFFFFF';
 const tint=mix(dark?'#303139':'#ECEAE5',accent,dark?.10:.115);
 const onAccent=contrastRatio(accent,'#000000')>=contrastRatio(accent,'#FFFFFF')?'#000000':'#FFFFFF';
 // Minimum 4.5:1 for small accent-colored text on page, cards and tinted panels.
 let accentText=accent;
 const toward=dark?'#FFFFFF':'#101014';
 for(let i=0;i<=100;i++){
  const candidate=mix(accent,toward,i/100);
  if([surface,card,tint].every(bg=>contrastRatio(candidate,bg)>=4.5)){accentText=candidate;break}
 }
 return {accent,onAccent,accentText,accentSoft:mix(card,accent,dark?.19:.16),tint};
}
