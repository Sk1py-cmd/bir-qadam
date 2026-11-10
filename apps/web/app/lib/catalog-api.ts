import { NextResponse } from 'next/server';
const url=(process.env.BIR_QADAM_API_URL ?? process.env.API_BASE_URL ?? '').trim();
export function catalogApiConfigured(){return url.length>0;}
export function validId(value:string){return /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);}
export async function catalogFetch(path:string){
 if(!catalogApiConfigured())return NextResponse.json({data:[],has_more:false,source:'unconfigured'});
 try{
  const upstream=new URL(path,url.endsWith('/')?url:url+'/');
  if(!['http:','https:'].includes(upstream.protocol))throw Error('Unsupported API protocol');
  const response=await fetch(upstream,{cache:'no-store',headers:{accept:'application/json'},signal:AbortSignal.timeout(7000)});
  if(response.status===404)return NextResponse.json({error:'not_found'},{status:404});
  if(!response.ok)return NextResponse.json({error:'upstream_unavailable'},{status:503});
  const payload:unknown=await response.json();
  if(!payload||typeof payload!=='object')throw Error('Bad catalog response');
  return NextResponse.json({...payload as object,source:'live'},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'catalog_unavailable'},{status:503});}
}
