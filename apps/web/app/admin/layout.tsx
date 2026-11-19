import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import AdminMobileFrame from './AdminMobileFrame';

export const metadata:Metadata={
 title:{default:'BIR QADAM — Admin',template:'%s | BIR QADAM Admin'},
 manifest:'/admin/manifest.webmanifest',
 appleWebApp:{capable:true,title:'BIR QADAM Admin',statusBarStyle:'default'},
 icons:{icon:'/brand/bir-qadam-mark.svg'},
};

export default function AdminLayout({children}:{children:ReactNode}){
 return <AdminMobileFrame>{children}</AdminMobileFrame>;
}
