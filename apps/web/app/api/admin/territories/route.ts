import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {validTerritory} from '../../../lib/admin-territory';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(code:number,message:string)=>NextResponse.json({error:message},{status:code,headers:{'Cache-Control':'no-store'}});
const assignment=z.object({
 adminId:z.string().uuid(),
 regionCode:z.string().max(16),
 districtCode:z.string().max(20).nullable().default(null),
 canReviewApplications:z.boolean().default(true),
 canManagePartners:z.boolean().default(true),
 canManageLocalPrices:z.boolean().default(false)
}).strict();

export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin')return fail(403,'Forbidden');
  const rows=await pool().query(`SELECT a.id,a.admin_id AS "adminId",u.display_name AS "adminName",u.phone AS "adminPhone",
    a.region_code AS "regionCode",a.district_code AS "districtCode",
    a.can_review_applications AS "canReviewApplications",
    a.can_manage_partners AS "canManagePartners",
    a.can_manage_local_prices AS "canManageLocalPrices",a.created_at AS "createdAt"
    FROM admin_territory_assignments a JOIN users u ON u.id=a.admin_id
    WHERE a.revoked_at IS NULL ORDER BY a.region_code,a.district_code NULLS FIRST,a.created_at DESC LIMIT 500`);
  return NextResponse.json({data:rows.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Database unavailable')}
}
export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=assignment.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid assignment');
 const x=parsed.data;
 if(!validTerritory(x.regionCode,x.districtCode))return fail(400,'Unknown region or district');
 if(!x.canReviewApplications&&!x.canManagePartners&&!x.canManageLocalPrices)return fail(400,'No permissions selected');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin')return fail(403,'Forbidden');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const member=await db.query(`SELECT 1 FROM users u
     WHERE u.id=$1 AND u.role='admin'
       AND EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id) FOR UPDATE`,[x.adminId]);
   if(!member.rowCount){await db.query('ROLLBACK');return fail(400,'Account is not an authenticated admin')}
   const result=await db.query(`INSERT INTO admin_territory_assignments
    (admin_id,region_code,district_code,can_review_applications,can_manage_partners,can_manage_local_prices,assigned_by)
    VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [x.adminId,x.regionCode,x.districtCode,x.canReviewApplications,x.canManagePartners,x.canManageLocalPrices,admin.id]);
   await db.query(`INSERT INTO billing_audit_events
    (actor_id,action,target_type,target_id,after_value)
    VALUES($1,'permission_granted','admin_territory',$2,$3::jsonb)`,
    [admin.id,result.rows[0].id,JSON.stringify(x)]);
   await db.query('COMMIT');
   return NextResponse.json({id:result.rows[0].id},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch(e){
   await db.query('ROLLBACK').catch(()=>{});
   return fail((e as {code?:string}).code==='23505'?409:503,'Unable to assign region');
  }finally{db.release()}
 }catch{return fail(503,'Database unavailable')}
}
