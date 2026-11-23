import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../lib/admin-server';
import {classifiedData,moderationData,recordId} from '../../../../lib/marketplace-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function PATCH(request:NextRequest,ctx:C){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid id');
 const parsed=moderationData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid status');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin')return fail(403,'Super Admin only');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const locked=await db.query('SELECT id,status FROM classified_ads WHERE id=$1 FOR UPDATE',[id]);
   if(!locked.rowCount){await db.query('ROLLBACK');return fail(404,'Not found');}
   if(locked.rows[0].status==='closed'){await db.query('ROLLBACK');return fail(409,'Closed by owner');}
   const status=parsed.data.status;
   await db.query('UPDATE classified_ads SET status=$2,moderated_by=$3,moderated_at=now(),updated_at=now() WHERE id=$1',[id,status,admin.id]);
   await db.query('INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,$3)',[id,admin.id,status==='approved'?'approved':status==='rejected'?'rejected':'returned_to_review']);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Unable to moderate ad');}
  finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}


// Editing a listing does not publish it. A substantive edit always resets
// manual approval, while an unchanged save is idempotent and keeps its status.
export async function PUT(request:NextRequest,ctx:C){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid id');
 const parsed=classifiedData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid classified data');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin')return fail(403,'Super Admin only');
  const x=parsed.data,db=await pool().connect();
  try{
   await db.query('BEGIN');
   const current=await db.query('SELECT id,status FROM classified_ads WHERE id=$1 FOR UPDATE',[id]);
   if(!current.rowCount){await db.query('ROLLBACK');return fail(404,'Not found');}
   if(current.rows[0].status==='closed'){await db.query('ROLLBACK');return fail(409,'Closed by owner');}
   const edited=await db.query(`UPDATE classified_ads
      SET title=$2,description=$3,category=$4,city=$5,contact_phone=$6,
          price_uzs=$7,status='pending',moderated_by=NULL,moderated_at=NULL,updated_at=now()
      WHERE id=$1 AND (
       title IS DISTINCT FROM $2 OR description IS DISTINCT FROM $3
       OR category IS DISTINCT FROM $4 OR city IS DISTINCT FROM $5
       OR contact_phone IS DISTINCT FROM $6 OR price_uzs IS DISTINCT FROM $7::numeric
      ) RETURNING id`,
    [id,x.title,x.description,x.category,x.city,x.phone,x.price]);
   if(edited.rowCount)await db.query(
    "INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,'edited')",
    [id,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true,unchanged:!edited.rowCount,
    status:edited.rowCount?'pending':current.rows[0].status},
    {headers:{'Cache-Control':'no-store'}});
  }catch(e){
   await db.query('ROLLBACK').catch(()=>{});
   return fail(503,'Could not update ad');
  }finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
