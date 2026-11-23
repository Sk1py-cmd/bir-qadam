// Public marketplace sections, based on the franchise package list.
// IT team/QA/DevOps are internal operating functions, not customer-facing listings.
export const SERVICE_GROUPS=[
 {id:'transport',slugs:['taxi','delivery','transport']},
 {id:'food',slugs:['food','shops']},
 {id:'care',slugs:['barbers','beauty-salons','clinics','dentistry','pharmacies','veterinary','fitness']},
 {id:'professionals',slugs:['auto-services','builders','daily-workers','plumbers','electricians','repairs','cleaning','car-wash','laundry']},
 {id:'classifieds',slugs:['classifieds']},
 {id:'travel',slugs:['hotels']},
 {id:'education',slugs:['education']}
] as const;

export const SERVICE_LINKS={
 taxi:'/services/taxi',delivery:'/services/delivery',transport:'/services/transport',
 food:'/restaurants',shops:'/shops',
 barbers:'/services/barbers','beauty-salons':'/services/beauty-salons',
 clinics:'/services/clinics',dentistry:'/services/dentistry',pharmacies:'/services/pharmacies',
 'auto-services':'/services/auto-services',builders:'/services/builders',
 'daily-workers':'/services/daily-workers',classifieds:'/services/classifieds',
 hotels:'/services/hotels',education:'/services/education',
 plumbers:'/services/plumbers',electricians:'/services/electricians',repairs:'/services/repairs',
 cleaning:'/services/cleaning','car-wash':'/services/car-wash',laundry:'/services/laundry',
 veterinary:'/services/veterinary',fitness:'/services/fitness'
} as const;
export type ServiceSlug=keyof typeof SERVICE_LINKS;
export const SERVICE_SUBCATEGORIES={
 'auto-services':['auto-electrician','oil-change','tires','towing'],
 builders:['concrete','brickwork','renovation','ceilings','roofing','electrician'],
 classifieds:['real-estate','cars','furniture','phones','other'],
 education:['courses','tutors','private-schools']
} as const;
export type SubcategoryService=keyof typeof SERVICE_SUBCATEGORIES;
export function isServiceSlug(value:string):value is ServiceSlug{return Object.prototype.hasOwnProperty.call(SERVICE_LINKS,value)}
export function isSubcategoryService(value:string):value is SubcategoryService{return Object.prototype.hasOwnProperty.call(SERVICE_SUBCATEGORIES,value)}
export function isValidSubcategory(slug:string,subcategory:string){
 return isSubcategoryService(slug)&&(SERVICE_SUBCATEGORIES[slug] as readonly string[]).includes(subcategory);
}
