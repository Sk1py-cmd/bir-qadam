// Canonical migration manifest: this is the only list used by the migration runner.
// Filenames already recorded in schema_migrations must remain unchanged.
export const migrations=['001_initial.sql','002_auth_and_order_events.sql','003_regions_commissions.sql','004_partner_store_categories.sql','005_partner_flowers.sql','006_admin_drivers.sql','007_admin_auth.sql','008_super_admin_username.sql',
 '009_marketplace_admin.sql','010_partner_profiles_offers.sql','011_partner_applications.sql',
 '012_partner_application_photos.sql','013_partner_media.sql','014_admin_password_security.sql',
 '016_partner_region_code.sql','017_admin_territory_assignments.sql','018_customer_checkout_foundation.sql','019_partner_portal_sessions.sql','020_partner_application_region.sql','021_city_rides.sql','022_courier_delivery_foundation.sql','023_customer_classifieds_foundation.sql','024_classified_ad_photos.sql','025_classified_ten_photos.sql','026_regional_admin_username.sql','027_admin_district_scopes.sql','028_admin_territory_revocation_audit.sql','029_partner_profile_details.sql','030_driver_vehicle_media.sql','031_phone_otp_rate_limits.sql','032_telegram_oidc_login.sql',
 '034_partner_tariff_terms_preview.sql','035_partner_tariff_consent_preview.sql',
 '036_partner_renewals_preview.sql','037_partner_term_notifications_preview.sql'] as const;

// Overlapping, historical billing/password-invite drafts kept for audit only.
// Never apply these automatically alongside the active 009/017/019 migrations.
export const legacyDraftMigrations=[
 '009_regional_admin_billing.sql',
 '010_partner_portal.sql',
 '015_marketplace_admin_schema.sql'
] as const;
