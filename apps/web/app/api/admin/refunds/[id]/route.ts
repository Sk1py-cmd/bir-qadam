import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const noStore={'Cache-Control':'no-store'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:noStore});
const payload=z.object({status:z.enum(['in_review','approved','rejected']),note:z.string().trim().max(2000)}).strict()
 .refine(v=>v.status==='in_review'||v.note.length>=3,{message:'Decision requires an explanation'});
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await params;
 if(!z.string().uuid().safeParse(id).success)return fail(400,'Invalid refund ID');
 const input=payload.safeParse(await request.json().catch(()=>null));
 if(!input.success)return fail(400,'Invalid decision or note');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(admin?.role!=='super_admin')return fail(403,'Super Admin only');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const record=await db.query('SELECT status FROM refund_requests WHERE id=$1 FOR UPDATE',[id]);
   if(!record.rowCount){await db.query('ROLLBACK');return fail(404,'Request not found');}
   const current=record.rows[0].status as string;
   if(!((current==='pending'&&input.data.status==='in_review')||
     (current==='in_review'&&['approved','rejected'].includes(input.data.status)))){
    await db.query('ROLLBACK');return fail(409,'Invalid state transition');
   }
   // 'approved' records an administrative decision only. No gateway calls,
   // settlement table updates, payouts or customer notifications occur here.
   const terminal=input.data.status!=='in_review';
   await db.query(`UPDATE refund_requests SET status=$2,
      reviewed_by=CASE WHEN $3::boolean THEN $4::uuid ELSE NULL END,
      reviewed_at=CASE WHEN $3::boolean THEN now() ELSE NULL END,
      review_note=$5,updated_at=now() WHERE id=$1`,
      [id,input.data.status,terminal,admin.id,input.data.note||null]);
   await db.query(`INSERT INTO refund_request_events(refund_request_id,actor_id,from_status,to_status,note)
     VALUES ($1,$2,$3,$4,$5)`,[id,admin.id,current,input.data.status,input.data.note||null]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true,status:input.data.status},{headers:noStore});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Could not update refund request');}
  finally{db.release()}
 }catch{return fail(503,'Refund service unavailable');}
}
