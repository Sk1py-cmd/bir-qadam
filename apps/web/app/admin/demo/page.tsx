import type {Metadata} from 'next';
import AdminDashboard from '../AdminDashboard';

export const metadata:Metadata={
 title:'BIR QADAM — Control Center Preview',
 robots:{index:false,follow:false}
};

// Public design preview: intentionally no database calls, session, user information or management actions.
// The actual admin pages and their API routes still require a valid administrator session.
export default function AdminDemo(){
 return <AdminDashboard preview stats={{
  drivers:null,activeDrivers:null,partners:null,orders:null,activePartners:null,openOrders:null
 }} recentDrivers={[]}/>;
}
