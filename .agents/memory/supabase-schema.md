---
name: Supabase schema mapping
description: The live Supabase project has a pre-existing schema different from the designed schema; API routes map between them.
---

## Real Supabase Table Schema (as of session)

**properties**: id, user_id (not agent_id), title, description, price (not price_naira), property_type (not type), state, lga, lcda, address, bedrooms, bathrooms, video_url, is_boosted (not boosted), views, review_score, is_active (not verified/status), expires_at, created_at, status (rent/sale, not active/pending), boosted_until, contact_unlocked, hidden_address, latitude, longitude, priority_level

**profiles**: id, full_name, email, phone, avatar_url, role, state, lga, lcda, agency_name, bio (not agent_bio), kyc_verified (bool, not kyc_status), is_verified_agent (not agent_verified), created_at. NOTE: no subscription_plan/listings_count — those are in subscriptions table.

**subscriptions**: id, user_id, plan, listing_limit, listings_used, boosted, expires_at, created_at, monthly_price, priority_level, can_boost

**kyc_requests** (not kyc_records): id, user_id, full_name, dob, phone, state, lga, address, id_type, id_number, document_url (not id_image_url), selfie_url, status, reviewed_by, reviewed_at, created_at

**favorites**: id, user_id, property_id, created_at (no unique constraint enforced via API)

**reviews**: id, property_id (not agent_id), reviewer_id, rating, comment, created_at

**property_images**: id, property_id, image_url, created_at (images stored separately, not in array)

**property_unlocks**: id, renter_id, property_id, payment_reference, amount, created_at

**property_views**: id, property_id, viewer_id, viewed_at

## Key Mapping Rules
- API `price_naira` ↔ DB `price` (numeric, not bigint)
- API `type` ↔ DB `property_type`
- API `agent_id` ↔ DB `user_id`
- API `verified` ↔ DB `is_active`
- API `boosted` ↔ DB `is_boosted`
- API `tier_rank` ↔ DB `priority_level`
- API `status` (active/pending) ↔ DB `is_active` (bool)
- API `purpose` (rent/sale) ↔ DB `status` (rent/sale)
- API `images[]` ↔ DB `property_images` table (separate join)
- API `agent_bio` ↔ DB `bio`
- API `agent_verified` ↔ DB `is_verified_agent`
- API `kyc_status` ↔ DB `kyc_verified` (bool → "approved"/null)
- API `id_image_url` ↔ DB `document_url`

**Why:** The Supabase project was pre-existing with its own schema from a previous developer/setup. The API routes in artifacts/api-server/src/routes/ all map between the API contract (OpenAPI spec) and the actual DB columns. Never assume the DB column names match the API field names.

**How to apply:** Always check this mapping before adding new DB queries. The `enrichProperties()` helper in properties.ts handles the join with property_images and profiles.
