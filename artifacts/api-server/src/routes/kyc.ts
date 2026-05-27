import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /kyc
router.get("/kyc", requireAuth, async (req: AuthRequest, res) => {
  const { data, error } = await supabaseAdmin
    .from("kyc_records")
    .select("*")
    .eq("user_id", req.userId!)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    res.status(500).json({ error: "Failed to fetch KYC record" });
    return;
  }

  if (!data) {
    res.json({
      id: "",
      user_id: req.userId!,
      status: "none",
      created_at: new Date().toISOString(),
    });
    return;
  }

  res.json(data);
});

// POST /kyc
router.post("/kyc", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  // Check existing
  const { data: existing } = await supabaseAdmin
    .from("kyc_records")
    .select("id, status")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing && (existing.status === "pending" || existing.status === "approved")) {
    res.status(409).json({ error: "KYC already submitted or approved" });
    return;
  }

  const {
    full_name, dob, phone, state, lga, lcda, address, id_type, id_image_url, selfie_url,
  } = req.body;

  if (!full_name || !dob || !phone || !state || !lga || !address || !id_type) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  // Check phone uniqueness
  const { data: phoneCheck } = await supabaseAdmin
    .from("kyc_records")
    .select("id")
    .eq("phone", phone)
    .neq("user_id", userId)
    .eq("status", "approved")
    .maybeSingle();

  if (phoneCheck) {
    res.status(409).json({ error: "This phone number is already in use" });
    return;
  }

  const upsertData = {
    user_id: userId,
    full_name,
    dob,
    phone,
    state,
    lga,
    lcda: lcda ?? null,
    address,
    id_type,
    id_image_url: id_image_url ?? null,
    selfie_url: selfie_url ?? null,
    status: "pending",
    rejection_reason: null,
    updated_at: new Date().toISOString(),
  };

  let result;
  if (existing) {
    result = await supabaseAdmin
      .from("kyc_records")
      .update(upsertData)
      .eq("id", existing.id)
      .select()
      .single();
  } else {
    result = await supabaseAdmin
      .from("kyc_records")
      .insert(upsertData)
      .select()
      .single();
  }

  if (result.error) {
    res.status(500).json({ error: "Failed to submit KYC" });
    return;
  }

  // Update profile kyc_status
  await supabaseAdmin
    .from("profiles")
    .update({ kyc_status: "pending" })
    .eq("id", userId);

  res.status(201).json(result.data);
});

export default router;
