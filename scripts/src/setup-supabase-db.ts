/**
 * Setup Supabase database tables for HouseAgent247
 * Run: pnpm --filter @workspace/scripts run setup-db
 */
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env["SUPABASE_URL"]!;
const supabaseServiceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"]!;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Run each statement individually via the REST SQL endpoint
const projectRef = supabaseUrl.replace("https://", "").split(".")[0];

async function runSql(query: string, label: string) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supabaseServiceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });
  const json = (await res.json()) as { error?: string; message?: string };
  if (!res.ok && json.error && !json.error.includes("already exists")) {
    console.error(`  ✗ ${label}: ${json.error ?? json.message}`);
    return false;
  }
  console.log(`  ✓ ${label}`);
  return true;
}

async function main() {
  console.log("🔧 Setting up HouseAgent247 Supabase tables...\n");

  const statements: [string, string][] = [
    [
      `CREATE TABLE IF NOT EXISTS profiles (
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
      )`,
      "profiles table",
    ],
    [
      `CREATE TABLE IF NOT EXISTS properties (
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
      )`,
      "properties table",
    ],
    [
      `CREATE TABLE IF NOT EXISTS kyc_records (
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
      )`,
      "kyc_records table",
    ],
    [
      `CREATE TABLE IF NOT EXISTS favorites (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(user_id, property_id)
      )`,
      "favorites table",
    ],
    [
      `CREATE TABLE IF NOT EXISTS reviews (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        agent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        reviewer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        reviewer_name TEXT,
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
      "reviews table",
    ],
    [
      `CREATE OR REPLACE FUNCTION increment_property_views(property_id UUID)
      RETURNS VOID AS $$
      BEGIN
        UPDATE properties SET views = views + 1 WHERE id = property_id;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER`,
      "increment_property_views function",
    ],
    [
      `ALTER TABLE profiles ENABLE ROW LEVEL SECURITY`,
      "RLS: profiles",
    ],
    [
      `ALTER TABLE properties ENABLE ROW LEVEL SECURITY`,
      "RLS: properties",
    ],
    [
      `ALTER TABLE kyc_records ENABLE ROW LEVEL SECURITY`,
      "RLS: kyc_records",
    ],
    [
      `ALTER TABLE favorites ENABLE ROW LEVEL SECURITY`,
      "RLS: favorites",
    ],
    [
      `ALTER TABLE reviews ENABLE ROW LEVEL SECURITY`,
      "RLS: reviews",
    ],
    [
      `DO $$ BEGIN
        DROP POLICY IF EXISTS "profiles_select" ON profiles;
        CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true);
        DROP POLICY IF EXISTS "profiles_insert" ON profiles;
        CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
        DROP POLICY IF EXISTS "profiles_update" ON profiles;
        CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);
      END $$`,
      "profiles RLS policies",
    ],
    [
      `DO $$ BEGIN
        DROP POLICY IF EXISTS "properties_select" ON properties;
        CREATE POLICY "properties_select" ON properties FOR SELECT USING (
          (status = 'active' AND verified = true) OR agent_id = auth.uid()
        );
        DROP POLICY IF EXISTS "properties_insert" ON properties;
        CREATE POLICY "properties_insert" ON properties FOR INSERT WITH CHECK (agent_id = auth.uid());
        DROP POLICY IF EXISTS "properties_update" ON properties;
        CREATE POLICY "properties_update" ON properties FOR UPDATE USING (agent_id = auth.uid());
        DROP POLICY IF EXISTS "properties_delete" ON properties;
        CREATE POLICY "properties_delete" ON properties FOR DELETE USING (agent_id = auth.uid());
      END $$`,
      "properties RLS policies",
    ],
    [
      `DO $$ BEGIN
        DROP POLICY IF EXISTS "kyc_select" ON kyc_records;
        CREATE POLICY "kyc_select" ON kyc_records FOR SELECT USING (user_id = auth.uid());
        DROP POLICY IF EXISTS "kyc_insert" ON kyc_records;
        CREATE POLICY "kyc_insert" ON kyc_records FOR INSERT WITH CHECK (user_id = auth.uid());
        DROP POLICY IF EXISTS "kyc_update" ON kyc_records;
        CREATE POLICY "kyc_update" ON kyc_records FOR UPDATE USING (user_id = auth.uid());
      END $$`,
      "kyc_records RLS policies",
    ],
    [
      `DO $$ BEGIN
        DROP POLICY IF EXISTS "favorites_select" ON favorites;
        CREATE POLICY "favorites_select" ON favorites FOR SELECT USING (user_id = auth.uid());
        DROP POLICY IF EXISTS "favorites_insert" ON favorites;
        CREATE POLICY "favorites_insert" ON favorites FOR INSERT WITH CHECK (user_id = auth.uid());
        DROP POLICY IF EXISTS "favorites_delete" ON favorites;
        CREATE POLICY "favorites_delete" ON favorites FOR DELETE USING (user_id = auth.uid());
      END $$`,
      "favorites RLS policies",
    ],
    [
      `DO $$ BEGIN
        DROP POLICY IF EXISTS "reviews_select" ON reviews;
        CREATE POLICY "reviews_select" ON reviews FOR SELECT USING (true);
        DROP POLICY IF EXISTS "reviews_insert" ON reviews;
        CREATE POLICY "reviews_insert" ON reviews FOR INSERT WITH CHECK (reviewer_id = auth.uid());
      END $$`,
      "reviews RLS policies",
    ],
    [
      `-- Auto-create profile on signup
      CREATE OR REPLACE FUNCTION handle_new_user()
      RETURNS TRIGGER AS $$
      BEGIN
        INSERT INTO public.profiles (id, email, role)
        VALUES (NEW.id, NEW.email, 'renter')
        ON CONFLICT (id) DO NOTHING;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER`,
      "handle_new_user function",
    ],
    [
      `DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
      CREATE TRIGGER on_auth_user_created
        AFTER INSERT ON auth.users
        FOR EACH ROW EXECUTE FUNCTION handle_new_user()`,
      "on_auth_user_created trigger",
    ],
  ];

  let ok = 0;
  let fail = 0;
  for (const [sql, label] of statements) {
    const success = await runSql(sql, label);
    if (success) ok++;
    else fail++;
  }

  console.log(`\n✅ Done: ${ok} succeeded, ${fail} failed`);
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
