import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import TariffWorkspace from '../TariffWorkspace';
export const dynamic='force-dynamic';
export default async function TariffsPage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 return <TariffWorkspace isOwner={admin.role==='super_admin'}/>;
}
