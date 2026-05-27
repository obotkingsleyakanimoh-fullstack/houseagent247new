import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /reviews/agent/:agentId
router.get("/reviews/agent/:agentId", async (req, res) => {
  const { agentId } = req.params;

  const { data, error } = await supabaseAdmin
    .from("reviews")
    .select("*, profiles!reviewer_id(full_name)")
    .eq("agent_id", agentId)
    .order("created_at", { ascending: false });

  if (error) {
    res.status(500).json({ error: "Failed to fetch reviews" });
    return;
  }

  const reviews = (data ?? []).map((r: any) => ({
    ...r,
    reviewer_name: r.profiles?.full_name ?? null,
    profiles: undefined,
  }));

  res.json(reviews);
});

// POST /reviews
router.post("/reviews", requireAuth, async (req: AuthRequest, res) => {
  const { agent_id, rating, comment } = req.body;

  if (!agent_id || !rating || rating < 1 || rating > 5) {
    res.status(400).json({ error: "agent_id and rating (1-5) are required" });
    return;
  }

  const { data: reviewer } = await supabaseAdmin
    .from("profiles")
    .select("full_name")
    .eq("id", req.userId!)
    .single();

  const { data, error } = await supabaseAdmin
    .from("reviews")
    .insert({
      agent_id,
      reviewer_id: req.userId!,
      reviewer_name: reviewer?.full_name ?? null,
      rating,
      comment: comment ?? null,
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: "Failed to submit review" });
    return;
  }

  res.status(201).json(data);
});

export default router;
