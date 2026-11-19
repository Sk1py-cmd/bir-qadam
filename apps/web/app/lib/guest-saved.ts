// Guest-only saved partners. No identity, phone or private data is retained.
// Explicitly local to one browser: account sync requires verified sign-in.
export type SavedPartner={id:string;name:string;city:string;kind:string};
const KEY='bq-guest-saved-partners-v1';
export const SAVED_EVENT='bq-guest-saved-updated';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const MAX=60;
function valid(value:unknown):value is SavedPartner{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const item=value as Record<string,unknown>;
 return typeof item.id==='string'&&UUID.test(item.id)&&
  typeof item.name==='string'&&item.name.length>0&&item.name.length<=160&&
  typeof item.city==='string'&&item.city.length<=120&&
  typeof item.kind==='string'&&item.kind.length<=60;
}
export function readSavedPartners():SavedPartner[]{
 if(typeof window==='undefined')return [];
 try{
  const raw=window.localStorage.getItem(KEY);
  const parsed=raw?JSON.parse(raw):[];
  if(!Array.isArray(parsed))return [];
  const ids=new Set<string>();
  return parsed.filter((v:unknown):v is SavedPartner=>valid(v)).filter(item=>{
   const id=item.id.toLowerCase();
   if(ids.has(id))return false;
   ids.add(id);
   return true;
  }).slice(0,MAX);
 }catch{return [];}
}
export function toggleSavedPartner(item:SavedPartner):{saved:boolean}|null{
 if(typeof window==='undefined'||!valid(item))return null;
 try{
  const previous=readSavedPartners();
  const exists=previous.some(value=>value.id.toLowerCase()===item.id.toLowerCase());
  const next=exists?previous.filter(value=>value.id.toLowerCase()!==item.id.toLowerCase()):[item,...previous].slice(0,MAX);
  window.localStorage.setItem(KEY,JSON.stringify(next));
  window.dispatchEvent(new Event(SAVED_EVENT));
  return {saved:!exists};
 }catch{return null;}
}
