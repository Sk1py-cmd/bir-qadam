import {createHash,createHmac,createPublicKey,randomBytes,timingSafeEqual,verify} from 'node:crypto';
import type {PoolClient} from 'pg';
import {eligiblePhone,phoneSessionCookie,phoneTokenHash,randomPhoneToken,type PhoneRole} from './phone-otp';

export type TelegramHandshake={state:string;nonce:string;verifier:string;role:PhoneRole;issuedAt:number;probe?:true};
export type TelegramIdentity={subject:string;phone:string;name:string};

const AUTH='https://oauth.telegram.org/auth';
const TOKEN='https://oauth.telegram.org/token';
const KEYS='https://oauth.telegram.org/.well-known/jwks.json';
export const TELEGRAM_HANDSHAKE_COOKIE='bq_telegram_login_state';
const allowedRoles:PhoneRole[]=['customer','driver','courier','partner'];
const digits=/^[0-9]{1,30}$/;
const b64url=/^[A-Za-z0-9_-]+$/;

export function telegramOidcReady(){
 return process.env.BQ_TELEGRAM_LOGIN_ENABLED==='true'
  && /^[1-9][0-9]{3,15}$/.test(process.env.TELEGRAM_OIDC_CLIENT_ID||'')
  && (process.env.TELEGRAM_OIDC_CLIENT_SECRET||'').length>=20
  && (process.env.BQ_TELEGRAM_STATE_SECRET||'').length>=32;
}
function stateSecret(){const secret=process.env.BQ_TELEGRAM_STATE_SECRET||'';
 if(secret.length<32)throw Error('telegram_state_secret_missing');return secret;
}
export function createTelegramHandshake(role:PhoneRole,probe=false):TelegramHandshake{
 if(!allowedRoles.includes(role))throw Error('telegram_invalid_role');
 return {state:randomBytes(24).toString('base64url'),
  nonce:randomBytes(24).toString('base64url'),
  verifier:randomBytes(48).toString('base64url'),role,issuedAt:Math.floor(Date.now()/1000),...(probe?{probe:true as const}:{})};
}
export function serializeTelegramHandshake(info:TelegramHandshake){
 const payload=Buffer.from(JSON.stringify(info),'utf8').toString('base64url');
 const sig=createHmac('sha256',stateSecret()).update(payload).digest('base64url');
 return payload+'.'+sig;
}
export function readTelegramHandshake(raw:string|undefined):TelegramHandshake|null{
 if(!raw||raw.length>1024)return null;
 const items=raw.split('.');
 if(items.length!==2||!b64url.test(items[0])||!b64url.test(items[1]))return null;
 const digest=createHmac('sha256',stateSecret()).update(items[0]).digest();
 let provided:Buffer;try{provided=Buffer.from(items[1],'base64url');}catch{return null;}
 if(provided.length!==digest.length||!timingSafeEqual(provided,digest))return null;
 try{
  const obj=JSON.parse(Buffer.from(items[0],'base64url').toString('utf8')) as Partial<TelegramHandshake>;
  const now=Math.floor(Date.now()/1000);
  if(!obj||(obj.probe!==undefined&&obj.probe!==true)||!allowedRoles.includes(obj.role as PhoneRole)
   ||typeof obj.state!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(obj.state)
   ||typeof obj.nonce!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(obj.nonce)
   ||typeof obj.verifier!=='string'||!/^[A-Za-z0-9_-]{64}$/.test(obj.verifier)
   ||typeof obj.issuedAt!=='number'||!Number.isInteger(obj.issuedAt)
   ||obj.issuedAt>now+5||now-obj.issuedAt>300)return null;
  return obj as TelegramHandshake;
 }catch{return null;}
}
export function telegramHandshakeCookie(value:string){
 return {name:TELEGRAM_HANDSHAKE_COOKIE,value,httpOnly:true,
  secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,
  path:'/api/auth/telegram',maxAge:300};
}
export function telegramAuthorizeUrl(info:TelegramHandshake,callbackUrl:string){
 const clientId=process.env.TELEGRAM_OIDC_CLIENT_ID||'';
 if(!telegramOidcReady())throw Error('telegram_login_not_configured');
 const challenge=createHash('sha256').update(info.verifier).digest('base64url');
 const u=new URL(AUTH);
 for(const [k,v] of Object.entries({
  client_id:clientId,redirect_uri:callbackUrl,response_type:'code',
  scope:'openid profile phone',state:info.state,nonce:info.nonce,
  code_challenge:challenge,code_challenge_method:'S256'
 }))u.searchParams.set(k,v);
 return u.toString();
}
export async function exchangeTelegramCode(code:string,verifier:string,callbackUrl:string):Promise<string>{
 if(!/^[A-Za-z0-9_~.\/-]{3,2048}$/.test(code))throw Error('telegram_invalid_code');
 const clientId=process.env.TELEGRAM_OIDC_CLIENT_ID||'';
 const clientSecret=process.env.TELEGRAM_OIDC_CLIENT_SECRET||'';
 const body=new URLSearchParams({grant_type:'authorization_code',code,
  redirect_uri:callbackUrl,client_id:clientId,code_verifier:verifier});
 const response=await fetch(TOKEN,{method:'POST',cache:'no-store',
  headers:{Authorization:'Basic '+Buffer.from(clientId+':'+clientSecret).toString('base64'),
   'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},
  body:body.toString(),signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('telegram_code_exchange_failed');
 const tokens=await response.json() as {id_token?:unknown};
 if(typeof tokens.id_token!=='string'||tokens.id_token.length>12000)throw Error('telegram_missing_id_token');
 return tokens.id_token;
}
export async function verifyTelegramIdToken(jwt:string,nonce:string):Promise<TelegramIdentity>{
 if(typeof jwt!=='string'||jwt.length>12000||!b64url.test(jwt.replace(/\./g,'')))
  throw Error('telegram_invalid_token');
 const parts=jwt.split('.');
 if(parts.length!==3||parts.some(s=>!s))throw Error('telegram_invalid_token');
 let head:any,claims:any;
 try{
  head=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));
  claims=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));
 }catch{throw Error('telegram_invalid_token');}
 if(!head||head.alg!=='RS256'||typeof head.kid!=='string'||!head.kid||head.kid.length>128)
  throw Error('telegram_unsupported_signature');
 const now=Math.floor(Date.now()/1000);
 if(!claims||claims.iss!=='https://oauth.telegram.org'
  ||claims.aud!==process.env.TELEGRAM_OIDC_CLIENT_ID
  ||claims.nonce!==nonce
  ||typeof claims.exp!=='number'||!Number.isInteger(claims.exp)||claims.exp<=now
  ||typeof claims.iat!=='number'||!Number.isInteger(claims.iat)
  ||claims.iat>now+30||now-claims.iat>300
  ||typeof claims.sub!=='string'||!digits.test(claims.sub))
  throw Error('telegram_invalid_claims');
 const response=await fetch(KEYS,{cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('telegram_jwks_unavailable');
 const jwks=await response.json() as {keys?:Array<Record<string,unknown>>};
 if(!Array.isArray(jwks.keys)||jwks.keys.length>50)throw Error('telegram_jwks_invalid');
 const key=jwks.keys.find(k=>k.kid===head.kid&&k.kty==='RSA'&&(k.alg===undefined||k.alg==='RS256')&&(k.use===undefined||k.use==='sig'));
 if(!key)throw Error('telegram_unknown_key');
 let publicKey;try{publicKey=createPublicKey({key:key as any,format:'jwk'});}
 catch{throw Error('telegram_invalid_public_key');}
 if(!verify('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),publicKey,Buffer.from(parts[2],'base64url')))
  throw Error('telegram_invalid_signature');
 // Never infer a phone number from Telegram username/id. Explicit phone scope
 // consent plus the provider's verified claim are mandatory for BIR QADAM roles.
 if(claims.phone_number_verified!==true||typeof claims.phone_number!=='string')
  throw Error('telegram_verified_phone_required');
 const phone=claims.phone_number.startsWith('+')?claims.phone_number:'+'+claims.phone_number;
 if(!/^\+998[0-9]{9}$/.test(phone))throw Error('telegram_uz_phone_required');
 const rawName=typeof claims.name==='string'?claims.name:
  typeof claims.given_name==='string'?claims.given_name:'';
 const name=rawName.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,80);
 return {subject:claims.sub,phone,name};
}

export async function issueTelegramRoleSession(
 db:PoolClient,identity:TelegramIdentity,role:PhoneRole
):Promise<{token:string;role:PhoneRole}>{
 if(!allowedRoles.includes(role)||!digits.test(identity.subject)||!/^\+998[0-9]{9}$/.test(identity.phone))
  throw Error('telegram_invalid_identity');
 await db.query('BEGIN');
 try{
  // Serialize account linking across simultaneous callback requests.
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',['telegram_oidc',identity.subject]);
  const link=await db.query(`SELECT u.id::text,u.role,u.phone FROM auth_identities a
   JOIN users u ON u.id=a.user_id
   WHERE a.provider='telegram_oidc' AND a.provider_subject=$1
   FOR UPDATE OF u`,[identity.subject]);
  let user=link.rows[0];
  if(user&&user.phone!==identity.phone)throw Error('telegram_phone_mismatch');
  if(!user){
   let r=await db.query('SELECT id::text,role,phone FROM users WHERE phone=$1 FOR UPDATE',[identity.phone]);
   if(!r.rowCount&&role==='customer'){
    await db.query(`INSERT INTO users(phone,role,display_name)
     VALUES($1,'customer',$2) ON CONFLICT(phone) DO NOTHING`,[identity.phone,identity.name||null]);
    r=await db.query('SELECT id::text,role,phone FROM users WHERE phone=$1 FOR UPDATE',[identity.phone]);
   }
   user=r.rows[0];
  }
  const expected=role==='driver'?'customer':role;
  if(!user||user.role!==expected||user.phone!==identity.phone
    ||!(await eligiblePhone(db,identity.phone,role)))throw Error('telegram_account_not_eligible');
  const now=new Date();
  const verified=await db.query(`INSERT INTO auth_identities(user_id,provider,provider_subject,verified_at)
    VALUES($1,'telegram_oidc',$2,$3)
    ON CONFLICT(provider,provider_subject) DO UPDATE SET verified_at=EXCLUDED.verified_at
    WHERE auth_identities.user_id=EXCLUDED.user_id
    RETURNING verified_at`,[user.id,identity.subject,now]);
  if(verified.rowCount!==1)throw Error('telegram_link_conflict');
  const token=randomPhoneToken();
  const session=role==='partner'?['partner_sessions','owner_id']:
   role==='courier'?['courier_sessions','courier_id']:['customer_sessions','customer_id'];
  await db.query(`INSERT INTO ${session[0]}(token_hash,${session[1]},phone_verified_at,auth_provider,expires_at)
    VALUES($1,$2,$3,'telegram_oidc',now()+interval '24 hours')`,
    [phoneTokenHash(token),user.id,verified.rows[0].verified_at]);
  await db.query('COMMIT');
  return {token,role};
 }catch(e){await db.query('ROLLBACK').catch(()=>{});throw e;}
}
export {phoneSessionCookie};
