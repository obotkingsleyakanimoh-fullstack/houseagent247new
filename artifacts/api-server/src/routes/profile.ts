import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /profile
router.get("/profile", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error || !data) {
    // Auto-create profile if not found
    const { data: created, error: createErr } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: userId,
        email: req.userEmail ?? "",
        role: "renter",
        agent_verified: false,
        listings_count: 0,
      })
      .select()
      .single();

    if (createErr) {
      res.status(500).json({ error: "Failed to load profile" });
      return;
    }
    res.json(created);
    return;
  }

  res.json(data);
});

// PATCH /profile
router.patch("/profile", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { full_name, phone, agent_bio, avatar_url } = req.body;

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (full_name !== undefined) updates.full_name = full_name;
  if (phone !== undefined) updates.phone = phone;
  if (agent_bio !== undefined) updates.agent_bio = agent_bio;
  if (avatar_url !== undefined) updates.avatar_url = avatar_url;

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .upsert({ id: userId, email: req.userEmail ?? "", ...updates })
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: "Failed to update profile" });
    return;
  }
  res.json(data);
});

export default router;
