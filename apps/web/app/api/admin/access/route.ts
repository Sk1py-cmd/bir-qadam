import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {validTerritory} from '../../../lib/admin-territory';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
const regionCode=z.string().regex(/^UZB(?:00[1-9]|01[0-4])$/);
const grantData=z.object({
 adminId:z.string().uuid(),
 regionCode,
 districtCode:z.string().max(20).nullable().optional().default(null),
 canManagePartners:z.boolean(),
 canReviewApplications:z.boolean(),
}).strict().refine(value=>value.canManagePartners||value.canReviewApplications);
const revokeData=z.object({assignmentId:z.string().uuid()}).strict();

async function superAdmin(request:NextRequest){
 const session=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
 return session?.role==='super_admin'?session:null;
}
export async function GET(request:NextRequest){
 try{
  const admin=await superAdmin(request);
  if(!admin)return fail(403,'Super Admin only');
  const schema=await pool().query(`SELECT
    (to_regclass('public.admin_territory_assignments') IS NOT NULL) AS grants_ready,
    EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.users'::regclass
      AND conname='users_admin_identity_check') AS login_ready,
    (SELECT count(*)=4 FROM information_schema.columns WHERE table_schema='public' AND
      ((table_name='partners' AND column_name IN ('region_code','district_code')) OR
       (table_name='partner_applications' AND column_name IN ('region_code','district_code')))) AS catalog_ready`);
  const grantsReady=schema.rows[0]?.grants_ready===true;
  const loginsReady=schema.rows[0]?.login_ready===true;
  const catalogReady=schema.rows[0]?.catalog_ready===true;
  const [accounts,assignments]=await Promise.all([
   pool().query(`SELECT u.id,COALESCE(u.display_name,'Administrator') AS name,u.username,u.phone
      FROM users u
      WHERE u.role='admin' AND EXISTS
       (SELECT 1 FROM admin_credentials ac WHERE ac.user_id=u.id)
      ORDER BY u.display_name NULLS LAST,u.created_at ASC LIMIT 200`),
   (grantsReady?pool().query(`SELECT a.id,a.admin_id AS "adminId",a.region_code AS "regionCode",a.district_code AS "districtCode",
      a.can_manage_partners AS "canManagePartners",
      a.can_review_applications AS "canReviewApplications",
      a.created_at AS "createdAt"
      FROM admin_territory_assignments a JOIN users u ON u.id=a.admin_id
      WHERE a.revoked_at IS NULL AND u.role='admin'
      ORDER BY a.created_at DESC LIMIT 400`):Promise.resolve({rows:[]}))
  ]);
  return NextResponse.json({admins:accounts.rows,assignments:assignments.rows,
   schemaReady:grantsReady&&loginsReady&&catalogReady},
   {headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Permissions unavailable');}
}
export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=grantData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid permission data');
 try{
  const admin=await superAdmin(request);if(!admin)return fail(403,'Super Admin only');
  const x=parsed.data;
  if(!validTerritory(x.regionCode,x.districtCode))return fail(400,'Unknown region or district');
  const client=await pool().connect();
  try{
   await client.query('BEGIN');
   // Serialize changes for the same admin/region, including concurrent grant requests.
   await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[x.adminId+':'+x.regionCode+':'+(x.districtCode??'all')]);
   const target=await client.query(`SELECT u.id FROM users u
     WHERE u.id=$1 AND u.role='admin'
       AND EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id) FOR UPDATE`,[x.adminId]);
   if(!target.rowCount){await client.query('ROLLBACK');return fail(404,'Administrator not found');}
   // Revoke previous active whole-region grants, preserving assignment history.
   await client.query(`UPDATE admin_territory_assignments SET revoked_at=now(),revoked_by=$3
      WHERE admin_id=$1 AND region_code=$2 AND district_code IS NOT DISTINCT FROM $4 AND revoked_at IS NULL`,
    [x.adminId,x.regionCode,admin.id,x.districtCode]);
   await client.query(`INSERT INTO admin_territory_assignments
      (admin_id,region_code,district_code,can_manage_partners,can_review_applications,assigned_by)
      VALUES($1,$2,$3,$4,$5,$6)`,
      [x.adminId,x.regionCode,x.districtCode,x.canManagePartners,x.canReviewApplications,admin.id]);
   await client.query('COMMIT');
   return NextResponse.json({ok:true},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch{await client.query('ROLLBACK').catch(()=>{});return fail(503,'Unable to grant permissions');}
  finally{client.release();}
 }catch{return fail(503,'Permissions unavailable');}
}
export async function PATCH(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=revokeData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid assignment');
 try{
  const admin=await superAdmin(request);if(!admin)return fail(403,'Super Admin only');
  const result=await pool().query(`UPDATE admin_territory_assignments
    SET revoked_at=now(),revoked_by=$2
    WHERE id=$1 AND revoked_at IS NULL RETURNING id`,[parsed.data.assignmentId,admin.id]);
  if(!result.rowCount)return fail(404,'Assignment no longer active');
  return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Permissions unavailable');}
}
