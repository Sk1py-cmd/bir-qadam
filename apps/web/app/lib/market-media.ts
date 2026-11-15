export type StoredImage={mime:string;body:Buffer};
const MAX_IMAGE=1048576;
export async function validateImage(file:File):Promise<StoredImage>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<32||file.size>MAX_IMAGE)throw new Error('invalid_image');
 const bytes=Buffer.from(await file.arrayBuffer());
 const jpeg=bytes.length>4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const png=bytes.length>=24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.toString('ascii',12,16)==='IHDR';
 const webp=bytes.length>=20&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(!((file.type==='image/jpeg'&&jpeg)||(file.type==='image/png'&&png)||(file.type==='image/webp'&&webp)))throw new Error('invalid_image');
 return {mime:file.type,body:bytes};
}
export async function readMedia(form:FormData,offer=false){
 const max=offer?5:10;
 const gallery=form.getAll('gallery');
 const logo=form.get('logo'),cover=form.get('cover');
 if(gallery.length>max||offer&&(logo!==null||cover!==null))throw new Error('too_many');
 const all:[string,number,FormDataEntryValue|null][]=[];
 if(!offer){all.push(['logo',0,logo],['cover',0,cover]);}
 gallery.forEach((file,index)=>all.push(['gallery',index,file]));
 let total=0;
 const result:{role:string;position:number;image:StoredImage}[]=[];
 for(const [role,position,value] of all){
  if(value===null)continue;
  if(!(value instanceof File))throw new Error('invalid_image');
  total+=value.size;
  if(total>3355443)throw new Error('total_too_large');
  result.push({role,position,image:await validateImage(value)});
 }
 return result;
}
export const MAX_UPLOAD_BYTES=4_100_000;
