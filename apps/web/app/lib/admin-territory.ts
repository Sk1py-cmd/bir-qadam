import type {Pool,PoolClient} from 'pg';
import {UZ_PLACES,UZ_REGIONS} from './uzbekistan-locations';

export type ScopedAdmin={id:string;role:'admin'|'super_admin'};
export type TerritoryPermission='review'|'manage'|'pricing';
type Db=Pick<Pool|PoolClient,'query'>;

// Real administrative IDs from our pinned Uzbekistan divisions dataset.
const regions=new Set(UZ_REGIONS.map(region=>region.id));
const districts=new Map(UZ_PLACES.map(place=>[place.id,place.region]));
export function validTerritory(region:string,district:string|null|undefined):boolean {
 return regions.has(region)&&(!district||districts.get(district)===region);
}

// SQL filters are mandatory: never filter a global result in the browser.
// Use only constant aliases supplied by server code, never user data.
export function territoryFilter(alias:'a'|'p',admin:ScopedAdmin,permission:TerritoryPermission,parameterIndex:number){
 if(admin.role==='super_admin')return {sql:'TRUE',params:[] as string[]};
 const accessColumn=permission==='review'?'can_review_applications':permission==='manage'?'can_manage_partners':'can_manage_local_prices';
 return {
  sql:`EXISTS (SELECT 1 FROM admin_territory_assignments ta
    WHERE ta.admin_id=$${parameterIndex}
    AND ta.revoked_at IS NULL
    AND ta.${accessColumn}=true
    AND ta.region_code=${alias}.region_code
    AND (ta.district_code IS NULL OR ta.district_code=${alias}.district_code))`,
  params:[admin.id]
 };
}

export async function adminCanAccess(db:Db,admin:ScopedAdmin,permission:TerritoryPermission,
 region:string|null|undefined,district:string|null|undefined):Promise<boolean>{
 if(admin.role==='super_admin')return true;
 if(!region||!validTerritory(region,district))return false;
 const result=await db.query(`
  SELECT 1 FROM admin_territory_assignments
  WHERE admin_id=$1 AND revoked_at IS NULL AND region_code=$2
    AND (district_code IS NULL OR district_code=$3)
    AND ${permission==='review'?'can_review_applications':permission==='manage'?'can_manage_partners':'can_manage_local_prices'}=true
  LIMIT 1`,[admin.id,region,district||null]);
 return Boolean(result.rowCount);
}

export async function adminMayViewApplication(db:Db,admin:ScopedAdmin,id:string):Promise<boolean>{
 const result=await db.query('SELECT region_code,district_code FROM partner_applications WHERE id=$1',[id]);
 if(!result.rowCount)return false;
 return adminCanAccess(db,admin,'review',result.rows[0].region_code,result.rows[0].district_code);
}
export async function adminMayManagePartner(db:Db,admin:ScopedAdmin,id:string):Promise<boolean>{
 const result=await db.query('SELECT region_code,district_code FROM partners WHERE id=$1',[id]);
 if(!result.rowCount)return false;
 return adminCanAccess(db,admin,'manage',result.rows[0].region_code,result.rows[0].district_code);
}
