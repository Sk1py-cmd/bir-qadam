import type {Metadata} from 'next';
import ApplicationsBoard from '../../ApplicationsBoard';
export const metadata:Metadata={title:'BIR QADAM — Applications Preview',robots:{index:false,follow:false}};
export default function ApplicationsPreview(){return <ApplicationsBoard preview/>}