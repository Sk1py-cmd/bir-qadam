import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import TerritoryWorkspace from '../TerritoryWorkspace';
export const dynamic='force-dynamic';
export default async function TerritoriesPage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 if(admin.role!=='super_admin')redirect('/admin');
 return <TerritoryWorkspace/>;
}
