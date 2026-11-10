import Image from 'next/image';
import Link from 'next/link';
export default function BrandLogo({className=''}:{className?:string}){
 return <Link href="/" className={'bq-logo '+className} aria-label="BIR QADAM — home">
  <Image className="bq-logo-light" src="/brand/bir-qadam-horizontal.svg" alt="bir qadam" width={190} height={30} priority unoptimized/>
  <Image className="bq-logo-inverse" src="/brand/bir-qadam-horizontal-inverse.svg" alt="" aria-hidden="true" width={190} height={30} priority unoptimized/>
 </Link>;
}