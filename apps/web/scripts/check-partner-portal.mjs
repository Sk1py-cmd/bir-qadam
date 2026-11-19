import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {assertOrderTransition,CheckoutError} from '../app/lib/customer-order.mjs';

const read=path=>readFileSync(fileURLToPath(new URL(path,import.meta.url)),'utf8');
const workspace=read('../app/api/partner/workspace/route.ts');
const status=read('../app/api/partner/orders/[id]/status/route.ts');
const auth=read('../app/lib/partner-auth.ts');
const migrate=read('../../../services/api/src/migration-list.ts');
const sql=read('../../../services/api/sql/019_partner_portal_sessions.sql');
const ui=read('../app/partner/PartnerWorkspace.tsx');
const apply=read('../app/apply/PartnerApplication.tsx');

for(const [label,source,required] of [
 ['workspace',workspace,['BQ_PARTNER_PORTAL_ENABLED','partnerFromToken','p.owner_id=$1','p.id=o.partner_id','LIMIT 50','Cache-Control','partner_verification_required']],
 ['status update',status,['BQ_PARTNER_PORTAL_ENABLED','BQ_CUSTOMER_ORDERING_ENABLED','partnerFromToken','p.owner_id=$2','FOR UPDATE OF o','stale_order_status','partner_suspended','assertOrderTransition','INSERT INTO order_events','BEGIN','COMMIT','ROLLBACK',"request.headers.get('origin')"]],
 ['session validation',auth,['partner_sessions',"u.role='partner'","a.provider='phone_otp'",'a.provider_subject=u.phone','a.verified_at=s.phone_verified_at','expires_at>now()','revoked_at IS NULL']],
 ['schema',sql,['CREATE TABLE IF NOT EXISTS partner_sessions','expires_at timestamptz NOT NULL','revoked_at','owner_id uuid NOT NULL','phone_verified_at']],
 ['migrator',migrate,['019_partner_portal_sessions.sql']],
 ['partner UI',ui,['/api/partner/workspace','/api/partner/orders/','x-bq-partner','statusAction',"setState('disabled')"]],
 ['partner application',apply,['href="/partner"',"t('partnerPortal')"]]
])for(const marker of required)assert.ok(source.includes(marker),label+' missing '+marker);
assert.ok(!/INSERT INTO partner_sessions|gen_random_uuid\(\).*token_hash|CREATE USER/i.test(status+workspace),'No public session self-issuance is allowed');
assert.ok(!/UPDATE orders SET status='delivered'|UPDATE orders SET status='on_the_way'/i.test(status),'Only assigned courier can advance delivery');
assert.ok(!/ORDER BY.+phone|SELECT \*/i.test(workspace),'Partner listing should use explicit selected fields');
const check=(args,expectCode)=>{
 if(!expectCode){assert.equal(assertOrderTransition(args),true);return;}
 assert.throws(()=>assertOrderTransition(args),err=>err instanceof CheckoutError&&err.code===expectCode);
};
check({from:'pending',to:'accepted',actorRole:'partner',isPartnerOwner:true});
check({from:'accepted',to:'preparing',actorRole:'partner',isPartnerOwner:true});
check({from:'accepted',to:'cancelled',actorRole:'partner',isPartnerOwner:true});
check({from:'preparing',to:'on_the_way',actorRole:'partner',isPartnerOwner:true},'forbidden_order_action');
check({from:'on_the_way',to:'delivered',actorRole:'partner',isPartnerOwner:true,hasDeliveryProof:true},'forbidden_order_action');
check({from:'pending',to:'accepted',actorRole:'partner',isPartnerOwner:false},'forbidden_order_action');
check({from:'pending',to:'preparing',actorRole:'partner',isPartnerOwner:true},'invalid_transition');
console.log('PASS: partner portal feature gates, verified ownership, row-level scope, concurrency and role transitions (source/pure checks).');
