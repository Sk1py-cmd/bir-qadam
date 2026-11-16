import {z} from 'zod';
import {UZ_REGIONS,UZ_PLACES} from './uzbekistan-locations';
import {STORE_CATEGORY_IDS} from './store-categories';

export const partnerKinds=['restaurant','store','hotel','service'] as const;
export const partnerCategories=['other','barber','beauty','plumber','electrician','installer','repairs','automotive','medical','delivery','cafe','other_services'] as const;
export const optionalPhoto=z.union([
 z.literal(''),
 z.string().url().max(2048).refine(value=>{
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&url.hostname.includes('.')&& !url.hostname.endsWith('.local')}catch{return false}
 },'Use a public HTTPS image URL')
]).default('');
const validRegions=UZ_REGIONS.map(x=>x.id);
const placeRegions=new Map(UZ_PLACES.map(x=>[x.id,x.region]));
export const partnerData=z.object({
 name:z.string().trim().min(2).max(120),
 ownerPhone:z.string().trim().regex(/^\+998\d{9}$/),
 kind:z.enum(partnerKinds),
 category:z.enum(partnerCategories),
 storeCategories:z.array(z.enum(STORE_CATEGORY_IDS)).max(10).default([]),
 city:z.string().trim().min(2).max(100),
 regionCode:z.string().refine(code=>validRegions.includes(code),'Invalid region'),
 districtCode:z.string().default(''),
 address:z.string().trim().max(250).optional().default(''),
 description:z.string().trim().max(1500).optional().default(''),
 photoUrl:optionalPhoto,
 publicPhone:z.union([z.literal(''),z.string().regex(/^\+998\d{9}$/)]).optional().default('')
}).strict().refine(x=>!x.districtCode||placeRegions.get(x.districtCode)===x.regionCode,{message:'Invalid district for region',path:['districtCode']})
 .refine(x=>x.kind==='store'||x.storeCategories.length===0,{message:'Only stores can have departments',path:['storeCategories']});
export const partnerStatus=z.object({active:z.boolean()}).strict();

export const classifiedCategories=['items','services','jobs','property','vehicles','other'] as const;
export const classifiedData=z.object({
 title:z.string().trim().min(5).max(120),
 description:z.string().trim().min(10).max(2500),
 category:z.enum(classifiedCategories),
 city:z.string().trim().min(2).max(100),
 phone:z.string().trim().regex(/^\+998\d{9}$/),
 price:z.number().int().nonnegative().max(9007199254740991).nullable()
}).strict();
export const moderationData=z.object({status:z.enum(['approved','rejected','pending'])}).strict();
export const recordId=z.string().uuid();

export const partnerOfferData=z.object({
 title:z.string().trim().min(2).max(120),
 description:z.string().trim().max(1000).default(''),
 price:z.number().int().nonnegative().max(9007199254740991).nullable(),
 photoUrl:optionalPhoto
}).strict();
export const offerStatus=z.object({active:z.boolean()}).strict();
