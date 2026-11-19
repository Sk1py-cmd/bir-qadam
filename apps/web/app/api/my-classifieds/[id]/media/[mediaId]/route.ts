import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../../../../lib/customer-auth';
import {recordId} from '../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string;mediaId:string}>};
export async function GET(request:NextRequest,ctx:C){
 if(process.env.BQ_CUSTOMER_CLASSIFIEDS_ENABLED!=='true')return new NextResponse(null,{status:404});
 const {id,mediaId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(mediaId).success)return new NextResponse(null,{status:404});
 const credential=customerCredential(request);
 if(!credential)return new NextResponse(null,{status:401});
 try{
  const db=pool(),owner=await customerFromToken(db,credential.token);
  if(!owner)return new NextResponse(null,{status:401});
  const photo=await db.query(`SELECT m.content_type,m.body FROM classified_ad_media m
   JOIN classified_ads a ON a.id=m.ad_id WHERE m.id=$1 AND m.ad_id=$2 AND a.created_by=$3 LIMIT 1`,[mediaId,id,owner]);
  if(!photo.rowCount)return new NextResponse(null,{status:404});
  return new NextResponse(new Uint8Array(photo.rows[0].body),{headers:{
   'Content-Type':photo.rows[0].content_type,'Content-Disposition':'inline',
   'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
   'Content-Security-Policy':"default-src 'none'; sandbox"
  }});
 }catch{return new NextResponse(null,{status:503});}
}
