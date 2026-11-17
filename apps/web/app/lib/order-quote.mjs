// A price estimate is not an order. Prices must come from trusted DB rows.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SUBTOTAL_UZS=1_000_000_000_000n;

export class QuoteError extends Error {
 constructor(code,status=400){super(code);this.name='QuoteError';this.code=code;this.status=status;}
}
const invalid=code=>{throw new QuoteError(code)};

export function parseQuoteRequest(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid('invalid_request');
 const keys=Object.keys(raw);
 if(keys.length!==2||!keys.includes('partnerId')||!keys.includes('items'))invalid('invalid_request');
 if(typeof raw.partnerId!=='string'||!UUID.test(raw.partnerId))invalid('invalid_partner_id');
 if(!Array.isArray(raw.items)||raw.items.length<1||raw.items.length>20)invalid('invalid_items');
 const ids=new Set();
 const items=raw.items.map(item=>{
  if(!item||typeof item!=='object'||Array.isArray(item))invalid('invalid_items');
  const itemKeys=Object.keys(item);
  if(itemKeys.length!==2||!itemKeys.includes('productId')||!itemKeys.includes('quantity'))invalid('invalid_items');
  if(typeof item.productId!=='string'||!UUID.test(item.productId))invalid('invalid_product_id');
  if(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>20)invalid('invalid_quantity');
  const key=item.productId.toLowerCase();
  if(ids.has(key))invalid('duplicate_product');
  ids.add(key);
  return {productId:key,quantity:item.quantity};
 });
 return {partnerId:raw.partnerId.toLowerCase(),items};
}

export function buildProductQuote(cart,rows){
 if(!cart||!Array.isArray(cart.items)||!Array.isArray(rows))invalid('invalid_data');
 const byId=new Map();
 for(const row of rows)if(typeof row?.id==='string')byId.set(row.id.toLowerCase(),row);
 let subtotal=0n;
 const items=cart.items.map(({productId,quantity})=>{
  const row=byId.get(productId.toLowerCase());
  // Query must filter by active partner and available product before this function.
  if(!row||typeof row.name!=='string'||row.name.length===0||
    typeof row.priceUzs!=='string'||!/^(0|[1-9]\d*)$/.test(row.priceUzs))
   throw new QuoteError('product_unavailable',409);
  const price=BigInt(row.priceUzs),line=price*BigInt(quantity);
  subtotal+=line;
  if(subtotal>MAX_SUBTOTAL_UZS)throw new QuoteError('quote_limit_exceeded',409);
  return {productId,name:row.name,quantity,unitPriceUzs:price.toString(),lineSubtotalUzs:line.toString()};
 });
 return {partnerId:cart.partnerId,currency:'UZS',items,subtotalUzs:subtotal.toString(),orderCreated:false,status:'estimate_only'};
}
