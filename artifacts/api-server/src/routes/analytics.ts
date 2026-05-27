import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /analytics/agent
router.get("/analytics/agent", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const { data: listings } = await supabaseAdmin
    .from("properties")
    .select("id, title, views, status, boosted, tier_rank")
    .eq("agent_id", userId)
    .order("views", { ascending: false });

  const all = listings ?? [];
  const total_views = all.reduce((sum, p) => sum + (p.views ?? 0), 0);
  const active_listings = all.filter((p) => p.status === "active").length;
  const boosted_listings = all.filter((p) => p.boosted).length;
  const top_listing = all.length > 0 ? all[0] : null;

  res.json({
    total_views,
    active_listings,
    boosted_listings,
    total_listings: all.length,
    top_listing: top_listing
      ? {
          id: top_listing.id,
          title: top_listing.title,
          views: top_listing.views ?? 0,
          tier_rank: top_listing.tier_rank ?? 0,
        }
      : null,
    listings_performance: all.map((p) => ({
      id: p.id,
      title: p.title,
      views: p.views ?? 0,
      status: p.status,
      boosted: p.boosted ?? false,
      tier_rank: p.tier_rank ?? 0,
    })),
  });
});

// POST /analytics/property/:id/view
router.post("/analytics/property/:id/view", async (req, res) => {
  const { id } = req.params;

  await supabaseAdmin.rpc("increment_property_views", { property_id: id });

  res.json({ ok: true });
});

export default router;
