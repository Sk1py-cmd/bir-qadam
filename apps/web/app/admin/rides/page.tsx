import {redirect} from 'next/navigation';
import {adminFromCookies,pool} from '../../lib/admin-server';
import {allowedAdminRegions} from '../../lib/admin-access';
import RideList from './RideList';
export const dynamic='force-dynamic';
export default async function Rides(){
 const admin=await adminFromCookies();
 if(!admin)redirect('/admin/login');
 const regions=await allowedAdminRegions(admin,'partners');
 if(regions!==null&&!regions.length)redirect('/admin');
 const result=await pool().query(`SELECT id,status,pickup,destination,region_code FROM city_rides
  WHERE ($1::text[] IS NULL OR region_code=ANY($1)) ORDER BY created_at DESC LIMIT 100`,[regions]);
 return <RideList rows={result.rows}/>;
}