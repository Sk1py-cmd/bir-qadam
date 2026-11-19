import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import {allowedAdminTerritories} from '../../lib/admin-access';
import ApplicationsBoard from '../ApplicationsBoard';
export const dynamic='force-dynamic';
export default async function PartnerApplications(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 const regions=await allowedAdminTerritories(admin,'applications').catch(()=>[]);
 if(regions!==null&&regions.length===0)redirect('/admin');
 return <ApplicationsBoard/>;
}