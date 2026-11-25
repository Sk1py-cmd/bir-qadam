import {createHash} from 'node:crypto';
import type {Pool,PoolClient} from 'pg';
import type {NextRequest} from 'next/server';

export const COURIER_COOKIE='bq_courier_session';
type Queryable=Pick<Pool,'query'>|Pick<PoolClient,'query'>;
type Credential={token:string;transport:'cookie'|'bearer'};
export type CourierIdentity={id:string;regionCode:string};

export function courierCredential(request:NextRequest):Credential|null{
 const authorization=request.headers.get('authorization');
 if(authorization!==null){
  const match=/^Bearer ([a-f0-9]{64})$/i.exec(authorization);
  return match?{token:match[1].toLowerCase(),transport:'bearer'}:null;
 }
 const token=request.cookies.get(COURIER_COOKIE)?.value;
 return token&&/^[a-f0-9]{64}$/.test(token)?{token,transport:'cookie'}:null;
}

// No public API creates courier_sessions or courier_accounts.
// Tokens require trusted SMS OTP or Telegram OIDC verification.
export async function courierFromToken(db:Queryable,token:string|undefined):Promise<CourierIdentity|null>{
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const hash=createHash('sha256').update(token).digest('hex');
 const result=await db.query(
  'SELECT u.id::text AS id,c.region_code AS "regionCode" '+
  'FROM courier_sessions s JOIN users u ON u.id=s.courier_id '+
  'JOIN courier_accounts c ON c.courier_id=u.id '+
  "WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now() "+
  "AND c.suspended_at IS NULL AND c.approved_at IS NOT NULL AND u.role='courier' "+
  "AND EXISTS(SELECT 1 FROM auth_identities a WHERE a.user_id=u.id "+
  "AND a.verified_at=s.phone_verified_at AND ((s.auth_provider='phone_otp' "+
  "AND a.provider='phone_otp' AND a.provider_subject=u.phone) OR "+
  "(s.auth_provider='telegram_oidc' AND a.provider='telegram_oidc'))) LIMIT 1",[hash]
 );
 return result.rows[0]??null;
}
