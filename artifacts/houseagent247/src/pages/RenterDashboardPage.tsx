import { SiteHeader } from "@/components/SiteHeader";
import { PropertyCard } from "@/components/PropertyCard";
import { useListFavorites, useGetMySubscription } from "@workspace/api-client-react";
import { Link } from "react-router-dom";
import { Heart, Crown, Unlock, Search } from "lucide-react";
import { formatNaira } from "@/lib/utils";

export default function RenterDashboardPage() {
  const { data: favorites, isLoading } = useListFavorites();
  const { data: subscription } = useGetMySubscription();

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      <SiteHeader />
      <main className="max-w-7xl mx-auto px-6 pt-28 pb-20">
        <div className="mb-10">
          <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-2">Renter Dashboard</p>
          <h1 className="font-display text-5xl font-bold">My Dashboard</h1>
        </div>

        {/* Subscription status */}
        <div className={`mb-10 rounded-3xl p-6 border ${subscription?.active ? "bg-yellow-500/5 border-yellow-500/30" : "bg-[#0d1326] border-yellow-500/20"}`}>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Crown className={`size-5 ${subscription?.active ? "text-yellow-500" : "text-gray-500"}`} />
              <div>
                <h2 className="font-semibold text-lg">{subscription?.active ? `${subscription.plan} Plan Active` : "No Active Subscription"}</h2>
                {subscription?.expires_at && <p className="text-xs text-gray-400">Expires: {new Date(subscription.expires_at).toLocaleDateString()}</p>}
              </div>
            </div>
            {!subscription?.active && (
              <Link to="/subscriptions" className="bg-yellow-500 text-black px-5 py-2.5 rounded-2xl font-semibold text-sm">
                Unlock Premium Access
              </Link>
            )}
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Link to="/listings" className="bg-[#0d1326] p-6 rounded-3xl border border-yellow-500/20 hover:border-yellow-500 transition">
            <Search className="text-yellow-500 mb-4" size={24} />
            <h2 className="font-display text-xl font-semibold mb-2">Browse Listings</h2>
            <p className="text-gray-400 text-sm">Discover verified homes across Nigeria.</p>
          </Link>
          <Link to="/subscriptions" className="bg-[#0d1326] p-6 rounded-3xl border border-yellow-500/20 hover:border-yellow-500 transition">
            <Unlock className="text-yellow-500 mb-4" size={24} />
            <h2 className="font-display text-xl font-semibold mb-2">Premium Unlocks</h2>
            <p className="text-gray-400 text-sm">Access agent contacts and full addresses.</p>
          </Link>
          <div className="bg-[#0d1326] p-6 rounded-3xl border border-yellow-500/20">
            <Heart className="text-yellow-500 mb-4" size={24} />
            <h2 className="font-display text-xl font-semibold mb-2">Saved Properties</h2>
            <p className="text-gray-400 text-sm">{favorites?.length ?? 0} properties saved.</p>
          </div>
        </div>

        {/* Favorites */}
        <div>
          <h2 className="font-display text-3xl font-bold mb-6">Saved Properties</h2>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="size-8 rounded-full border-4 border-yellow-500/30 border-t-yellow-500 animate-spin" />
            </div>
          ) : !favorites || favorites.length === 0 ? (
            <div className="bg-[#0d1326] rounded-3xl p-12 border border-yellow-500/20 text-center">
              <Heart className="text-yellow-500/40 mx-auto mb-4" size={48} />
              <h3 className="font-display text-2xl font-bold mb-3">No saved properties yet</h3>
              <p className="text-gray-400 text-sm mb-6">Browse listings and tap the heart icon to save properties you love.</p>
              <Link to="/listings" className="inline-flex items-center gap-2 bg-yellow-500 text-black px-6 py-3 rounded-2xl font-semibold text-sm">Browse Properties</Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favorites.map((p, i) => <PropertyCard key={p.id} p={p} index={i} />)}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
