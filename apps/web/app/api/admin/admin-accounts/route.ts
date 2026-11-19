import {NextRequest,NextResponse} from 'next/server';
import {randomBytes,scrypt} from 'node:crypto';
import {promisify} from 'node:util';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return NextResponse.json({error:'Unauthorized'},{status:401});
  if(admin.role!=='super_admin')return NextResponse.json({error:'Forbidden'},{status:403});
  const result=await pool().query(`SELECT u.id,COALESCE(u.display_name,'Администратор') AS name,u.phone
   FROM users u WHERE u.role='admin' AND EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id)
   ORDER BY u.display_name NULLS LAST,u.created_at DESC LIMIT 200`);
  return NextResponse.json({data:result.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Database unavailable'},{status:503})}
}

const hashPassword=promisify(scrypt);
const createAccount=z.object({
 name:z.string().trim().min(2).max(100),
 phone:z.string().regex(/^\+998[0-9]{9}$/),
 password:z.string().min(14).max(256)
}).strict();
export async function POST(request:NextRequest){
 if(!csrfSafe(request))return NextResponse.json({error:'Invalid origin'},{status:403});
 const parsed=createAccount.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:'Invalid administrator details'},{status:400});
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return NextResponse.json({error:'Unauthorized'},{status:401});
  if(admin.role!=='super_admin')return NextResponse.json({error:'Forbidden'},{status:403});
  const {name,phone,password}=parsed.data;
  const salt=randomBytes(16);
  const digest=await hashPassword(password,salt,64) as Buffer;
  const hash='scrypt-v1:'+salt.toString('hex')+':'+digest.toString('hex');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   // No silent role elevation of an existing customer or partner.
   const exists=await db.query('SELECT 1 FROM users WHERE phone=$1',[phone]);
   if(exists.rowCount){await db.query('ROLLBACK');return NextResponse.json({error:'Phone already registered'},{status:409})}
   const created=await db.query("INSERT INTO users(phone,display_name,role) VALUES($1,$2,'admin') RETURNING id",[phone,name]);
   await db.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',[created.rows[0].id,hash]);
   await db.query('COMMIT');
   return NextResponse.json({id:created.rows[0].id},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch(e){
   await db.query('ROLLBACK').catch(()=>{});
   return NextResponse.json({error:(e as {code?:string}).code==='23505'?'Phone already registered':'Unable to create administrator'},{status:(e as {code?:string}).code==='23505'?409:503});
  }finally{db.release()}
 }catch{return NextResponse.json({error:'Database unavailable'},{status:503})}
}
