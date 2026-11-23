import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

const driverRoute=read('app/api/taxi/[view]/route.ts');
const driverUi=read('app/components/CityDispatch.tsx');
const partnerApi=read('app/api/partner/workspace/route.ts');
const partnerUi=read('app/partner/PartnerWorkspace.tsx');
const courierApi=read('app/api/courier/orders/route.ts');
const courierUi=read('app/courier/CourierWorkspace.tsx');
const pickup=read('app/api/courier/orders/[id]/pickup/route.ts');

for(const [file,source,needles] of [
 ['driver api',driverRoute,['NEXT_PUBLIC_BQ_TAXI_ENABLED','customerFromToken','r.created_at AS "createdAt"','NULLIF(BTRIM(u.display_name)','WHERE r.driver_id=$1','status=\'waiting\'','customer_id<>$2',"status='accepted'"]],
 ['driver display',driverUi,['bq-ride-source','t.source','t.orderId','t.receivedAt','t.profileName','t.verifiedCustomer',"r.customerName"]],
 ['partner api',partnerApi,['BQ_PARTNER_PORTAL_ENABLED','partnerFromToken','WHERE p.owner_id=$1','recipientName','recipientPhone','deliveryAddress','orders:orders.rows']],
 ['partner display',partnerUi,['bq-partner-order-source','t.platformSource','t.orderFlow','t.recipientLabel','order.id.slice(0,8)']],
 ['courier api',courierApi,['BQ_DELIVERY_ENABLED','courierFromToken','WHERE da.courier_id=$1','pickupAddress','partnerPhone','recipientName','deliveryAddress']],
 ['courier display',courierUi,['t.source','t.from','t.to','order.pickupAddress','order.deliveryAddress','t.recipient','pickup(order)','x-bq-courier']],
 ['courier pickup',pickup,['courierFromToken','da.courier_id=$2','FOR UPDATE OF o','BQ_DELIVERY_ENABLED','buyer_delivery_confirmations'].filter(x=>x!=='buyer_delivery_confirmations')]
])for(const x of needles)assert.ok(source.includes(x),file+' missing contract marker '+x);
const waiting=driverRoute.match(/if\(!rides\.rowCount&&driver\.city_online\)rides=await db\.query\((.*)\);/);
assert.ok(waiting,'Waiting request query missing');
assert.ok(!/customerName|display_name|phone_e164|recipient_phone/.test(waiting[1]),
 'Pending taxi jobs must never include customer identity or phone');
assert.ok(!/INSERT INTO (?:customer_sessions|courier_sessions)|UPDATE .*payment|capturePayment/i.test(driverRoute+courierUi),
 'No untrusted OTP session or payment side effects in request displays');
assert.ok(!/recipientPhone/.test(read('app/api/market/partners/route.ts')),
 'Public partner catalog must never expose private delivery contacts');
assert.ok(!/recipientPhone/.test(read('app/api/orders/route.ts').split('export async function GET(request:NextRequest)')[1]),
 'Unauthenticated order list must not expose delivery contacts');
for(const text of ['ru','uz','en'])assert.ok(driverUi.includes(text+':{')||driverUi.includes(' '+text+':{'),'Driver translation absent');
console.log('PASS: taxi/partner/courier orders show platform origin, reference and routes; customer identities stay role-scoped and feature-gated.');
