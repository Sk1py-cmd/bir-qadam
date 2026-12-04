import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';

const noStore={'Cache-Control':'no-store'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:noStore});
const uuid=z.string().uuid();
const createInput=z.object({
 orderId:uuid,
 amountUzs:z.string().regex(/^[1-9][0-9]{0,14}$/),
 reason:z.string().trim().min(10).max(1000)
}).strict();

async function owner(request:NextRequest){
 const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
 return admin?.role==='super_admin'?admin:null;
}
export async function GET(request:NextRequest){
 try{
  const admin=await owner(request);
  if(!admin)return fail(403,'Super Admin only');
  const qs=new URL(request.url).searchParams;
  const status=qs.get('status')||'all';
  if(!['all','pending','in_review','approved','rejected'].includes(status))return fail(400,'Invalid status filter');
  const q=(qs.get('q')||'').trim().slice(0,80);
  const rows=await pool().query(`SELECT r.id::text,r.order_id::text AS "orderId",
     p.name AS partner,r.requested_amount_uzs::text AS "amountUzs",
     r.reason,r.status,r.review_note AS "reviewNote",
     r.created_at AS "createdAt",r.updated_at AS "updatedAt",
     r.reviewed_at AS "reviewedAt"
   FROM refund_requests r
   JOIN orders o ON o.id=r.order_id JOIN partners p ON p.id=o.partner_id
   WHERE ($1::text='all' OR r.status=$1)
    AND ($2::text='' OR p.name ILIKE '%'||$2||'%' OR r.order_id::text ILIKE $2||'%' OR r.id::text ILIKE $2||'%')
   ORDER BY r.created_at DESC,r.id DESC LIMIT 100`,[status,q]);
  return NextResponse.json({data:rows.rows,limit:100},{headers:noStore});
 }catch{return fail(503,'Refund service unavailable');}
}

export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=createInput.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid refund request');
 try{
  const admin=await owner(request);
  if(!admin)return fail(403,'Super Admin only');
  const x=parsed.data;
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const order=await db.query('SELECT id,total_uzs,status FROM orders WHERE id=$1 FOR UPDATE',[x.orderId]);
   if(!order.rowCount){await db.query('ROLLBACK');return fail(404,'Order not found');}
   if(!['delivered','cancelled'].includes(order.rows[0].status)){
    await db.query('ROLLBACK');return fail(409,'Order not eligible for a refund request');
   }
   if(BigInt(x.amountUzs)>BigInt(order.rows[0].total_uzs)){
    await db.query('ROLLBACK');return fail(400,'Amount exceeds order total');
   }
   const result=await db.query(`INSERT INTO refund_requests(order_id,requested_amount_uzs,reason,created_by)
      VALUES ($1,$2,$3,$4) RETURNING id::text`,[x.orderId,x.amountUzs,x.reason,admin.id]);
   await db.query(`INSERT INTO refund_request_events(refund_request_id,actor_id,from_status,to_status,note)
     VALUES ($1,$2,NULL,'pending','Created in admin panel')`,[result.rows[0].id,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({id:result.rows[0].id},{status:201,headers:noStore});
  }catch(err){
   await db.query('ROLLBACK').catch(()=>{});
   if((err as {code?:string}).code==='23505')return fail(409,'An active refund case already exists for this order');
   return fail(503,'Could not create refund request');
  }finally{db.release()}
 }catch{return fail(503,'Refund service unavailable');}
}
