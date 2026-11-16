// Same stable region IDs and localized labels as apps/web/app/lib/uzbekistan-locations.ts.
// The first-level selection is intentionally separate from GPS and does not claim
// live regional service availability until the marketplace API is connected.
export const REGIONS = [
  {id: 'UZB001', uz: 'Andijon viloyati', ru: 'Андижанская область', en: 'Andijan Region'},
  {id: 'UZB002', uz: 'Buxoro viloyati', ru: 'Бухарская область', en: 'Bukhara Region'},
  {id: 'UZB003', uz: 'Jizzax viloyati', ru: 'Джизакская область', en: 'Jizzakh Region'},
  {id: 'UZB004', uz: 'Qashqadaryo viloyati', ru: 'Кашкадарьинская область', en: 'Kashkadarya Region'},
  {id: 'UZB005', uz: 'Navoiy viloyati', ru: 'Навоийская область', en: 'Navoi Region'},
  {id: 'UZB006', uz: 'Namangan viloyati', ru: 'Наманганская область', en: 'Namangan Region'},
  {id: 'UZB007', uz: 'Samarqand viloyati', ru: 'Самаркандская область', en: 'Samarkand Region'},
  {id: 'UZB008', uz: 'Surxandaryo viloyati', ru: 'Сурхандарьинская область', en: 'Surkhandarya Region'},
  {id: 'UZB009', uz: 'Sirdaryo viloyati', ru: 'Сырдарьинская область', en: 'Syrdarya Region'},
  {id: 'UZB010', uz: 'Toshkent shahri', ru: 'Город Ташкент', en: 'Tashkent City'},
  {id: 'UZB011', uz: 'Toshkent viloyati', ru: 'Ташкентская область', en: 'Tashkent Region'},
  {id: 'UZB012', uz: 'Farg‘ona viloyati', ru: 'Ферганская область', en: 'Fergana Region'},
  {id: 'UZB013', uz: 'Xorazm viloyati', ru: 'Хорезмская область', en: 'Khorezm Region'},
  {id: 'UZB014', uz: 'Qoraqalpog‘iston Respublikasi', ru: 'Республика Каракалпакстан', en: 'Republic of Karakalpakstan'},
];

export const isValidRegion = id => id === 'all' || REGIONS.some(region => region.id === id);
export const getRegionName = (id, locale, allLabel) => {
  if (id === 'all') return allLabel;
  const region = REGIONS.find(item => item.id === id);
  return region ? region[locale] || region.uz : allLabel;
};
