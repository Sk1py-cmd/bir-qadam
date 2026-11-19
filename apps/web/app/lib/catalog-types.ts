import type {StoreCategory} from './store-categories';
export type MarketplaceKind='store'|'restaurant';
export type Partner={
 id:string;
 name:string;
 description?:string|null;
 photoUrl?:string|null;
 logoUrl?:string|null;
 publicPhone?:string|null;
 kind:MarketplaceKind;
 city:string;
 regionCode?:string|null;
 address:string|null;
 store_categories:StoreCategory[];
};
export type Product={
 id:string;
 name:string;
 description:string|null;
 price_uzs:string;
};
export type CatalogReply={
 data:Partner[];
 has_more:boolean;
 source:'live'|'unconfigured';
};
