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
router.get("/admin/stats", requireAuth, requireAdmin, async (_req, res) => {
  const [users, agents, listings, kyc, subs] = await Promise.all([
    supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "agent"),
    supabaseAdmin.from("properties").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("kyc_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabaseAdmin.from("subscriptions").select("id", { count: "exact", head: true }).gt("expires_at", new Date().toISOString()),
  ]);

  res.json({
    total_users: users.count ?? 0,
    total_agents: agents.count ?? 0,
    total_listings: listings.count ?? 0,
    pending_kyc: kyc.count ?? 0,
    active_subscriptions: subs.count ?? 0,
    revenue_naira: 0,
  });
});

// GET /admin/kyc
router.get("/admin/kyc", requireAuth, requireAdmin, async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from("kyc_requests")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  if (error) { res.status(500).json({ error: "Failed" }); return; }

  const mapped = (data ?? []).map((k: any) => ({
    id: k.id, user_id: k.user_id, full_name: k.full_name, dob: k.dob,
    phone: k.phone, state: k.state, lga: k.lga, lcda: null, address: k.address,
    id_type: k.id_type, id_image_url: k.document_url, selfie_url: k.selfie_url,
    status: k.status, rejection_reason: null,
    created_at: k.created_at, updated_at: k.reviewed_at,
  }));
  res.json(mapped);
});

// PATCH /admin/kyc/:id
router.patch("/admin/kyc/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { status, rejection_reason } = req.body;

  if (!["approved", "rejected"].includes(status)) {
    res.status(400).json({ error: "Status must be approved or rejected" });
    return;
  }

  const { data: kyc, error } = await supabaseAdmin
    .from("kyc_requests")
    .update({ status, reviewed_by: req.userId!, reviewed_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error || !kyc) { res.status(404).json({ error: "Not found" }); return; }

  if (status === "approved") {
    await supabaseAdmin.from("profiles").update({
      kyc_verified: true, is_verified_agent: true, role: "agent",
    }).eq("id", kyc.user_id);
  }

  res.json({
    id: kyc.id, user_id: kyc.user_id, full_name: kyc.full_name, dob: kyc.dob,
    phone: kyc.phone, state: kyc.state, lga: kyc.lga, lcda: null, address: kyc.address,
    id_type: kyc.id_type, id_image_url: kyc.document_url, selfie_url: kyc.selfie_url,
    status: kyc.status, rejection_reason: rejection_reason ?? null,
    created_at: kyc.created_at, updated_at: kyc.reviewed_at,
  });
});

// GET /admin/properties
router.get("/admin/properties", requireAuth, requireAdmin, async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) { res.status(500).json({ error: "Failed" }); return; }

  const ids = (data ?? []).map((p: any) => p.id);
  const { data: imgs } = await supabaseAdmin.from("property_images").select("property_id, image_url").in("property_id", ids);
  const imageMap: Record<string, string[]> = {};
  for (const img of imgs ?? []) {
    if (!imageMap[img.property_id]) imageMap[img.property_id] = [];
    imageMap[img.property_id].push(img.image_url);
  }

  const mapped = (data ?? []).map((p: any) => ({
    id: p.id, title: p.title, description: p.description,
    price_naira: Math.round(Number(p.price) || 0),
    state: p.state, lga: p.lga, lcda: p.lcda, address: p.address,
    bedrooms: p.bedrooms, bathrooms: p.bathrooms,
    type: p.property_type, purpose: p.status,
    status: p.is_active ? "active" : "pending",
    agent_id: p.user_id, agent_name: null, agent_verified: false,
    images: imageMap[p.id] ?? [], video_url: p.video_url,
    views: p.views ?? 0, boosted: p.is_boosted ?? false,
    tier_rank: p.priority_level ?? 0, verified: p.is_active ?? false,
    subscription_level: "FREE", expires_at: p.expires_at,
    created_at: p.created_at, updated_at: null,
  }));
  res.json(mapped);
});

// PATCH /admin/properties/:id/verify
router.patch("/admin/properties/:id/verify", requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { verified } = req.body;

  const { data, error } = await supabaseAdmin
    .from("properties")
    .update({ is_active: verified === true })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) { res.status(404).json({ error: "Not found" }); return; }

  res.json({
    id: data.id, title: data.title, description: data.description,
    price_naira: Math.round(Number(data.price) || 0),
    state: data.state, lga: data.lga, lcda: data.lcda, address: data.address,
    bedrooms: data.bedrooms, bathrooms: data.bathrooms,
    type: data.property_type, purpose: data.status,
    status: data.is_active ? "active" : "pending",
    agent_id: data.user_id, agent_name: null, agent_verified: false,
    images: [], video_url: data.video_url,
    views: data.views ?? 0, boosted: data.is_boosted ?? false,
    tier_rank: data.priority_level ?? 0, verified: data.is_active ?? false,
    subscription_level: "FREE", expires_at: data.expires_at,
    created_at: data.created_at, updated_at: null,
  });
});

// GET /admin/users
router.get("/admin/users", requireAuth, requireAdmin, async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id, email, full_name, role, kyc_verified, is_verified_agent, created_at")
    .order("created_at", { ascending: false });

  if (error) { res.status(500).json({ error: "Failed" }); return; }

  const mapped = (data ?? []).map((p: any) => ({
    id: p.id, email: p.email, full_name: p.full_name, role: p.role,
    kyc_status: p.kyc_verified ? "approved" : null,
    subscription_plan: null, agent_verified: p.is_verified_agent ?? false,
    created_at: p.created_at,
  }));
  res.json(mapped);
});

export default router;
