import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {parseCustomerOrderRequest,payloadDigest,priceValidatedOffers,assertOrderTransition,isEarnedCommission,CheckoutError} from '../app/lib/customer-order.mjs';

const customer='11111111-1111-4111-8111-111111111111';
const partner='22222222-2222-4222-8222-222222222222';
const offer1='33333333-3333-4333-8333-333333333333',offer2='44444444-4444-4444-8444-444444444444';
const request=()=>({
 partnerId:partner,idempotencyKey:customer,recipientName:'Anvar Karimov',
 recipientPhone:'+998901234567',deliveryAddress:'Namangan, Markaziy kocha, 12-uy',
 deliveryNote:'1-qavat',items:[{offerId:offer1,expectedUnitPriceUzs:'17000',quantity:2},{offerId:offer2,expectedUnitPriceUzs:'28000',quantity:1}]
});
const error=(code,callback,status)=>{
 assert.throws(callback,e=>e instanceof CheckoutError&&e.code===code&&(status===undefined||e.status===status),code);
};
assert.deepEqual(parseCustomerOrderRequest(request()),request());
const invalid=[
 ['forged customer id',{...request(),customerId:customer},'invalid_checkout'],
 ['forged price',{...request(),totalUzs:1},'invalid_checkout'],
 ['forged payment',{...request(),paymentStatus:'captured'},'invalid_checkout'],
 ['invalid ID',{...request(),partnerId:'abc'},'invalid_partner_id'],
 ['invalid token',{...request(),idempotencyKey:'q'},'invalid_idempotency_key'],
 ['bad phone',{...request(),recipientPhone:'123'},'invalid_recipient_phone'],
 ['empty address',{...request(),deliveryAddress:'no'},'invalid_delivery_address'],
 ['blank customer',{...request(),recipientName:'x'},'invalid_recipient'],
 ['oversized note',{...request(),deliveryNote:'x'.repeat(401)},'invalid_delivery_note'],
 ['duplicate offers',{...request(),items:[{offerId:offer1,expectedUnitPriceUzs:'17000',quantity:2},{offerId:offer1,expectedUnitPriceUzs:'17000',quantity:3}]},'duplicate_offer'],
 ['empty cart',{...request(),items:[]},'invalid_items'],
 ['qty 0',{...request(),items:[{offerId:offer1,expectedUnitPriceUzs:'17000',quantity:0}]},'invalid_quantity'],
 ['qty 21',{...request(),items:[{offerId:offer1,expectedUnitPriceUzs:'17000',quantity:21}]},'invalid_quantity'],
 ['item with client price',{...request(),items:[{offerId:offer1,expectedUnitPriceUzs:'17000',quantity:1,priceUzs:50}]},'invalid_items'],
 ['over 20 items',{...request(),items:Array.from({length:21},()=>({offerId:offer1,expectedUnitPriceUzs:'17000',quantity:1}))},'invalid_items'],
 ];
for(const [name,payload,code] of invalid)error(code,()=>parseCustomerOrderRequest(payload));
const cart=parseCustomerOrderRequest(request());
const rows=[{id:offer1,title:'Bread',price_uzs:'17000'},{id:offer2,title:'Milk',price_uzs:'28000'}];
const priced=priceValidatedOffers(cart,rows);
assert.equal(priced.totalUzs,'62000');
assert.deepEqual(priced.items.map(x=>x.lineTotalUzs),['34000','28000']);
error('unavailable_offers',()=>priceValidatedOffers(cart,rows.slice(0,1)),409);
error('unavailable_offers',()=>priceValidatedOffers(cart,[{...rows[0],price_uzs:null},rows[1]]),409);
error('amount_limit',()=>priceValidatedOffers(cart,[{...rows[0],price_uzs:'999999999999'},rows[1]]),409);
for(const value of [undefined,null,1,'01','-1','1.2','1e3','1000000000001','9'.repeat(1000)]){
 error('invalid_expected_price',()=>parseCustomerOrderRequest({...request(),items:[{offerId:offer1,quantity:1,expectedUnitPriceUzs:value}]}));
}
for(const changed of ['18000','16000'])error('price_changed',()=>priceValidatedOffers(cart,[{...rows[0],price_uzs:changed},rows[1]]),409);
// Equal totals do not excuse changes to individual prices.
error('price_changed',()=>priceValidatedOffers(cart,[{...rows[0],price_uzs:'18000'},{...rows[1],price_uzs:'26000'}]),409);
const repriced=parseCustomerOrderRequest({...request(),items:[{offerId:offer1,quantity:2,expectedUnitPriceUzs:'18000'}]});
assert.equal(priceValidatedOffers(repriced,[{...rows[0],price_uzs:'18000'}]).totalUzs,'36000');
assert.notEqual(payloadDigest(cart),payloadDigest(repriced));
assert.equal(payloadDigest(cart),payloadDigest(parseCustomerOrderRequest(request())));
assert.notEqual(payloadDigest(cart),payloadDigest(parseCustomerOrderRequest({...request(),items:[{offerId:offer1,expectedUnitPriceUzs:'17000',quantity:3},{offerId:offer2,expectedUnitPriceUzs:'28000',quantity:1}]})));
assertOrderTransition({from:'pending',to:'accepted',actorRole:'partner',isPartnerOwner:true});
assertOrderTransition({from:'accepted',to:'preparing',actorRole:'partner',isPartnerOwner:true});
assertOrderTransition({from:'preparing',to:'on_the_way',actorRole:'courier',isAssignedCourier:true});
assertOrderTransition({from:'on_the_way',to:'delivered',actorRole:'courier',isAssignedCourier:true,hasDeliveryProof:true});
assertOrderTransition({from:'pending',to:'cancelled',actorRole:'customer',isBuyer:true});
for(const args of [
 {from:'pending',to:'delivered',actorRole:'courier',isAssignedCourier:true,hasDeliveryProof:true},
 {from:'accepted',to:'preparing',actorRole:'customer'},
 {from:'pending',to:'accepted',actorRole:'partner',isPartnerOwner:false},
 {from:'preparing',to:'on_the_way',actorRole:'courier',isAssignedCourier:false},
 {from:'on_the_way',to:'delivered',actorRole:'courier',isAssignedCourier:true,hasDeliveryProof:false},
 {from:'delivered',to:'accepted',actorRole:'partner',isPartnerOwner:true},
 {from:'on_the_way',to:'cancelled',actorRole:'partner',isPartnerOwner:true},
 ]){
 error(args.from==='pending'&&args.to==='delivered'||args.from==='delivered'||args.from==='on_the_way'&&args.to==='cancelled'?'invalid_transition':'forbidden_order_action',()=>assertOrderTransition(args));
}
for(const state of ['pending','accepted','preparing','on_the_way','cancelled'])assert.equal(isEarnedCommission(state,true),false);
assert.equal(isEarnedCommission('delivered',false),false);
assert.equal(isEarnedCommission('delivered',true),true);

const read=(relative)=>readFileSync(fileURLToPath(new URL(relative,import.meta.url)),'utf8');
const route=read('../app/api/orders/route.ts');
const detail=read('../app/api/orders/[id]/route.ts');
const auth=read('../app/lib/customer-auth.ts');
assert.ok(auth.includes("authorization=request.headers.get('authorization')"));
assert.ok(auth.includes("transport:'bearer'"));
assert.ok(auth.includes("transport:'cookie'"));
assert.ok(auth.includes("Bearer ([a-f0-9]{64})"),'Native must require an unpredictable OTP-issued token');
assert.ok(route.includes("customerCredential(request)")&&route.includes("credential.transport==='cookie'"),'Cookie orders need CSRF; verified native bearer does not');
assert.ok(detail.includes("customerCredential(request)"),'Order tracking must support native verified bearer');
const migration=read('../../../services/api/sql/018_customer_checkout_foundation.sql');
const migrate=read('../../../services/api/src/migration-list.ts');
for(const [name,s,required] of [
 ['POST API',route,['BQ_CUSTOMER_ORDERING_ENABLED','ordering_not_launched','customerFromToken','invalid_origin','pg_advisory_xact_lock','client_request_id','request_payload_hash','FOR SHARE','INSERT INTO order_items','INSERT INTO order_events','BEGIN','COMMIT','ROLLBACK']],
 ['GET API',detail,['BQ_CUSTOMER_ORDERING_ENABLED','customerFromToken','customer_id=$2','order_not_found','Cache-Control']],
 ['customer auth',auth,['customer_sessions','auth_identities',"provider='phone_otp'","u.role='customer'",'expires_at>now()']],
 ['migration',migration,['chk_order_item_source_exactly_one','uq_order_customer_request','CREATE TABLE IF NOT EXISTS customer_sessions','phone_verified_at']],
 ['migrator',migrate,['018_customer_checkout_foundation.sql']]
 ]){
 for(const marker of required)assert.ok(s.includes(marker),name+' missing '+marker);
}
assert.ok(!/captur(e|ing).*payment|stripe\.charge|paymeCapture/i.test(route),'Payment must not execute in order creation');
console.log('PASS: customer order validation, server-side price snapshots, idempotency, verified session, transitions, and delivery-only commission gates.');



// Customer history must use only the verified session and never expose recipient details.
const historyPage=read('../app/orders/page.tsx');
const historyView=read('../app/orders/OrdersWorkspace.tsx');
const profile=read('../app/profile/page.tsx');
for(const text of ['export async function GET(request:NextRequest)','customerCredential(request)','customerFromToken(db,credential.token)','WHERE o.customer_id=$1','ORDER BY o.created_at DESC,o.id DESC LIMIT 11','order_history_unavailable','nextCursor']){
 assert.ok(route.includes(text),'Order history safety missing: '+text);
}
assert.ok(!route.slice(route.indexOf('export async function GET(request:NextRequest)')).includes('recipient_phone'),'History must not return buyer contact data');
assert.ok(historyPage.includes('OrdersWorkspace')&&profile.includes("href:'/orders'"),'Customer order-history navigation missing');
assert.ok(historyView.includes("const url='/api/orders'")&&historyView.includes("fetch(url,")&&historyView.includes("fetch('/api/orders/'+expanded"),'History must fetch scoped overview and detail');
assert.ok(historyView.includes('disabled')&&historyView.includes('signIn'),'History must handle disabled and unauthenticated states');
console.log('PASS: verified customer order-history API and profile navigation source checks.');
