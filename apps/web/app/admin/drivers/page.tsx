import AdminDrivers from './AdminDrivers';
import {adminFromCookies} from '../../lib/admin-server';
import {redirect} from 'next/navigation';
export const dynamic='force-dynamic';

export default async function AdminDriversPage(){
 let admin;
 try{admin=await adminFromCookies();}
 catch{return <main style={{maxWidth:500,padding:'60px 20px',margin:'auto',fontFamily:'Arial'}}><h1>BIR QADAM</h1><p>Database connection unavailable. Configure DATABASE_URL and run the migrations before using administrator tools.</p></main>;}
 if(!admin)redirect('/admin/login');
 if(admin.role!=='super_admin')redirect('/admin');
 return <AdminDrivers/>;
}
