import {z} from 'zod';
export const driverFields=z.object({
 first:z.string().trim().min(2).max(70),
 last:z.string().trim().min(2).max(70),
 phone:z.string().regex(/^\+998\d{9}$/),
 region:z.string().min(4).max(20),
 make:z.string().trim().min(2).max(50),
 model:z.string().trim().min(1).max(50),
 plate:z.string().trim().min(6).max(20),
 city:z.boolean(),
 intercity:z.boolean()
}).strict().refine(x=>x.city||x.intercity,{message:'At least one ride type required'});
export const driverStatus=z.object({active:z.boolean()}).strict();
export const driverUuid=z.string().uuid();
