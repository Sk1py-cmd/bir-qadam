import type {Metadata} from 'next';
import PublicPartnerDetail from '../PublicPartnerDetail';
export const metadata:Metadata={title:'BIR QADAM — Partner'};
export default async function PartnerDetail({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return <PublicPartnerDetail orderingEnabled={process.env.BQ_CUSTOMER_ORDERING_ENABLED==='true'} id={id}/>;
}