import {adminMayManagePartner} from '../../../../../../../lib/admin-territory';
import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../../../../lib/admin-server';
import {MAX_UPLOAD_BYTES,readMedia} from '../../../../../../../lib/market-media';
import {recordId} from '../../../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string;offerId:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function PUT(req:NextRequest,ctx:C){
 if(!csrfSafe(req))return fail(403,'origin');
 const {id,offerId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(offerId).success)return fail(400,'invalid_id');
 if(Number(req.headers.get('content-length')||0)>MAX_UPLOAD_BYTES)return fail(413,'too_large');
 const form=await req.formData().catch(()=>null);
 if(!form)return fail(400,'invalid_form');
 let media:Awaited<ReturnType<typeof readMedia>>;
 try{media=await readMedia(form,true)}catch{return fail(400,'invalid_images')}
 const raw=form.get('order');
 let order:string[];
 try{const p=typeof raw==='string'?JSON.parse(raw):null;if(!Array.isArray(p)||p.length>5||p.some(i=>typeof i!=='string'||i.length>80)||new Set(p).size!==p.length)throw Error('invalid');order=p as string[]}
 catch{return fail(400,'invalid_order')}
 const requestedNew=order.filter(i=>i.startsWith('new:')).map(i=>Number(i.slice(4)));
 if(requestedNew.length!==media.length||requestedNew.some(i=>!Number.isInteger(i)||i<0||i>=media.length)||new Set(requestedNew).size!==media.length)return fail(400,'invalid_order');
 try{
  const admin=await adminFromToken(req.cookies.get(ADMIN_COOKIE)?.value);if(!admin)return fail(401,'unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   if(!await adminMayManagePartner(db,admin,id)){await db.query('ROLLBACK');return fail(403,'Outside assigned territory')}
   const offer=await db.query('SELECT id FROM partner_offers WHERE id=$1 AND partner_id=$2 FOR UPDATE',[offerId,id]);
   if(!offer.rowCount){await db.query('ROLLBACK');return fail(404,'not_found')}
   const old=await db.query('SELECT id,content_type,body FROM partner_offer_media WHERE offer_id=$1',[offerId]);
   const existing=new Map<string,{content_type:string;body:Buffer}>(old.rows.map(row=>[row.id,{content_type:row.content_type,body:row.body}]));
   const rows:{mime:string;body:Buffer}[]=[];
   for(const key of order){
    if(key.startsWith('new:')){
     const n=Number(key.slice(4));rows.push({mime:media[n].image.mime,body:media[n].image.body});
    }else{
     const img=existing.get(key);if(!img){await db.query('ROLLBACK');return fail(400,'invalid_image_reference');}
     rows.push({mime:img.content_type,body:img.body});
    }
   }
   await db.query('DELETE FROM partner_offer_media WHERE offer_id=$1',[offerId]);
   for(let position=0;position<rows.length;position++)await db.query('INSERT INTO partner_offer_media(offer_id,position,content_type,body) VALUES($1,$2,$3,$4)',[offerId,position,rows[position].mime,rows[position].body]);
   await db.query('UPDATE partner_offers SET is_active=false,updated_at=now() WHERE id=$1 AND partner_id=$2',[offerId,id]);
   await db.query("INSERT INTO partner_offer_admin_events(offer_id,actor_id,action) VALUES($1,$2,'updated')",[offerId,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'unavailable')}finally{db.release()}
 }catch{return fail(503,'unavailable')}
}
