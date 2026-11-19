import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../../../lib/admin-server';
import {partnerOfferData,recordId} from '../../../../../../lib/marketplace-validation';
import {legacyPartnerPortalEnabled,PARTNER_COOKIE,csrfPartner,partnerFromToken,partnerOwnership} from '../../../../../../lib/partner-portal';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string;offerId:string}>};
const fail=(code:number,error:string)=>NextResponse.json({error},{status:code,headers:{'Cache-Control':'no-store'}});
export async function PUT(request:NextRequest,ctx:Context){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 if(!csrfPartner(request))return fail(403,'Invalid origin');
 const {id,offerId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(offerId).success)return fail(404,'Not found');
 const parsed=partnerOfferData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid offer');
 try{
  const user=await partnerFromToken(request.cookies.get(PARTNER_COOKIE)?.value);
  if(!user)return fail(401,'Unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const company=await partnerOwnership(db,user.id,id,true);
   if(!company){await db.query('ROLLBACK');return fail(404,'Not found')}
   if(!company.active){await db.query('ROLLBACK');return fail(403,'Company is inactive')}
   const current=await db.query('SELECT id FROM partner_offers WHERE partner_id=$1 AND id=$2 FOR UPDATE',[id,offerId]);
   if(!current.rowCount){await db.query('ROLLBACK');return fail(404,'Offer not found')}
   const x=parsed.data;
   await db.query(`UPDATE partner_offers SET title=$3,description=$4,price_uzs=$5,photo_url=$6,
    is_active=false,updated_at=now() WHERE partner_id=$1 AND id=$2`,
    [id,offerId,x.title,x.description,x.price,x.photoUrl||null]);
   await db.query(`INSERT INTO partner_offer_owner_events(offer_id,actor_id,action)
    VALUES($1,$2,'updated')`,[offerId,user.id]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true,pendingReview:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Unable to update offer')}
  finally{db.release()}
 }catch{return fail(503,'Service unavailable')}
}
// Activation or publication is reserved for regionally authorized administrators.
