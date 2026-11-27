import {redirect} from 'next/navigation';
import Link from 'next/link';
import {ArrowLeft,RotateCcw,ShieldAlert} from 'lucide-react';
import {adminFromCookies} from '../../lib/admin-server';
import RefundsInfo from './RefundsInfo';

export const dynamic='force-dynamic';
export default async function RefundsPage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 if(admin.role!=='super_admin')redirect('/admin');
 return <RefundsInfo/>;
}
