import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../lib/admin-server';
import {recordId} from '../../../../lib/marketplace-validation';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const fail=(code:number,message:string)=>NextResponse.json({error:message},{status:code,headers:{'Cache-Control':'no-store'}});
export async function DELETE(request:NextRequest,ctx:C){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid assignment ID');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin')return fail(403,'Forbidden');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const before=await db.query('SELECT * FROM admin_territory_assignments WHERE id=$1 AND revoked_at IS NULL FOR UPDATE',[id]);
   if(!before.rowCount){await db.query('ROLLBACK');return fail(404,'Assignment not found')}
   await db.query('UPDATE admin_territory_assignments SET revoked_at=now(),revoked_by=$2 WHERE id=$1',[id,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Unable to revoke assignment')}
  finally{db.release()}
 }catch{return fail(503,'Database unavailable')}
}
