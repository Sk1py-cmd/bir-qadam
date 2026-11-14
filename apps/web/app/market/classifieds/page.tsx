import type {Metadata} from 'next';
import PublicMarketplace from '../PublicMarketplace';
export const metadata:Metadata={title:'BIR QADAM — Classifieds'};
export default function PublicClassifieds(){return <PublicMarketplace kind="classifieds"/>}