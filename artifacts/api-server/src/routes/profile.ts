import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

function mapProfile(p: any, sub: any) {
  return {
    id: p.id,
    email: p.email ?? "",
    full_name: p.full_name ?? null,
    phone: p.phone ?? null,
    avatar_url: p.avatar_url ?? null,
    agent_bio: p.bio ?? null,
    agent_verified: p.is_verified_agent ?? false,
    role: p.role ?? "renter",
    kyc_status: p.kyc_verified ? "approved" : null,
    subscription_plan: sub?.plan ?? "FREE",
    subscription_expires_at: sub?.expires_at ?? null,
    listings_count: sub?.listings_used ?? 0,
    created_at: p.created_at ?? new Date().toISOString(),
  };
}

// GET /profile
router.get("/profile", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const [profileRes, subRes] = await Promise.all([
    supabaseAdmin.from("profiles").select("*").eq("id", userId).single(),
    supabaseAdmin
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (profileRes.error || !profileRes.data) {
    // Auto-create profile
    const { data: created, error: createErr } = await supabaseAdmin
      .from("profiles")
      .insert({ id: userId, email: req.userEmail ?? "", role: "renter" })
      .select()
      .single();

    if (createErr) {
      req.log.error(createErr);
      res.status(500).json({ error: "Failed to load profile" });
      return;
    }
    res.json(mapProfile(created, null));
    return;
  }

  res.json(mapProfile(profileRes.data, subRes.data));
});

// PATCH /profile
router.patch("/profile", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { full_name, phone, agent_bio, avatar_url } = req.body;

  const updates: Record<string, unknown> = {};
  if (full_name !== undefined) updates.full_name = full_name;
  if (phone !== undefined) updates.phone = phone;
  if (agent_bio !== undefined) updates.bio = agent_bio;
  if (avatar_url !== undefined) updates.avatar_url = avatar_url;

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .upsert({ id: userId, email: req.userEmail ?? "", role: "renter", ...updates })
    .select()
    .single();

  if (error) {
    req.log.error(error);
    res.status(500).json({ error: "Failed to update profile" });
    return;
  }

  const { data: sub } = await supabaseAdmin
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  res.json(mapProfile(data, sub));
});

export default router;
