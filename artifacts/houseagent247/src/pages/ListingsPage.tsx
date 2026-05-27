import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PropertyCard } from "@/components/PropertyCard";
import { SearchBar } from "@/components/SearchBar";
import { useListProperties } from "@workspace/api-client-react";

const TYPES = ["All", "Duplex", "Mini Flat", "Self Contain", "Bungalow", "One Bedroom", "Two Bedroom", "Three Bedroom", "Shortlet"];
const PURPOSES = ["All", "Rent", "Sale"];

export default function ListingsPage() {
  const [searchParams] = useSearchParams();
  const [type, setType] = useState("All");
  const [purpose, setPurpose] = useState("All");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState("Newest");

  const { data, isLoading } = useListProperties({
    search: searchParams.get("search") || undefined,
    type: type !== "All" ? type : undefined,
    purpose: purpose !== "All" ? purpose.toLowerCase() : undefined,
    limit: 24,
  }, {});

  const properties = data?.properties ?? [];
  const total = data?.total ?? 0;

  const sorted = [...properties]
    .filter((p) => !verifiedOnly || p.agent_verified || p.verified)
    .sort((a, b) => {
      if (sort === "Cheapest") return a.price_naira - b.price_naira;
      if (sort === "Expensive") return b.price_naira - a.price_naira;
      return 0;
    });

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="pt-28 pb-16 mx-auto max-w-7xl px-6">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-white transition">
          <ArrowLeft className="size-4" /> Back home
        </Link>
        <div className="mt-6">
          <h1 className="font-display text-5xl font-bold">Explore Homes</h1>
          <p className="mt-2 text-gray-400">{total} properties available</p>
        </div>
        <div className="mt-6"><SearchBar /></div>
        <div className="mt-8 glass rounded-2xl p-4 flex flex-wrap gap-3 items-center">
          <SlidersHorizontal className="size-4 text-yellow-500" />
          {TYPES.map((t) => (
            <button key={t} onClick={() => setType(t)} className={`px-3 py-1 rounded-full text-xs transition ${type === t ? "bg-yellow-500 text-black font-semibold" : "bg-white/5 text-white hover:bg-white/10"}`}>
              {t}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-3">
            {PURPOSES.map((p) => (
              <button key={p} onClick={() => setPurpose(p)} className={`px-3 py-1 rounded-full text-xs transition ${purpose === p ? "bg-yellow-500 text-black font-semibold" : "bg-white/5 text-white hover:bg-white/10"}`}>{p}</button>
            ))}
            <label className="text-xs flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} className="accent-yellow-500" />
              Verified only
            </label>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-black border border-gray-700 rounded-lg px-3 py-1 text-xs">
              {["Newest", "Cheapest", "Expensive"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {isLoading ? (
          <div className="mt-16 flex justify-center">
            <div className="size-10 rounded-full border-4 border-yellow-500/30 border-t-yellow-500 animate-spin" />
          </div>
        ) : sorted.length === 0 ? (
          <div className="mt-20 text-center text-gray-400">
            <p className="text-xl">No properties found</p>
            <p className="mt-2 text-sm">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((p, i) => <PropertyCard key={p.id} p={p} index={i} />)}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
