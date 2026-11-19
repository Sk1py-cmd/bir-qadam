import {redirect} from 'next/navigation';

// Keep old bookmarks functional without maintaining a duplicate customer catalog.
export default function Services(){redirect('/#all-services');}
