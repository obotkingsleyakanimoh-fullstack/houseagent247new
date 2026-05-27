import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /favorites
router.get("/favorites", requireAuth, async (req: AuthRequest, res) => {
  const { data: favs, error } = await supabaseAdmin
    .from("favorites")
    .select("property_id")
    .eq("user_id", req.userId!);

  if (error) {
    res.status(500).json({ error: "Failed to fetch favorites" });
    return;
  }

  if (!favs?.length) {
    res.json([]);
    return;
  }

  const propertyIds = favs.map((f) => f.property_id);
  const { data: properties } = await supabaseAdmin
    .from("properties")
    .select("*")
    .in("id", propertyIds);

  res.json(properties ?? []);
});

// POST /favorites/:propertyId
router.post("/favorites/:propertyId", requireAuth, async (req: AuthRequest, res) => {
  const { propertyId } = req.params;

  const { error } = await supabaseAdmin
    .from("favorites")
    .upsert({ user_id: req.userId!, property_id: propertyId }, { onConflict: "user_id,property_id" });

  if (error) {
    res.status(500).json({ error: "Failed to add favorite" });
    return;
  }

  res.status(201).json({ ok: true });
});

// DELETE /favorites/:propertyId
router.delete("/favorites/:propertyId", requireAuth, async (req: AuthRequest, res) => {
  const { propertyId } = req.params;

  const { error } = await supabaseAdmin
    .from("favorites")
    .delete()
    .eq("user_id", req.userId!)
    .eq("property_id", propertyId);

  if (error) {
    res.status(500).json({ error: "Failed to remove favorite" });
    return;
  }

  res.status(204).send();
});

export default router;
