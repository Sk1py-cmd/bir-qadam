import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import AccessWorkspace from './AccessWorkspace';

export const dynamic='force-dynamic';

export default async function AccessPage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 if(admin.role!=='super_admin')redirect('/admin');
 return <AccessWorkspace/>;
}
