import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /analytics/agent
router.get("/analytics/agent", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const { data: listings } = await supabaseAdmin
    .from("properties")
    .select("id, title, views, is_active, is_boosted, priority_level")
    .eq("user_id", userId)
    .order("views", { ascending: false });

  const all = listings ?? [];
  const total_views = all.reduce((sum, p) => sum + (p.views ?? 0), 0);
  const active = all.filter((p) => p.is_active);
  const boosted = all.filter((p) => p.is_boosted);
  const top = all[0] ?? null;

  res.json({
    total_views,
    active_listings: active.length,
    boosted_listings: boosted.length,
    total_listings: all.length,
    top_listing: top ? { id: top.id, title: top.title, views: top.views ?? 0, tier_rank: top.priority_level ?? 0 } : null,
    listings_performance: all.map((p) => ({
      id: p.id, title: p.title, views: p.views ?? 0,
      status: p.is_active ? "active" : "pending",
      boosted: p.is_boosted ?? false, tier_rank: p.priority_level ?? 0,
    })),
  });
});

// POST /analytics/property/:id/view
router.post("/analytics/property/:id/view", async (req, res) => {
  const { id } = req.params;

  await supabaseAdmin
    .from("properties")
    .update({ views: supabaseAdmin.rpc("increment_property_views", { property_id: id }) as any })
    .eq("id", id);

  // Simple increment using raw update
  const { data: prop } = await supabaseAdmin
    .from("properties")
    .select("views")
    .eq("id", id)
    .single();

  if (prop) {
    await supabaseAdmin
      .from("properties")
      .update({ views: (prop.views ?? 0) + 1 })
      .eq("id", id);
  }

  res.json({ ok: true });
});

export default router;
