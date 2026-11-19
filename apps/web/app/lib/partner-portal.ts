import {createHash,randomBytes,scrypt} from 'node:crypto';
import {promisify} from 'node:util';
import {cookies} from 'next/headers';
import type {NextRequest} from 'next/server';
import type {Pool,PoolClient} from 'pg';
import {pool,verifyPassword} from './admin-server';

type Database=Pick<Pool|PoolClient,'query'>;
export const PARTNER_COOKIE='bq_partner_session';
// Legacy password/invitation sessions share a cookie name with verified OTP sessions,
// but use incompatible database tables. They are intentionally disabled until
// the two models are reconciled, including ownership proofs and session rotation.
// Do not replace this review-required barrier with a simple environment flag.
export function legacyPartnerPortalEnabled():boolean{return false;}

const sessionLifetime=7*24*60*60;
export const partnerSessionSeconds=sessionLifetime;
const derive=promisify(scrypt);
export const inviteDigest=(value:string)=>createHash('sha256').update(value).digest('hex');
export const makeInviteCode=()=>randomBytes(24).toString('hex');
export const makePartnerSession=()=>randomBytes(32).toString('hex');
export function partnerCookie(value:string){
 return {name:PARTNER_COOKIE,value,httpOnly:true,
  secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,
  path:'/',maxAge:sessionLifetime};
}
export function clearPartnerCookie(){return {...partnerCookie(''),maxAge:0};}
export function csrfPartner(request:NextRequest){
 const origin=request.headers.get('origin');
 return origin===new URL(request.url).origin&&request.headers.get('x-bq-partner')==='1';
}
export async function hashPartnerPassword(password:string){
 const salt=randomBytes(16);
 const hash=await derive(password,salt,64) as Buffer;
 return 'scrypt-v1:'+salt.toString('hex')+':'+hash.toString('hex');
}
export {verifyPassword};

type PartnerSession={id:string;phone:string;name:string|null};
export async function partnerFromToken(token:string|undefined):Promise<PartnerSession|null>{
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const row=await pool().query(`SELECT u.id,u.phone,u.display_name AS name FROM partner_portal_sessions s
  JOIN users u ON u.id=s.user_id
  JOIN partner_portal_credentials c ON c.user_id=u.id
  WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now()
    AND u.phone IS NOT NULL AND u.role NOT IN ('admin','super_admin')
    AND EXISTS(SELECT 1 FROM partners p WHERE p.owner_id=u.id)
  LIMIT 1`,[inviteDigest(token)]);
 return row.rows[0]??null;
}
export async function partnerFromCookies(){
 const cookieJar=await cookies();
 return partnerFromToken(cookieJar.get(PARTNER_COOKIE)?.value);
}
export async function partnerOwnership(db:Database,userId:string,partnerId:string,forWrite=false){
 const r=await db.query(
  'SELECT id,name,kind,city,is_active AS active FROM partners WHERE id=$1 AND owner_id=$2'+(forWrite?' FOR UPDATE':'') ,
  [partnerId,userId]);
 return r.rows[0] as {id:string;name:string;kind:string;city:string;active:boolean}|undefined;
}
