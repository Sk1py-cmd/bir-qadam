export declare const PALETTES:{
 readonly lime:'#C8F31D';
 readonly ocean:'#74D9ED';
 readonly rose:'#FF7AB6';
 readonly terracotta:'#E9A07D';
 readonly violet:'#B5A1F6';
};
export declare const isHex:(value:string)=>boolean;
export declare const contrastRatio:(first:string,second:string)=>number;
export declare function themeTokens(accent:string,dark:boolean):{accent:string;onAccent:string;accentText:string;accentSoft:string;tint:string};
