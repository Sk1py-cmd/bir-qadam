import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {buildOfferQuote,parseOfferQuoteRequest,OfferQuoteError} from '../../../lib/offer-quote.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});

// Same-origin, read-only estimate; server checks seller, active offer and current price.
// No customer details, checkout submission or payment are accepted here.
export async function POST(request:NextRequest){
 if(request.headers.get('origin')!==request.nextUrl.origin)return fail(403,'origin_not_allowed');
 const contentType=(request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase();
 if(contentType!=='application/json')return fail(415,'json_required');
 const size=Number(request.headers.get('content-length')||0);
 if(!Number.isFinite(size)||size>4096)return fail(413,'request_too_large');
 let cart;
 try{
  const raw=await request.text();
  if(raw.length>4096)return fail(413,'request_too_large');
  cart=parseOfferQuoteRequest(JSON.parse(raw));
 }catch(e){
  if(e instanceof OfferQuoteError)return fail(e.status,e.code);
  return fail(400,'invalid_json');
 }
 try{
  const rows=await pool().query(`SELECT o.id::text AS id,o.title,o.price_uzs::text AS "priceUzs"
    FROM partner_offers o JOIN partners p ON p.id=o.partner_id
    WHERE o.partner_id=$1::uuid AND o.id=ANY($2::uuid[])
    AND o.is_active=true AND o.price_uzs IS NOT NULL
    AND p.is_active=true AND p.kind IN ('store','restaurant')`,[cart.partnerId,cart.items.map(i=>i.offerId)]);
  return NextResponse.json(buildOfferQuote(cart,rows.rows),{headers});
 }catch(e){
  if(e instanceof OfferQuoteError)return fail(e.status,e.code);
  return fail(503,'quote_unavailable');
 }
}
