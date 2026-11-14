import type {Metadata} from 'next';
import MarketWorkspace from '../../MarketWorkspace';
export const metadata:Metadata={title:'BIR QADAM — Partners Preview',robots:{index:false,follow:false}};
export default function PartnerPreview(){return <MarketWorkspace kind="partners" preview/>}