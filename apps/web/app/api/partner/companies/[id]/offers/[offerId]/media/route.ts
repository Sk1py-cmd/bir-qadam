import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../../../../lib/admin-server';
import {MAX_UPLOAD_BYTES,readMedia} from '../../../../../../../lib/market-media';
import {recordId} from '../../../../../../../lib/marketplace-validation';
import {legacyPartnerPortalEnabled,PARTNER_COOKIE,csrfPartner,partnerFromToken,partnerOwnership} from '../../../../../../../lib/partner-portal';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string;offerId:string}>};
const fail=(code:number,error:string)=>NextResponse.json({error},{status:code,headers:{'Cache-Control':'no-store'}});
export async function PUT(request:NextRequest,ctx:Context){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 if(!csrfPartner(request))return fail(403,'Invalid origin');
 const {id,offerId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(offerId).success)return fail(404,'Not found');
 if(Number(request.headers.get('content-length')||0)>MAX_UPLOAD_BYTES)return fail(413,'Too large');
 const form=await request.formData().catch(()=>null);
 if(!form)return fail(400,'Invalid form');
 let images:Awaited<ReturnType<typeof readMedia>>;
 try{images=await readMedia(form,true)}catch{return fail(400,'Invalid images')}
 const raw=form.get('order');
 let order:string[];
 try{
  const value=typeof raw==='string'?JSON.parse(raw):null;
  if(!Array.isArray(value)||value.length>5||value.some(x=>typeof x!=='string'||x.length>80)||new Set(value).size!==value.length)throw Error('order');
  order=value;
  const requestedNew=order.filter(x=>x.startsWith('new:')).map(x=>Number(x.slice(4)));
  if(requestedNew.length!==images.length||
    requestedNew.some(n=>!Number.isInteger(n)||n<0||n>=images.length)||
    new Set(requestedNew).size!==images.length)throw Error('new');
 }catch{return fail(400,'Invalid image order')}
 try{
  const user=await partnerFromToken(request.cookies.get(PARTNER_COOKIE)?.value);
  if(!user)return fail(401,'Unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const owned=await partnerOwnership(db,user.id,id,true);
   if(!owned){await db.query('ROLLBACK');return fail(404,'Not found')}
   if(!owned.active){await db.query('ROLLBACK');return fail(403,'Company is inactive')}
   const current=await db.query('SELECT id FROM partner_offers WHERE partner_id=$1 AND id=$2 FOR UPDATE',[id,offerId]);
   if(!current.rowCount){await db.query('ROLLBACK');return fail(404,'Not found')}
   const previous=await db.query('SELECT id,content_type,body FROM partner_offer_media WHERE offer_id=$1',[offerId]);
   const map=new Map<string,{mime:string;body:Buffer}>(previous.rows.map(row=>[row.id,{mime:row.content_type,body:row.body}]));
   const arranged:{mime:string;body:Buffer}[]=[];
   for(const key of order){
    if(key.startsWith('new:')){
     const n=Number(key.slice(4));
     arranged.push({mime:images[n].image.mime,body:images[n].image.body});
    }else{
     const old=map.get(key);
     if(!old){await db.query('ROLLBACK');return fail(400,'Invalid image reference')}
     arranged.push(old);
    }
   }
   await db.query('DELETE FROM partner_offer_media WHERE offer_id=$1',[offerId]);
   for(let position=0;position<arranged.length;position++){
    const file=arranged[position];
    await db.query(`INSERT INTO partner_offer_media(offer_id,position,content_type,body)
     VALUES($1,$2,$3,$4)`,[offerId,position,file.mime,file.body]);
   }
   await db.query('UPDATE partner_offers SET is_active=false,updated_at=now() WHERE partner_id=$1 AND id=$2',[id,offerId]);
   await db.query(`INSERT INTO partner_offer_owner_events(offer_id,actor_id,action)
    VALUES($1,$2,'photos_updated')`,[offerId,user.id]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true,pendingReview:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Unable to save photos')}
  finally{db.release()}
 }catch{return fail(503,'Service unavailable')}
}
