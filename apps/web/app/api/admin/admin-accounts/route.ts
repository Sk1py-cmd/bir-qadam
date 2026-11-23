import {randomBytes,scrypt} from 'node:crypto';
import {promisify} from 'node:util';
import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {validTerritory} from '../../../lib/admin-territory';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const hashPassword=promisify(scrypt);
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});

// Regional administrators use a username and password, NOT a phone.
// Their account and initial regional grant are created atomically by the platform owner.
const input=z.object({
 name:z.string().trim().min(2).max(100),
 login:z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_.-]{3,31}$/),
 password:z.string().min(12).max(256),
 regionCode:z.string().regex(/^UZB(?:00[1-9]|01[0-4])$/),
 districtCode:z.string().max(20).nullable().optional().default(null),
 canManagePartners:z.boolean(),
 canReviewApplications:z.boolean()
}).strict().refine(x=>x.canManagePartners||x.canReviewApplications);

export async function GET(request:NextRequest){
 try{
  const owner=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!owner)return fail(401,'Unauthorized');
  if(owner.role!=='super_admin')return fail(403,'Forbidden');
  const data=await pool().query(`SELECT u.id,COALESCE(u.display_name,'Administrator') AS name,u.username,u.phone
   FROM users u WHERE u.role='admin' AND EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id)
   ORDER BY u.display_name NULLS LAST,u.created_at DESC LIMIT 200`);
  return NextResponse.json({data:data.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Database unavailable');}
}

export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=input.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid name, login, password or regional permissions');
 const x=parsed.data;
 if(!validTerritory(x.regionCode,x.districtCode))return fail(400,'Unknown region or district');
 if(x.password.toLowerCase().includes(x.login))return fail(400,'Choose a stronger password');
 try{
  const owner=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!owner)return fail(401,'Unauthorized');
  if(owner.role!=='super_admin')return fail(403,'Only the platform owner can create admins');
  const db=await pool().connect();
  try{
   // A partial database upgrade must never create unassigned staff accounts.
   const ready=await db.query(`SELECT
     (to_regclass('public.admin_territory_assignments') IS NOT NULL) AS grants_ready,
     EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.users'::regclass
       AND conname='users_admin_identity_check') AS login_ready,
    (SELECT count(*)=4 FROM information_schema.columns WHERE table_schema='public' AND
      ((table_name='partners' AND column_name IN ('region_code','district_code')) OR
       (table_name='partner_applications' AND column_name IN ('region_code','district_code')))) AS catalog_ready`);
   if(!ready.rows[0]?.grants_ready||!ready.rows[0]?.login_ready||!ready.rows[0]?.catalog_ready)
    return fail(503,'Regional admin database upgrade required');
   const salt=randomBytes(16);
   const hash=await hashPassword(x.password,salt,64) as Buffer;
   const digest='scrypt-v1:'+salt.toString('hex')+':'+hash.toString('hex');
   await db.query('BEGIN');
   const user=await db.query(`INSERT INTO users(phone,username,display_name,role)
     VALUES(NULL,$1,$2,'admin') RETURNING id`,[x.login,x.name]);
   await db.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',
    [user.rows[0].id,digest]);
   await db.query(`INSERT INTO admin_territory_assignments
    (admin_id,region_code,district_code,can_manage_partners,can_review_applications,assigned_by)
    VALUES($1,$2,$3,$4,$5,$6)`,[
     user.rows[0].id,x.regionCode,x.districtCode,x.canManagePartners,x.canReviewApplications,owner.id]);
   await db.query('COMMIT');
   return NextResponse.json({id:user.rows[0].id,login:x.login,regionCode:x.regionCode,districtCode:x.districtCode},
    {status:201,headers:{'Cache-Control':'no-store'}});
  }catch(e){
   await db.query('ROLLBACK').catch(()=>{});
   if((e as {code?:string}).code==='23505')return fail(409,'Username already exists');
   return fail(503,'Could not create regional administrator');
  }finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
