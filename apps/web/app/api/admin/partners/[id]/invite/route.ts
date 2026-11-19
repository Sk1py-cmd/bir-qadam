import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../../lib/admin-server';
import {adminCanAccess} from '../../../../../lib/admin-territory';
import {recordId} from '../../../../../lib/marketplace-validation';
import {legacyPartnerPortalEnabled,inviteDigest,makeInviteCode} from '../../../../../lib/partner-portal';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:NextRequest,ctx:C){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid partner');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   // Lock business while validating the current owner's identity and territory.
   const partner=await db.query(`SELECT p.owner_id,p.region_code,p.district_code,p.is_active,u.role,u.phone
    FROM partners p JOIN users u ON u.id=p.owner_id WHERE p.id=$1 FOR UPDATE OF p`,[id]);
   if(!partner.rowCount){await db.query('ROLLBACK');return fail(404,'Partner not found')}
   const p=partner.rows[0];
   if(!await adminCanAccess(db,admin,'manage',p.region_code,p.district_code)){
    await db.query('ROLLBACK');return fail(403,'Outside assigned territory');
   }
   if(!p.is_active||!p.phone||p.role==='admin'||p.role==='super_admin'){
    await db.query('ROLLBACK');return fail(409,'Partner must be approved and have a separate owner phone');
   }
   // An invitation can ONLY activate a new account. It is not a password reset:
   // a regional admin must never be able to overwrite an existing owner's password.
   const activated=await db.query('SELECT 1 FROM partner_portal_credentials WHERE user_id=$1',[p.owner_id]);
   if(activated.rowCount){
    await db.query('ROLLBACK');return fail(409,'Owner already activated. Use the existing account');
   }
   // Remove any earlier unused codes for this partner. A replacement code may be
   // issued, but cannot silently change the current owner.
   await db.query(`UPDATE partner_portal_invites SET revoked_at=now()
    WHERE partner_id=$1 AND used_at IS NULL AND revoked_at IS NULL`,[id]);
   const code=makeInviteCode();
   const inserted=await db.query(`INSERT INTO partner_portal_invites
    (partner_id,user_id,token_hash,created_by,expires_at)
    VALUES($1,$2,$3,$4,now()+interval '7 days') RETURNING expires_at`,
    [id,p.owner_id,inviteDigest(code),admin.id]);
   await db.query('COMMIT');
   // This secret must be given to the partner via a secure channel.
   // We return it exactly once. It is never stored in plaintext.
   return NextResponse.json({code,phone:p.phone,expiresAt:inserted.rows[0].expires_at},
    {status:201,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Could not issue invitation')}
  finally{db.release()}
 }catch{return fail(503,'Database unavailable')}
}
