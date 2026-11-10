import Link from 'next/link';
import { T } from '../components/Language';
export default function Services(){return <main className="service-page"><Link className="back-link" href="/">← <T k="services.back"/></Link><h1><T k="services.all"/></h1><p><T k="services.choose"/></p><Link href="/#services"><T k="services.go"/> →</Link></main>}