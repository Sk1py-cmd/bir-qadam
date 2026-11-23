import {z} from 'zod';
import {partnerCategories,partnerKinds} from './marketplace-validation';

export const applicationInput=z.object({
 name:z.string().trim().min(2).max(120),
 contactName:z.string().trim().min(2).max(120),
 phone:z.string().trim().regex(/^[+]998[0-9]{9}$/),
 kind:z.enum(partnerKinds),
 category:z.enum(partnerCategories),
 regionCode:z.string().regex(/^UZB(?:00[1-9]|01[0-4])$/).optional(),
 districtCode:z.union([z.literal(''),z.string().regex(/^UZB(?:00[1-9]|01[0-4])D[0-9]{3}$/)]).optional().default(''),
 city:z.string().trim().min(2).max(100),
 address:z.string().trim().max(250).default(''),
 description:z.string().trim().max(1500).default(''),
 consent:z.literal(true),
 website:z.string().max(200).optional().default('')
}).strict().refine(x=>!x.districtCode||!!x.regionCode&&x.districtCode.startsWith(x.regionCode),{message:'Invalid district for region'});
export const applicationReview=z.object({
 status:z.enum(['approved','rejected','pending']),
 note:z.string().trim().max(500).default('')
}).strict();
