import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import AdminSettings from './AdminSettings';
export const dynamic='force-dynamic';
export default async function Page(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 return <AdminSettings role={admin.role}/>;
}
