import {z} from 'zod';
import {partnerCategories,partnerKinds} from './marketplace-validation';
import {UZ_REGIONS,UZ_PLACES} from './uzbekistan-locations';
const regionCodes=new Set(UZ_REGIONS.map(x=>x.id));
const placeRegion=new Map(UZ_PLACES.map(x=>[x.id,x.region]));

export const applicationInput=z.object({
 name:z.string().trim().min(2).max(120),
 contactName:z.string().trim().min(2).max(120),
 phone:z.string().trim().regex(/^[+]998[0-9]{9}$/),
 kind:z.enum(partnerKinds),
 category:z.enum(partnerCategories),
 city:z.string().trim().min(2).max(100),
 regionCode:z.string().refine(code=>regionCodes.has(code)),
 districtCode:z.string(),
 address:z.string().trim().max(250).default(''),
 description:z.string().trim().max(1500).default(''),
 consent:z.literal(true),
 website:z.string().max(200).optional().default('')
}).strict().refine(x=>!x.districtCode||placeRegion.get(x.districtCode)===x.regionCode,{message:'Invalid territory',path:['districtCode']});
export const applicationReview=z.object({
 status:z.enum(['approved','rejected','pending']),
 note:z.string().trim().max(500).default('')
}).strict();
