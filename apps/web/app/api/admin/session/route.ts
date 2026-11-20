import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {
 ADMIN_COOKIE,adminFromToken,csrfSafe,deletedSessionCookie,
 newAdminToken,normalizePhone,pool,sessionCookie,sessionSeconds,tokenDigest,verifyPassword
} from '../../../lib/admin-server';

export const runtime='nodejs';
export const dynamic='force-dynamic';

// Super Admin authenticates with username, not a phone number.
// The phone variant is retained solely for future / existing regional admins.
const loginCredentials=z.object({
 login:z.string().trim().min(4).max(32),
 password:z.string().min(1).max(256)
}).strict();
const phoneCredentials=z.object({
 phone:z.string().max(28),
 password:z.string().min(1).max(256)
}).strict();
const credentials=z.union([loginCredentials,phoneCredentials]);
const loginPattern=/^[a-z][a-z0-9_.-]{3,31}$/;
function problem(status:number,message:string){
 return NextResponse.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
}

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

 const usernameMode='login' in parsed.data;
 const identifier='login' in parsed.data?parsed.data.login.trim().toLowerCase():normalizePhone(parsed.data.phone);
 if(!identifier||(usernameMode&&!loginPattern.test(identifier)))return problem(401,'Invalid credentials');

 try{
  const db=pool();
  // The existing username attempt table protects *both* platform-owner and regional usernames.
  const failureTable=usernameMode?'super_admin_login_failures':'admin_login_failures';
  const failureColumn=usernameMode?'username':'phone_e164';
  // SQL identifiers above are compile-time constants, not user input.
  const failures=await db.query(
   `SELECT COUNT(*)::int AS n FROM ${failureTable} WHERE ${failureColumn}=$1
      AND attempted_at>now()-interval '15 minutes'`,[identifier]);
  if(Number(failures.rows[0].n)>=5)return problem(429,'Too many attempts. Try again later');

  const found=await db.query(
   usernameMode
    ?`SELECT u.id,c.password_hash FROM users u
       JOIN admin_credentials c ON c.user_id=u.id
       WHERE lower(u.username)=$1 AND u.role IN ('admin','super_admin') LIMIT 1`
    :`SELECT u.id,c.password_hash FROM users u
       JOIN admin_credentials c ON c.user_id=u.id
       WHERE u.phone=$1 AND u.role='admin' LIMIT 1`,
   [identifier]
  );

  const match=await verifyPassword(parsed.data.password,found.rows[0]?.password_hash);
  if(!match||!found.rowCount){
   await db.query(`INSERT INTO ${failureTable}(${failureColumn}) VALUES($1)`,[identifier]);
   return problem(401,'Invalid credentials');
  }

  const token=newAdminToken();
  await db.query(
   `INSERT INTO admin_sessions(admin_id,token_hash,expires_at)
     VALUES($1,$2,now()+make_interval(secs=>$3::int))`,
   [found.rows[0].id,tokenDigest(token),sessionSeconds]
  );
  await db.query(`DELETE FROM ${failureTable} WHERE ${failureColumn}=$1`,[identifier]);
  const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  response.cookies.set(sessionCookie(token));
  return response;
 }catch(error){
  if(process.env.BQ_ISOLATED_E2E==='1'&&process.env.NODE_ENV!=='production'){
   const detail=error as {name?:string;code?:string;message?:string};
   console.error('ISOLATED_ADMIN_AUTH_DB_FAILURE',{name:detail.name,code:detail.code,message:detail.message});
  }
  return problem(503,'Database unavailable');
 }
}

export async function DELETE(request:NextRequest){
 if(!csrfSafe(request))return problem(403,'Invalid origin');
 const token=request.cookies.get(ADMIN_COOKIE)?.value;
 try{
  if(token&&/^[a-f0-9]{64}$/.test(token)){
   await pool().query('DELETE FROM admin_sessions WHERE token_hash=$1',[tokenDigest(token)]);
  }
  const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  response.cookies.set(deletedSessionCookie());
  return response;
 }catch{return problem(503,'Database unavailable');}
}
