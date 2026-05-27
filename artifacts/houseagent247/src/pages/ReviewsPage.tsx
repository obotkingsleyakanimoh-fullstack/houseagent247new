import { useState } from "react";
import { Star, MessageSquare, ShieldCheck, TrendingUp, Menu } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentSidebar } from "@/components/AgentSidebar";
import { useListAgentReviews } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthProvider";

export default function ReviewsPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const { data: reviews, isLoading } = useListAgentReviews(user?.id ?? "", {
    query: { enabled: !!user?.id }
  });

  const totalReviews = reviews?.length ?? 0;
  const avgRating = totalReviews > 0
    ? (reviews!.reduce((acc, r) => acc + r.rating, 0) / totalReviews).toFixed(1)
    : "0.0";
  const fiveStars = reviews?.filter((r) => r.rating === 5).length ?? 0;

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="pt-28 px-6 pb-20 max-w-7xl mx-auto lg:ml-72">
        <div className="flex items-start gap-4 mb-14">
          <button onClick={() => setMenuOpen(true)} className="lg:hidden w-12 h-12 rounded-2xl bg-yellow-500 text-black flex items-center justify-center"><Menu size={20} /></button>
          <div>
            <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-2">Reviews</p>
            <h1 className="font-display text-5xl font-bold mb-3">Agent Reputation</h1>
            <p className="text-gray-400 text-sm">Monitor renter feedback and marketplace trust.</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-5 mb-10">
          {[
            { icon: Star, value: avgRating, label: "Average Rating" },
            { icon: MessageSquare, value: totalReviews, label: "Total Reviews" },
            { icon: ShieldCheck, value: "Verified", label: "Trusted Agent Status" },
            { icon: TrendingUp, value: fiveStars, label: "5-Star Reviews" },
          ].map(({ icon: Icon, value, label }) => (
            <div key={label} className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-6">
              <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 flex items-center justify-center mb-5">
                <Icon className="text-yellow-500" size={18} />
              </div>
              <h2 className="font-display text-3xl font-bold mb-1">{value}</h2>
              <p className="text-gray-400 text-sm">{label}</p>
            </div>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><div className="size-8 rounded-full border-4 border-yellow-500/30 border-t-yellow-500 animate-spin" /></div>
        ) : !reviews || reviews.length === 0 ? (
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-3xl p-12 text-center">
            <Star className="text-yellow-500/40 mx-auto mb-4" size={48} />
            <h2 className="font-display text-2xl font-bold mb-3">No reviews yet</h2>
            <p className="text-gray-400 text-sm">Reviews from renters will appear here once they rate your properties.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {reviews.map((review) => (
              <div key={review.id} className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[28px] p-8">
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-yellow-500 text-black flex items-center justify-center font-bold">
                    {(review.reviewer_name || "R")[0].toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-base">{review.reviewer_name || "Anonymous Renter"}</h3>
                    <p className="text-gray-400 text-xs">{new Date(review.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="ml-auto flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`size-4 ${i < review.rating ? "text-yellow-500 fill-yellow-500" : "text-gray-600"}`} />
                    ))}
                  </div>
                </div>
                {review.comment && <p className="text-gray-300 text-sm leading-relaxed">"{review.comment}"</p>}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
