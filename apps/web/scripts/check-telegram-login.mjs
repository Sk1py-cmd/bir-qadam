import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generateKeyPairSync,sign} from 'node:crypto';
import ts from 'typescript';

const read=async path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const srcPhone=await read('app/lib/phone-otp.ts');
const jsPhone=ts.transpileModule(srcPhone,{compilerOptions:{
 module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022
}}).outputText;
const phoneDataUrl='data:text/javascript;base64,'+Buffer.from(jsPhone).toString('base64');
let srcTelegram=await read('app/lib/telegram-oidc.ts');
assert.ok(srcTelegram.includes("from './phone-otp'"));
srcTelegram=srcTelegram.replace("from './phone-otp'","from '"+phoneDataUrl+"'");
const jsTelegram=ts.transpileModule(srcTelegram,{compilerOptions:{
 module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022
}}).outputText;
const otp=await import('data:text/javascript;base64,'+Buffer.from(jsTelegram).toString('base64'));

const names=['BQ_TELEGRAM_LOGIN_ENABLED','TELEGRAM_OIDC_CLIENT_ID','TELEGRAM_OIDC_CLIENT_SECRET','BQ_TELEGRAM_STATE_SECRET'];
const original=Object.fromEntries(names.map(n=>[n,process.env[n]]));
const originalFetch=globalThis.fetch;
try{
 delete process.env.BQ_TELEGRAM_LOGIN_ENABLED;
 assert.equal(otp.telegramOidcReady(),false,'No bot credentials means no Telegram login');
 process.env.BQ_TELEGRAM_LOGIN_ENABLED='true';
 process.env.TELEGRAM_OIDC_CLIENT_ID='987654321';
 process.env.TELEGRAM_OIDC_CLIENT_SECRET='test_secret_that_is_not_real_123';
 process.env.BQ_TELEGRAM_STATE_SECRET='test_only_hmac_secret_that_is_never_used_in_production';
 assert.equal(otp.telegramOidcReady(),true);
 const state=otp.createTelegramHandshake('customer');
 assert.match(state.state,/^[A-Za-z0-9_-]{32}$/);
 assert.match(state.verifier,/^[A-Za-z0-9_-]{64}$/);
 const packed=otp.serializeTelegramHandshake(state);
 assert.deepEqual(otp.readTelegramHandshake(packed),state);
 assert.equal(otp.readTelegramHandshake(packed.replace(/.$/,'x')),null,'Tampered state must fail');
 assert.equal(otp.readTelegramHandshake(''),null);
 const expiry=otp.serializeTelegramHandshake({...state,issuedAt:state.issuedAt-301});
 assert.equal(otp.readTelegramHandshake(expiry),null,'Expired handshake must fail');
 const cookie=otp.telegramHandshakeCookie(packed);
 assert.equal(cookie.httpOnly,true);assert.equal(cookie.sameSite,'lax');
 assert.equal(cookie.maxAge,300);
 assert.equal(cookie.path,'/api/auth/telegram');

 const uri='https://preview.example.test/api/auth/telegram/callback';
 const authorize=new URL(otp.telegramAuthorizeUrl(state,uri));
 assert.equal(authorize.origin,'https://oauth.telegram.org');
 assert.equal(authorize.searchParams.get('client_id'),'987654321');
 assert.equal(authorize.searchParams.get('redirect_uri'),uri);
 assert.equal(authorize.searchParams.get('response_type'),'code');
 assert.equal(authorize.searchParams.get('code_challenge_method'),'S256');
 assert.ok(authorize.searchParams.get('scope').includes('phone'));
 assert.equal(authorize.searchParams.get('nonce'),state.nonce);

 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const jwk={...publicKey.export({format:'jwk'}),kid:'qa-oidc-key',alg:'RS256',use:'sig'};
 const now=Math.floor(Date.now()/1000);
 const defaultClaims={iss:'https://oauth.telegram.org',aud:'987654321',sub:'234567890',
  nonce:state.nonce,iat:now,exp:now+180,
  phone_number:'998901234567',phone_number_verified:true,name:'QA Telegram Customer'};
 const pack=(claims=defaultClaims,key=privateKey,head={alg:'RS256',kid:'qa-oidc-key'})=>{
  const body=[head,claims].map(obj=>Buffer.from(JSON.stringify(obj)).toString('base64url')).join('.');
  return body+'.'+sign('RSA-SHA256',Buffer.from(body),key).toString('base64url');
 };
 const calls=[];
 globalThis.fetch=async(url,options={})=>{
  calls.push({url,options});
  if(url==='https://oauth.telegram.org/.well-known/jwks.json')
   return new Response(JSON.stringify({keys:[jwk]}),{status:200});
  if(url==='https://oauth.telegram.org/token'){
   assert.equal(options.method,'POST');
   assert.ok(options.headers.Authorization.startsWith('Basic '));
   assert.equal(new URLSearchParams(options.body).get('code_verifier'),state.verifier);
   return new Response(JSON.stringify({id_token:pack()}),{status:200});
  }
  throw Error('Unexpected external URL');
 };
 const idToken=await otp.exchangeTelegramCode('sample-telegram-code',state.verifier,uri);
 assert.deepEqual(await otp.verifyTelegramIdToken(idToken,state.nonce),{
  subject:'234567890',phone:'+998901234567',name:'QA Telegram Customer'
 });
 assert.equal(calls.some(x=>x.url==='https://oauth.telegram.org/token'),true);
 await assert.rejects(otp.verifyTelegramIdToken(pack({...defaultClaims,aud:'another-bot'}),state.nonce),/claims/);
 await assert.rejects(otp.verifyTelegramIdToken(pack({...defaultClaims,nonce:'not-the-nonce'}),state.nonce),/claims/);
 await assert.rejects(otp.verifyTelegramIdToken(pack({...defaultClaims,exp:now-10}),state.nonce),/claims/);
 await assert.rejects(otp.verifyTelegramIdToken(pack({...defaultClaims,phone_number_verified:false}),state.nonce),/phone/);
 await assert.rejects(otp.verifyTelegramIdToken(pack({...defaultClaims,phone_number:'991111111111'}),state.nonce),/phone/);
 const otherPrivate=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey;
 await assert.rejects(otp.verifyTelegramIdToken(pack(defaultClaims,otherPrivate),state.nonce),/signature/);
 await assert.rejects(otp.verifyTelegramIdToken(pack(defaultClaims,privateKey,{alg:'none',kid:'qa-oidc-key'}),state.nonce),/signature/);

 for(const fn of ['app/lib/customer-auth.ts','app/lib/partner-auth.ts','app/lib/courier-auth.ts']){
  const source=await read(fn);
  for(const segment of ["s.auth_provider='telegram_oidc'","a.provider='telegram_oidc'",
   "a.provider='phone_otp'","a.verified_at=s.phone_verified_at"])
   assert.ok(source.includes(segment),fn+' missing '+segment);
 }
 const sql=await readFile(new URL('../../../services/api/sql/032_telegram_oidc_login.sql',import.meta.url),'utf8');
 assert.match(sql,/auth_identities_provider_check/);
 assert.match(sql,/auth_provider text NOT NULL DEFAULT 'phone_otp'/);
 const callback=await read('app/api/auth/telegram/callback/route.ts');
 for(const segment of ['readTelegramHandshake','exchangeTelegramCode','verifyTelegramIdToken',
  'issueTelegramRoleSession','phoneSessionCookie']){
  assert.ok(callback.includes(segment),'Callback must include '+segment);
 }
 console.log('PASS: Telegram OIDC PKCE, signed state/nonce, JWKS signature, +998 verified consent, role-scoped sessions and SMS fallback checks.');
}finally{
 globalThis.fetch=originalFetch;
 for(const [key,value] of Object.entries(original)){
  if(value===undefined)delete process.env[key];else process.env[key]=value;
 }
}
