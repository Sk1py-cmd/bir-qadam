import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {parseOfferQuoteRequest,buildOfferQuote,OfferQuoteError} from '../app/lib/offer-quote.mjs';
const partnerId='11111111-1111-4111-8111-111111111111',a='22222222-2222-4222-8222-222222222222',b='33333333-3333-4333-8333-333333333333';
const input=()=>({partnerId,items:[{offerId:a,quantity:2},{offerId:b,quantity:3}]});
const rejects=(payload,code)=>assert.throws(()=>parseOfferQuoteRequest(payload),e=>e instanceof OfferQuoteError&&e.code===code);
assert.deepEqual(parseOfferQuoteRequest(input()),input());
rejects({...input(),totalUzs:1},'invalid_request');
rejects({...input(),customerPhone:'+998901111111'},'invalid_request');
rejects({...input(),items:[]},'invalid_items');
rejects({...input(),items:[{offerId:a,quantity:0}]},'invalid_quantity');
rejects({...input(),items:[{offerId:a,quantity:21}]},'invalid_quantity');
rejects({...input(),items:[{offerId:a,quantity:1.5}]},'invalid_quantity');
rejects({...input(),items:[{offerId:a,quantity:1},{offerId:a.toUpperCase(),quantity:3}]},'duplicate_offer');
rejects({...input(),items:[{offerId:'bad',quantity:1}]},'invalid_offer_id');
rejects({...input(),partnerId:'bad'},'invalid_partner_id');
rejects({...input(),items:[{offerId:a,quantity:1,priceUzs:'1'}]},'invalid_items');
const cart=parseOfferQuoteRequest(input());
const quote=buildOfferQuote(cart,[{id:a,title:'Cake',priceUzs:'13000'},{id:b,title:'Tea',priceUzs:'9500'}]);
assert.equal(quote.subtotalUzs,'54500');
assert.equal(quote.items[0].lineSubtotalUzs,'26000');
assert.equal(quote.items[1].lineSubtotalUzs,'28500');
assert.equal(quote.orderCreated,false);
assert.equal(quote.status,'estimate_only');
assert.throws(()=>buildOfferQuote(cart,[{id:a,title:'Cake',priceUzs:'13000'}]),e=>e.code==='offer_unavailable'&&e.status===409);
assert.throws(()=>buildOfferQuote(cart,[{id:a,title:'Cake',priceUzs:null}]),e=>e.code==='offer_unavailable');
assert.throws(()=>buildOfferQuote(parseOfferQuoteRequest({partnerId,items:[{offerId:a,quantity:20}]}),[{id:a,title:'Expensive',priceUzs:'999999999999'}]),e=>e.code==='quote_limit_exceeded');
const api=readFileSync(fileURLToPath(new URL('../app/api/checkout/offer-quote/route.ts',import.meta.url)),'utf8');
for(const required of ['origin_not_allowed','json_required','p.is_active=true','o.is_active=true','o.price_uzs IS NOT NULL','o.partner_id=$1::uuid','o.id=ANY($2::uuid[])']){
 assert.ok(api.includes(required),'Missing safety guard: '+required);
}
assert.ok(!/INSERT\s+INTO|UPDATE\s+orders|capturePayment/i.test(api.replace(/\/\/.*$/gm,'')));
console.log('PASS: offer estimate validates inputs, active partner/offer pricing and never creates orders.');

// React Native does not send a browser Origin header. Foreign browser origins are rejected.
assert.ok(api.includes("origin!==null&&origin!==request.nextUrl.origin"), 'Native quote allowed only when Origin is absent; explicit cross-site browser requests must be rejected');
