import {notFound} from 'next/navigation';
import PartnerDirectory from '../../components/PartnerDirectory';
import {STORE_CATEGORY_IDS,isStoreCategory} from '../../lib/store-categories';

export function generateStaticParams(){return STORE_CATEGORY_IDS.map(category=>({category}));}
export default async function StoreCategoryPage({params}:{params:Promise<{category:string}>}){
 const {category}=await params;
 if(!isStoreCategory(category))notFound();
 return <PartnerDirectory key={category} kind="store" storeCategory={category}/>;
}
