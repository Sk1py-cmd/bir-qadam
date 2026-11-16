import {redirect} from 'next/navigation';
import {adminFromCookies} from '../../lib/admin-server';
import MarketWorkspace from '../MarketWorkspace';
export const dynamic='force-dynamic';
export default async function ClassifiedsAdmin(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 if(admin.role!=='super_admin')redirect('/admin');
 return <MarketWorkspace kind="classifieds"/>;
}