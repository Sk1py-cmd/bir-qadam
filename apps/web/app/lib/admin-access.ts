import {pool} from './admin-server';
import type {PoolClient} from 'pg';

export type AdminIdentity={id:string;role:'admin'|'super_admin'};
export type AdminScopePermission='partners'|'applications';
type DB=Pick<PoolClient,'query'>;

// Every assigned district is an explicit scope; never turn a district grant
// into province-wide read or write access. Null district means whole region.
export type AdminTerritory={regionCode:string;districtCode:string|null};
export const territoryAllows=(grants:AdminTerritory[]|null,region:string,district:string|null)=>
 grants===null||grants.some(g=>g.regionCode===region&&(g.districtCode===null||g.districtCode===district));

export async function allowedAdminTerritories(
 admin:AdminIdentity,permission:AdminScopePermission,db:DB=pool()
):Promise<AdminTerritory[]|null>{
 if(admin.role==='super_admin')return null;
 const column=permission==='partners'?'can_manage_partners':'can_review_applications';
 const result=await db.query(
  `SELECT DISTINCT region_code AS "regionCode",district_code AS "districtCode"
   FROM admin_territory_assignments
   WHERE admin_id=$1 AND revoked_at IS NULL AND ${column}=true
   ORDER BY region_code,"districtCode" NULLS FIRST`,[admin.id]);
 return result.rows.map((row:AdminTerritory)=>({regionCode:row.regionCode,districtCode:row.districtCode}));
}
export async function allowedAdminRegions(
 admin:AdminIdentity, permission:AdminScopePermission, db:DB=pool()
):Promise<string[]|null>{
 if(admin.role==='super_admin')return null;
 const column=permission==='partners'?'can_manage_partners':'can_review_applications';
 const result=await db.query(
  `SELECT DISTINCT region_code FROM admin_territory_assignments
   WHERE admin_id=$1 AND revoked_at IS NULL AND district_code IS NULL AND ${column}=true
   ORDER BY region_code`,[admin.id]);
 return result.rows.map((row:{region_code:string})=>row.region_code);
}

// Keep a shared lock on the exact active assignment until the caller commits.
// A concurrent Super Admin revocation cannot slip between authorization and
// a privileged write. This helper MUST be called inside a DB transaction.
export async function holdAdminTerritoryPermission(
 db:DB,admin:AdminIdentity,permission:AdminScopePermission,region:string|null,district:string|null
):Promise<boolean>{
 if(admin.role==='super_admin')return true;
 if(!region)return false;
 const column=permission==='partners'?'can_manage_partners':'can_review_applications';
 const granted=await db.query(
  `SELECT 1 FROM admin_territory_assignments
    WHERE admin_id=$1 AND revoked_at IS NULL AND ${column}=true
      AND region_code=$2 AND (district_code IS NULL OR district_code=$3)
    FOR SHARE`,[admin.id,region,district]);
 return Boolean(granted.rowCount);
}

export async function canManagePartner(admin:AdminIdentity,partnerId:string,db:DB=pool()):Promise<boolean>{
 if(admin.role==='super_admin')return true;
 const result=await db.query(
  `SELECT EXISTS(
    SELECT 1 FROM partners p JOIN admin_territory_assignments t
    ON t.region_code=p.region_code AND t.admin_id=$2
    WHERE p.id=$1 AND t.revoked_at IS NULL AND
      (t.district_code IS NULL OR t.district_code=p.district_code)
      AND t.can_manage_partners=true
   ) AS allowed`,[partnerId,admin.id]);
 return result.rows[0]?.allowed===true;
}

export async function canReviewApplication(admin:AdminIdentity,applicationId:string,db:DB=pool()):Promise<boolean>{
 if(admin.role==='super_admin')return true;
 const result=await db.query(
  `SELECT EXISTS(
    SELECT 1 FROM partner_applications a JOIN admin_territory_assignments t
    ON t.region_code=a.region_code AND t.admin_id=$2
    WHERE a.id=$1 AND t.revoked_at IS NULL AND
      (t.district_code IS NULL OR t.district_code=a.district_code)
      AND t.can_review_applications=true
   ) AS allowed`,[applicationId,admin.id]);
 return result.rows[0]?.allowed===true;
}

// Unassigned resources are visible only to Super Admin and must be reviewed
// before they can appear in a region administrator's listing.
export const scopedSql=(regions:string[]|null,column:string,firstParameter:number)=>
 regions===null?'TRUE':`${column}=ANY($${firstParameter}::text[])`;
