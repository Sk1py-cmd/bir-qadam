import type {Metadata} from 'next';
import PartnerWorkspace from './PartnerWorkspace';
export const metadata:Metadata={
 title:'BIR QADAM — Partner Workspace',
 description:'Управление своими предложениями и заказами на BIR QADAM',
};
export default function PartnerPortalPage(){return <PartnerWorkspace/>;}
