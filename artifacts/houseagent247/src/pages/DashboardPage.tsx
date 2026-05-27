import { Link } from "react-router-dom";
import { Home, Plus, Building2, CreditCard, Heart } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { useGetMyProfile, useGetAdminStats } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthProvider";

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: profile } = useGetMyProfile();
  const { data: stats } = useGetAdminStats({ query: { enabled: profile?.role === "admin" } });

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      <SiteHeader />
      <main className="max-w-7xl mx-auto px-6 pt-32 pb-20">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="font-display text-5xl font-bold">Dashboard</h1>
            <p className="text-gray-400 mt-2">Welcome back, {profile?.full_name || user?.email}</p>
          </div>
          <Link to="/listings" className="bg-yellow-500 text-black px-6 py-3 rounded-2xl font-semibold text-sm">Explore Listings</Link>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6">
          {[
            { to: "/dashboard/agent", icon: Building2, label: "Agent Dashboard", desc: "Manage your uploaded properties." },
            { to: "/dashboard/renter", icon: Heart, label: "Renter Dashboard", desc: "Saved listings and favorites." },
            { to: "/subscriptions", icon: CreditCard, label: "Subscription", desc: "Unlock premium access." },
            { to: "/dashboard/new", icon: Plus, label: "New Listing", desc: "Upload a new property listing." },
          ].map(({ to, icon: Icon, label, desc }) => (
            <Link key={to} to={to} className="bg-[#0d1326] p-6 rounded-3xl border border-yellow-500/20 hover:border-yellow-500 transition group">
              <div className="bg-yellow-500/10 w-14 h-14 rounded-2xl flex items-center justify-center mb-5">
                <Icon className="text-yellow-500" />
              </div>
              <h2 className="font-display text-xl font-semibold mb-2">{label}</h2>
              <p className="text-gray-400 text-sm">{desc}</p>
            </Link>
          ))}
        </div>

        <div className="mt-14 bg-[#0d1326] rounded-3xl p-8 border border-yellow-500/20">
          <div className="flex items-center gap-3 mb-6">
            <Home className="text-yellow-500" />
            <h2 className="font-display text-2xl font-bold">Marketplace Overview</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { label: "Active Listings", value: stats?.total_listings?.toLocaleString() ?? "5,200" },
              { label: "Verified Agents", value: stats?.total_agents?.toLocaleString() ?? "820" },
              { label: "Premium Subscribers", value: stats?.active_subscriptions?.toLocaleString() ?? "1,430" },
            ].map(({ label, value }) => (
              <div key={label} className="bg-[#111827] p-6 rounded-2xl">
                <p className="text-gray-400 mb-2 text-sm">{label}</p>
                <h3 className="font-display text-4xl font-bold">{value}</h3>
              </div>
            ))}
          </div>
        </div>

        {profile?.role === "admin" && (
          <div className="mt-8 text-center">
            <Link to="/admin" className="inline-flex items-center gap-2 bg-yellow-500 text-black px-6 py-3 rounded-2xl font-semibold text-sm">
              Go to Admin Panel
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
