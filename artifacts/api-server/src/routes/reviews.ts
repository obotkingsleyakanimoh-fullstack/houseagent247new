import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /reviews/agent/:agentId — reviews for agent's properties
router.get("/reviews/agent/:agentId", async (req, res) => {
  const { agentId } = req.params;

  // Get all properties owned by this agent
  const { data: props } = await supabaseAdmin
    .from("properties")
    .select("id")
    .eq("user_id", agentId);

  if (!props?.length) {
    res.json([]);
    return;
  }

  const propIds = props.map((p) => p.id);

  const { data: reviews, error } = await supabaseAdmin
    .from("reviews")
    .select("*, profiles!reviewer_id(full_name)")
    .in("property_id", propIds)
    .order("created_at", { ascending: false });

  if (error) {
    res.status(500).json({ error: "Failed to fetch reviews" });
    return;
  }

  const mapped = (reviews ?? []).map((r: any) => ({
    id: r.id,
    agent_id: agentId,
    reviewer_id: r.reviewer_id,
    reviewer_name: r.profiles?.full_name ?? null,
    rating: r.rating,
    comment: r.comment ?? null,
    created_at: r.created_at,
  }));

  res.json(mapped);
});

// POST /reviews
router.post("/reviews", requireAuth, async (req: AuthRequest, res) => {
  const { agent_id, rating, comment } = req.body;

  if (!agent_id || !rating || rating < 1 || rating > 5) {
    res.status(400).json({ error: "agent_id and rating (1-5) are required" });
    return;
  }

  // Find a property from this agent to attach the review to
  const { data: prop } = await supabaseAdmin
    .from("properties")
    .select("id")
    .eq("user_id", agent_id)
    .limit(1)
    .maybeSingle();

  const { data: reviewer } = await supabaseAdmin
    .from("profiles")
    .select("full_name")
    .eq("id", req.userId!)
    .single();

  const { data, error } = await supabaseAdmin
    .from("reviews")
    .insert({
      property_id: prop?.id ?? null,
      reviewer_id: req.userId!,
      rating,
      comment: comment ?? null,
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: "Failed to submit review" });
    return;
  }

  res.status(201).json({
    id: data.id,
    agent_id,
    reviewer_id: data.reviewer_id,
    reviewer_name: reviewer?.full_name ?? null,
    rating: data.rating,
    comment: data.comment,
    created_at: data.created_at,
  });
});

export default router;
