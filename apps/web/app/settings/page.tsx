import MarketplaceChrome from '../components/MarketplaceChrome';
import SettingsPageContent from '../components/SettingsPageContent';
import './settings-modern.css';
export default function SettingsPage(){
 return <MarketplaceChrome active="profile" figmaHome>
  <SettingsPageContent/>
 </MarketplaceChrome>;
}
