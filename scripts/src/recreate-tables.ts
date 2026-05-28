/**
 * Drop and recreate all HouseAgent247 tables with full schema
 * Uses PostgREST RPC — requires a custom exec_sql function or direct API
 */
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env["SUPABASE_URL"]!;
const supabaseServiceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"]!;

if (!supabaseUrl || !supabaseServiceKey) throw new Error("Missing env vars");

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Step 1: check what columns properties actually has
const res1 = await fetch(`${supabaseUrl}/rest/v1/properties?select=*&limit=1`, {
  headers: { apikey: supabaseServiceKey, Authorization: `Bearer ${supabaseServiceKey}` },
});
const rows = await res1.json() as any[];
if (Array.isArray(rows) && rows.length > 0) {
  console.log("Existing columns:", Object.keys(rows[0]));
} else {
  // Table is empty - check schema via RPC
  console.log("Table is empty, trying schema check...");
  // Use supabase rpc to run a query
  const schemaRes = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_ddl`, {
    method: "POST",
    headers: {
      apikey: supabaseServiceKey,
      Authorization: `Bearer ${supabaseServiceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ sql: "SELECT column_name FROM information_schema.columns WHERE table_name='properties' ORDER BY ordinal_position" }),
  });
  console.log("Schema check status:", schemaRes.status);
}

// Step 2: Create the exec_ddl function if it doesn't exist
const createFuncRes = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_ddl`, {
  method: "POST",
  headers: {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  },
  body: JSON.stringify({ sql: "SELECT 1" }),
});
console.log("exec_ddl check:", createFuncRes.status, await createFuncRes.text());

// Step 3: Use pg connection via DATABASE_URL if available  
const dbUrl = process.env["DATABASE_URL"];
if (dbUrl) {
  console.log("DATABASE_URL available, using direct pg connection");
}

// Since we can't run arbitrary DDL via PostgREST without a custom function,
// let's try using supabase's built-in schema editor approach:
// We'll insert a dummy record to find what columns exist
const testInsert = await supabase.from("properties").insert({
  title: "__test__",
  price_naira: 1,
  state: "test",
  lga: "test",
  address: "test",
  bedrooms: 0,
  bathrooms: 0,
  type: "test",
  purpose: "test",
  agent_id: "00000000-0000-0000-0000-000000000000",
  images: [],
  verified: false,
  boosted: false,
  tier_rank: 0,
  views: 0,
  subscription_level: "FREE",
  status: "pending",
}).select();

console.log("Test insert result:", JSON.stringify(testInsert.error ?? "OK"));
if (testInsert.error) {
  console.log("Missing fields detected:", testInsert.error.message);
}
