import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {buildProductQuote,parseQuoteRequest,QuoteError} from '../../../lib/order-quote.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});

// Public read-only quote; no order creation, reservation, personal data or payment.
export async function POST(request:NextRequest){
 const origin=request.headers.get('origin');
 if(origin!==request.nextUrl.origin)return fail(403,'origin_not_allowed');
 const contentType=(request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase();
 if(contentType!=='application/json')return fail(415,'json_required');
 const contentLength=Number(request.headers.get('content-length')||0);
 if(!Number.isFinite(contentLength)||contentLength>4096)return fail(413,'request_too_large');
 let cart;
 try{
  const body=await request.text();
  if(body.length>4096)return fail(413,'request_too_large');
  cart=parseQuoteRequest(JSON.parse(body));
 }catch(error){
  if(error instanceof QuoteError)return fail(error.status,error.code);
  return fail(400,'invalid_json');
 }
 try{
  const ids=cart.items.map(item=>item.productId);
  const sql=[
   'SELECT p.id::text AS id,p.name,p.price_uzs::text AS "priceUzs"',
   'FROM products p JOIN partners partner ON partner.id=p.partner_id',
   'WHERE p.partner_id=$1::uuid AND p.id=ANY($2::uuid[])',
   'AND p.is_available=true AND partner.is_active=true',
   "AND partner.kind IN ('store','restaurant')"
  ].join(' ');
  const result=await pool().query(sql,[cart.partnerId,ids]);
  const quote=buildProductQuote(cart,result.rows);
  return NextResponse.json(quote,{headers});
 }catch(error){
  if(error instanceof QuoteError)return fail(error.status,error.code);
  return fail(503,'quote_unavailable');
 }
}
