import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

function mapKyc(k: any) {
  return {
    id: k.id,
    user_id: k.user_id,
    full_name: k.full_name ?? null,
    dob: k.dob ?? null,
    phone: k.phone ?? null,
    state: k.state ?? null,
    lga: k.lga ?? null,
    lcda: null,
    address: k.address ?? null,
    id_type: k.id_type ?? null,
    id_image_url: k.document_url ?? null,
    selfie_url: k.selfie_url ?? null,
    status: k.status ?? "pending",
    rejection_reason: null,
    created_at: k.created_at ?? new Date().toISOString(),
    updated_at: k.reviewed_at ?? null,
  };
}

// GET /kyc
router.get("/kyc", requireAuth, async (req: AuthRequest, res) => {
  const { data, error } = await supabaseAdmin
    .from("kyc_requests")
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
    res.json({ id: "", user_id: req.userId!, status: "none", created_at: new Date().toISOString() });
    return;
  }

  res.json(mapKyc(data));
});

// POST /kyc
router.post("/kyc", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const { data: existing } = await supabaseAdmin
    .from("kyc_requests")
    .select("id, status")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing && (existing.status === "pending" || existing.status === "approved")) {
    res.status(409).json({ error: "KYC already submitted or approved" });
    return;
  }

  const { full_name, dob, phone, state, lga, address, id_type, id_image_url, selfie_url } = req.body;

  if (!full_name || !dob || !phone || !state || !lga || !address || !id_type) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const { data: phoneCheck } = await supabaseAdmin
    .from("kyc_requests")
    .select("id")
    .eq("phone", phone)
    .neq("user_id", userId)
    .eq("status", "approved")
    .maybeSingle();

  if (phoneCheck) {
    res.status(409).json({ error: "This phone number is already in use" });
    return;
  }

  const kycData = {
    user_id: userId,
    full_name, dob, phone, state, lga, address, id_type,
    document_url: id_image_url ?? null,
    selfie_url: selfie_url ?? null,
    status: "pending",
  };

  let result;
  if (existing) {
    result = await supabaseAdmin.from("kyc_requests").update(kycData).eq("id", existing.id).select().single();
  } else {
    result = await supabaseAdmin.from("kyc_requests").insert(kycData).select().single();
  }

  if (result.error) {
    res.status(500).json({ error: "Failed to submit KYC" });
    return;
  }

  res.status(201).json(mapKyc(result.data));
});

export default router;
