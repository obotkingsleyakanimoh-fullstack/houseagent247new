/**
 * Add missing columns to existing HouseAgent247 tables
 * Run: pnpm --filter @workspace/scripts run migrate-db
 */

const supabaseUrl = process.env["SUPABASE_URL"]!;
const supabaseServiceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"]!;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required");
}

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
  if (!res.ok && json.error && !json.error.includes("already exists") && !json.error.includes("duplicate column")) {
    console.error(`  ✗ ${label}: ${json.error ?? json.message}`);
    return false;
  }
  console.log(`  ✓ ${label}`);
  return true;
}

async function main() {
  console.log("🔧 Running HouseAgent247 schema migrations...\n");

  const migrations: [string, string][] = [
    // properties — add all potentially missing columns
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT FALSE`, "properties.verified"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS boosted BOOLEAN NOT NULL DEFAULT FALSE`, "properties.boosted"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS tier_rank INTEGER NOT NULL DEFAULT 0`, "properties.tier_rank"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS views INTEGER NOT NULL DEFAULT 0`, "properties.views"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS subscription_level TEXT NOT NULL DEFAULT 'FREE'`, "properties.subscription_level"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ`, "properties.expires_at"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS agent_name TEXT`, "properties.agent_name"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS agent_verified BOOLEAN DEFAULT FALSE`, "properties.agent_verified"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS video_url TEXT`, "properties.video_url"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS lcda TEXT`, "properties.lcda"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS parking INTEGER`, "properties.parking"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS furnished BOOLEAN`, "properties.furnished"],
    [`ALTER TABLE properties ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ`, "properties.updated_at"],
    // profiles — add missing columns
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS subscription_plan TEXT NOT NULL DEFAULT 'FREE'`, "profiles.subscription_plan"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMPTZ`, "profiles.subscription_expires_at"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS subscription_started_at TIMESTAMPTZ`, "profiles.subscription_started_at"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS listings_count INTEGER NOT NULL DEFAULT 0`, "profiles.listings_count"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS agent_bio TEXT`, "profiles.agent_bio"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS agent_verified BOOLEAN NOT NULL DEFAULT FALSE`, "profiles.agent_verified"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS kyc_status TEXT`, "profiles.kyc_status"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT`, "profiles.avatar_url"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone TEXT`, "profiles.phone"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS full_name TEXT`, "profiles.full_name"],
    [`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ`, "profiles.updated_at"],
    // kyc_records — add missing columns
    [`ALTER TABLE kyc_records ADD COLUMN IF NOT EXISTS lcda TEXT`, "kyc_records.lcda"],
    [`ALTER TABLE kyc_records ADD COLUMN IF NOT EXISTS id_image_url TEXT`, "kyc_records.id_image_url"],
    [`ALTER TABLE kyc_records ADD COLUMN IF NOT EXISTS selfie_url TEXT`, "kyc_records.selfie_url"],
    [`ALTER TABLE kyc_records ADD COLUMN IF NOT EXISTS rejection_reason TEXT`, "kyc_records.rejection_reason"],
    [`ALTER TABLE kyc_records ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ`, "kyc_records.updated_at"],
    // reviews
    [`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS reviewer_name TEXT`, "reviews.reviewer_name"],
    // ensure images default
    [`ALTER TABLE properties ALTER COLUMN images SET DEFAULT '{}'`, "properties.images default"],
    // recreate the increment function with correct security
    [
      `CREATE OR REPLACE FUNCTION increment_property_views(property_id UUID)
      RETURNS VOID AS $$
      BEGIN
        UPDATE properties SET views = views + 1 WHERE id = property_id;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER`,
      "increment_property_views function",
    ],
    // handle_new_user trigger
    [
      `CREATE OR REPLACE FUNCTION handle_new_user()
      RETURNS TRIGGER AS $$
      BEGIN
        INSERT INTO public.profiles (id, email, role)
        VALUES (NEW.id, COALESCE(NEW.email, ''), 'renter')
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
  for (const [sql, label] of migrations) {
    const success = await runSql(sql, label);
    if (success) ok++;
    else fail++;
  }

  console.log(`\n✅ Migration complete: ${ok} succeeded, ${fail} failed`);
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
