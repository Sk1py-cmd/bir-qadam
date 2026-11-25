import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../../lib/admin-server';
import {PARTNER_COOKIE,partnerFromToken} from '../../../../../lib/partner-auth';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});

export async function POST(request:NextRequest,ctx:C){
 if(process.env.BQ_DELIVERY_ENABLED!=='true'||process.env.BQ_CUSTOMER_ORDERING_ENABLED!=='true'
  ||process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return fail(503,'delivery_not_launched');
 if(request.headers.get('origin')!==request.nextUrl.origin||request.headers.get('x-bq-partner')!=='1')
  return fail(403,'invalid_origin');
 if((request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase()!=='application/json')
  return fail(415,'json_required');
 const {id}=await ctx.params;
 if(!UUID.test(id))return fail(400,'invalid_order_id');
 let courierId:string;
 try{
  if(Number(request.headers.get('content-length')||0)>128)return fail(413,'request_too_large');
  const text=await request.text();
  if(text.length>128)return fail(413,'request_too_large');
  const body=JSON.parse(text);
  if(!body||Array.isArray(body)||Object.keys(body).join(',')!=='courierId'
   ||typeof body.courierId!=='string'||!UUID.test(body.courierId))return fail(400,'invalid_courier_id');
  courierId=body.courierId;
 }catch{return fail(400,'invalid_json');}
 const token=request.cookies.get(PARTNER_COOKIE)?.value;
 if(!token)return fail(401,'partner_verification_required');
 let db;
 try{db=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await db.query('BEGIN');
  const owner=await partnerFromToken(db,token);
  if(!owner){await db.query('ROLLBACK');return fail(401,'partner_verification_required');}
  const row=await db.query(
   'SELECT o.status,p.is_active,p.region_code FROM orders o '+
   'JOIN partners p ON p.id=o.partner_id WHERE o.id=$1 AND p.owner_id=$2 '+
   "AND p.kind IN ('store','restaurant') FOR UPDATE OF o",[id,owner.id]);
  if(!row.rowCount){await db.query('ROLLBACK');return fail(404,'order_not_found');}
  const order=row.rows[0];
  if(!order.is_active){await db.query('ROLLBACK');return fail(403,'partner_suspended');}
  if(order.status!=='preparing'){await db.query('ROLLBACK');return fail(409,'order_not_preparing');}
  if(!order.region_code){await db.query('ROLLBACK');return fail(409,'partner_region_required');}
  const approved=await db.query(
   'SELECT c.courier_id FROM courier_accounts c JOIN users u ON u.id=c.courier_id '+
   'WHERE c.courier_id=$1 AND c.region_code=$2 AND c.suspended_at IS NULL '+
   "AND c.approved_at IS NOT NULL AND u.role='courier' "+
   "AND EXISTS(SELECT 1 FROM auth_identities a WHERE a.user_id=u.id "+
   "AND a.provider='phone_otp' AND a.provider_subject=u.phone AND a.verified_at IS NOT NULL)",[courierId,order.region_code]);
  if(!approved.rowCount){await db.query('ROLLBACK');return fail(409,'courier_not_approved_for_region');}
  const inserted=await db.query(
   'INSERT INTO delivery_assignments(order_id,courier_id) VALUES($1,$2) '+
   'ON CONFLICT(order_id) DO NOTHING RETURNING courier_id::text AS id',[id,courierId]);
  if(!inserted.rowCount){
   const existing=await db.query('SELECT courier_id::text AS id FROM delivery_assignments WHERE order_id=$1',[id]);
   if(existing.rows[0]?.id!==courierId.toLowerCase()){
    await db.query('ROLLBACK');return fail(409,'courier_already_assigned');
   }
  }
  await db.query('COMMIT');
  return NextResponse.json({data:{id,courierId,assigned:true,existing:!inserted.rowCount}},{headers});
 }catch{
  try{await db.query('ROLLBACK');}catch{}
  return fail(503,'courier_assignment_unavailable');
 }finally{db.release();}
}
