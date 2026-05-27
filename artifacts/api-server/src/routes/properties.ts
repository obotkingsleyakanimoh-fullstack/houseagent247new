import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, optionalAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /properties/featured
router.get("/properties/featured", async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*")
    .eq("status", "active")
    .eq("verified", true)
    .eq("boosted", true)
    .order("tier_rank", { ascending: false })
    .limit(8);

  if (error) {
    req.log.error(error);
    res.status(500).json({ error: "Failed to fetch featured properties" });
    return;
  }
  res.json(data ?? []);
});

// GET /properties
router.get("/properties", async (req, res) => {
  const {
    state,
    lga,
    type,
    purpose,
    min_price,
    max_price,
    bedrooms,
    search,
    page = "1",
    limit = "20",
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  let query = supabaseAdmin
    .from("properties")
    .select("*", { count: "exact" })
    .eq("status", "active")
    .eq("verified", true);

  if (state) query = query.ilike("state", state);
  if (lga) query = query.ilike("lga", lga);
  if (type) query = query.ilike("type", type);
  if (purpose) query = query.ilike("purpose", purpose);
  if (min_price) query = query.gte("price_naira", parseInt(min_price));
  if (max_price) query = query.lte("price_naira", parseInt(max_price));
  if (bedrooms) query = query.eq("bedrooms", parseInt(bedrooms));
  if (search) {
    query = query.or(
      `title.ilike.%${search}%,description.ilike.%${search}%,address.ilike.%${search}%,state.ilike.%${search}%,lga.ilike.%${search}%`
    );
  }

  const { data, error, count } = await query
    .order("tier_rank", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limitNum - 1);

  if (error) {
    req.log.error(error);
    res.status(500).json({ error: "Failed to fetch properties" });
    return;
  }

  res.json({
    properties: data ?? [],
    total: count ?? 0,
    page: pageNum,
    limit: limitNum,
  });
});

// GET /properties/:id
router.get("/properties/:id", async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*")
    .eq("id", req.params.id)
    .single();

  if (error || !data) {
    res.status(404).json({ error: "Property not found" });
    return;
  }
  res.json(data);
});

// GET /properties/:id/unlock — requires auth + subscription
router.get("/properties/:id/unlock", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  // Check subscription
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("subscription_plan, subscription_expires_at")
    .eq("id", userId)
    .single();

  const hasSub =
    profile?.subscription_plan &&
    profile.subscription_plan !== "FREE" &&
    profile.subscription_expires_at &&
    new Date(profile.subscription_expires_at) > new Date();

  if (!hasSub) {
    res.status(402).json({ error: "Active subscription required to view contact details" });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*, profiles!agent_id(phone, full_name)")
    .eq("id", req.params.id)
    .single();

  if (error || !data) {
    res.status(404).json({ error: "Property not found" });
    return;
  }

  const profile2 = (data as any).profiles;
  res.json({
    ...data,
    full_address: data.address,
    agent_phone: profile2?.phone ?? "",
    agent_whatsapp: profile2?.phone ?? null,
    agent_name: profile2?.full_name ?? data.agent_name,
  });
});

// GET /agent/properties — agent's own listings
router.get("/agent/properties", requireAuth, async (req: AuthRequest, res) => {
  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*")
    .eq("agent_id", req.userId!)
    .order("created_at", { ascending: false });

  if (error) {
    res.status(500).json({ error: "Failed to fetch listings" });
    return;
  }
  res.json(data ?? []);
});

// POST /agent/properties
router.post("/agent/properties", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  // Check KYC
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("kyc_status, subscription_plan, subscription_expires_at, listings_count")
    .eq("id", userId)
    .single();

  if (!profile || profile.kyc_status !== "approved") {
    res.status(403).json({ error: "KYC verification required before listing properties" });
    return;
  }

  // Listings limits by plan
  const limits: Record<string, number> = {
    FREE: 1,
    STANDARD: 5,
    PREMIUM: 15,
    ELITE: 999,
  };
  const plan = profile.subscription_plan ?? "FREE";
  const limit = limits[plan] ?? 1;
  const used = profile.listings_count ?? 0;

  if (used >= limit) {
    res.status(403).json({
      error: `Listing limit reached for your ${plan} plan (${limit} listing${limit === 1 ? "" : "s"})`,
    });
    return;
  }

  const {
    title, description, price_naira, state, lga, lcda, address,
    bedrooms, bathrooms, parking, furnished, type, purpose, images, video_url,
  } = req.body;

  // Get agent name
  const { data: agentProfile } = await supabaseAdmin
    .from("profiles")
    .select("full_name, agent_verified, subscription_plan, subscription_expires_at")
    .eq("id", userId)
    .single();

  const subActive =
    agentProfile?.subscription_expires_at &&
    new Date(agentProfile.subscription_expires_at) > new Date();
  const subPlan = subActive ? (agentProfile?.subscription_plan ?? "FREE") : "FREE";

  const tierMap: Record<string, number> = { FREE: 0, STANDARD: 1, PREMIUM: 2, ELITE: 3 };

  const { data, error } = await supabaseAdmin
    .from("properties")
    .insert({
      title, description, price_naira, state, lga, lcda, address,
      bedrooms, bathrooms, parking, furnished, type, purpose,
      images: images ?? [],
      video_url: video_url ?? null,
      agent_id: userId,
      agent_name: agentProfile?.full_name ?? null,
      agent_verified: agentProfile?.agent_verified ?? false,
      status: "pending",
      verified: false,
      boosted: subPlan !== "FREE",
      tier_rank: tierMap[subPlan] ?? 0,
      subscription_level: subPlan,
      views: 0,
    })
    .select()
    .single();

  if (error) {
    req.log.error(error);
    res.status(500).json({ error: "Failed to create listing" });
    return;
  }

  // Increment listings_count
  await supabaseAdmin
    .from("profiles")
    .update({ listings_count: (profile.listings_count ?? 0) + 1 })
    .eq("id", userId);

  res.status(201).json(data);
});

// PATCH /agent/properties/:id
router.patch("/agent/properties/:id", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { id } = req.params;

  const { data: existing } = await supabaseAdmin
    .from("properties")
    .select("agent_id")
    .eq("id", id)
    .single();

  if (!existing || existing.agent_id !== userId) {
    res.status(404).json({ error: "Property not found or unauthorized" });
    return;
  }

  const allowedFields = [
    "title", "description", "price_naira", "state", "lga", "lcda", "address",
    "bedrooms", "bathrooms", "parking", "furnished", "type", "purpose",
    "images", "video_url", "status",
  ];
  const updates: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  updates.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from("properties")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: "Failed to update property" });
    return;
  }
  res.json(data);
});

// DELETE /agent/properties/:id
router.delete("/agent/properties/:id", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { id } = req.params;

  const { data: existing } = await supabaseAdmin
    .from("properties")
    .select("agent_id")
    .eq("id", id)
    .single();

  if (!existing || existing.agent_id !== userId) {
    res.status(404).json({ error: "Property not found or unauthorized" });
    return;
  }

  const { error } = await supabaseAdmin.from("properties").delete().eq("id", id);
  if (error) {
    res.status(500).json({ error: "Failed to delete property" });
    return;
  }

  // Decrement count
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("listings_count")
    .eq("id", userId)
    .single();
  if (profile && (profile.listings_count ?? 0) > 0) {
    await supabaseAdmin
      .from("profiles")
      .update({ listings_count: (profile.listings_count ?? 1) - 1 })
      .eq("id", userId);
  }

  res.status(204).send();
});

export default router;
