import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {PARTNER_COOKIE,partnerFromToken} from '../../../lib/partner-auth';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

/**
 * An owner can choose only an approved courier in the exact region of one
 * of their active stores/restaurants. Public visitors cannot enumerate
 * courier identities or phone numbers.
 */
export async function GET(request:NextRequest){
 if(process.env.BQ_DELIVERY_ENABLED!=='true'||process.env.BQ_PARTNER_PORTAL_ENABLED!=='true'
  ||process.env.BQ_CUSTOMER_ORDERING_ENABLED!=='true')return fail(503,'delivery_not_launched');
 const partnerId=request.nextUrl.searchParams.get('partnerId');
 if(!partnerId||!UUID.test(partnerId))return fail(400,'invalid_partner_id');
 const token=request.cookies.get(PARTNER_COOKIE)?.value;
 if(!token)return fail(401,'partner_verification_required');
 try{
  const db=pool();
  const owner=await partnerFromToken(db,token);
  if(!owner)return fail(401,'partner_verification_required');
  const couriers=await db.query(`
    SELECT c.courier_id::text AS id,
      COALESCE(NULLIF(BTRIM(u.display_name),''),'#'||SUBSTR(c.courier_id::text,1,8)) AS name
    FROM partners p
    JOIN courier_accounts c ON c.region_code=p.region_code
    JOIN users u ON u.id=c.courier_id
    WHERE p.id=$1 AND p.owner_id=$2 AND p.is_active=true
      AND p.kind IN ('store','restaurant')
      AND c.approved_at IS NOT NULL AND c.suspended_at IS NULL
      AND u.role='courier'
      AND EXISTS(
       SELECT 1 FROM auth_identities a
       WHERE a.user_id=u.id AND a.provider='phone_otp'
        AND a.provider_subject=u.phone AND a.verified_at IS NOT NULL
      )
    ORDER BY name,c.courier_id LIMIT 100`,[partnerId,owner.id]);
  return NextResponse.json({data:couriers.rows},{headers});
 }catch{return fail(503,'courier_directory_unavailable');}
}
