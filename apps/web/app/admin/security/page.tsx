import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import AdminSecurity from '../AdminSecurity';
export const dynamic='force-dynamic';
export default async function SecurityPage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 if(admin.role!=='super_admin'&&admin.role!=='admin')redirect('/admin');
 return <AdminSecurity username={admin.username||admin.phone||'Administrator'} role={admin.role}/>;
}