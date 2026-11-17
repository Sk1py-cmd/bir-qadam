import {pool} from './admin-server';
import type {PoolClient} from 'pg';

export type AdminIdentity={id:string;role:'admin'|'super_admin'};
export type AdminScopePermission='partners'|'applications';
type DB=Pick<PoolClient,'query'>;

// Explicit administrative assignments only. A missing assignment means no access.
// District-only assignments cannot be escalated to a whole region.
// A district-aware permissions model can be implemented separately once the CRUD
// screens can assign and validate district_code.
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

export async function canManagePartner(admin:AdminIdentity,partnerId:string,db:DB=pool()):Promise<boolean>{
 if(admin.role==='super_admin')return true;
 const result=await db.query(
  `SELECT EXISTS(
    SELECT 1 FROM partners p JOIN admin_territory_assignments t
    ON t.region_code=p.region_code AND t.admin_id=$2
    WHERE p.id=$1 AND t.revoked_at IS NULL AND t.district_code IS NULL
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
    WHERE a.id=$1 AND t.revoked_at IS NULL AND t.district_code IS NULL
      AND t.can_review_applications=true
   ) AS allowed`,[applicationId,admin.id]);
 return result.rows[0]?.allowed===true;
}

// Unassigned resources are visible only to Super Admin and must be reviewed
// before they can appear in a region administrator's listing.
export const scopedSql=(regions:string[]|null,column:string,firstParameter:number)=>
 regions===null?'TRUE':`${column}=ANY($${firstParameter}::text[])`;
