import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {assertOrderTransition,CheckoutError,isEarnedCommission} from '../app/lib/customer-order.mjs';

const read=path=>readFileSync(fileURLToPath(new URL(path,import.meta.url)),'utf8');
const migration=read('../../../services/api/sql/022_courier_delivery_foundation.sql');
const migrator=read('../../../services/api/src/migration-list.ts');
const auth=read('../app/lib/courier-auth.ts');
const assignment=read('../app/api/partner/orders/[id]/courier/route.ts');
const pickups=read('../app/api/courier/orders/[id]/pickup/route.ts');
const list=read('../app/api/courier/orders/route.ts');
const receipt=read('../app/api/orders/[id]/receipt/route.ts');
for(const [label,source,terms] of [
 ['migration',migration,['courier_accounts','courier_sessions','buyer_delivery_confirmations','picked_up_at','approved_by','suspended_at']],
 ['migrator',migrator,['022_courier_delivery_foundation.sql']],
 ['courier auth',auth,['courierCredential','courierFromToken',"u.role='courier'","a.provider='phone_otp'",'a.verified_at=s.phone_verified_at','s.revoked_at IS NULL','c.suspended_at IS NULL']],
 ['assignment',assignment,['BQ_DELIVERY_ENABLED','BQ_PARTNER_PORTAL_ENABLED','partnerFromToken','p.owner_id=$2',"p.kind IN ('store','restaurant')",'FOR UPDATE OF o','c.region_code=$2','courier_already_assigned','ON CONFLICT(order_id) DO NOTHING']],
 ['courier list',list,['BQ_DELIVERY_ENABLED','courierFromToken','WHERE da.courier_id=$1','LIMIT 50']],
 ['pickup',pickups,['BQ_DELIVERY_ENABLED','courierFromToken','FOR UPDATE OF o','da.courier_id=$2','picked_up_at=now()','assertOrderTransition','INSERT INTO order_events','BEGIN','COMMIT','ROLLBACK']],
 ['buyer receipt',receipt,['BQ_DELIVERY_ENABLED','customerFromToken','WHERE o.id=$1 AND o.customer_id=$2','FOR UPDATE OF o','buyer_delivery_confirmations','picked_up_at','hasDeliveryProof:true','INSERT INTO order_events','BEGIN','COMMIT','ROLLBACK']]
])for(const term of terms)assert.ok(source.includes(term),label+' missing '+term);
assert.ok(!/INSERT INTO courier_sessions|INSERT INTO courier_accounts/i.test(auth+list+pickups+receipt+assignment),'Public API must never self-approve or issue courier sessions');
assert.ok(!/\b(?:UPDATE|INSERT INTO)\s+order_financials\b/i.test(auth+list+pickups+receipt+assignment),'No commission accrual or payment in staged delivery');
assertOrderTransition({from:'preparing',to:'on_the_way',actorRole:'courier',isAssignedCourier:true});
assertOrderTransition({from:'on_the_way',to:'delivered',actorRole:'customer',isBuyer:true,hasDeliveryProof:true});
for(const attempt of [
 {from:'on_the_way',to:'delivered',actorRole:'customer',isBuyer:true,hasDeliveryProof:false},
 {from:'on_the_way',to:'delivered',actorRole:'customer',isBuyer:false,hasDeliveryProof:true},
 {from:'preparing',to:'on_the_way',actorRole:'courier',isAssignedCourier:false},
 {from:'preparing',to:'delivered',actorRole:'customer',isBuyer:true,hasDeliveryProof:true}
])assert.throws(()=>assertOrderTransition(attempt),e=>e instanceof CheckoutError);
assert.equal(isEarnedCommission('on_the_way',true),false);
assert.equal(isEarnedCommission('delivered',false),false);
// The disposable-database browser suite must cover the real API actions, not
// just a source-level assertion about the route names.
const browserTest=read('./test-role-screens.mjs');
for(const expected of [
 "if(process.env.BQ_DELIVERY_ENABLED==='true')",
 "'/api/partner/orders/'+deliveryOrder.id+'/courier'",
 "'/api/courier/orders/'+deliveryOrder.id+'/pickup'",
 "'/api/orders/'+deliveryOrder.id+'/receipt'",
 "buyerReceipt(foreignBuyer)",
 "courier_accounts SET suspended_at=now()",
 "buyer_delivery_confirmations WHERE order_id=$1",
 "order_financials WHERE order_id=$1"
]){
 assert.ok(browserTest.includes(expected),'Missing disposable delivery integration scenario: '+expected);
}
console.log('PASS: staged courier assignment/pickup and buyer-confirmed delivery use scoped identities and do not move money.');
