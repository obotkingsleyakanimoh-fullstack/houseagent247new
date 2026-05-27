import { Link } from "react-router-dom";
import { ArrowLeft, Sparkles, Crown, Check, Lock } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { useGetMySubscription, useInitSubscriptionPayment } from "@workspace/api-client-react";
import { useState } from "react";

const PLANS = [
  { id: "WEEKLY", price: 2500, label: "Weekly", desc: "7 days premium access", features: ["Unlock agent contacts", "Full property addresses", "Google Maps directions"] },
  { id: "MONTHLY", price: 6500, label: "Monthly", desc: "30 days unlimited access", features: ["Unlimited premium unlocks", "Verified listings", "Priority support"], popular: true },
  { id: "VIP", price: 15000, label: "VIP", desc: "Premium VIP experience", features: ["Everything unlocked", "Dedicated support", "Early access features"] },
];

export default function SubscriptionsPage() {
  const { data: subscription } = useGetMySubscription();
  const initPayment = useInitSubscriptionPayment();
  const [loading, setLoading] = useState<string | null>(null);

  async function handleSubscribe(planId: string) {
    setLoading(planId);
    try {
      const result = await initPayment.mutateAsync({ data: { plan: planId } });
      if (result.url) window.location.href = result.url;
    } catch {
      alert("Failed to initialize payment.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      <SiteHeader />
      <main className="pt-28 pb-20 max-w-5xl mx-auto px-6">
        <Link to="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-sm mb-8">
          <ArrowLeft className="size-4" /> Back
        </Link>

        <div className="mb-10">
          <div className="inline-flex items-center gap-2 bg-yellow-500/10 text-yellow-500 px-4 py-2 rounded-full text-sm mb-5">
            <Sparkles className="size-4" /> Premium Access
          </div>
          <h1 className="font-display text-5xl font-bold mb-4">Unlock Premium Access</h1>
          <p className="text-gray-400 max-w-2xl text-sm">Unlock premium agent details, full property addresses, direct contact access and Google Maps directions.</p>
        </div>

        {subscription?.active ? (
          <div className="bg-[#0d1326] border border-yellow-500/20 rounded-3xl p-8 mb-10">
            <div className="flex items-center gap-3 text-yellow-500 mb-4">
              <Crown className="size-5" /> Active Subscription
            </div>
            <h2 className="font-display text-3xl font-bold mb-3">{subscription.plan} Plan</h2>
            <p className="text-gray-400 text-sm">Your premium subscription is active.</p>
            {subscription.expires_at && (
              <div className="mt-5 text-sm">Expires: <span className="text-yellow-500 ml-2">{new Date(subscription.expires_at).toLocaleDateString()}</span></div>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {PLANS.map((plan) => (
              <div key={plan.id} className={`rounded-3xl p-7 flex flex-col relative ${plan.popular ? "border-2 border-yellow-500 bg-[#0d1326]" : "border border-yellow-500/20 bg-[#0d1326]"}`}>
                {plan.popular && <div className="absolute -top-3 left-6 bg-yellow-500 text-black px-4 py-1 rounded-full text-xs font-semibold">Popular</div>}
                <h2 className="font-display text-2xl font-bold mb-3">{plan.label}</h2>
                <div className="font-display text-4xl font-bold text-yellow-500 mb-2">₦{plan.price.toLocaleString()}</div>
                <p className="text-gray-400 text-sm mb-7">{plan.desc}</p>
                <div className="space-y-3 flex-1 mb-7">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-center gap-2.5 text-sm"><Check className="size-4 text-yellow-500" /> {f}</div>
                  ))}
                </div>
                <button onClick={() => handleSubscribe(plan.id)} disabled={!!loading} className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-black py-3 rounded-2xl font-semibold text-sm">
                  {loading === plan.id ? "Processing…" : "Subscribe"}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="bg-[#0d1326] rounded-3xl p-7 border border-yellow-500/10 text-center">
          <Lock className="text-yellow-500 mx-auto mb-4" size={32} />
          <h2 className="font-display text-2xl font-bold mb-3">How Premium Unlocks Work</h2>
          <p className="text-gray-400 text-sm max-w-xl mx-auto">Subscribe to any plan to unlock verified agent phone numbers, exact property addresses, and Google Maps directions for all listings during your subscription period.</p>
        </div>
      </main>
    </div>
  );
}
