export type MarketplaceKind='store'|'restaurant';
export type Partner={
 id:string;
 name:string;
 kind:MarketplaceKind;
 city:string;
 address:string|null;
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
