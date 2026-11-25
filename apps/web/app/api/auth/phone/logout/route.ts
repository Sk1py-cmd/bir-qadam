import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../lib/admin-server';
import {phoneOtpCsrf,phoneSessionCookie,phoneTokenHash,readOtpBody,validPhoneRole} from '../../../../lib/phone-otp';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function POST(request:NextRequest){
 if(!phoneOtpCsrf(request))return NextResponse.json({error:'invalid_origin'},{status:403,headers});
 let body:any;
 try{body=await readOtpBody(request);}catch{return NextResponse.json({error:'invalid_json'},{status:400,headers});}
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).join(',')!=='role'
  ||!validPhoneRole(body.role))return NextResponse.json({error:'invalid_request'},{status:400,headers});
 const cookie=phoneSessionCookie(body.role,'');
 const token=request.cookies.get(cookie.name)?.value;
 if(token&&/^[a-f0-9]{64}$/.test(token)){
  const table=body.role==='courier'?'courier_sessions':body.role==='partner'?'partner_sessions':'customer_sessions';
  try{await pool().query(`UPDATE ${table} SET revoked_at=now()
    WHERE token_hash=$1 AND revoked_at IS NULL`,[phoneTokenHash(token)]);}
  catch{return NextResponse.json({error:'logout_unavailable'},{status:503,headers});}
 }
 const response=NextResponse.json({ok:true},{headers});
 response.cookies.set({...cookie,maxAge:0});
 return response;
}
