import type {Metadata} from 'next';
import MobileAdminPreview from './MobileAdminPreview';

export const metadata:Metadata={
 title:'BIR QADAM — Mobile Admin design preview',
 robots:{index:false,follow:false},
 description:'Visual demonstration only. No admin sessions or real data.',
};

export default function AdminMobileDemoPage(){
 return <MobileAdminPreview/>;
}
