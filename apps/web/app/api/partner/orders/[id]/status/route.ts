import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../../lib/admin-server';
import {PARTNER_COOKIE,partnerFromToken} from '../../../../../lib/partner-auth';
import {assertOrderTransition,CheckoutError} from '../../../../../lib/customer-order.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});

export async function PATCH(request:NextRequest,ctx:C){
 if(process.env.BQ_CUSTOMER_ORDERING_ENABLED!=='true'||process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')
  return fail(503,'partner_orders_not_launched');
 if(request.headers.get('origin')!==request.nextUrl.origin||request.headers.get('x-bq-partner')!=='1')
  return fail(403,'invalid_origin');
 if((request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase()!=='application/json')
  return fail(415,'json_required');
 const size=Number(request.headers.get('content-length')||0);
 if(!Number.isFinite(size)||size>500)return fail(413,'request_too_large');
 const {id}=await ctx.params;
 if(!UUID.test(id))return fail(400,'invalid_order_id');
 let action:{status:'accepted'|'preparing'|'cancelled';expectedStatus:'pending'|'accepted'|'preparing'};
 try{
  const body=await request.text();
  if(body.length>500)return fail(413,'request_too_large');
  const raw=JSON.parse(body);
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='expectedStatus,status'
   ||!['accepted','preparing','cancelled'].includes(raw.status)
   ||!['pending','accepted','preparing'].includes(raw.expectedStatus))
   return fail(400,'invalid_action');
  action={status:raw.status,expectedStatus:raw.expectedStatus};
 }catch{return fail(400,'invalid_json');}
 const token=request.cookies.get(PARTNER_COOKIE)?.value;
 if(!token)return fail(401,'partner_verification_required');
 let db;
 try{db=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await db.query('BEGIN');
  const owner=await partnerFromToken(db,token);
  if(!owner){await db.query('ROLLBACK');return fail(401,'partner_verification_required');}
  const result=await db.query(`SELECT o.id,o.status,p.is_active
    FROM orders o JOIN partners p ON p.id=o.partner_id
    WHERE o.id=$1 AND p.owner_id=$2 FOR UPDATE OF o`,[id,owner.id]);
  if(!result.rowCount){await db.query('ROLLBACK');return fail(404,'order_not_found');}
  const current=result.rows[0];
  if(!current.is_active){await db.query('ROLLBACK');return fail(403,'partner_suspended');}
  if(current.status!==action.expectedStatus){await db.query('ROLLBACK');return fail(409,'stale_order_status');}
  try{assertOrderTransition({from:current.status,to:action.status,actorRole:'partner',isPartnerOwner:true});}
  catch(error){
   await db.query('ROLLBACK');
   if(error instanceof CheckoutError)return fail(error.status,error.code);
   return fail(409,'invalid_transition');
  }
  await db.query('UPDATE orders SET status=$1,updated_at=now() WHERE id=$2',[action.status,id]);
  await db.query(`INSERT INTO order_events(order_id,actor_id,from_status,to_status)
    VALUES($1,$2,$3,$4)`,[id,owner.id,current.status,action.status]);
  await db.query('COMMIT');
  return NextResponse.json({data:{id,status:action.status}},{headers});
 }catch{
  try{await db.query('ROLLBACK');}catch{}
  return fail(503,'status_update_unavailable');
 }finally{db.release();}
}
