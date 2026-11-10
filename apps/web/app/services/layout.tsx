import type {ReactNode} from 'react';
import BrandLogo from '../components/BrandLogo';
import SettingsMenu from '../components/SettingsMenu';

export default function ServicesLayout({children}:{children:ReactNode}){
 return <div className="service-shell">
  <header className="bq-service-topbar"><BrandLogo/><SettingsMenu/></header>
  {children}
 </div>;
}