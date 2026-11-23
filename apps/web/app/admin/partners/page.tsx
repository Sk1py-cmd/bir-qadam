import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import {allowedAdminTerritories} from '../../lib/admin-access';
import MarketWorkspace from '../MarketWorkspace';
export const dynamic='force-dynamic';
export default async function PartnersAdmin(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 const regions=await allowedAdminTerritories(admin,'partners').catch(()=>[]);
 if(regions!==null&&regions.length===0)redirect('/admin');
 return <MarketWorkspace kind="partners"/>;
}