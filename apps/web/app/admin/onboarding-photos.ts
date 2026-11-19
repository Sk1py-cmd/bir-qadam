// Real documentary/lifestyle photographs. Original BIR QADAM branding is rendered
// separately by /brand/bir-qadam-horizontal.svg; the photos carry NO app marks.
// See docs/onboarding-photo-credits.md before publishing commercially.
const src=(id:string)=>`https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=78`;
export const onboardingPhotos={
 client:[
  src('photo-1773504356091-222ee58cfd23'), // friends having food
  src('photo-1773063449875-332dff62b6e3'), // driver and passenger
  src('photo-1770564512944-4324706bcfd9'), // young men at cafe
  src('photo-1758274252285-967c94a85eb0'), // young women shopping
  src('photo-1750263147700-8bea3899f287'), // stylist with client
  src('photo-1743416982500-cd1f71ad7bb1'), // Chorsu, Tashkent
 ],
 admin:[
  src('photo-1762529370591-1096165d0b06'), // team meeting at cafe
  src('photo-1743416982500-cd1f71ad7bb1'), // local market
  src('photo-1750263147700-8bea3899f287'), // customer care
 ],
 super_admin:[
  src('photo-1762529370591-1096165d0b06'), // coordination
  src('photo-1773504356091-222ee58cfd23'), // people, services
  src('photo-1773063449875-332dff62b6e3'), // transport and operations
 ]
} as const;
