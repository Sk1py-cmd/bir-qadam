import type {Metadata} from 'next';
import AdminDrivers from '../../drivers/AdminDrivers';

export const metadata:Metadata={
 title:'BIR QADAM — Drivers UI Preview',
 robots:{index:false,follow:false}
};

// Public visual preview: no driver data is fetched and no write actions are displayed.
// The real driver database remains protected by the authenticated admin API.
export default function DriversDemo(){
 return <AdminDrivers preview/>;
}
