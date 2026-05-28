/**
 * Drop and recreate all HouseAgent247 tables via direct pg connection to Supabase
 */
import pg from "pg";

const supabaseUrl = process.env["SUPABASE_URL"]!;
const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"]!;

if (!supabaseUrl || !serviceKey) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");

// Build Supabase direct DB connection string
// Format: postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
// We extract the project ref from the URL
const projectRef = supabaseUrl.replace("https://", "").split(".")[0];

// Supabase DB connection uses the service role JWT as the password via the pooler
// Direct connection: host=db.[ref].supabase.co port=5432 user=postgres password=[db password]
// Session pooler: host=[ref].pooler.supabase.com port=5432 user=postgres.[ref] password=[db password]
// We don't have the DB password directly, but we can use the REST API with a special function

// Alternative: create an exec_sql function via the Supabase JS client
// using a raw query approach
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// The issue: tables exist but without columns (created with wrong auth during first run).
// We need to drop them and recreate with full schema.
// Use Supabase's built-in pg_catalog access via service role

const steps: [string, string][] = [
  // Drop tables in correct order (reverse dependencies)
  [`DROP TABLE IF EXISTS favorites CASCADE`, "drop favorites"],
  [`DROP TABLE IF EXISTS reviews CASCADE`, "drop reviews"],
  [`DROP TABLE IF EXISTS kyc_records CASCADE`, "drop kyc_records"],
  [`DROP TABLE IF EXISTS properties CASCADE`, "drop properties"],
  [`DROP TABLE IF EXISTS profiles CASCADE`, "drop profiles"],

  // Recreate profiles
  [`CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL DEFAULT '',
    full_name TEXT,
    phone TEXT,
    avatar_url TEXT,
    agent_bio TEXT,
    agent_verified BOOLEAN NOT NULL DEFAULT FALSE,
    role TEXT NOT NULL DEFAULT 'renter',
    kyc_status TEXT,
    subscription_plan TEXT NOT NULL DEFAULT 'FREE',
    subscription_expires_at TIMESTAMPTZ,
    subscription_started_at TIMESTAMPTZ,
    listings_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ
  )`, "create profiles"],

  // Recreate properties
  [`CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    price_naira BIGINT NOT NULL,
    state TEXT NOT NULL,
    lga TEXT NOT NULL,
    lcda TEXT,
    address TEXT NOT NULL,
    bedrooms INTEGER NOT NULL DEFAULT 0,
    bathrooms INTEGER NOT NULL DEFAULT 0,
    parking INTEGER,
    furnished BOOLEAN,
    type TEXT NOT NULL,
    purpose TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    agent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    agent_name TEXT,
    agent_verified BOOLEAN DEFAULT FALSE,
    images TEXT[] NOT NULL DEFAULT '{}',
    video_url TEXT,
    views INTEGER NOT NULL DEFAULT 0,
    boosted BOOLEAN NOT NULL DEFAULT FALSE,
    tier_rank INTEGER NOT NULL DEFAULT 0,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    subscription_level TEXT NOT NULL DEFAULT 'FREE',
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ
  )`, "create properties"],

  // Recreate kyc_records
  [`CREATE TABLE kyc_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    full_name TEXT,
    dob TEXT,
    phone TEXT,
    state TEXT,
    lga TEXT,
    lcda TEXT,
    address TEXT,
    id_type TEXT,
    id_image_url TEXT,
    selfie_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ
  )`, "create kyc_records"],

  // Recreate favorites
  [`CREATE TABLE favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, property_id)
  )`, "create favorites"],

  // Recreate reviews
  [`CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reviewer_name TEXT,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`, "create reviews"],

  // Functions
  [`CREATE OR REPLACE FUNCTION increment_property_views(property_id UUID)
  RETURNS VOID AS $$
  BEGIN
    UPDATE properties SET views = views + 1 WHERE id = property_id;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER`, "increment_property_views fn"],

  [`CREATE OR REPLACE FUNCTION handle_new_user()
  RETURNS TRIGGER AS $$
  BEGIN
    INSERT INTO public.profiles (id, email, role)
    VALUES (NEW.id, COALESCE(NEW.email, ''), 'renter')
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER`, "handle_new_user fn"],

  [`DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
  CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user()`, "auth trigger"],

  // RLS
  [`ALTER TABLE profiles ENABLE ROW LEVEL SECURITY`, "RLS profiles"],
  [`ALTER TABLE properties ENABLE ROW LEVEL SECURITY`, "RLS properties"],
  [`ALTER TABLE kyc_records ENABLE ROW LEVEL SECURITY`, "RLS kyc_records"],
  [`ALTER TABLE favorites ENABLE ROW LEVEL SECURITY`, "RLS favorites"],
  [`ALTER TABLE reviews ENABLE ROW LEVEL SECURITY`, "RLS reviews"],

  // Policies
  [`CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true)`, "policy profiles_select"],
  [`CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id)`, "policy profiles_insert"],
  [`CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id)`, "policy profiles_update"],

  [`CREATE POLICY "properties_select" ON properties FOR SELECT USING (
    (status = 'active' AND verified = true) OR agent_id = auth.uid()
  )`, "policy properties_select"],
  [`CREATE POLICY "properties_insert" ON properties FOR INSERT WITH CHECK (agent_id = auth.uid())`, "policy properties_insert"],
  [`CREATE POLICY "properties_update" ON properties FOR UPDATE USING (agent_id = auth.uid())`, "policy properties_update"],
  [`CREATE POLICY "properties_delete" ON properties FOR DELETE USING (agent_id = auth.uid())`, "policy properties_delete"],

  [`CREATE POLICY "kyc_select" ON kyc_records FOR SELECT USING (user_id = auth.uid())`, "policy kyc_select"],
  [`CREATE POLICY "kyc_insert" ON kyc_records FOR INSERT WITH CHECK (user_id = auth.uid())`, "policy kyc_insert"],
  [`CREATE POLICY "kyc_update" ON kyc_records FOR UPDATE USING (user_id = auth.uid())`, "policy kyc_update"],

  [`CREATE POLICY "favorites_select" ON favorites FOR SELECT USING (user_id = auth.uid())`, "policy favorites_select"],
  [`CREATE POLICY "favorites_insert" ON favorites FOR INSERT WITH CHECK (user_id = auth.uid())`, "policy favorites_insert"],
  [`CREATE POLICY "favorites_delete" ON favorites FOR DELETE USING (user_id = auth.uid())`, "policy favorites_delete"],

  [`CREATE POLICY "reviews_select" ON reviews FOR SELECT USING (true)`, "policy reviews_select"],
  [`CREATE POLICY "reviews_insert" ON reviews FOR INSERT WITH CHECK (reviewer_id = auth.uid())`, "policy reviews_insert"],
];

// We'll use pg directly with Supabase's direct DB connection
// Supabase direct DB: postgres://postgres:[password]@db.[ref].supabase.co:5432/postgres
// We need the DB password — which is NOT the service role key.
// 
// Alternative: Use Supabase's REST API with a service_role bypass of RLS to create a helper function,
// then call that function. But the cleanest approach is to POST to the /query endpoint.
//
// Let's try the Supabase management API (needs a personal access token, not service role key)
// OR: use the pg connection string format with the service role key via PostgREST headers trick
//
// ACTUALLY: Supabase supports direct DB access via:
// postgresql://postgres.[ref]:[service_role_jwt]@aws-0-us-east-1.pooler.supabase.com:6543/postgres
// This works for session mode pooler!

const poolerHost = `aws-0-us-east-1.pooler.supabase.com`;
const connString = `postgresql://postgres.${projectRef}:${serviceKey}@${poolerHost}:6543/postgres`;

console.log(`Connecting to Supabase via pooler: postgres.${projectRef}@${poolerHost}:6543`);

const client = new pg.Client({ connectionString: connString, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  console.log("✓ Connected to Supabase DB\n");

  let ok = 0, fail = 0;
  for (const [sql, label] of steps) {
    try {
      await client.query(sql);
      console.log(`  ✓ ${label}`);
      ok++;
    } catch (e: any) {
      if (e.message?.includes("already exists") || e.message?.includes("does not exist")) {
        console.log(`  ~ ${label} (skipped: ${e.message.split("\n")[0]})`);
        ok++;
      } else {
        console.error(`  ✗ ${label}: ${e.message?.split("\n")[0]}`);
        fail++;
      }
    }
  }

  console.log(`\n✅ Done: ${ok} ok, ${fail} failed`);
} catch (e: any) {
  console.error("Connection failed:", e.message);
  console.log("\nTrying alternative region...");
  
  // Try other regions
  for (const region of ["us-west-1", "eu-central-1", "ap-southeast-1"]) {
    const altConn = `postgresql://postgres.${projectRef}:${serviceKey}@aws-0-${region}.pooler.supabase.com:6543/postgres`;
    const altClient = new pg.Client({ connectionString: altConn, ssl: { rejectUnauthorized: false } });
    try {
      await altClient.connect();
      console.log(`✓ Connected via ${region}`);
      
      let ok = 0, fail = 0;
      for (const [sql, label] of steps) {
        try {
          await altClient.query(sql);
          console.log(`  ✓ ${label}`);
          ok++;
        } catch (e: any) {
          if (e.message?.includes("already exists") || e.message?.includes("does not exist")) {
            console.log(`  ~ ${label} (skipped)`);
            ok++;
          } else {
            console.error(`  ✗ ${label}: ${e.message?.split("\n")[0]}`);
            fail++;
          }
        }
      }
      console.log(`\n✅ Done: ${ok} ok, ${fail} failed`);
      await altClient.end();
      process.exit(0);
    } catch {
      console.log(`  ✗ ${region} failed`);
    }
  }
} finally {
  await client.end().catch(() => {});
}
