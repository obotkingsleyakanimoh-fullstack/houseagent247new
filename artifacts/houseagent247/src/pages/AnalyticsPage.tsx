import { useState } from "react";
import { BarChart3, Eye, TrendingUp, Building2, Crown, Menu } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentSidebar } from "@/components/AgentSidebar";
import { useGetAgentAnalytics } from "@workspace/api-client-react";
import { formatNaira } from "@/lib/utils";

export default function AnalyticsPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: analytics, isLoading } = useGetAgentAnalytics();

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="pt-28 px-6 pb-20 max-w-7xl mx-auto lg:ml-72">
        <div className="flex items-start gap-4 mb-12">
          <button onClick={() => setMenuOpen(true)} className="lg:hidden w-12 h-12 rounded-2xl bg-yellow-500 text-black flex items-center justify-center"><Menu size={20} /></button>
          <div>
            <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-2">Analytics</p>
            <h1 className="font-display text-5xl font-bold mb-3">Performance</h1>
            <p className="text-gray-400 text-sm">Track your listings visibility and engagement.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20"><div className="size-10 rounded-full border-4 border-yellow-500/30 border-t-yellow-500 animate-spin" /></div>
        ) : (
          <>
            <div className="grid md:grid-cols-4 gap-5 mb-10">
              {[
                { icon: Eye, label: "Total Views", value: analytics?.total_views?.toLocaleString() ?? "0" },
                { icon: Building2, label: "Active Listings", value: analytics?.active_listings?.toString() ?? "0" },
                { icon: TrendingUp, label: "Total Listings", value: analytics?.total_listings?.toString() ?? "0" },
                { icon: Crown, label: "Boosted Listings", value: analytics?.boosted_listings?.toString() ?? "0" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-6">
                  <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 flex items-center justify-center mb-5">
                    <Icon className="text-yellow-500" size={18} />
                  </div>
                  <h3 className="font-display text-3xl font-bold mb-1">{value}</h3>
                  <p className="text-gray-400 text-sm">{label}</p>
                </div>
              ))}
            </div>

            {analytics?.top_listing && (
              <div className="bg-gradient-to-r from-yellow-500/10 to-[#0b0b0f] border border-yellow-500/20 rounded-[32px] p-8 mb-10">
                <div className="flex items-center gap-3 mb-5">
                  <Crown className="text-yellow-500" size={20} />
                  <h2 className="font-display text-2xl font-bold">Top Performing Listing</h2>
                </div>
                <h3 className="font-display text-xl mb-3">{analytics.top_listing.title}</h3>
                <div className="flex gap-6 text-sm">
                  <span className="flex items-center gap-2 text-gray-400"><Eye size={14} /> {analytics.top_listing.views?.toLocaleString() ?? 0} views</span>
                  <span className="flex items-center gap-2 text-gray-400"><TrendingUp size={14} /> Rank: {analytics.top_listing.tier_rank}</span>
                </div>
              </div>
            )}

            {analytics?.listings_performance && analytics.listings_performance.length > 0 && (
              <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-7">
                <h2 className="font-display text-2xl font-bold mb-6">Listings Performance</h2>
                <div className="space-y-4">
                  {analytics.listings_performance.map((listing) => (
                    <div key={listing.id} className="flex items-center justify-between bg-[#111114] rounded-2xl p-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm truncate">{listing.title}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${listing.status === "active" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>{listing.status}</span>
                          {listing.boosted && <span className="text-xs text-yellow-400 flex items-center gap-1"><Crown size={10} /> Boosted</span>}
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-4">
                        <div className="font-bold text-sm">{listing.views?.toLocaleString() ?? 0}</div>
                        <div className="text-xs text-gray-500">views</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
