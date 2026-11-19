import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {pool} from '../../../lib/admin-server';
import {legacyPartnerPortalEnabled,csrfPartner,inviteDigest,hashPartnerPassword,makePartnerSession,partnerCookie} from '../../../lib/partner-portal';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const form=z.object({
 phone:z.string().regex(/^\+998[0-9]{9}$/),
 code:z.string().regex(/^[a-f0-9]{48}$/i),
 password:z.string().min(12).max(256)
}).strict();
const fail=(code:number)=>NextResponse.json({error:'Invalid or expired invitation'},{status:code,headers:{'Cache-Control':'no-store'}});
export async function POST(request:NextRequest){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 if(!csrfPartner(request))return fail(403);
 const parsed=form.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400);
 const {phone,code,password}=parsed.data;
 const passwordHash=await hashPartnerPassword(password);
 const db=await pool().connect().catch(()=>null);
 if(!db)return NextResponse.json({error:'Service unavailable'},{status:503});
 try{
  await db.query('BEGIN');
  const invite=await db.query(`SELECT i.id,i.user_id FROM partner_portal_invites i
   JOIN users u ON u.id=i.user_id
   JOIN partners p ON p.id=i.partner_id
   WHERE i.token_hash=$1 AND i.used_at IS NULL AND i.revoked_at IS NULL
    AND i.expires_at>now() AND u.phone=$2
    AND u.role NOT IN ('admin','super_admin') AND p.owner_id=i.user_id AND p.is_active=true
   FOR UPDATE OF i`,[inviteDigest(code.toLowerCase()),phone]);
  if(!invite.rowCount){await db.query('ROLLBACK');return fail(400)}
  const owner=invite.rows[0].user_id;
  // A single-use activation is not a password reset.
  const created=await db.query(`INSERT INTO partner_portal_credentials(user_id,password_hash)
   VALUES($1,$2) ON CONFLICT(user_id) DO NOTHING RETURNING user_id`,[owner,passwordHash]);
  if(!created.rowCount){await db.query('ROLLBACK');return fail(409)}
  await db.query('UPDATE partner_portal_sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',[owner]);
  await db.query('UPDATE partner_portal_invites SET used_at=now() WHERE id=$1',[invite.rows[0].id]);
  const token=makePartnerSession();
  await db.query(`INSERT INTO partner_portal_sessions(user_id,token_hash,expires_at)
   VALUES($1,$2,now()+interval '7 days')`,[owner,inviteDigest(token)]);
  await db.query('COMMIT');
  const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  response.cookies.set(partnerCookie(token));
  return response;
 }catch{
  await db.query('ROLLBACK').catch(()=>{});
  return NextResponse.json({error:'Service unavailable'},{status:503});
 }finally{db.release()}
}
