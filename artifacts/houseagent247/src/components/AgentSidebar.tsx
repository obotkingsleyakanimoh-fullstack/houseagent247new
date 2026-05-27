import { Link, useLocation } from "react-router-dom";
import { Building2, Plus, CreditCard, BarChart3, ShieldCheck, Star, Settings, LogOut, LayoutDashboard, FileCheck, X } from "lucide-react";
import { useAuth } from "@/context/AuthProvider";
import { useNavigate } from "react-router-dom";

const navLinks = [
  { to: "/dashboard/agent", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/dashboard/new", icon: Plus, label: "Create Listing" },
  { to: "/dashboard/listings", icon: Building2, label: "My Listings" },
  { to: "/dashboard/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/dashboard/subscription", icon: CreditCard, label: "Subscription" },
  { to: "/dashboard/kyc", icon: FileCheck, label: "KYC Verification" },
  { to: "/dashboard/reviews", icon: Star, label: "Reviews" },
  { to: "/dashboard/settings", icon: Settings, label: "Settings" },
];

export function AgentSidebar({ open, onClose }: { open?: boolean; onClose?: () => void }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:flex fixed left-0 top-0 h-screen w-72 bg-[#070707] border-r border-yellow-500/10 z-50 flex-col pt-28 px-4">
        <SidebarContent location={location} onSignOut={handleSignOut} />
      </div>

      {/* Mobile drawer */}
      <div className={`lg:hidden fixed top-0 left-0 h-full w-72 bg-[#070707] border-r border-yellow-500/10 z-[300] transition-all duration-300 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <h2 className="text-xl font-bold">Agent Menu</h2>
          <button onClick={onClose} className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center"><X size={18} /></button>
        </div>
        <div className="p-4"><SidebarContent location={location} onSignOut={handleSignOut} onLinkClick={onClose} /></div>
      </div>

      {open && <div onClick={onClose} className="lg:hidden fixed inset-0 bg-black/60 z-[250]" />}
    </>
  );
}

function SidebarContent({ location, onSignOut, onLinkClick }: { location: ReturnType<typeof useLocation>; onSignOut: () => void; onLinkClick?: () => void }) {
  return (
    <div className="flex flex-col gap-1">
      {navLinks.map(({ to, icon: Icon, label }) => (
        <Link
          key={to}
          to={to}
          onClick={onLinkClick}
          className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition text-sm ${location.pathname === to ? "bg-yellow-500/10 text-yellow-500" : "hover:bg-white/5 text-gray-300"}`}
        >
          <Icon size={18} /> {label}
        </Link>
      ))}
      <button
        onClick={onSignOut}
        className="flex items-center gap-3 px-4 py-3 rounded-2xl hover:bg-red-500/10 text-red-400 transition text-left text-sm mt-4"
      >
        <LogOut size={18} /> Logout
      </button>
    </div>
  );
}
