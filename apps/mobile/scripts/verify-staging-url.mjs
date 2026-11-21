// Validate the same public, synthetic-data staging site for both mobile platforms.
// Expo public environment variables may never contain authentication secrets.
const web=(process.env.EXPO_PUBLIC_BIR_QADAM_WEB_URL??'').trim();
const staff=(process.env.EXPO_PUBLIC_BIR_QADAM_STAFF_URL??web).trim();
function parseUrl(value,label){
 let url;
 try{url=new URL(value)}catch{throw Error(label+' must be set to a publicly reachable HTTPS origin');}
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||
    url.pathname!=='/'||!url.hostname||url.hostname.endsWith('.example')){
  throw Error(label+' must be an HTTPS origin without path, query, credentials or placeholder hostname');
 }
 return url.origin;
}
const origin=parseUrl(web,'EXPO_PUBLIC_BIR_QADAM_WEB_URL');
const staffOrigin=parseUrl(staff,'EXPO_PUBLIC_BIR_QADAM_STAFF_URL');
if(staffOrigin!==origin)throw Error('Mobile client and staff URLs must point to the same BIR QADAM deployment');
const endpoint=new URL('/api/market/partners?kind=service',origin).toString();
let response;
try{
 response=await fetch(endpoint,{signal:AbortSignal.timeout(15000),redirect:'manual',headers:{Accept:'application/json'}});
}catch{throw Error('Staging catalogue is unreachable; use a public HTTPS synthetic-data endpoint, not a protected preview');}
if(response.status!==200)throw Error('Staging catalogue returned HTTP '+response.status+'. Do not bundle production users or a Vercel SSO-protected URL.');
const contentType=response.headers.get('content-type')??'';
if(!contentType.includes('application/json'))throw Error('Staging catalogue returned non-JSON content (possibly a login/protection page)');
const result=await response.json().catch(()=>null);
if(!result||!Array.isArray(result.data)||typeof result.has_more!=='boolean'){
 throw Error('Staging API is not compatible with the BIR QADAM mobile partner directory');
}
console.log('PASS: mobile staging HTTPS address and public partner API are configured and reachable.');
