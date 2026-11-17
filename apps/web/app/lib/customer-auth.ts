import {createHash} from 'node:crypto';
import type {PoolClient,Pool} from 'pg';

export const CUSTOMER_COOKIE='bq_customer_session';
type Queryable=Pick<PoolClient,'query'> | Pick<Pool,'query'>;

// Fail closed: no public password or OTP endpoint creates this session.
// A future trusted OTP provider integration must insert the session AND verified identity
// together, and give the customer a 32-byte random token in an HttpOnly secure cookie.
export async function customerFromToken(db:Queryable,token:string|undefined):Promise<string|null>{
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const hash=createHash('sha256').update(token).digest('hex');
 const result=await db.query(`SELECT s.customer_id::text AS id
  FROM customer_sessions s JOIN users u ON u.id=s.customer_id
  WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now()
  AND u.role='customer'
  AND EXISTS(SELECT 1 FROM auth_identities a WHERE a.user_id=u.id
   AND a.provider='phone_otp' AND a.provider_subject=u.phone
   AND a.verified_at=s.phone_verified_at)
  LIMIT 1`,[hash]);
 return result.rows[0]?.id??null;
}
