import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import ApplicationsBoard from '../ApplicationsBoard';
export const dynamic='force-dynamic';
export default async function PartnerApplications(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 return <ApplicationsBoard/>;
}