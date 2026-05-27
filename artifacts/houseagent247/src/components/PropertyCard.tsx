import { Link } from "react-router-dom";
import { Star, MapPin, BedDouble, ShieldCheck } from "lucide-react";
import { formatNaira } from "@/lib/utils";

export interface PropertyCardData {
  id: string;
  title: string;
  type: string;
  description?: string | null;
  price_naira: number;
  state: string;
  lga: string;
  bedrooms: number;
  verified: boolean;
  agent_verified?: boolean | null;
  images: string[];
  boosted?: boolean;
  tier_rank?: number;
  views?: number;
}

export function PropertyCard({ p, index = 0 }: { p: PropertyCardData; index?: number }) {
  const image = p.images?.[0] || "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80";
  return (
    <Link
      to={`/listings/${p.id}`}
      className="group block animate-float-up"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <article className="overflow-hidden rounded-3xl bg-card border border-border/60 hover:border-yellow-500/40 transition-all duration-500 hover:-translate-y-1 hover:shadow-elegant">
        <div className="relative aspect-[4/3] overflow-hidden">
          <img
            src={image}
            alt={p.title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute top-3 left-3 flex gap-2">
            <span className="glass px-3 py-1 rounded-full text-xs">{p.type}</span>
            {(p.verified || p.agent_verified) && (
              <span className="bg-gradient-gold text-gold-foreground px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1">
                <ShieldCheck className="size-3" /> Verified
              </span>
            )}
          </div>
          {p.boosted && (
            <div className="absolute bottom-3 right-3 glass px-3 py-1 rounded-full text-xs inline-flex items-center gap-1 text-yellow-400">
              <Star className="size-3 fill-yellow-400" /> Boosted
            </div>
          )}
        </div>
        <div className="p-5">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5" /> {p.lga}, {p.state}
          </div>
          <h3 className="mt-2 font-display text-lg leading-snug line-clamp-1">{p.title}</h3>
          {p.description && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{p.description}</p>}
          <div className="mt-4 flex items-end justify-between">
            <div>
              <div className="text-xl font-semibold text-gradient-gold">{formatNaira(p.price_naira)}</div>
            </div>
            {p.bedrooms > 0 && (
              <div className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <BedDouble className="size-4" /> {p.bedrooms}
              </div>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}
