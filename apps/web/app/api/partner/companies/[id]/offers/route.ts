import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../../lib/admin-server';
import {recordId,partnerOfferData} from '../../../../../lib/marketplace-validation';
import {legacyPartnerPortalEnabled,PARTNER_COOKIE,csrfPartner,partnerFromToken,partnerOwnership} from '../../../../../lib/partner-portal';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest,ctx:Context){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(404,'Not found');
 try{
  const user=await partnerFromToken(request.cookies.get(PARTNER_COOKIE)?.value);
  if(!user)return fail(401,'Unauthorized');
  const own=await partnerOwnership(pool(),user.id,id);
  if(!own)return fail(404,'Not found');
  const offers=await pool().query(`SELECT o.id,o.title,o.description,o.price_uzs::text AS price,
    o.photo_url AS "photoUrl",o.is_active AS active,
    COALESCE((SELECT json_agg(json_build_object('id',m.id,
     'url','/api/partner/companies/'||o.partner_id::text||'/offers/'||o.id::text||'/media/'||m.id::text)
     ORDER BY m.position)
     FROM partner_offer_media m WHERE m.offer_id=o.id),'[]'::json) AS media
   FROM partner_offers o WHERE o.partner_id=$1 ORDER BY o.created_at DESC LIMIT 150`,[id]);
  return NextResponse.json({company:own,data:offers.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Service unavailable')}
}
export async function POST(request:NextRequest,ctx:Context){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 if(!csrfPartner(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(404,'Not found');
 const parsed=partnerOfferData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid offer');
 try{
  const user=await partnerFromToken(request.cookies.get(PARTNER_COOKIE)?.value);
  if(!user)return fail(401,'Unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const own=await partnerOwnership(db,user.id,id,true);
   if(!own){await db.query('ROLLBACK');return fail(404,'Not found')}
   if(!own.active){await db.query('ROLLBACK');return fail(403,'Company is inactive')}
   const x=parsed.data;
   const result=await db.query(`INSERT INTO partner_offers
    (partner_id,title,description,price_uzs,photo_url,is_active)
    VALUES($1,$2,$3,$4,$5,false) RETURNING id`,
    [id,x.title,x.description,x.price,x.photoUrl||null]);
   await db.query(`INSERT INTO partner_offer_owner_events(offer_id,actor_id,action)
    VALUES($1,$2,'created')`,[result.rows[0].id,user.id]);
   await db.query('COMMIT');
   return NextResponse.json({id:result.rows[0].id},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Unable to create offer')}
  finally{db.release()}
 }catch{return fail(503,'Service unavailable')}
}
