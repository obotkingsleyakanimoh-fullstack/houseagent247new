export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 mt-24">
      <div className="mx-auto max-w-7xl px-6 py-12 grid gap-8 md:grid-cols-4 text-sm">
        <div>
          <div className="font-display text-2xl">HouseAgent<span className="text-gradient-gold">247</span></div>
          <p className="mt-3 text-muted-foreground max-w-xs">Nigeria's trusted marketplace for verified homes and agents.</p>
        </div>
        <div>
          <div className="font-medium mb-3">Explore</div>
          <ul className="space-y-2 text-muted-foreground">
            <li>Lekki</li><li>Ikoyi</li><li>Victoria Island</li><li>Yaba</li>
          </ul>
        </div>
        <div>
          <div className="font-medium mb-3">Company</div>
          <ul className="space-y-2 text-muted-foreground">
            <li>About</li><li>Careers</li><li>Press</li><li>Contact</li>
          </ul>
        </div>
        <div>
          <div className="font-medium mb-3">Trust & Safety</div>
          <ul className="space-y-2 text-muted-foreground">
            <li>Verified agents</li><li>Secure payments</li><li>Report a listing</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} HouseAgent247. Crafted in Lagos.
      </div>
    </footer>
  );
}
