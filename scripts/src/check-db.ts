import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env["SUPABASE_URL"]!;
const supabaseServiceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"]!;

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Check columns via information_schema through PostgREST
const { data: cols, error: colsErr } = await supabase
  .from("properties")
  .select("id")
  .limit(1);

console.log("Properties query:", JSON.stringify({ cols, colsErr }));

// Try a raw select to see what columns exist
const { data: d2, error: e2 } = await (supabase as any)
  .rpc("get_columns", {})
  .catch(() => ({ data: null, error: "rpc not available" }));
console.log("RPC:", JSON.stringify({ d2, e2 }));

// Direct fetch to PostgREST
const res = await fetch(`${supabaseUrl}/rest/v1/properties?select=*&limit=1`, {
  headers: {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
  },
});
const text = await res.text();
console.log("Direct fetch status:", res.status, text.slice(0, 500));
