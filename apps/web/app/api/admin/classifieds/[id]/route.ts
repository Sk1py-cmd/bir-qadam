import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../lib/admin-server';
import {moderationData,recordId} from '../../../../lib/marketplace-validation';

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
  // Legacy records are not yet tagged to a verified district; owner-only until migrated.
  if(admin.role!=='super_admin')return fail(403,'Not available to regional administrators');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const locked=await db.query('SELECT id FROM classified_ads WHERE id=$1 FOR UPDATE',[id]);
   if(!locked.rowCount){await db.query('ROLLBACK');return fail(404,'Not found');}
   const status=parsed.data.status;
   await db.query('UPDATE classified_ads SET status=$2,moderated_by=$3,moderated_at=now(),updated_at=now() WHERE id=$1',[id,status,admin.id]);
   await db.query('INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,$3)',[id,admin.id,status==='approved'?'approved':status==='rejected'?'rejected':'returned_to_review']);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Unable to moderate ad');}
  finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
