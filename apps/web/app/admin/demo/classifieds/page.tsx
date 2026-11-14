import type {Metadata} from 'next';
import MarketWorkspace from '../../MarketWorkspace';
export const metadata:Metadata={title:'BIR QADAM — Classifieds Preview',robots:{index:false,follow:false}};
export default function ClassifiedsPreview(){return <MarketWorkspace kind="classifieds" preview/>}