import type {StoreCategory} from './store-categories';
export type MarketplaceKind='store'|'restaurant';
export type Partner={
 id:string;
 name:string;
 kind:MarketplaceKind;
 city:string;
 address:string|null;
 store_categories:StoreCategory[];
};
export type Product={
 id:string;
 name:string;
 description:string|null;
 price_uzs:string|null;
 photoUrl?:string|null;
};
export type CatalogReply={
 data:Partner[];
 has_more:boolean;
 source:'live'|'unconfigured';
};
