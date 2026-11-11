export const STORE_CATEGORY_IDS=[
 'clothing','electronics','furniture','home','groceries','beauty','kids','auto','flowers','other'
] as const;
export type StoreCategory=(typeof STORE_CATEGORY_IDS)[number];
export const isStoreCategory=(v:string):v is StoreCategory=>STORE_CATEGORY_IDS.some(id=>id===v);
