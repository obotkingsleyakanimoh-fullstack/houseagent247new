import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Eye, Trash2, TrendingUp, Crown, Menu } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentSidebar } from "@/components/AgentSidebar";
import { useListMyProperties, useDeleteProperty } from "@workspace/api-client-react";
import { formatNaira } from "@/lib/utils";

export default function MyListingsPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: properties, isLoading, refetch } = useListMyProperties();
  const deleteProperty = useDeleteProperty();

  async function handleDelete(id: string) {
    if (!confirm("Delete this listing?")) return;
    await deleteProperty.mutateAsync({ id });
    refetch();
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="pt-28 px-6 pb-20 max-w-7xl mx-auto lg:ml-72">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-12">
          <div className="flex items-start gap-4">
            <button onClick={() => setMenuOpen(true)} className="lg:hidden w-12 h-12 rounded-2xl bg-yellow-500 text-black flex items-center justify-center"><Menu size={20} /></button>
            <div>
              <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-2">Listings</p>
              <h1 className="font-display text-5xl font-bold mb-3">My Properties</h1>
              <p className="text-gray-400 text-sm">Manage your active and boosted listings.</p>
            </div>
          </div>
          <Link to="/dashboard/new" className="bg-yellow-500 hover:bg-yellow-400 text-black px-6 py-3 rounded-2xl font-bold text-sm">Create Listing</Link>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20"><div className="size-10 rounded-full border-4 border-yellow-500/30 border-t-yellow-500 animate-spin" /></div>
        ) : !properties || properties.length === 0 ? (
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-14 text-center">
            <h2 className="font-display text-3xl font-bold mb-4">No listings yet</h2>
            <Link to="/dashboard/new" className="inline-flex items-center gap-2 bg-yellow-500 text-black px-6 py-3 rounded-2xl font-bold mt-4 text-sm">
              <Plus size={18} /> Create Listing
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {properties.map((p) => {
              const image = p.images?.[0] || "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=400&q=80";
              return (
                <div key={p.id} className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-6 flex flex-col lg:flex-row gap-6">
                  <div className="shrink-0">
                    <img src={image} alt={p.title} className="w-full lg:w-48 h-36 rounded-2xl object-cover" />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                      <div>
                        <h3 className="font-display text-xl font-bold">{p.title}</h3>
                        <p className="text-gray-400 text-sm mt-1">{p.lga}, {p.state}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${p.status === "active" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>{p.status}</span>
                        {p.boosted && <span className="px-3 py-1 rounded-full text-xs bg-yellow-500/20 text-yellow-400 flex items-center gap-1"><Crown size={10} /> Boosted</span>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-6 text-sm mb-5">
                      <span className="text-gradient-gold font-semibold">{formatNaira(p.price_naira)}</span>
                      <span className="flex items-center gap-1.5 text-gray-400"><Eye size={14} /> {p.views ?? 0} views</span>
                      <span className="flex items-center gap-1.5 text-gray-400"><TrendingUp size={14} /> Rank: {p.tier_rank ?? 1}</span>
                    </div>
                    <div className="flex gap-3">
                      <Link to={`/listings/${p.id}`} className="flex-1 text-center bg-[#111114] hover:bg-white/5 transition py-3 rounded-2xl text-xs font-semibold">View</Link>
                      <button onClick={() => handleDelete(p.id)} className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 transition py-3 rounded-2xl flex items-center justify-center gap-2 text-xs font-semibold">
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
