import {z} from 'zod';

export const partnerKinds=['restaurant','store','hotel','service'] as const;
export const partnerCategories=['other','barber','beauty','plumber','electrician','installer','repairs','automotive','medical','delivery','cafe','other_services'] as const;
export const partnerData=z.object({
 name:z.string().trim().min(2).max(120),
 ownerPhone:z.string().trim().regex(/^\+998\d{9}$/),
 kind:z.enum(partnerKinds),
 category:z.enum(partnerCategories),
 city:z.string().trim().min(2).max(100),
 address:z.string().trim().max(250).optional().default('')
}).strict();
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
