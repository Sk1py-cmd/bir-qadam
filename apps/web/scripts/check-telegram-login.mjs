import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generateKeyPairSync,sign} from 'node:crypto';
import ts from 'typescript';
import {PGlite} from '@electric-sql/pglite';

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
 const probe=otp.createTelegramHandshake('partner',true);
 assert.equal(probe.probe,true);
 assert.equal(probe.role,'partner');
 const signedProbe=otp.serializeTelegramHandshake(probe);
 assert.deepEqual(otp.readTelegramHandshake(signedProbe),probe);
 const [probePayload,probeMac]=signedProbe.split('.');
 assert.equal(otp.readTelegramHandshake((probePayload.startsWith('A')?'B':'A')+probePayload.slice(1)+'.'+probeMac),null);
 const packed=otp.serializeTelegramHandshake(state);
 assert.deepEqual(otp.readTelegramHandshake(packed),state);
 const [payload,signature]=packed.split('.');
 assert.equal(otp.readTelegramHandshake((payload.startsWith('A')?'B':'A')+payload.slice(1)+'.'+signature),null,'Tampered state must fail');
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
 // Real, isolated PostgreSQL-WASM integration: no production, no SMS and no Telegram network.
 const db=await PGlite.create();
 try{
  const manifest=await readFile(new URL('../../../services/api/src/migration-list.ts',import.meta.url),'utf8');
  const names=[...manifest.split('export const legacyDraftMigrations')[0]
   .matchAll(/'(\d{3}_[^']+\.sql)'/g)].map(m=>m[1]);
  assert.equal(names.length,35);
  for(const filename of names){
   const content=await readFile(new URL('../../../services/api/sql/'+filename,import.meta.url),'utf8');
   await db.exec(content.replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  }
  const buyer=await otp.issueTelegramRoleSession(db,{subject:'101010101',phone:'+998000000041',name:'QA Buyer'},'customer');
  assert.equal(buyer.role,'customer');
  assert.match(buyer.token,/^[0-9a-f]{64}$/);
  const buyerId=(await db.query("SELECT id FROM users WHERE phone='+998000000041'")).rows[0].id;
  const buyerIdentity=await db.query(
   "SELECT provider,provider_subject FROM auth_identities WHERE user_id=$1",[buyerId]);
  assert.deepEqual(buyerIdentity.rows.map(x=>x.provider),['telegram_oidc']);
  const buyerSession=await db.query('SELECT auth_provider FROM customer_sessions WHERE customer_id=$1',[buyerId]);
  assert.equal(buyerSession.rows[0].auth_provider,'telegram_oidc');
  await assert.rejects(otp.issueTelegramRoleSession(db,
   {subject:'101010101',phone:'+998000000042',name:'Impostor'},'customer'),/phone_mismatch/);
  await assert.rejects(otp.issueTelegramRoleSession(db,
   {subject:'101010102',phone:'+998000000041',name:'Wrong role'},'partner'),/not_eligible/);

  const admin=(await db.query(
   "INSERT INTO users(role,username,phone) VALUES('admin','qa_tg_manager',NULL) RETURNING id")).rows[0].id;
  const partner=(await db.query(
   "INSERT INTO users(role,phone) VALUES('partner','+998000000043') RETURNING id")).rows[0].id;
  await db.query("INSERT INTO partners(owner_id,name,kind,city,region_code,is_active) "+
   "VALUES($1,'QA Telegram Shop','store','Namangan','UZB006',true)",[partner]);
  const partnerSession=await otp.issueTelegramRoleSession(db,
   {subject:'101010103',phone:'+998000000043',name:'QA Shop'},'partner');
  assert.equal(partnerSession.role,'partner');
  assert.equal((await db.query('SELECT auth_provider FROM partner_sessions WHERE owner_id=$1',[partner]))
   .rows[0].auth_provider,'telegram_oidc');

  const courier=(await db.query(
   "INSERT INTO users(role,phone) VALUES('courier','+998000000044') RETURNING id")).rows[0].id;
  await db.query("INSERT INTO courier_accounts(courier_id,region_code,approved_by) "+
   "VALUES($1,'UZB006',$2)",[courier,admin]);
  const courierSession=await otp.issueTelegramRoleSession(db,
   {subject:'101010104',phone:'+998000000044',name:'QA Courier'},'courier');
  assert.equal(courierSession.role,'courier');
  assert.equal((await db.query('SELECT auth_provider FROM courier_sessions WHERE courier_id=$1',[courier]))
   .rows[0].auth_provider,'telegram_oidc');
  await db.query('UPDATE courier_accounts SET suspended_at=now() WHERE courier_id=$1',[courier]);
  await assert.rejects(otp.issueTelegramRoleSession(db,
   {subject:'101010104',phone:'+998000000044',name:'Suspended'},'courier'),/not_eligible/);

  await db.query("INSERT INTO users(role,phone) VALUES('customer','+998000000045')");
  await assert.rejects(otp.issueTelegramRoleSession(db,
   {subject:'101010105',phone:'+998000000045',name:'Unapproved driver'},'driver'),/not_eligible/);
  console.log('PASS: isolated Telegram OIDC session issuance for approved customer/partner/courier; phone mismatch, role spoofing and suspended couriers rejected.');
 }finally{await db.close();}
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
