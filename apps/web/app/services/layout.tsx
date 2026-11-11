import type {ReactNode} from 'react';

// Shared MarketplaceChrome on each page owns the single app header and mobile navigation.
// Avoid wrapping /services in a second logo/settings bar.
export default function ServicesLayout({children}:{children:ReactNode}){
 return <>{children}</>;
}
