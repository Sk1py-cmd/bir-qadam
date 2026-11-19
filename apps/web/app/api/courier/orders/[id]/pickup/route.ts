import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../../lib/admin-server';
import {courierCredential,courierFromToken} from '../../../../../lib/courier-auth';
import {assertOrderTransition,CheckoutError} from '../../../../../lib/customer-order.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});

export async function POST(request:NextRequest,ctx:C){
 if(process.env.BQ_DELIVERY_ENABLED!=='true'||process.env.BQ_CUSTOMER_ORDERING_ENABLED!=='true')
  return fail(503,'delivery_not_launched');
 const credential=courierCredential(request);
 if(!credential)return fail(401,'courier_verification_required');
 if(credential.transport==='cookie'&&
  (request.headers.get('origin')!==request.nextUrl.origin||request.headers.get('x-bq-courier')!=='1'))
  return fail(403,'invalid_origin');
 if(Number(request.headers.get('content-length')||0)>0)return fail(400,'body_not_allowed');
 const {id}=await ctx.params;
 if(!UUID.test(id))return fail(400,'invalid_order_id');
 let db;
 try{db=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await db.query('BEGIN');
  const courier=await courierFromToken(db,credential.token);
  if(!courier){await db.query('ROLLBACK');return fail(401,'courier_verification_required');}
  const result=await db.query(
   'SELECT o.status,da.picked_up_at FROM orders o JOIN delivery_assignments da ON da.order_id=o.id '+
   'WHERE o.id=$1 AND da.courier_id=$2 FOR UPDATE OF o',[id,courier.id]);
  if(!result.rowCount){await db.query('ROLLBACK');return fail(404,'order_not_assigned');}
  const current=result.rows[0];
  if(current.status==='on_the_way'&&current.picked_up_at){
   await db.query('COMMIT');return NextResponse.json({data:{id,status:'on_the_way',existing:true}},{headers});
  }
  try{assertOrderTransition({from:current.status,to:'on_the_way',actorRole:'courier',isAssignedCourier:true});}
  catch(error){
   await db.query('ROLLBACK');
   if(error instanceof CheckoutError)return fail(error.status,error.code);
   return fail(409,'invalid_transition');
  }
  await db.query("UPDATE orders SET status='on_the_way',updated_at=now() WHERE id=$1",[id]);
  await db.query('UPDATE delivery_assignments SET picked_up_at=now() WHERE order_id=$1 AND courier_id=$2',[id,courier.id]);
  await db.query("INSERT INTO order_events(order_id,actor_id,from_status,to_status) VALUES($1,$2,$3,'on_the_way')",[id,courier.id,current.status]);
  await db.query('COMMIT');
  return NextResponse.json({data:{id,status:'on_the_way',existing:false}},{headers});
 }catch{
  try{await db.query('ROLLBACK');}catch{}
  return fail(503,'pickup_unavailable');
 }finally{db.release();}
}
