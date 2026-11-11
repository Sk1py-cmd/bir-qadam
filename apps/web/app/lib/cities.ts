export const CITIES=[
 {value:'Toshkent',uz:'Toshkent',ru:'Ташкент',en:'Tashkent'},
 {value:'Samarqand',uz:'Samarqand',ru:'Самарканд',en:'Samarkand'},
 {value:'Namangan',uz:'Namangan',ru:'Наманган',en:'Namangan'},
 {value:'Andijon',uz:'Andijon',ru:'Андижан',en:'Andijan'},
 {value:'Farg‘ona',uz:'Farg‘ona',ru:'Фергана',en:'Fergana'},
 {value:'Buxoro',uz:'Buxoro',ru:'Бухара',en:'Bukhara'},
 {value:'Qarshi',uz:'Qarshi',ru:'Карши',en:'Karshi'},
 {value:'Nukus',uz:'Nukus',ru:'Нукус',en:'Nukus'},
 {value:'Urganch',uz:'Urganch',ru:'Ургенч',en:'Urgench'},
 {value:'Navoiy',uz:'Navoiy',ru:'Навои',en:'Navoi'},
 {value:'Jizzax',uz:'Jizzax',ru:'Джизак',en:'Jizzakh'},
 {value:'Termiz',uz:'Termiz',ru:'Термез',en:'Termez'},
 {value:'Guliston',uz:'Guliston',ru:'Гулистан',en:'Gulistan'},
 {value:'Nurafshon',uz:'Nurafshon',ru:'Нурафшан',en:'Nurafshon'}
] as const;
export type CityValue=(typeof CITIES)[number]['value'];
export const isCity=(value:string):value is CityValue=>CITIES.some(city=>city.value===value);
