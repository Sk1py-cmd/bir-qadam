import {redirect} from 'next/navigation';
import {partnerFromCookies} from '../lib/partner-portal';
import PartnerWorkspace from './PartnerWorkspace';
export const dynamic='force-dynamic';
export default async function PartnerPortal(){
 const owner=await partnerFromCookies().catch(()=>null);
 if(!owner)redirect('/partner/login');
 return <PartnerWorkspace ownerName={owner.name||owner.phone}/>;
}
