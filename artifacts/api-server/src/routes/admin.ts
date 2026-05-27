import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

async function requireAdmin(req: AuthRequest, res: any, next: any) {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", req.userId!)
    .single();

  if (!data || data.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}

// GET /admin/stats
router.get("/admin/stats", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const [usersRes, agentsRes, listingsRes, kycRes, subsRes] = await Promise.all([
    supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "agent"),
    supabaseAdmin.from("properties").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("kyc_records").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabaseAdmin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .neq("subscription_plan", "FREE")
      .not("subscription_expires_at", "is", null)
      .gt("subscription_expires_at", new Date().toISOString()),
  ]);

  res.json({
    total_users: usersRes.count ?? 0,
    total_agents: agentsRes.count ?? 0,
    total_listings: listingsRes.count ?? 0,
    pending_kyc: kycRes.count ?? 0,
    active_subscriptions: subsRes.count ?? 0,
    revenue_naira: 0,
  });
});

// GET /admin/kyc
router.get("/admin/kyc", requireAuth, requireAdmin, async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from("kyc_records")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  if (error) {
    res.status(500).json({ error: "Failed to fetch KYC requests" });
    return;
  }
  res.json(data ?? []);
});

// PATCH /admin/kyc/:id
router.patch("/admin/kyc/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { status, rejection_reason } = req.body;

  if (!status || !["approved", "rejected"].includes(status)) {
    res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
    return;
  }

  const { data: kyc, error } = await supabaseAdmin
    .from("kyc_records")
    .update({
      status,
      rejection_reason: rejection_reason ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error || !kyc) {
    res.status(404).json({ error: "KYC record not found" });
    return;
  }

  // Update profile
  await supabaseAdmin
    .from("profiles")
    .update({
      kyc_status: status,
      ...(status === "approved" ? { agent_verified: true, role: "agent" } : {}),
    })
    .eq("id", kyc.user_id);

  // Update agent_verified on all their properties
  if (status === "approved") {
    await supabaseAdmin
      .from("properties")
      .update({ agent_verified: true })
      .eq("agent_id", kyc.user_id);
  }

  res.json(kyc);
});

// GET /admin/properties
router.get("/admin/properties", requireAuth, requireAdmin, async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    res.status(500).json({ error: "Failed to fetch properties" });
    return;
  }
  res.json(data ?? []);
});

// PATCH /admin/properties/:id/verify
router.patch("/admin/properties/:id/verify", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { verified } = req.body;

  const { data, error } = await supabaseAdmin
    .from("properties")
    .update({
      verified: verified === true,
      status: verified === true ? "active" : "rejected",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    res.status(404).json({ error: "Property not found" });
    return;
  }
  res.json(data);
});

// GET /admin/users
router.get("/admin/users", requireAuth, requireAdmin, async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id, email, full_name, role, kyc_status, subscription_plan, agent_verified, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    res.status(500).json({ error: "Failed to fetch users" });
    return;
  }
  res.json(data ?? []);
});

export default router;
