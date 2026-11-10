'use client';
import {T} from './components/Language';
export default function Error({reset}:{error:Error;reset:()=>void}){return <main className="error-screen"><h1><T k="error.title"/></h1><p><T k="error.desc"/></p><button type="button" onClick={()=>reset()}><T k="error.retry"/></button></main>}