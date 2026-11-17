// Read-only estimates for approved marketplace offers. Never create an order or take payment.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SUBTOTAL=1000000000000n;
export class OfferQuoteError extends Error{
 constructor(code,status=400){super(code);this.name='OfferQuoteError';this.code=code;this.status=status;}
}
const invalid=code=>{throw new OfferQuoteError(code)};
export function parseOfferQuoteRequest(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid('invalid_request');
 if(Object.keys(raw).sort().join(',')!=='items,partnerId')invalid('invalid_request');
 if(typeof raw.partnerId!=='string'||!UUID.test(raw.partnerId))invalid('invalid_partner_id');
 if(!Array.isArray(raw.items)||raw.items.length<1||raw.items.length>20)invalid('invalid_items');
 const ids=new Set();
 const items=raw.items.map(row=>{
  if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).sort().join(',')!=='offerId,quantity')invalid('invalid_items');
  if(typeof row.offerId!=='string'||!UUID.test(row.offerId))invalid('invalid_offer_id');
  if(!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>20)invalid('invalid_quantity');
  const offerId=row.offerId.toLowerCase();
  if(ids.has(offerId))invalid('duplicate_offer');
  ids.add(offerId);
  return {offerId,quantity:row.quantity};
 });
 return {partnerId:raw.partnerId.toLowerCase(),items};
}
export function buildOfferQuote(cart,rows){
 if(!cart||!Array.isArray(cart.items)||!Array.isArray(rows))invalid('invalid_data');
 const byId=new Map(rows.filter(row=>typeof row?.id==='string').map(row=>[row.id.toLowerCase(),row]));
 let subtotal=0n;
 const items=cart.items.map(({offerId,quantity})=>{
  const row=byId.get(offerId);
  if(!row||typeof row.title!=='string'||!row.title||
     typeof row.priceUzs!=='string'||!/^(0|[1-9]\d*)$/.test(row.priceUzs))
   throw new OfferQuoteError('offer_unavailable',409);
  const price=BigInt(row.priceUzs),line=price*BigInt(quantity);
  subtotal+=line;
  if(subtotal>MAX_SUBTOTAL)throw new OfferQuoteError('quote_limit_exceeded',409);
  return {offerId,name:row.title,quantity,unitPriceUzs:price.toString(),lineSubtotalUzs:line.toString()};
 });
 return {partnerId:cart.partnerId,currency:'UZS',items,subtotalUzs:subtotal.toString(),orderCreated:false,status:'estimate_only'};
}
