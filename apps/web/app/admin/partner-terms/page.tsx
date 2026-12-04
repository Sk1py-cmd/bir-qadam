import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import PartnerTermsBoard from './PartnerTermsBoard';
export const dynamic='force-dynamic';
export default async function PartnerTermsPage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 return <PartnerTermsBoard/>;
}
