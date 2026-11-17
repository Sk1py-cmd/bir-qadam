import {createHash} from 'node:crypto';
import type {Pool,PoolClient} from 'pg';

export const PARTNER_COOKIE='bq_partner_session';
type Queryable=Pick<Pool,'query'>|Pick<PoolClient,'query'>;
export type PartnerIdentity={id:string;phone:string};

// Fail closed. No public API creates partner sessions: OTP must be verified by a trusted provider.
export async function partnerFromToken(db:Queryable,token:string|undefined):Promise<PartnerIdentity|null>{
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const digest=createHash('sha256').update(token).digest('hex');
 const result=await db.query(`SELECT u.id::text AS id,u.phone
   FROM partner_sessions s JOIN users u ON u.id=s.owner_id
   WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now()
     AND u.role='partner'
     AND EXISTS(SELECT 1 FROM auth_identities a WHERE a.user_id=u.id
       AND a.provider='phone_otp'
       AND a.provider_subject=u.phone
       AND a.verified_at=s.phone_verified_at)
   LIMIT 1`,[digest]);
 return result.rows[0]??null;
}
