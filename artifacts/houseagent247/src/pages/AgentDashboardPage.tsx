import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Plus, CreditCard, BarChart3, Menu, ShieldCheck, Star } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentSidebar } from "@/components/AgentSidebar";
import { useGetMyProfile, useGetAgentAnalytics, useListMyProperties } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthProvider";

export default function AgentDashboardPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const { data: profile } = useGetMyProfile();
  const { data: analytics } = useGetAgentAnalytics();
  const { data: properties } = useListMyProperties();

  const subscription = profile?.subscription_plan || "FREE";
  const kycStatus = profile?.kyc_status || "pending";

  const PLAN_LIMITS: Record<string, string> = {
    FREE: "2 listings only", STANDARD: "10 listings", PREMIUM: "20 listings", ELITE: "Unlimited listings",
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main className="pt-28 px-6 pb-20 max-w-7xl mx-auto lg:ml-72">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-14">
          <div className="flex items-start gap-4">
            <button onClick={() => setMenuOpen(true)} className="lg:hidden w-12 h-12 rounded-2xl bg-yellow-500 text-black flex items-center justify-center">
              <Menu size={20} />
            </button>
            <div>
              <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-2">Dashboard</p>
              <h1 className="font-display text-5xl font-bold leading-tight">Welcome back</h1>
              <p className="text-gray-400 mt-2">{profile?.full_name || user?.email}</p>
            </div>
          </div>
          <div className="flex gap-4 flex-wrap">
            <Link to="/dashboard/subscription" className="border border-yellow-500/30 hover:border-yellow-500 transition px-5 py-3 rounded-2xl text-sm">My subscriptions</Link>
            <Link to="/dashboard/new" className="bg-yellow-500 hover:bg-yellow-400 text-black px-5 py-3 rounded-2xl font-semibold flex items-center gap-2 shadow-[0_0_30px_rgba(255,191,0,0.3)] text-sm">
              <Plus size={18} /> New listing
            </Link>
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid lg:grid-cols-3 gap-6 mb-10">
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-7">
            <div className="flex items-center justify-between mb-6">
              <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 flex items-center justify-center">
                <ShieldCheck className="text-yellow-500" size={20} />
              </div>
              <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${kycStatus === "approved" ? "bg-green-500/10 text-green-400" : kycStatus === "pending" ? "bg-yellow-500/10 text-yellow-400" : "bg-red-500/10 text-red-400"}`}>
                {kycStatus}
              </span>
            </div>
            <h3 className="font-display text-2xl font-bold mb-2">KYC Status</h3>
            <p className="text-gray-400 text-sm mb-5">Complete verification to post listings.</p>
            <Link to="/dashboard/kyc" className="text-yellow-500 text-sm hover:text-yellow-400 transition">Complete KYC →</Link>
          </div>

          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-7">
            <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 flex items-center justify-center mb-5">
              <CreditCard className="text-yellow-500" size={20} />
            </div>
            <h3 className="font-display text-2xl font-bold mb-2">{subscription}</h3>
            <p className="text-gray-400 text-sm mb-2">Current subscription plan</p>
            <div className="text-xs text-yellow-500">{PLAN_LIMITS[subscription] || "2 listings only"}</div>
            {profile?.subscription_expires_at && (
              <p className="text-xs text-gray-500 mt-2">Expires: {new Date(profile.subscription_expires_at).toLocaleDateString()}</p>
            )}
          </div>

          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-7">
            <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 flex items-center justify-center mb-5">
              <Star className="text-yellow-500" size={20} />
            </div>
            <h3 className="font-display text-2xl font-bold mb-2">{analytics?.total_views?.toLocaleString() ?? 0}</h3>
            <p className="text-gray-400 text-sm">Total property views</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-10">
          {[
            { icon: Building2, value: analytics?.active_listings ?? 0, label: "Active Listings" },
            { icon: BarChart3, value: analytics?.total_views ?? 0, label: "Total Views" },
            { icon: Star, value: analytics?.boosted_listings ?? 0, label: "Boosted Listings" },
          ].map(({ icon: Icon, value, label }) => (
            <div key={label} className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-7">
              <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 flex items-center justify-center mb-5">
                <Icon className="text-yellow-500" size={18} />
              </div>
              <h3 className="font-display text-3xl font-bold mb-2">{typeof value === "number" ? value.toLocaleString() : value}</h3>
              <p className="text-gray-400 text-sm">{label}</p>
            </div>
          ))}
        </div>

        {/* Properties or empty state */}
        {(!properties || properties.length === 0) && (
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-14 text-center">
            <div className="w-20 h-20 rounded-3xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center mx-auto mb-7">
              <Building2 className="text-yellow-500" size={36} />
            </div>
            <h2 className="font-display text-4xl font-bold mb-4">No listings yet</h2>
            <p className="text-gray-400 max-w-xl mx-auto mb-8 text-sm">Create your first property to start receiving renters and unlock premium marketplace visibility.</p>
            <Link to="/dashboard/new" className="inline-flex items-center gap-3 bg-yellow-500 hover:bg-yellow-400 text-black px-8 py-4 rounded-2xl font-bold shadow-[0_0_40px_rgba(255,191,0,0.3)]">
              <Plus size={20} /> Create listing
            </Link>
          </div>
        )}

        {/* Recent listings */}
        {properties && properties.length > 0 && (
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-7">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold">Recent Listings</h2>
              <Link to="/dashboard/listings" className="text-yellow-500 hover:text-yellow-400 transition text-sm">View all →</Link>
            </div>
            <div className="space-y-4">
              {properties.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between bg-[#111114] rounded-2xl p-4">
                  <div>
                    <h3 className="font-semibold text-sm">{p.title}</h3>
                    <p className="text-xs text-gray-400 mt-1">{p.lga}, {p.state}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${p.status === "active" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>{p.status}</span>
                    <span className="text-xs text-gray-400">{p.views ?? 0} views</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
