import Image from 'next/image';
import {T} from './components/Language';
export default function Loading(){return <main className="loading-screen" aria-live="polite"><div className="loading-mark" aria-hidden="true"><Image src="/brand/bir-qadam-mark.svg" alt="" width={45} height={35} unoptimized/></div><p><T k="loading.message"/></p></main>}