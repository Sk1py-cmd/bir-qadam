import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {PARTNER_COOKIE,partnerFromToken} from '../../../lib/partner-auth';
export const runtime='nodejs';export const dynamic='force-dynamic';
const h={'Cache-Control':'private, no-store'};
export async function GET(request:NextRequest){
 if(process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')
  return NextResponse.json({error:'Partner portal not launched'},{status:503,headers:h});
 try{
  const user=await partnerFromToken(pool(),request.cookies.get(PARTNER_COOKIE)?.value);
  if(!user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:h});
  const result=await pool().query(`SELECT n.id::text,n.partner_id::text AS "partnerId",
   n.event_type AS "eventType",n.deadline_at AS "deadlineAt",n.created_at AS "createdAt"
   FROM partner_term_notifications n JOIN partners p ON p.id=n.partner_id
   WHERE p.owner_id=$1 AND n.recipient_type='partner'
   ORDER BY n.created_at DESC LIMIT 100`,[user.id]);
  return NextResponse.json({data:result.rows},{headers:h});
 }catch{return NextResponse.json({error:'Notifications unavailable'},{status:503,headers:h});}
}
