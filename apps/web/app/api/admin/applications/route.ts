import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../lib/admin-server';
import {allowedAdminRegions} from '../../../lib/admin-access';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return NextResponse.json({error:'Unauthorized'},{status:401,headers:{'Cache-Control':'no-store'}});
  const regions=await allowedAdminRegions(admin,'applications');
  // Applications predating region registration are visible only to the
  // platform owner; never infer a region from unchecked free-text cities.
  const result=await pool().query(`SELECT a.id,a.name,a.contact_name AS "contactName",a.contact_phone AS phone,
    a.kind,a.service_category AS category,a.city,(to_jsonb(a)->>'region_code') AS "regionCode",a.address,a.description,a.status,a.review_note AS note,
    a.created_at AS "createdAt",a.reviewed_at AS "reviewedAt",a.partner_id AS "partnerId",
    COALESCE(p.is_active,false) AS "isPublished",
    (ph.application_id IS NOT NULL OR EXISTS(SELECT 1 FROM partner_application_media mx WHERE mx.application_id=a.id)) AS "hasPhoto",
    COALESCE((SELECT json_agg(json_build_object('id',m.id,'role',m.role,'position',m.position) ORDER BY m.role,m.position)
      FROM partner_application_media m WHERE m.application_id=a.id),'[]'::json) AS media
    FROM partner_applications a LEFT JOIN partner_application_photos ph ON ph.application_id=a.id
    LEFT JOIN partners p ON p.id=a.partner_id
    WHERE ($1::boolean OR (to_jsonb(a)->>'region_code')=ANY($2::text[]))
    ORDER BY CASE WHEN a.status='pending' THEN 0 ELSE 1 END,a.created_at DESC LIMIT 300`,[regions===null,regions??[]]);
  return NextResponse.json({data:result.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Database unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
