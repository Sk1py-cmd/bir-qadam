import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {Pool} from 'pg';
import {cookies} from 'next/headers';
import type {NextRequest} from 'next/server';

const derive=promisify(scrypt);
export const ADMIN_COOKIE='bq_admin_session';
const MAX_SESSION_AGE=8*60*60;
type AdminSession={
 id:string;
 phone:string|null;
 username:string|null;
 role:'admin'|'super_admin';
 name:string;
};
const globalDb=globalThis as typeof globalThis & {bqAdminPool?:Pool};

export function pool(){
 if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL is not configured');
 if(!globalDb.bqAdminPool){
  // Neon-managed Vercel connections may default to a different database than the app schema.
  // Override only the database path; preserve the managed host, role and rotating password.
  let connectionString=process.env.DATABASE_URL;
  const databaseName=process.env.BQ_DATABASE_NAME;
  if(databaseName){
   if(!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(databaseName))throw new Error('Invalid BQ_DATABASE_NAME');
   const connectionUrl=new URL(connectionString);
   connectionUrl.pathname='/'+databaseName;
   connectionString=connectionUrl.toString();
  }
  globalDb.bqAdminPool=new Pool({
   connectionString,max:process.env.BQ_ISOLATED_E2E==='1'?1:5,
   idleTimeoutMillis:30000,connectionTimeoutMillis:7000
  });
 }
 return globalDb.bqAdminPool;
}
export const tokenDigest=(token:string)=>createHash('sha256').update(token).digest('hex');

export function csrfSafe(request:NextRequest){
 const origin=request.headers.get('origin');
 return Boolean(origin&&origin===new URL(request.url).origin&&request.headers.get('x-bq-admin')==='1');
}
export function normalizePhone(value:string){
 const digits=value.replace(/\D/g,'');
 return /^(998)?\d{9}$/.test(digits)?'+998'+digits.slice(-9):null;
}
export async function verifyPassword(password:string,stored:string|undefined){
 const pieces=stored?.split(':');
 // Always compute a hash for unknown accounts to avoid basic enumeration by timing.
 const valid=pieces?.length===3&&pieces[0]==='scrypt-v1'
  &&/^[a-f0-9]{32}$/.test(pieces[1])&&/^[a-f0-9]{128}$/.test(pieces[2]);
 const salt=valid?Buffer.from(pieces![1],'hex'):Buffer.alloc(16);
 const expected=valid?Buffer.from(pieces![2],'hex'):Buffer.alloc(64);
 const actual=await derive(password,salt,64) as Buffer;
 return Boolean(valid&&timingSafeEqual(actual,expected));
}
export async function adminFromToken(token:string|undefined):Promise<AdminSession|null>{
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const result=await pool().query(
  `SELECT u.id,u.phone,u.username,u.role,COALESCE(u.display_name,'Administrator') AS name
   FROM admin_sessions s JOIN users u ON u.id=s.admin_id
   WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now()
   AND u.role IN ('admin','super_admin')
   AND EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id)
   LIMIT 1`,[tokenDigest(token)]);
 return result.rows[0]??null;
}
export async function adminFromCookies(){
 const jar=await cookies();
 return adminFromToken(jar.get(ADMIN_COOKIE)?.value);
}
export function newAdminToken(){return randomBytes(32).toString('hex');}
export function sessionCookie(token:string){
 return {name:ADMIN_COOKIE,value:token,httpOnly:true,
  secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,
  path:'/',maxAge:MAX_SESSION_AGE};
}
export function deletedSessionCookie(){return {...sessionCookie(''),maxAge:0};}
export const sessionSeconds=MAX_SESSION_AGE;
