import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,deletedSessionCookie,newAdminToken,normalizePhone,pool,sessionCookie,sessionSeconds,tokenDigest,verifyPassword} from '../../../lib/admin-server';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const credentials=z.object({phone:z.string().max(28),password:z.string().min(1).max(256)}).strict();
function problem(status:number,message:string){return NextResponse.json({error:message},{status,headers:{'Cache-Control':'no-store'}});}

export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  return admin?NextResponse.json({admin},{headers:{'Cache-Control':'no-store'}}):problem(401,'Unauthorized');
 }catch{return problem(503,'Database unavailable');}
}
export async function POST(request:NextRequest){
 if(!csrfSafe(request))return problem(403,'Invalid origin');
 const parsed=credentials.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return problem(400,'Invalid credentials');
 const phone=normalizePhone(parsed.data.phone);
 if(!phone)return problem(401,'Invalid credentials');
 try{
  const db=pool();
  const failures=await db.query(`SELECT COUNT(*)::int AS n FROM admin_login_failures
     WHERE phone_e164=$1 AND attempted_at>now()-interval '15 minutes'`,[phone]);
  if(Number(failures.rows[0].n)>=5)return problem(429,'Too many attempts. Try again later');
  const found=await db.query(`SELECT u.id,c.password_hash FROM users u
     JOIN admin_credentials c ON c.user_id=u.id WHERE u.phone=$1 AND u.role='admin' LIMIT 1`,[phone]);
  const match=await verifyPassword(parsed.data.password,found.rows[0]?.password_hash);
  if(!match||!found.rowCount){
   await db.query('INSERT INTO admin_login_failures(phone_e164) VALUES($1)',[phone]);
   return problem(401,'Invalid credentials');
  }
  const token=newAdminToken();
  await db.query(`INSERT INTO admin_sessions(admin_id,token_hash,expires_at)
     VALUES($1,$2,now()+make_interval(secs=>$3::int))`,[found.rows[0].id,tokenDigest(token),sessionSeconds]);
  await db.query('DELETE FROM admin_login_failures WHERE phone_e164=$1',[phone]);
  const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  response.cookies.set(sessionCookie(token));
  return response;
 }catch{return problem(503,'Database unavailable');}
}
export async function DELETE(request:NextRequest){
 if(!csrfSafe(request))return problem(403,'Invalid origin');
 const token=request.cookies.get(ADMIN_COOKIE)?.value;
 try{
  if(token&&/^[a-f0-9]{64}$/.test(token))await pool().query('DELETE FROM admin_sessions WHERE token_hash=$1',[tokenDigest(token)]);
  const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  response.cookies.set(deletedSessionCookie());
  return response;
 }catch{return problem(503,'Database unavailable');}
}
