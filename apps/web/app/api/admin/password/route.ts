import {randomBytes,scrypt} from 'node:crypto';
import {promisify} from 'node:util';
import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,newAdminToken,pool,sessionCookie,tokenDigest,verifyPassword} from '../../../lib/admin-server';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const derive=promisify(scrypt);
const input=z.object({
 currentPassword:z.string().min(1).max(256),
 newPassword:z.string().min(12).max(256)
}).strict();
function fail(status:number,error:string){
 return NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
}

export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=input.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Password must contain 12–256 characters');
 if(parsed.data.newPassword===parsed.data.currentPassword)return fail(400,'Choose a new password');
 const token=request.cookies.get(ADMIN_COOKIE)?.value;
 try{
  const admin=await adminFromToken(token);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin'&&admin.role!=='admin')return fail(403,'Administrators only');
  if(parsed.data.newPassword.trim().length<12||
     parsed.data.newPassword.toLowerCase()===admin.username?.toLowerCase())return fail(400,'Choose a stronger password');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const record=await db.query('SELECT password_hash FROM admin_credentials WHERE user_id=$1 FOR UPDATE',[admin.id]);
   if(!record.rowCount){await db.query('ROLLBACK');return fail(401,'Unauthorized')}
   const attempts=await db.query(`SELECT COUNT(*)::int AS count FROM admin_password_failures
     WHERE admin_id=$1 AND attempted_at>now()-interval '15 minutes'`,[admin.id]);
   if(Number(attempts.rows[0].count)>=5){
    await db.query('ROLLBACK');return fail(429,'Too many attempts. Try again later');
   }
   const match=await verifyPassword(parsed.data.currentPassword,record.rows[0].password_hash);
   if(!match){
    await db.query('INSERT INTO admin_password_failures(admin_id) VALUES($1)',[admin.id]);
    await db.query('COMMIT');return fail(401,'Current password is incorrect');
   }
   const salt=randomBytes(16);
   const derived=await derive(parsed.data.newPassword,salt,64) as Buffer;
   const hash='scrypt-v1:'+salt.toString('hex')+':'+derived.toString('hex');
   const newToken=newAdminToken();
   await db.query('UPDATE admin_credentials SET password_hash=$2,password_changed_at=now() WHERE user_id=$1',[admin.id,hash]);
   // Rotate the current token and revoke every other device's session.
   const updated=await db.query(`UPDATE admin_sessions SET token_hash=$3,created_at=now(),
     expires_at=now()+interval '8 hours'
     WHERE admin_id=$1 AND token_hash=$2 AND revoked_at IS NULL RETURNING id`,
    [admin.id,tokenDigest(token!),tokenDigest(newToken)]);
   if(!updated.rowCount){await db.query('ROLLBACK');return fail(401,'Session expired')}
   await db.query('UPDATE admin_sessions SET revoked_at=now() WHERE admin_id=$1 AND revoked_at IS NULL AND id<>$2',[admin.id,updated.rows[0].id]);
   await db.query('DELETE FROM admin_password_failures WHERE admin_id=$1',[admin.id]);
   await db.query('COMMIT');
   const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
   response.cookies.set(sessionCookie(newToken));
   return response;
  }catch{
   await db.query('ROLLBACK').catch(()=>{});
   return fail(503,'Unable to update credentials');
  }finally{db.release()}
 }catch{return fail(503,'Database unavailable')}
}
