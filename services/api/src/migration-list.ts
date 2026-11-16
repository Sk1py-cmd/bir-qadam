// Apply dependencies in schema order, not filename prefix order.
// Some legacy feature migrations were numbered 010-014 before regional
// administration was developed. Their original filenames must remain
// unchanged because schema_migrations tracks them by filename.
export const migrations=[
 '001_initial.sql',
 '002_auth_and_order_events.sql',
 '003_regions_commissions.sql',
 '004_partner_store_categories.sql',
 '005_partner_flowers.sql',
 '006_admin_drivers.sql',
 '007_admin_auth.sql',
 '008_super_admin_username.sql',
 // Existing marketplace tables and media are prerequisites of our modules.
 '010_partner_profiles_offers.sql',
 '011_partner_applications.sql',
 '012_partner_application_photos.sql',
 '013_partner_media.sql',
 '014_admin_password_security.sql',
 // Adds service_category and the moderation/audit structures required by web routes.
 '015_marketplace_admin_schema.sql',
 // Region tagging needs partner_applications to exist.
 '009_regional_admin_billing.sql',
 // The portal audit table references partner_offers.
 '010_partner_portal.sql'
] as const;
