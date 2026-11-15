import {NextResponse} from 'next/server';
import {pool} from '../../../../../lib/admin-server';
import {recordId} from '../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
export async function GET(_request:Request,ctx:C){
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return new NextResponse(null,{status:404});
 try{
  const data=await pool().query(`SELECT pp.content_type,pp.body FROM partner_profile_photos pp
    JOIN partners p ON p.id=pp.partner_id WHERE pp.partner_id=$1 AND p.is_active=true LIMIT 1`,[id]);
  if(!data.rowCount)return new NextResponse(null,{status:404});
  const pic=data.rows[0];
  return new NextResponse(new Uint8Array(pic.body),{headers:{'Content-Type':pic.content_type,'Content-Disposition':'inline','Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new NextResponse(null,{status:503})}
}