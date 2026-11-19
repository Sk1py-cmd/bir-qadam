export const CITIES=[
 {value:'Toshkent',uz:'Toshkent',ru:'Ташкент',en:'Tashkent',region:'UZB010'},
 {value:'Samarqand',uz:'Samarqand',ru:'Самарканд',en:'Samarkand',region:'UZB007'},
 {value:'Namangan',uz:'Namangan',ru:'Наманган',en:'Namangan',region:'UZB006'},
 {value:'Andijon',uz:'Andijon',ru:'Андижан',en:'Andijan',region:'UZB001'},
 {value:'Farg‘ona',uz:'Farg‘ona',ru:'Фергана',en:'Fergana',region:'UZB012'},
 {value:'Buxoro',uz:'Buxoro',ru:'Бухара',en:'Bukhara',region:'UZB002'},
 {value:'Qarshi',uz:'Qarshi',ru:'Карши',en:'Karshi',region:'UZB004'},
 {value:'Nukus',uz:'Nukus',ru:'Нукус',en:'Nukus',region:'UZB014'},
 {value:'Urganch',uz:'Urganch',ru:'Ургенч',en:'Urgench',region:'UZB013'},
 {value:'Navoiy',uz:'Navoiy',ru:'Навои',en:'Navoi',region:'UZB005'},
 {value:'Jizzax',uz:'Jizzax',ru:'Джизак',en:'Jizzakh',region:'UZB003'},
 {value:'Termiz',uz:'Termiz',ru:'Термез',en:'Termez',region:'UZB008'},
 {value:'Guliston',uz:'Guliston',ru:'Гулистан',en:'Gulistan',region:'UZB009'},
 {value:'Nurafshon',uz:'Nurafshon',ru:'Нурафшан',en:'Nurafshon',region:'UZB011'}
] as const;
export type CityValue=(typeof CITIES)[number]['value'];
export const isCity=(value:string):value is CityValue=>CITIES.some(city=>city.value===value);

// City filters are optional refinements of region-scoped listings.
export function regionForCity(value:string){return CITIES.find(city=>city.value===value)?.region??'';}
