import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

const PLANS: Record<string, { price: number; limit: number; priority: number; boost: boolean }> = {
  STANDARD: { price: 5000,  limit: 5,   priority: 1, boost: false },
  PREMIUM:  { price: 10000, limit: 15,  priority: 2, boost: true  },
  ELITE:    { price: 15000, limit: 999, priority: 3, boost: true  },
};

// GET /subscription
router.get("/subscription", requireAuth, async (req: AuthRequest, res) => {
  const { data: sub } = await supabaseAdmin
    .from("subscriptions")
    .select("*")
    .eq("user_id", req.userId!)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!sub) {
    res.json({ plan: "FREE", expires_at: null, active: true, listings_limit: 1, listings_used: 0, started_at: null });
    return;
  }

  const active = sub.expires_at ? new Date(sub.expires_at) > new Date() : true;
  res.json({
    plan: sub.plan ?? "FREE",
    expires_at: sub.expires_at ?? null,
    active,
    listings_limit: sub.listing_limit ?? 1,
    listings_used: sub.listings_used ?? 0,
    started_at: sub.created_at ?? null,
  });
});

// POST /subscription/init
router.post("/subscription/init", requireAuth, async (req: AuthRequest, res) => {
  const { plan } = req.body as { plan: string };
  const planConfig = PLANS[plan];

  if (!planConfig) {
    res.status(400).json({ error: "Invalid plan. Choose STANDARD, PREMIUM, or ELITE" });
    return;
  }

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("email")
    .eq("id", req.userId!)
    .single();

  const email = profile?.email ?? req.userEmail ?? "";
  const reference = `sub_${req.userId}_${plan}_${Date.now()}`;
  const paystackSecret = process.env["PAYSTACK_SECRET_KEY"];

  if (!paystackSecret) {
    res.status(500).json({ error: "Payment gateway not configured" });
    return;
  }

  const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${paystackSecret}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      amount: planConfig.price * 100,
      reference,
      currency: "NGN",
      metadata: { user_id: req.userId, plan },
    }),
  });

  const ps = (await paystackRes.json()) as { status: boolean; data?: { authorization_url: string; reference: string }; message?: string };
  if (!ps.status || !ps.data) {
    req.log.error(ps, "Paystack init failed");
    res.status(500).json({ error: ps.message ?? "Payment initialization failed" });
    return;
  }

  res.json({ url: ps.data.authorization_url, reference: ps.data.reference });
});

// POST /subscription/verify
router.post("/subscription/verify", requireAuth, async (req: AuthRequest, res) => {
  const { reference } = req.body as { reference: string };
  if (!reference) {
    res.status(400).json({ error: "Reference is required" });
    return;
  }

  const paystackSecret = process.env["PAYSTACK_SECRET_KEY"];
  if (!paystackSecret) {
    res.status(500).json({ error: "Payment gateway not configured" });
    return;
  }

  const vRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${paystackSecret}` },
  });
  const vData = (await vRes.json()) as { status: boolean; data?: { status: string; amount: number; metadata?: { plan?: string } }; message?: string };

  if (!vData.status || vData.data?.status !== "success") {
    res.json({ ok: false, plan: null, message: "Payment not successful" });
    return;
  }

  const plan = vData.data.metadata?.plan ?? Object.keys(PLANS).find(
    (p) => PLANS[p].price * 100 === vData.data!.amount
  );

  if (!plan || !PLANS[plan]) {
    res.json({ ok: false, plan: null, message: "Could not determine plan from payment" });
    return;
  }

  const cfg = PLANS[plan];
  const now = new Date();
  const expires = new Date(now);
  expires.setMonth(expires.getMonth() + 1);

  // Upsert subscription
  const { data: existingSub } = await supabaseAdmin
    .from("subscriptions")
    .select("id")
    .eq("user_id", req.userId!)
    .maybeSingle();

  if (existingSub) {
    await supabaseAdmin.from("subscriptions").update({
      plan, listing_limit: cfg.limit, boosted: cfg.boost,
      can_boost: cfg.boost, priority_level: cfg.priority,
      expires_at: expires.toISOString(), monthly_price: cfg.price,
    }).eq("id", existingSub.id);
  } else {
    await supabaseAdmin.from("subscriptions").insert({
      user_id: req.userId!, plan, listing_limit: cfg.limit,
      listings_used: 0, boosted: cfg.boost, can_boost: cfg.boost,
      priority_level: cfg.priority, expires_at: expires.toISOString(),
      monthly_price: cfg.price,
    });
  }

  // Update profile role to agent
  await supabaseAdmin.from("profiles").update({ role: "agent" }).eq("id", req.userId!);

  res.json({ ok: true, plan, message: `${plan} plan activated until ${expires.toDateString()}` });
});

export default router;
