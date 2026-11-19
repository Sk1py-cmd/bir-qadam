import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {pool} from '../../../lib/admin-server';
import {legacyPartnerPortalEnabled,PARTNER_COOKIE,clearPartnerCookie,csrfPartner,inviteDigest,makePartnerSession,partnerCookie,partnerFromToken,verifyPassword} from '../../../lib/partner-portal';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const credentials=z.object({phone:z.string().regex(/^\+998[0-9]{9}$/),password:z.string().min(1).max(256)}).strict();
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 try{
  const partner=await partnerFromToken(request.cookies.get(PARTNER_COOKIE)?.value);
  return partner?NextResponse.json({partner},{headers:{'Cache-Control':'no-store'}}):fail(401,'Unauthorized');
 }catch{return fail(503,'Service unavailable')}
}
export async function POST(request:NextRequest){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 if(!csrfPartner(request))return fail(403,'Invalid origin');
 const parsed=credentials.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid credentials');
 const {phone,password}=parsed.data;
 try{
  const db=pool();
  const attempts=await db.query(`SELECT COUNT(*)::int AS total FROM partner_portal_login_failures
   WHERE phone_e164=$1 AND attempted_at>now()-interval '15 minutes'`,[phone]);
  if(Number(attempts.rows[0]?.total)>=8)return fail(429,'Too many attempts. Try again later');
  const credentials=await db.query(`SELECT u.id,c.password_hash
   FROM users u JOIN partner_portal_credentials c ON c.user_id=u.id
   WHERE u.phone=$1 AND u.role NOT IN ('admin','super_admin')
    AND EXISTS(SELECT 1 FROM partners p WHERE p.owner_id=u.id)
   LIMIT 1`,[phone]);
  const accepted=await verifyPassword(password,credentials.rows[0]?.password_hash);
  if(!accepted||!credentials.rowCount){
   await db.query('INSERT INTO partner_portal_login_failures(phone_e164) VALUES($1)',[phone]);
   return fail(401,'Invalid credentials');
  }
  const token=makePartnerSession();
  await db.query(`INSERT INTO partner_portal_sessions(user_id,token_hash,expires_at)
   VALUES($1,$2,now()+interval '7 days')`,[credentials.rows[0].id,inviteDigest(token)]);
  await db.query('DELETE FROM partner_portal_login_failures WHERE phone_e164=$1',[phone]);
  const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  response.cookies.set(partnerCookie(token));
  return response;
 }catch{return fail(503,'Service unavailable')}
}
export async function DELETE(request:NextRequest){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 if(!csrfPartner(request))return fail(403,'Invalid origin');
 try{
  const token=request.cookies.get(PARTNER_COOKIE)?.value;
  if(token&&/^[a-f0-9]{64}$/.test(token)){
   await pool().query('UPDATE partner_portal_sessions SET revoked_at=now() WHERE token_hash=$1',[inviteDigest(token)]);
  }
  const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  response.cookies.set(clearPartnerCookie());
  return response;
 }catch{return fail(503,'Service unavailable')}
}
