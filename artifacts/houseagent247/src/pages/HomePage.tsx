import { useState, useEffect } from "react";
import { ArrowRight, ShieldCheck, MapPin, Star, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SearchBar } from "@/components/SearchBar";
import { PropertyCard } from "@/components/PropertyCard";
import { useGetFeaturedProperties } from "@workspace/api-client-react";

const HOUSE_IMAGES = [
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80",
  "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800&q=80",
  "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800&q=80",
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80",
  "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&q=80",
];

function ScrollingHouses() {
  const row = [...HOUSE_IMAGES, ...HOUSE_IMAGES];
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="flex gap-4 h-full w-[200%] animate-scroll-x will-change-transform">
        {row.map((src, i) => (
          <div key={i} className="relative h-full w-[40vw] md:w-[28vw] shrink-0">
            <img src={src} alt="" aria-hidden className="h-full w-full object-cover" loading={i < 2 ? "eager" : "lazy"} />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-overlay-dark" />
      <div className="absolute inset-0 bg-background/55" />
    </div>
  );
}

export default function HomePage() {
  const { data: featured } = useGetFeaturedProperties();

  return (
    <div className="min-h-screen bg-black">
      <SiteHeader />

      {/* HERO */}
      <section className="relative min-h-screen flex items-center justify-center pt-24 pb-16">
        <ScrollingHouses />
        <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
          <div className="inline-flex items-center gap-2 glass px-4 py-1.5 rounded-full text-xs uppercase tracking-[0.2em] text-gold animate-float-up">
            <ShieldCheck className="size-3.5" /> Verified Nigerian Agents
          </div>
          <h1 className="mt-6 font-display text-5xl md:text-7xl lg:text-8xl leading-[0.95] animate-float-up" style={{ animationDelay: "100ms" }}>
            Find Trusted Homes<br />Across<span className="text-gradient-gold"> Lagos & Nigeria</span>
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-base md:text-lg text-muted-foreground animate-float-up" style={{ animationDelay: "200ms" }}>
            Connect with verified agents, discover real properties, and unlock premium location access securely.
          </p>
          <div className="mt-10 flex justify-center animate-float-up" style={{ animationDelay: "300ms" }}>
            <SearchBar />
          </div>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center animate-float-up" style={{ animationDelay: "400ms" }}>
            <Link to="/listings" className="group inline-flex items-center justify-center gap-2 rounded-full bg-gradient-gold text-gold-foreground px-8 py-4 font-medium shadow-gold-glow hover:brightness-110 transition">
              I Am a Renter <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/auth/signup" className="group inline-flex items-center justify-center gap-2 rounded-full glass text-foreground px-8 py-4 font-medium hover:bg-white/10 transition">
              I Am an Agent <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="mt-14 grid grid-cols-3 gap-6 max-w-xl mx-auto text-center animate-float-up" style={{ animationDelay: "500ms" }}>
            {[{ v: "2,400+", l: "Verified listings" }, { v: "850+", l: "Trusted agents" }, { v: "4.9★", l: "Renter rating" }].map((s) => (
              <div key={s.l}>
                <div className="font-display text-2xl md:text-3xl text-gradient-gold">{s.v}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED */}
      {featured && featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-24">
          <div className="flex items-end justify-between mb-10">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-gold">Hand-picked</div>
              <h2 className="mt-2 font-display text-4xl md:text-5xl">Featured properties</h2>
            </div>
            <Link to="/listings" className="hidden sm:inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              View all <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((p, i) => <PropertyCard key={p.id} p={p} index={i} />)}
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section id="how" className="mx-auto max-w-7xl px-6 py-24">
        <div className="text-center max-w-2xl mx-auto">
          <div className="text-xs uppercase tracking-[0.2em] text-gold">How it works</div>
          <h2 className="mt-2 font-display text-4xl md:text-5xl">Rent smart. Rent safe.</h2>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            { i: MapPin, t: "Search & explore", d: "Browse verified homes by State, LGA, or LCDA — completely free." },
            { i: Lock, t: "Unlock with subscription", d: "Subscribe to reveal agent phone, exact address & GPS directions." },
            { i: Star, t: "Rate & review", d: "Help others by rating agents and homes after your experience." },
          ].map((s, i) => (
            <div key={i} className="glass rounded-3xl p-8 hover:border-gold/30 transition">
              <div className="size-12 rounded-2xl bg-gradient-gold grid place-items-center text-gold-foreground shadow-gold-glow">
                <s.i className="size-5" />
              </div>
              <h3 className="mt-5 font-display text-xl">{s.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FOR AGENTS */}
      <section id="agents" className="mx-auto max-w-7xl px-6 py-24">
        <div className="relative overflow-hidden rounded-3xl glass p-10 md:p-16 text-center">
          <div className="absolute -top-20 -right-20 size-80 rounded-full bg-gradient-gold opacity-20 blur-3xl" />
          <div className="relative">
            <div className="text-xs uppercase tracking-[0.2em] text-gold">For agents</div>
            <h2 className="mt-3 font-display text-4xl md:text-5xl max-w-2xl mx-auto">
              List your properties. Reach<span className="text-gradient-gold"> verified renters</span>
            </h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              Get a verified badge, post unlimited listings, and manage everything from one beautiful dashboard.
            </p>
            <Link to="/auth/signup" className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-gold text-gold-foreground px-8 py-4 font-medium shadow-gold-glow hover:brightness-110 transition">
              Become an Agent <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
