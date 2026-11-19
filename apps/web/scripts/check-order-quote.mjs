import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {parseQuoteRequest,buildProductQuote,QuoteError} from '../app/lib/order-quote.mjs';

const partnerId='11111111-1111-4111-8111-111111111111';
const first='22222222-2222-4222-8222-222222222222';
const second='33333333-3333-4333-8333-333333333333';
const request=()=>({partnerId,items:[{productId:first,quantity:2},{productId:second,quantity:3}]});
const fails=(data,code)=>{
 assert.throws(()=>parseQuoteRequest(data),error=>error instanceof QuoteError&&error.code===code);
};
assert.deepEqual(parseQuoteRequest(request()),request());
fails({...request(),totalUzs:'1'},'invalid_request');
fails({...request(),customerPhone:'+998900000000'},'invalid_request');
fails({...request(),items:[]},'invalid_items');
fails({...request(),items:[{productId:first,quantity:0}]},'invalid_quantity');
fails({...request(),items:[{productId:first,quantity:21}]},'invalid_quantity');
fails({...request(),items:[{productId:first,quantity:1.5}]},'invalid_quantity');
fails({...request(),items:[{productId:first,quantity:1},{productId:first.toUpperCase(),quantity:3}]},'duplicate_product');
fails({...request(),items:[{productId:'not-a-uuid',quantity:2}]},'invalid_product_id');
fails({...request(),partnerId:'unknown'},'invalid_partner_id');
fails({...request(),items:[{productId:first,quantity:1,unitPriceUzs:'1'}]},'invalid_items');
const cart=parseQuoteRequest(request());
const quote=buildProductQuote(cart,[{id:first,name:'Bread',priceUzs:'13000'},{id:second,name:'Milk',priceUzs:'9500'}]);
assert.equal(quote.subtotalUzs,'54500');
assert.equal(quote.items[0].lineSubtotalUzs,'26000');
assert.equal(quote.items[1].lineSubtotalUzs,'28500');
assert.equal(quote.orderCreated,false);
assert.equal(quote.status,'estimate_only');
assert.equal(quote.currency,'UZS');
assert.throws(()=>buildProductQuote(cart,[{id:first,name:'Bread',priceUzs:'13000'}]),e=>e.code==='product_unavailable'&&e.status===409);
assert.throws(()=>buildProductQuote(cart,[{id:first,name:'Bread',priceUzs:'-1'},{id:second,name:'Milk',priceUzs:'9500'}]),e=>e.code==='product_unavailable');
assert.throws(()=>buildProductQuote(parseQuoteRequest({partnerId,items:[{productId:first,quantity:20}]}),[{id:first,name:'Rare item',priceUzs:'999999999999'}]),e=>e.code==='quote_limit_exceeded');
const source=readFileSync(fileURLToPath(new URL('../app/api/checkout/quote/route.ts',import.meta.url)),'utf8');
for(const key of ['origin_not_allowed','json_required','partner.is_active=true','p.is_available=true',"partner.kind IN ('store','restaurant')",'p.partner_id=$1::uuid',"p.id=ANY($2::uuid[])"]){
 assert.ok(source.includes(key),'Required quote guard missing: '+key);
}
assert.ok(!/INSERT\s+INTO|UPDATE\s+orders|payment.*capture|create.*order/i.test(source.replace(/\/\/.*$/gm,'')));
console.log('PASS: 20 quote validation, server-pricing and read-only safety assertions.');
