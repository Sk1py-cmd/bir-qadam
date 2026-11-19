import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken} from '../../../lib/admin-server';
import {allowedAdminTerritories} from '../../../lib/admin-access';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store',Vary:'Cookie'};

export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return NextResponse.json({error:'Unauthorized'},{status:401,headers});
  const superAdmin=admin.role==='super_admin';
  // The UI reads capabilities from the authenticated session. Never trust
  // these flags for authorization: every underlying API also checks the role.
  const [partners,applications]=await Promise.all([
   allowedAdminTerritories(admin,'partners'),
   allowedAdminTerritories(admin,'applications')
  ]);
  return NextResponse.json({
   role:admin.role,
   canManagePartners:superAdmin||Boolean(partners?.length),
   canReviewApplications:superAdmin||Boolean(applications?.length),
   canManageDrivers:superAdmin,
   canManageClassifieds:superAdmin,
   canManageAccess:superAdmin,
  },{headers});
 }catch{
  return NextResponse.json({error:'Access unavailable'},{status:503,headers});
 }
}
