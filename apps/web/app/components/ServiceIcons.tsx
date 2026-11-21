import {BedDouble,BusFront,CarFront,Dumbbell,Shirt,Dog,PlugZap,Paintbrush,SoapDispenser,Hammer,HeartPulse,Hospital,GraduationCap,Package,Pill,Scissors,ShoppingBag,Sparkles,Tags,Users,UtensilsCrossed,Wrench} from 'lucide-react';
import type {ServiceSlug} from '../lib/service-catalog';
export const SERVICE_ICONS={
 taxi:CarFront,delivery:Package,transport:BusFront,
 food:UtensilsCrossed,shops:ShoppingBag,
 barbers:Scissors,'beauty-salons':Sparkles,
 clinics:Hospital,dentistry:HeartPulse,pharmacies:Pill,
 'auto-services':Wrench,builders:Hammer,'daily-workers':Users,
 classifieds:Tags,hotels:BedDouble,education:GraduationCap,
 plumbers:Wrench,electricians:PlugZap,repairs:Hammer,cleaning:SoapDispenser,'car-wash':CarFront,laundry:Shirt,veterinary:Dog,fitness:Dumbbell
} as const satisfies Record<ServiceSlug,typeof CarFront>;
export function ServiceIcon({slug,size=25}:{slug:ServiceSlug;size?:number}){
 const Icon=SERVICE_ICONS[slug];
 return <Icon size={size} strokeWidth={1.8} aria-hidden="true"/>;
}
