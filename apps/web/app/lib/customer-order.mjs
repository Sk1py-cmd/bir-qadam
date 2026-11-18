import {createHash} from 'node:crypto';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SUBTOTAL=1000000000000n;
export class CheckoutError extends Error{
 constructor(code,status=400){super(code);this.name='CheckoutError';this.code=code;this.status=status;}
}
const fail=(code,status=400)=>{throw new CheckoutError(code,status);};
const clean=(v,max)=>typeof v==='string' ? v.trim().slice(0,max+1):'';
const numeric=v=>typeof v==='string'&&/^(0|[1-9]\d*)$/.test(v);
export function parseCustomerOrderRequest(data){
 if(!data||Array.isArray(data)||typeof data!=='object')fail('invalid_checkout');
 if(Object.keys(data).sort().join(',')!=='deliveryAddress,deliveryNote,idempotencyKey,items,partnerId,recipientName,recipientPhone')fail('invalid_checkout');
 if(typeof data.partnerId!=='string'||!UUID.test(data.partnerId))fail('invalid_partner_id');
 if(typeof data.idempotencyKey!=='string'||!UUID.test(data.idempotencyKey))fail('invalid_idempotency_key');
 const recipientName=clean(data.recipientName,80),deliveryAddress=clean(data.deliveryAddress,240),deliveryNote=clean(data.deliveryNote,400);
 if(recipientName.length<2||recipientName.length>80)fail('invalid_recipient');
 if(deliveryAddress.length<10||deliveryAddress.length>240)fail('invalid_delivery_address');
 if(deliveryNote.length>400)fail('invalid_delivery_note');
 if(typeof data.recipientPhone!=='string'||!/^\+998\d{9}$/.test(data.recipientPhone))fail('invalid_recipient_phone');
 if(!Array.isArray(data.items)||data.items.length<1||data.items.length>20)fail('invalid_items');
 const seen=new Set();
 const items=data.items.map(row=>{
  if(!row||Array.isArray(row)||typeof row!=='object'||Object.keys(row).sort().join(',')!=='expectedUnitPriceUzs,offerId,quantity')fail('invalid_items');
  if(typeof row.offerId!=='string'||!UUID.test(row.offerId))fail('invalid_offer_id');
  if(!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>20)fail('invalid_quantity');
  if(!numeric(row.expectedUnitPriceUzs)||row.expectedUnitPriceUzs.length>13||BigInt(row.expectedUnitPriceUzs)>MAX_SUBTOTAL)fail('invalid_expected_price');
  const offerId=row.offerId.toLowerCase();
  if(seen.has(offerId))fail('duplicate_offer');
  seen.add(offerId);
  return {offerId,quantity:row.quantity,expectedUnitPriceUzs:row.expectedUnitPriceUzs};
 });
 return {partnerId:data.partnerId.toLowerCase(),idempotencyKey:data.idempotencyKey.toLowerCase(),
  recipientName,recipientPhone:data.recipientPhone,deliveryAddress,deliveryNote,items};
}
export function payloadDigest(cart){
 return createHash('sha256').update(JSON.stringify(cart)).digest('hex');
}
export function priceValidatedOffers(cart,rows){
 if(!Array.isArray(rows))fail('unavailable_offers',409);
 const byId=new Map(rows.filter(r=>typeof r?.id==='string').map(r=>[r.id.toLowerCase(),r]));
 let total=0n;
 const items=cart.items.map(({offerId,quantity,expectedUnitPriceUzs})=>{
  const row=byId.get(offerId);
  if(!row||!numeric(row.price_uzs)||typeof row.title!=='string')fail('unavailable_offers',409);
  const cost=BigInt(row.price_uzs),line=cost*BigInt(quantity);
  if(cost>MAX_SUBTOTAL||total+line>MAX_SUBTOTAL)fail('amount_limit',409);
  // The expected price is consent, never a source for billing. Charge only the locked DB price.
  if(row.price_uzs!==expectedUnitPriceUzs)fail('price_changed',409);
  total+=line;
  return {offerId,name:row.title,quantity,unitPriceUzs:cost.toString(),lineTotalUzs:line.toString()};
 });
 return {items,totalUzs:total.toString()};
}
export const ORDER_STATES=Object.freeze(['pending','accepted','preparing','on_the_way','delivered','cancelled']);
const ALLOWED=Object.freeze({
 pending:['accepted','cancelled'],
 accepted:['preparing','cancelled'],
 preparing:['on_the_way','cancelled'],
 on_the_way:['delivered'],
 delivered:[],cancelled:[]
});
export function assertOrderTransition({from,to,actorRole,isPartnerOwner=false,isAssignedCourier=false,isBuyer=false,hasDeliveryProof=false}){
 if(!ORDER_STATES.includes(from)||!ORDER_STATES.includes(to)||!ALLOWED[from].includes(to))fail('invalid_transition',409);
 // Partner owner accepts and prepares; assigned courier carries and verifies delivery;
 // only a verified buyer may cancel before preparation begins.
 const permitted=to==='accepted'||to==='preparing'
  ? actorRole==='partner'&&isPartnerOwner
  :to==='on_the_way'
   ? actorRole==='courier'&&isAssignedCourier
   :to==='delivered'
    ? hasDeliveryProof&&((actorRole==='courier'&&isAssignedCourier)||(actorRole==='customer'&&isBuyer))
    :to==='cancelled'
     ? (isBuyer&&actorRole==='customer'&&from==='pending')||(isPartnerOwner&&actorRole==='partner'&&from!=='on_the_way')
     :false;
 if(!permitted)fail('forbidden_order_action',403);
 return true;
}
export function isEarnedCommission(status,hasVerifiedDelivery){
 return status==='delivered'&&hasVerifiedDelivery===true;
}

