import { Link, useNavigate } from "react-router-dom";
import { Home, LogOut, LayoutDashboard, User as UserIcon } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/context/AuthProvider";

export function SiteHeader() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  async function handleSignOut() {
    setOpen(false);
    await signOut();
    navigate("/");
  }

  return (
    <header className="fixed top-0 inset-x-0 z-50 border-b border-white/10 bg-black/30 backdrop-blur-xl">
      <div className="w-full flex items-center justify-between px-6 md:px-10 py-4 relative">
        <Link to="/" className="flex items-center gap-3 flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-yellow-500 flex items-center justify-center shadow-lg">
            <Home className="text-black" size={16} />
          </div>
          <h1 className="text-xl leading-none font-bold tracking-tight text-white font-display">
            HouseAgent<span className="text-yellow-500">247</span>
          </h1>
        </Link>

        <nav className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center gap-12 text-base text-gray-300">
          <Link to="/listings" className="hover:text-yellow-500 transition">Explore</Link>
          <a href="/#how" className="hover:text-yellow-500 transition">How it works</a>
          <Link to="/dashboard/agent" className="hover:text-yellow-500 transition">For Agents</Link>
        </nav>

        <div className="flex items-center justify-end flex-shrink-0">
          {!user ? (
            <div className="flex items-center gap-4">
              <Link to="/auth/login" className="text-white/80 hover:text-white transition text-sm">Sign in</Link>
              <Link to="/auth/signup" className="bg-yellow-500 hover:bg-yellow-400 text-black px-5 py-2 rounded-full font-semibold transition text-sm">
                Get started
              </Link>
            </div>
          ) : (
            <div className="relative">
              <button
                onClick={() => setOpen(!open)}
                className="w-10 h-10 rounded-full bg-yellow-500 text-black flex items-center justify-center font-bold shadow-lg"
              >
                {(user.email || "U")[0].toUpperCase()}
              </button>
              {open && (
                <div className="absolute right-0 mt-4 w-68 rounded-3xl border border-white/10 bg-[#0b0b0f]/90 backdrop-blur-2xl p-4 shadow-2xl z-50">
                  <div className="pb-3 border-b border-white/5 mb-3">
                    <p className="text-sm text-gray-400 truncate">{user.email}</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Link to="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-2xl hover:bg-white/5 transition text-white text-sm" onClick={() => setOpen(false)}>
                      <LayoutDashboard size={16} /> Dashboard
                    </Link>
                    <Link to="/subscriptions" className="flex items-center gap-3 px-4 py-3 rounded-2xl hover:bg-white/5 transition text-white text-sm" onClick={() => setOpen(false)}>
                      <UserIcon size={16} /> My subscription
                    </Link>
                    <button onClick={handleSignOut} className="flex items-center gap-3 px-4 py-3 rounded-2xl hover:bg-red-500/10 transition text-red-400 text-sm">
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
