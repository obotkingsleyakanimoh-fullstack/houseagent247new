import { Link, useParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, Star, MapPin, BedDouble, ShieldCheck, Lock, Phone, Navigation, Sparkles, Heart, Eye } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { formatNaira } from "@/lib/utils";
import { useGetProperty, useGetPropertyUnlocked, useGetMySubscription, useAddFavorite, useRemoveFavorite, useRecordPropertyView } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthProvider";
import { useEffect } from "react";

export default function ListingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [active, setActive] = useState(0);
  const [favorited, setFavorited] = useState(false);

  const { data: property, isLoading } = useGetProperty(id!);
  const { data: subscription } = useGetMySubscription({ query: { enabled: !!user } });
  const { data: unlocked } = useGetPropertyUnlocked(id!, { query: { enabled: !!user && !!subscription?.active } });
  const recordView = useRecordPropertyView();
  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();

  useEffect(() => {
    if (id) recordView.mutate({ id });
  }, [id]);

  if (isLoading) return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center">
      <div className="size-10 rounded-full border-4 border-yellow-500/30 border-t-yellow-500 animate-spin" />
    </div>
  );

  if (!property) return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center">
      <div className="text-center">
        <h1 className="font-display text-4xl font-bold">Property Not Found</h1>
        <Link to="/listings" className="mt-6 inline-block bg-yellow-500 text-black px-6 py-3 rounded-xl">Back to Listings</Link>
      </div>
    </div>
  );

  const images = property.images?.length ? property.images : ["https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80"];
  const hasUnlocked = !!unlocked;

  async function toggleFavorite() {
    if (!id) return;
    if (favorited) {
      await removeFavorite.mutateAsync({ propertyId: id });
      setFavorited(false);
    } else {
      await addFavorite.mutateAsync({ propertyId: id });
      setFavorited(true);
    }
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      <SiteHeader />
      <main className="pt-28 pb-20 max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between">
          <Link to="/listings" className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition text-sm">
            <ArrowLeft className="size-4" /> Back to listings
          </Link>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Eye className="size-3.5" /> {property.views ?? 0} views
          </div>
        </div>

        <div className="mt-8 grid lg:grid-cols-[1.4fr_1fr] gap-8">
          <div>
            <div className="relative aspect-[4/3] rounded-3xl overflow-hidden">
              <img src={images[active]} alt={property.title} className="w-full h-full object-cover" />
              {(property.verified || property.agent_verified) && (
                <div className="absolute top-4 left-4 bg-yellow-500 text-black px-4 py-2 rounded-full text-sm flex items-center gap-2 font-semibold">
                  <ShieldCheck className="size-4" /> Verified
                </div>
              )}
              {property.boosted && (
                <div className="absolute top-4 right-4 glass px-3 py-1.5 rounded-full text-xs text-yellow-400 flex items-center gap-1">
                  <Star className="size-3 fill-yellow-400" /> Boosted
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setActive(i)} className={`rounded-2xl overflow-hidden border-2 aspect-square ${active === i ? "border-yellow-500" : "border-transparent"}`}>
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-6">
              <div className="flex items-center gap-2 text-gray-400 mb-3 text-sm">
                <MapPin className="size-4" /> {property.lga}, {property.state}
              </div>
              <div className="flex items-start justify-between gap-4">
                <h1 className="font-display text-4xl font-bold leading-tight">{property.title}</h1>
                {user && (
                  <button onClick={toggleFavorite} className={`shrink-0 p-2 rounded-xl transition ${favorited ? "bg-red-500/20 text-red-400" : "bg-white/5 text-gray-400 hover:text-red-400"}`}>
                    <Heart className={`size-5 ${favorited ? "fill-red-400" : ""}`} />
                  </button>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-sm">
                <span className="glass px-3 py-1 rounded-full">{property.type}</span>
                <span className="glass px-3 py-1 rounded-full capitalize">{property.purpose}</span>
                <div className="flex items-center gap-1 glass px-3 py-1 rounded-full">
                  <BedDouble className="size-4" /> {property.bedrooms} bed
                </div>
              </div>
            </div>

            <div className="bg-[#0d1326] rounded-3xl p-6 border border-yellow-500/20 mb-6">
              <div className="font-display text-4xl font-bold text-yellow-500">{formatNaira(property.price_naira)}</div>
              {property.description && <p className="mt-4 text-gray-300 leading-relaxed text-sm">{property.description}</p>}
            </div>

            {/* Contact / unlock section */}
            {hasUnlocked ? (
              <div className="bg-[#0d1326] rounded-3xl p-6 border border-yellow-500/20 space-y-4">
                <div className="flex items-center gap-2 text-yellow-500 text-sm font-semibold">
                  <Sparkles className="size-4" /> Premium Access Unlocked
                </div>
                {unlocked.agent_phone && (
                  <a href={`tel:${unlocked.agent_phone}`} className="flex items-center gap-3 hover:text-yellow-400 transition text-sm">
                    <Phone className="size-5 text-yellow-500" /> {unlocked.agent_phone}
                  </a>
                )}
                {unlocked.agent_whatsapp && (
                  <a href={`https://wa.me/${unlocked.agent_whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-green-400 transition text-sm">
                    <span className="text-green-400 font-bold text-base">W</span> WhatsApp {unlocked.agent_name}
                  </a>
                )}
                {unlocked.full_address && (
                  <div className="flex items-start gap-3 text-sm">
                    <MapPin className="size-5 text-yellow-500 shrink-0 mt-0.5" /> {unlocked.full_address}
                  </div>
                )}
                {(unlocked.latitude && unlocked.longitude) && (
                  <a href={`https://www.google.com/maps?q=${unlocked.latitude},${unlocked.longitude}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-yellow-500 hover:text-yellow-400 transition text-sm">
                    <Navigation className="size-4" /> Open in Google Maps
                  </a>
                )}
              </div>
            ) : user && subscription && !subscription.active ? (
              <div className="relative rounded-3xl overflow-hidden border border-yellow-500/20">
                <div className="p-6 blur-sm select-none">
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3"><Phone className="size-5 text-yellow-500" /> +234 •••• ••• ••••</div>
                    <div className="flex items-center gap-3"><MapPin className="size-5 text-yellow-500" /> Premium Address Locked</div>
                  </div>
                </div>
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                  <div className="text-center px-6">
                    <div className="w-14 h-14 rounded-2xl bg-yellow-500 text-black flex items-center justify-center mx-auto"><Lock className="size-6" /></div>
                    <h2 className="mt-4 font-display text-2xl font-bold">Unlock Premium Access</h2>
                    <p className="mt-2 text-gray-300 text-sm">Subscribe to view full address, phone number and map directions.</p>
                    <button onClick={() => navigate("/subscriptions")} className="mt-5 bg-yellow-500 text-black px-6 py-3 rounded-2xl font-semibold text-sm">View Plans</button>
                  </div>
                </div>
              </div>
            ) : !user ? (
              <div className="relative rounded-3xl overflow-hidden border border-yellow-500/20">
                <div className="p-6 blur-sm select-none text-sm">
                  <div className="flex items-center gap-3"><Phone className="size-5 text-yellow-500" /> +234 •••• ••• ••••</div>
                </div>
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                  <div className="text-center px-6">
                    <div className="w-14 h-14 rounded-2xl bg-yellow-500 text-black flex items-center justify-center mx-auto"><Lock className="size-6" /></div>
                    <h2 className="mt-4 font-display text-2xl font-bold">Sign in to Unlock</h2>
                    <button onClick={() => navigate("/auth/login")} className="mt-5 bg-yellow-500 text-black px-6 py-3 rounded-2xl font-semibold text-sm">Sign In</button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
