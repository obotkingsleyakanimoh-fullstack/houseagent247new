import { SiteHeader } from "@/components/SiteHeader";
import { useGetAdminStats, useListPendingKyc, useReviewKyc, useListAllProperties, useAdminVerifyProperty, useListAllUsers } from "@workspace/api-client-react";
import { useState } from "react";
import { Users, Building2, ShieldCheck, CreditCard, Check, X } from "lucide-react";
import { Link } from "react-router-dom";

type Tab = "overview" | "kyc" | "properties" | "users";

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const { data: stats } = useGetAdminStats();
  const { data: pendingKyc, refetch: refetchKyc } = useListPendingKyc({ query: { enabled: tab === "kyc" } });
  const { data: allProperties, refetch: refetchProps } = useListAllProperties({ query: { enabled: tab === "properties" } });
  const { data: allUsers } = useListAllUsers({ query: { enabled: tab === "users" } });
  const reviewKyc = useReviewKyc();
  const verifyProperty = useAdminVerifyProperty();

  async function handleKyc(id: string, status: "approved" | "rejected") {
    await reviewKyc.mutateAsync({ id, data: { status } });
    refetchKyc();
  }

  async function handleVerifyProp(id: string, verified: boolean) {
    await verifyProperty.mutateAsync({ id, data: { verified } });
    refetchProps();
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      <SiteHeader />
      <main className="max-w-7xl mx-auto px-6 py-28">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="font-display text-5xl font-bold">Admin Dashboard</h1>
            <p className="text-gray-400 mt-2 text-sm">Manage users, agents, properties and subscriptions.</p>
          </div>
          <Link to="/dashboard" className="bg-yellow-500 text-black px-5 py-3 rounded-xl font-semibold text-sm">Back Dashboard</Link>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto">
          {(["overview", "kyc", "properties", "users"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-5 py-2.5 rounded-xl text-sm font-semibold capitalize transition whitespace-nowrap ${tab === t ? "bg-yellow-500 text-black" : "bg-[#0d1326] text-gray-400 hover:text-white"}`}>{t}</button>
          ))}
        </div>

        {tab === "overview" && (
          <>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 mb-10">
              {[
                { icon: Users, label: "Total Users", value: stats?.total_users ?? 0 },
                { icon: Building2, label: "Agents", value: stats?.total_agents ?? 0 },
                { icon: Building2, label: "Listings", value: stats?.total_listings ?? 0 },
                { icon: ShieldCheck, label: "Pending KYC", value: stats?.pending_kyc ?? 0 },
                { icon: CreditCard, label: "Active Subscriptions", value: stats?.active_subscriptions ?? 0 },
                { icon: CreditCard, label: "Revenue", value: stats?.revenue_naira ? `₦${(stats.revenue_naira / 1000).toFixed(0)}k` : "₦0" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-[#0d1326] p-6 rounded-3xl border border-yellow-500/20">
                  <div className="text-yellow-500 text-xs uppercase mb-3 flex items-center gap-2"><Icon size={14} /> {label}</div>
                  <h2 className="font-display text-3xl font-bold mb-1">{typeof value === "number" ? value.toLocaleString() : value}</h2>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === "kyc" && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold mb-6">Pending KYC Requests</h2>
            {!pendingKyc || pendingKyc.length === 0 ? (
              <div className="text-center py-12 text-gray-400">No pending KYC requests</div>
            ) : pendingKyc.map((kyc) => (
              <div key={kyc.id} className="bg-[#0d1326] rounded-3xl p-6 border border-yellow-500/20">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-base">{kyc.full_name}</h3>
                    <p className="text-gray-400 text-sm mt-1">{kyc.phone} · {kyc.state}, {kyc.lga}</p>
                    <p className="text-gray-500 text-xs mt-1">ID: {kyc.id_type} · Submitted: {new Date(kyc.created_at).toLocaleDateString()}</p>
                    <div className="flex gap-3 mt-3">
                      {kyc.id_image_url && <a href={kyc.id_image_url} target="_blank" rel="noreferrer" className="text-yellow-500 text-xs hover:underline">View ID</a>}
                      {kyc.selfie_url && <a href={kyc.selfie_url} target="_blank" rel="noreferrer" className="text-yellow-500 text-xs hover:underline">View Selfie</a>}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleKyc(kyc.id, "approved")} className="flex items-center gap-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-400 px-4 py-2 rounded-xl text-sm font-semibold transition">
                      <Check size={14} /> Approve
                    </button>
                    <button onClick={() => handleKyc(kyc.id, "rejected")} className="flex items-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 px-4 py-2 rounded-xl text-sm font-semibold transition">
                      <X size={14} /> Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "properties" && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold mb-6">All Properties</h2>
            {!allProperties || allProperties.length === 0 ? (
              <div className="text-center py-12 text-gray-400">No properties found</div>
            ) : allProperties.map((p) => (
              <div key={p.id} className="bg-[#0d1326] rounded-3xl p-5 border border-yellow-500/20 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-sm">{p.title}</h3>
                  <p className="text-gray-400 text-xs mt-1">{p.lga}, {p.state} · {p.status}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {!p.verified && (
                    <button onClick={() => handleVerifyProp(p.id, true)} className="flex items-center gap-1.5 bg-green-500/10 text-green-400 hover:bg-green-500/20 px-4 py-2 rounded-xl text-xs font-semibold transition">
                      <Check size={12} /> Verify
                    </button>
                  )}
                  <button onClick={() => handleVerifyProp(p.id, false)} className="flex items-center gap-1.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 px-4 py-2 rounded-xl text-xs font-semibold transition">
                    <X size={12} /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "users" && (
          <div>
            <h2 className="font-display text-2xl font-bold mb-6">All Users</h2>
            <div className="space-y-3">
              {!allUsers || allUsers.length === 0 ? (
                <div className="text-center py-12 text-gray-400">No users found</div>
              ) : allUsers.map((u) => (
                <div key={u.id} className="bg-[#0d1326] rounded-2xl p-4 border border-yellow-500/20 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm">{u.full_name || u.email}</h3>
                    <p className="text-gray-400 text-xs mt-0.5">{u.email} · {u.role}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {u.kyc_status && <span className={`px-2 py-1 rounded-full text-xs ${u.kyc_status === "approved" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>{u.kyc_status}</span>}
                    {u.subscription_plan && <span className="px-2 py-1 rounded-full text-xs bg-yellow-500/10 text-yellow-400">{u.subscription_plan}</span>}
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
