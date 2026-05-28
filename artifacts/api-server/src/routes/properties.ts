import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, optionalAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// Map DB row to API Property shape
function mapProperty(p: any) {
  return {
    id: p.id,
    title: p.title,
    description: p.description ?? null,
    price_naira: Math.round(Number(p.price) || 0),
    state: p.state ?? "",
    lga: p.lga ?? "",
    lcda: p.lcda ?? null,
    address: p.hidden_address ? `${p.state}, ${p.lga}` : (p.address ?? ""),
    bedrooms: p.bedrooms ?? 0,
    bathrooms: p.bathrooms ?? 0,
    parking: null,
    furnished: null,
    type: p.property_type ?? "",
    purpose: p.status === "rent" ? "rent" : "sale",
    status: p.is_active ? "active" : "pending",
    agent_id: p.user_id ?? "",
    agent_name: p._profile?.full_name ?? null,
    agent_verified: p._profile?.is_verified_agent ?? false,
    images: p._images ?? [],
    video_url: p.video_url ?? null,
    views: p.views ?? 0,
    boosted: p.is_boosted ?? false,
    tier_rank: p.priority_level ?? 0,
    verified: p.is_active ?? false,
    subscription_level: p._sub_plan ?? "FREE",
    expires_at: p.expires_at ?? null,
    created_at: p.created_at ?? new Date().toISOString(),
    updated_at: null,
  };
}

async function enrichProperties(rows: any[]) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const userIds = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];

  const [imagesRes, profilesRes] = await Promise.all([
    supabaseAdmin.from("property_images").select("property_id, image_url").in("property_id", ids),
    supabaseAdmin.from("profiles").select("id, full_name, is_verified_agent, role").in("id", userIds),
  ]);

  const imageMap: Record<string, string[]> = {};
  for (const img of imagesRes.data ?? []) {
    if (!imageMap[img.property_id]) imageMap[img.property_id] = [];
    imageMap[img.property_id].push(img.image_url);
  }

  const profileMap: Record<string, any> = {};
  for (const p of profilesRes.data ?? []) {
    profileMap[p.id] = p;
  }

  return rows.map((p) => mapProperty({
    ...p,
    _images: imageMap[p.id] ?? [],
    _profile: profileMap[p.user_id] ?? null,
  }));
}

// GET /properties/featured
router.get("/properties/featured", async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*")
    .eq("is_active", true)
    .eq("is_boosted", true)
    .order("views", { ascending: false })
    .limit(8);

  if (error) {
    req.log.error(error);
    res.status(500).json({ error: "Failed to fetch featured properties" });
    return;
  }

  const enriched = await enrichProperties(data ?? []);
  res.json(enriched);
});

// GET /properties
router.get("/properties", async (req, res) => {
  const {
    state, lga, type, purpose, min_price, max_price, bedrooms, search,
    page = "1", limit = "20",
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  let query = supabaseAdmin
    .from("properties")
    .select("*", { count: "exact" })
    .eq("is_active", true);

  if (state) query = query.ilike("state", state);
  if (lga) query = query.ilike("lga", lga);
  if (type) query = query.ilike("property_type", type);
  if (min_price) query = query.gte("price", parseInt(min_price));
  if (max_price) query = query.lte("price", parseInt(max_price));
  if (bedrooms) query = query.eq("bedrooms", parseInt(bedrooms));
  if (search) {
    query = query.or(
      `title.ilike.%${search}%,description.ilike.%${search}%,address.ilike.%${search}%,state.ilike.%${search}%,lga.ilike.%${search}%`
    );
  }

  const { data, error, count } = await query
    .order("is_boosted", { ascending: false })
    .order("views", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limitNum - 1);

  if (error) {
    req.log.error(error);
    res.status(500).json({ error: "Failed to fetch properties" });
    return;
  }

  const enriched = await enrichProperties(data ?? []);
  res.json({ properties: enriched, total: count ?? 0, page: pageNum, limit: limitNum });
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

  const [enriched] = await enrichProperties([data]);
  res.json(enriched);
});

// GET /properties/:id/unlock
router.get("/properties/:id/unlock", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const { data: sub } = await supabaseAdmin
    .from("subscriptions")
    .select("plan, expires_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const hasSub = sub && sub.plan !== "FREE" && sub.expires_at && new Date(sub.expires_at) > new Date();
  if (!hasSub) {
    res.status(402).json({ error: "Active subscription required to view contact details" });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*")
    .eq("id", req.params.id)
    .single();

  if (error || !data) {
    res.status(404).json({ error: "Property not found" });
    return;
  }

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("full_name, phone")
    .eq("id", data.user_id)
    .single();

  const { data: images } = await supabaseAdmin
    .from("property_images")
    .select("image_url")
    .eq("property_id", data.id);

  res.json({
    id: data.id,
    title: data.title,
    description: data.description,
    price_naira: Math.round(Number(data.price) || 0),
    state: data.state,
    lga: data.lga,
    lcda: data.lcda,
    address: data.address,
    full_address: data.address,
    agent_phone: profile?.phone ?? "",
    agent_whatsapp: profile?.phone ?? null,
    agent_name: profile?.full_name ?? null,
    bedrooms: data.bedrooms,
    bathrooms: data.bathrooms,
    type: data.property_type,
    purpose: data.status,
    images: (images ?? []).map((i: any) => i.image_url),
    video_url: data.video_url,
    latitude: data.latitude,
    longitude: data.longitude,
  });
});

// GET /agent/properties
router.get("/agent/properties", requireAuth, async (req: AuthRequest, res) => {
  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("*")
    .eq("user_id", req.userId!)
    .order("created_at", { ascending: false });

  if (error) {
    res.status(500).json({ error: "Failed to fetch listings" });
    return;
  }

  const enriched = await enrichProperties(data ?? []);
  res.json(enriched);
});

// POST /agent/properties
router.post("/agent/properties", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("kyc_verified, role")
    .eq("id", userId)
    .single();

  if (!profile?.kyc_verified) {
    res.status(403).json({ error: "KYC verification required before listing properties" });
    return;
  }

  const { data: sub } = await supabaseAdmin
    .from("subscriptions")
    .select("id, listing_limit, listings_used, plan, expires_at, priority_level, can_boost")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const subActive = sub?.expires_at && new Date(sub.expires_at) > new Date();
  const limit = subActive ? (sub?.listing_limit ?? 1) : 1;
  const used = sub?.listings_used ?? 0;

  if (used >= limit) {
    res.status(403).json({ error: `Listing limit reached for your plan (${limit} listing${limit === 1 ? "" : "s"})` });
    return;
  }

  const {
    title, description, price_naira, state, lga, lcda, address,
    bedrooms, bathrooms, type, purpose, images, video_url,
  } = req.body;

  const { data: prop, error: propErr } = await supabaseAdmin
    .from("properties")
    .insert({
      title, description, price: price_naira,
      state, lga, lcda: lcda ?? null, address,
      bedrooms, bathrooms,
      property_type: type,
      status: purpose ?? "sale",
      user_id: userId,
      video_url: video_url ?? null,
      is_active: false,
      is_boosted: subActive && (sub?.can_boost ?? false),
      views: 0,
      priority_level: subActive ? (sub?.priority_level ?? 0) : 0,
    })
    .select()
    .single();

  if (propErr || !prop) {
    req.log.error(propErr);
    res.status(500).json({ error: "Failed to create listing" });
    return;
  }

  // Insert images
  if (images?.length) {
    await supabaseAdmin.from("property_images").insert(
      images.map((url: string) => ({ property_id: prop.id, image_url: url }))
    );
  }

  // Update listings_used
  if (sub) {
    await supabaseAdmin
      .from("subscriptions")
      .update({ listings_used: used + 1 })
      .eq("id", sub.id);
  }

  const [enriched] = await enrichProperties([prop]);
  res.status(201).json(enriched);
});

// PATCH /agent/properties/:id
router.patch("/agent/properties/:id", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { id } = req.params;

  const { data: existing } = await supabaseAdmin
    .from("properties")
    .select("user_id")
    .eq("id", id)
    .single();

  if (!existing || existing.user_id !== userId) {
    res.status(404).json({ error: "Property not found or unauthorized" });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (req.body.title !== undefined) updates.title = req.body.title;
  if (req.body.description !== undefined) updates.description = req.body.description;
  if (req.body.price_naira !== undefined) updates.price = req.body.price_naira;
  if (req.body.state !== undefined) updates.state = req.body.state;
  if (req.body.lga !== undefined) updates.lga = req.body.lga;
  if (req.body.lcda !== undefined) updates.lcda = req.body.lcda;
  if (req.body.address !== undefined) updates.address = req.body.address;
  if (req.body.bedrooms !== undefined) updates.bedrooms = req.body.bedrooms;
  if (req.body.bathrooms !== undefined) updates.bathrooms = req.body.bathrooms;
  if (req.body.type !== undefined) updates.property_type = req.body.type;
  if (req.body.purpose !== undefined) updates.status = req.body.purpose;
  if (req.body.video_url !== undefined) updates.video_url = req.body.video_url;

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

  // Update images if provided
  if (req.body.images) {
    await supabaseAdmin.from("property_images").delete().eq("property_id", id);
    if (req.body.images.length) {
      await supabaseAdmin.from("property_images").insert(
        req.body.images.map((url: string) => ({ property_id: id, image_url: url }))
      );
    }
  }

  const [enriched] = await enrichProperties([data]);
  res.json(enriched);
});

// DELETE /agent/properties/:id
router.delete("/agent/properties/:id", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { id } = req.params;

  const { data: existing } = await supabaseAdmin
    .from("properties")
    .select("user_id")
    .eq("id", id)
    .single();

  if (!existing || existing.user_id !== userId) {
    res.status(404).json({ error: "Property not found or unauthorized" });
    return;
  }

  await supabaseAdmin.from("property_images").delete().eq("property_id", id);
  await supabaseAdmin.from("favorites").delete().eq("property_id", id);
  const { error } = await supabaseAdmin.from("properties").delete().eq("id", id);

  if (error) {
    res.status(500).json({ error: "Failed to delete property" });
    return;
  }
  res.status(204).send();
});

export default router;
