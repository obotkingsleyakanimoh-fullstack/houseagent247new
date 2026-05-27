import { useState } from "react";
import { Search, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";

const LAGOS_LOCATIONS = [
  "Lekki Phase 1", "Lekki Phase 2", "Ikoyi", "Victoria Island", "Banana Island",
  "Yaba", "Surulere", "Ikeja", "Ikeja GRA", "Maryland",
  "Ojodu", "Agege", "Berger", "Gbagada", "Ketu",
  "Ajah", "Sangotedo", "Chevron", "Oniru", "Osapa",
  "Badore", "Awoyaya", "Magodo", "Ojota", "Mile 12",
  "Isale Eko", "Lagos Island", "Apapa", "Festac", "Amuwo-Odofin",
];

export function SearchBar() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const suggestions = q.trim()
    ? LAGOS_LOCATIONS.filter((l) => l.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
    : LAGOS_LOCATIONS.slice(0, 8);

  const go = (location?: string) => {
    const params = new URLSearchParams();
    if (location || q.trim()) params.set("search", location || q.trim());
    navigate(`/listings?${params.toString()}`);
  };

  return (
    <div className="relative w-full max-w-2xl">
      <form
        onSubmit={(e) => { e.preventDefault(); go(); }}
        className="glass rounded-full p-2 pl-6 flex items-center gap-3 shadow-elegant"
      >
        <Search className="size-5 text-gold shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search by State, LGA — try Lekki, Ikoyi, Yaba…"
          className="flex-1 bg-transparent outline-none text-base placeholder:text-muted-foreground py-3"
        />
        <button type="submit" className="rounded-full bg-gradient-gold text-gold-foreground px-6 py-3 text-sm font-medium shadow-gold-glow hover:brightness-110 transition">
          Search
        </button>
      </form>
      {open && suggestions.length > 0 && (
        <div className="absolute z-20 left-0 right-0 mt-2 glass rounded-2xl overflow-hidden shadow-elegant animate-float-up">
          <div className="px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground">Popular in Lagos</div>
          <ul className="max-h-72 overflow-auto">
            {suggestions.map((loc) => (
              <li key={loc}>
                <button type="button" onMouseDown={() => go(loc)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-accent transition-colors">
                  <MapPin className="size-4 text-gold" />
                  <span>{loc}</span>
                  <span className="ml-auto text-xs text-muted-foreground">Lagos</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
