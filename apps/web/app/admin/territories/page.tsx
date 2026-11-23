import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
export const dynamic='force-dynamic';
// All region and district assignments now share one protected workspace.
export default async function TerritoriesPage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 if(admin.role!=='super_admin')redirect('/admin');
 redirect('/admin/access');
}
