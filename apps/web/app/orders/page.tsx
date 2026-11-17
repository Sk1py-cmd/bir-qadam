import MarketplaceChrome from '../components/MarketplaceChrome';
import OrdersWorkspace from './OrdersWorkspace';
export const dynamic='force-dynamic';
export default function OrdersPage(){
 return <MarketplaceChrome active="profile" figmaHome><OrdersWorkspace/></MarketplaceChrome>;
}
