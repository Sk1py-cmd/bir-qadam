import {adminMayManagePartner} from '../../../../../../lib/admin-territory';
import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../../../lib/admin-server';
import {offerStatus,partnerOfferData,recordId} from '../../../../../../lib/marketplace-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string;offerId:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
async function edit(request:NextRequest,ctx:C,statusOnly:boolean){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id,offerId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(offerId).success)return fail(400,'Invalid ID');
 const parsed=(statusOnly?offerStatus:partnerOfferData).safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid offer');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   if(!await adminMayManagePartner(db,admin,id)){await db.query('ROLLBACK');return fail(403,'Outside assigned territory')}
   const locked=await db.query('SELECT id FROM partner_offers WHERE id=$1 AND partner_id=$2 FOR UPDATE',[offerId,id]);
   if(!locked.rowCount){await db.query('ROLLBACK');return fail(404,'Offer not found');}
   let action:'updated'|'activated'|'disabled'='updated';
   if(statusOnly){
    const x=offerStatus.parse(parsed.data);
    await db.query('UPDATE partner_offers SET is_active=$3,updated_at=now() WHERE id=$1 AND partner_id=$2',[offerId,id,x.active]);
    action=x.active?'activated':'disabled';
   }else{
    const x=partnerOfferData.parse(parsed.data);
    await db.query(`UPDATE partner_offers SET title=$3,description=$4,price_uzs=$5,photo_url=$6,
     is_active=false,updated_at=now() WHERE id=$1 AND partner_id=$2`,
     [offerId,id,x.title,x.description,x.price,x.photoUrl||null]);
    action='updated';
   }
   await db.query('INSERT INTO partner_offer_admin_events(offer_id,actor_id,action) VALUES($1,$2,$3)',[offerId,admin.id,action]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Unable to update offer');}
  finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
export async function PUT(request:NextRequest,ctx:C){return edit(request,ctx,false);}
export async function PATCH(request:NextRequest,ctx:C){return edit(request,ctx,true);}
