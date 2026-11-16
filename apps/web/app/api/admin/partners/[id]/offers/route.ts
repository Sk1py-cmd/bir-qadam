import {adminMayManagePartner} from '../../../../../lib/admin-territory';
import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../../lib/admin-server';
import {partnerOfferData,recordId} from '../../../../../lib/marketplace-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest,ctx:C){
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid ID');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(!await adminMayManagePartner(pool(),admin,id))return fail(403,'Outside assigned territory');
  const data=await pool().query(`SELECT o.id,o.title,o.description,o.price_uzs::text AS price,o.photo_url AS "photoUrl",o.is_active AS active,
   COALESCE((SELECT json_agg(json_build_object('id',m.id,'url','/api/admin/partners/'||o.partner_id::text||'/offers/'||o.id::text||'/media/'||m.id::text) ORDER BY m.position) FROM partner_offer_media m WHERE m.offer_id=o.id),'[]'::json) AS media
   FROM partner_offers o WHERE o.partner_id=$1 ORDER BY o.created_at DESC LIMIT 150`,[id]);
  return NextResponse.json({data:data.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Database unavailable');}
}
export async function POST(request:NextRequest,ctx:C){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid ID');
 const parsed=partnerOfferData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid offer');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   if(!await adminMayManagePartner(db,admin,id)){await db.query('ROLLBACK');return fail(403,'Outside assigned territory')}
   const partner=await db.query('SELECT id FROM partners WHERE id=$1 FOR UPDATE',[id]);
   if(!partner.rowCount){await db.query('ROLLBACK');return fail(404,'Partner not found');}
   const x=parsed.data;
   const result=await db.query(`INSERT INTO partner_offers(partner_id,title,description,price_uzs,photo_url,is_active)
    VALUES($1,$2,$3,$4,$5,false) RETURNING id`,[id,x.title,x.description,x.price,x.photoUrl||null]);
   await db.query("INSERT INTO partner_offer_admin_events(offer_id,actor_id,action) VALUES($1,$2,'created')",[result.rows[0].id,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({id:result.rows[0].id},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Unable to create offer');}
  finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}