import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

const PLAN_PRICES: Record<string, number> = {
  STANDARD: 5000,
  PREMIUM: 10000,
  ELITE: 15000,
};

const PLAN_LIMITS: Record<string, number> = {
  FREE: 1,
  STANDARD: 5,
  PREMIUM: 15,
  ELITE: 999,
};

// GET /subscription
router.get("/subscription", requireAuth, async (req: AuthRequest, res) => {
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("subscription_plan, subscription_expires_at, subscription_started_at, listings_count")
    .eq("id", req.userId!)
    .single();

  const plan = profile?.subscription_plan ?? "FREE";
  const expiresAt = profile?.subscription_expires_at ?? null;
  const active =
    plan !== "FREE" && expiresAt ? new Date(expiresAt) > new Date() : plan === "FREE";

  res.json({
    plan,
    expires_at: expiresAt,
    active,
    listings_limit: PLAN_LIMITS[plan] ?? 1,
    listings_used: profile?.listings_count ?? 0,
    started_at: profile?.subscription_started_at ?? null,
  });
});

// POST /subscription/init — initialize Paystack payment
router.post("/subscription/init", requireAuth, async (req: AuthRequest, res) => {
  const { plan } = req.body as { plan: string };

  const amount = PLAN_PRICES[plan];
  if (!amount) {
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
    headers: {
      Authorization: `Bearer ${paystackSecret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: amount * 100, // Paystack uses kobo
      reference,
      currency: "NGN",
      metadata: {
        user_id: req.userId,
        plan,
        custom_fields: [
          { display_name: "Plan", variable_name: "plan", value: plan },
        ],
      },
    }),
  });

  const paystackData = (await paystackRes.json()) as {
    status: boolean;
    data?: { authorization_url: string; reference: string };
    message?: string;
  };

  if (!paystackData.status || !paystackData.data) {
    req.log.error(paystackData, "Paystack init failed");
    res.status(500).json({ error: paystackData.message ?? "Payment initialization failed" });
    return;
  }

  res.json({
    url: paystackData.data.authorization_url,
    reference: paystackData.data.reference,
  });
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

  const verifyRes = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${paystackSecret}` },
    }
  );

  const verifyData = (await verifyRes.json()) as {
    status: boolean;
    data?: {
      status: string;
      amount: number;
      metadata?: { plan?: string; user_id?: string };
    };
    message?: string;
  };

  if (!verifyData.status || verifyData.data?.status !== "success") {
    res.json({ ok: false, plan: null, message: "Payment not successful" });
    return;
  }

  const amountPaid = verifyData.data.amount / 100; // convert from kobo
  const metadata = verifyData.data.metadata;
  const plan = metadata?.plan ?? Object.keys(PLAN_PRICES).find(
    (p) => PLAN_PRICES[p] === amountPaid
  );

  if (!plan) {
    res.json({ ok: false, plan: null, message: "Could not determine plan from payment" });
    return;
  }

  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setMonth(expiresAt.getMonth() + 1); // 30-day subscription

  await supabaseAdmin
    .from("profiles")
    .update({
      subscription_plan: plan,
      subscription_expires_at: expiresAt.toISOString(),
      subscription_started_at: now.toISOString(),
      role: "agent",
    })
    .eq("id", req.userId!);

  res.json({ ok: true, plan, message: `${plan} plan activated until ${expiresAt.toDateString()}` });
});

export default router;
