import { useState } from "react";
import { Check, Crown, Menu } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentSidebar } from "@/components/AgentSidebar";
import { useGetMySubscription, useInitSubscriptionPayment, useVerifySubscriptionPayment } from "@workspace/api-client-react";
import { useEffect } from "react";

const PLANS = [
  { id: "FREE", price: 0, label: "FREE", desc: "Basic starter access", features: ["2 listings only", "7-day listing duration", "Low visibility ranking"], popular: false },
  { id: "STANDARD", price: 5000, label: "STANDARD", desc: "Best for growing agents", features: ["10 listings monthly", "Medium visibility", "Rent listings only"], popular: false },
  { id: "PREMIUM", price: 10000, label: "PREMIUM", desc: "High visibility package", features: ["20 listings monthly", "Boosted marketplace ranking", "Advanced analytics"], popular: true },
  { id: "ELITE", price: 15000, label: "ELITE", desc: "Ultimate marketplace dominance", features: ["Unlimited listings", "Top homepage ranking", "Elite verification badge"], popular: false },
];

export default function SubscriptionPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const { data: subscription, refetch } = useGetMySubscription();
  const initPayment = useInitSubscriptionPayment();
  const verifyPayment = useVerifySubscriptionPayment();

  // Handle Paystack callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("reference") || params.get("trxref");
    if (ref) {
      verifyPayment.mutate({ data: { reference: ref } }, {
        onSuccess: () => {
          refetch();
          window.history.replaceState({}, "", window.location.pathname);
        },
      });
    }
  }, []);

  async function handleSubscribe(planId: string) {
    if (planId === "FREE") return;
    setLoading(planId);
    try {
      const result = await initPayment.mutateAsync({ data: { plan: planId } });
      if (result.url) window.location.href = result.url;
    } catch (err) {
      alert("Failed to initialize payment. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  const currentPlan = subscription?.plan || "FREE";

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="pt-28 px-6 pb-20 max-w-7xl mx-auto lg:ml-72">
        <div className="flex items-start gap-4 mb-16">
          <button onClick={() => setMenuOpen(true)} className="lg:hidden w-12 h-12 rounded-2xl bg-yellow-500 text-black flex items-center justify-center"><Menu size={20} /></button>
          <div className="text-center w-full">
            <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-3">Subscription</p>
            <h1 className="font-display text-5xl font-bold mb-4">Choose Your Plan</h1>
            <p className="text-gray-400 max-w-xl mx-auto text-sm">Unlock more listings, higher visibility, premium ranking and advanced analytics.</p>
          </div>
        </div>

        {subscription?.active && (
          <div className="mb-10 bg-yellow-500/10 border border-yellow-500/30 rounded-3xl p-6 flex items-center gap-4">
            <Crown className="text-yellow-500" size={24} />
            <div>
              <h2 className="font-semibold text-lg">{currentPlan} Plan Active</h2>
              {subscription.expires_at && <p className="text-gray-400 text-sm">Expires: {new Date(subscription.expires_at).toLocaleDateString()}</p>}
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-4 gap-5">
          {PLANS.map((plan) => (
            <div key={plan.id} className={`rounded-[28px] p-7 flex flex-col relative overflow-hidden transition ${plan.popular ? "bg-gradient-to-b from-yellow-500/15 to-[#0b0b0f] border-2 border-yellow-500" : "bg-[#0b0b0f] border border-yellow-500/10"}`}>
              {plan.popular && <div className="absolute top-4 right-4 bg-yellow-500 text-black px-3 py-1 rounded-full text-xs font-bold">POPULAR</div>}
              {plan.id === "ELITE" && <Crown className="absolute top-4 right-4 text-yellow-500" size={20} />}
              <div className="mb-7">
                <h2 className="font-display text-2xl font-bold mb-2">{plan.label}</h2>
                <p className="text-gray-400 text-sm">{plan.desc}</p>
              </div>
              <div className="font-display text-4xl font-bold mb-7">
                {plan.price === 0 ? "₦0" : `₦${plan.price.toLocaleString()}`}
                {plan.price > 0 && <span className="text-base text-gray-400 font-sans">/month</span>}
              </div>
              <div className="space-y-3 flex-1 mb-7">
                {plan.features.map((f) => (
                  <div key={f} className="flex items-center gap-2.5 text-sm">
                    <Check className="text-yellow-500 shrink-0" size={16} /> {f}
                  </div>
                ))}
              </div>
              <button
                disabled={plan.id === "FREE" || currentPlan === plan.id || !!loading}
                onClick={() => handleSubscribe(plan.id)}
                className={`w-full py-4 rounded-2xl font-bold text-sm transition ${currentPlan === plan.id ? "bg-yellow-500 text-black cursor-default" : plan.id === "FREE" ? "bg-white/5 text-gray-400 cursor-default" : "bg-yellow-500 hover:bg-yellow-400 text-black shadow-[0_0_30px_rgba(255,191,0,0.2)]"} disabled:opacity-60`}
              >
                {currentPlan === plan.id ? "Current Plan" : plan.id === "FREE" ? "Free Plan" : loading === plan.id ? "Processing…" : "Subscribe via Paystack"}
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
