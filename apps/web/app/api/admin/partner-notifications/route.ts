import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {checkPartnerTermDeadlines} from '../../../lib/partner-term-reminders';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const h={'Cache-Control':'private, no-store'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:h});
export async function GET(req:NextRequest){
 try{
  const admin=await adminFromToken(req.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const result=await pool().query(`SELECT n.id::text,n.partner_id::text AS "partnerId",p.name AS "partnerName",
     n.recipient_type AS "recipientType",n.event_type AS "eventType",
     n.deadline_at AS "deadlineAt",n.created_at AS "createdAt"
     FROM partner_term_notifications n JOIN partners p ON p.id=n.partner_id
     WHERE n.recipient_type='admin' AND
      ($1::boolean OR EXISTS(SELECT 1 FROM admin_territory_assignments g
       WHERE g.admin_id=$2 AND g.revoked_at IS NULL AND g.can_manage_partners=true
       AND g.region_code=p.region_code
       AND (g.district_code IS NULL OR g.district_code=p.district_code)))
     ORDER BY n.created_at DESC LIMIT 200`,[admin.role==='super_admin',admin.id]);
  return NextResponse.json({data:result.rows},{headers:h});
 }catch{return fail(503,'Reminders unavailable');}
}
export async function POST(req:NextRequest){
 if(!csrfSafe(req))return fail(403,'Invalid origin');
 try{
  const admin=await adminFromToken(req.cookies.get(ADMIN_COOKIE)?.value);
  if(admin?.role!=='super_admin')return fail(403,'Super Admin only');
  const inserted=await checkPartnerTermDeadlines();
  return NextResponse.json({ok:true,inserted},{headers:h});
 }catch{return fail(503,'Reminder check unavailable');}
}
