import {createHash} from 'node:crypto';
import type {PoolClient,Pool} from 'pg';
import type {NextRequest} from 'next/server';

export const CUSTOMER_COOKIE='bq_customer_session';
export type CustomerCredential={token:string;transport:'bearer'|'cookie'};
// Native Expo uses an OTP-issued bearer session stored in SecureStore; the web uses
// an HttpOnly SameSite cookie. Never trust an unverified user ID or phone header.
// If Authorization is supplied but malformed, reject it; never silently fall back to cookies.
export function customerCredential(request:NextRequest):CustomerCredential|null{
 const authorization=request.headers.get('authorization');
 if(authorization!==null){
  const match=/^Bearer ([a-f0-9]{64})$/i.exec(authorization);
  return match?{token:match[1].toLowerCase(),transport:'bearer'}:null;
 }
 const token=request.cookies.get(CUSTOMER_COOKIE)?.value;
 return token&&/^[a-f0-9]{64}$/.test(token)?{token,transport:'cookie'}:null;
}

type Queryable=Pick<PoolClient,'query'> | Pick<Pool,'query'>;

// Fail closed: no public password or OTP endpoint creates this session.
// A trusted SMS or Telegram OIDC verifier must insert the session AND matching provider identity
// together, and give the customer a 32-byte random token in an HttpOnly secure cookie.
export async function customerFromToken(db:Queryable,token:string|undefined):Promise<string|null>{
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const hash=createHash('sha256').update(token).digest('hex');
 const result=await db.query(`SELECT s.customer_id::text AS id
  FROM customer_sessions s JOIN users u ON u.id=s.customer_id
  WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now()
  AND u.role='customer'
  AND EXISTS(SELECT 1 FROM auth_identities a WHERE a.user_id=u.id
   AND a.verified_at=s.phone_verified_at
   AND ((s.auth_provider='phone_otp' AND a.provider='phone_otp' AND a.provider_subject=u.phone)
    OR (s.auth_provider='telegram_oidc' AND a.provider='telegram_oidc')))
  LIMIT 1`,[hash]);
 return result.rows[0]?.id??null;
}
