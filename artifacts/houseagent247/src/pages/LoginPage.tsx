import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Home } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setError(error.message); setLoading(false); return; }
    navigate("/dashboard");
  }

  async function handleGoogleLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setError(error.message);
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute w-[400px] h-[400px] bg-yellow-500/10 blur-[120px] rounded-full top-[-120px] left-[-120px]" />
      <div className="absolute w-[350px] h-[350px] bg-yellow-500/10 blur-[120px] rounded-full bottom-[-120px] right-[-120px]" />
      <div className="relative z-10 w-full max-w-md bg-[#0b0b0f]/70 backdrop-blur-2xl border border-yellow-500/20 rounded-[28px] p-7 shadow-[0_0_60px_rgba(255,191,0,0.12)]">
        <div className="flex justify-center mb-6">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-yellow-500 flex items-center justify-center">
              <Home className="text-black size-4" />
            </div>
            <span className="text-2xl font-bold tracking-tight font-display">
              HouseAgent<span className="text-yellow-500">247</span>
            </span>
          </Link>
        </div>
        <div className="text-center mb-7">
          <h1 className="text-3xl font-bold mb-2 font-display">Welcome back</h1>
          <p className="text-gray-400 text-sm">Sign in to unlock premium listings</p>
        </div>
        <button onClick={handleGoogleLogin} className="w-full flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 transition py-3 rounded-2xl text-white font-semibold mb-5 text-sm">
          <span className="text-lg font-bold text-blue-400">G</span> Continue with Google
        </button>
        <div className="flex items-center gap-4 mb-5">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-gray-500 text-sm">OR</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>
        {error && <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-sm mb-4">{error}</div>}
        <form onSubmit={handleLogin} className="space-y-4">
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#111114]/90 border border-yellow-500/10 focus:border-yellow-500 outline-none rounded-2xl px-5 py-3 text-white text-sm" required />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-[#111114]/90 border border-yellow-500/10 focus:border-yellow-500 outline-none rounded-2xl px-5 py-3 text-white text-sm" required />
          <button type="submit" disabled={loading} className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 transition text-black font-bold py-3 rounded-2xl text-sm shadow-[0_0_40px_rgba(255,191,0,0.25)]">
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <div className="mt-5 flex items-center justify-between text-sm text-gray-400">
          <span />
          <Link to="/auth/signup" className="text-yellow-500 hover:text-yellow-400 font-semibold">Create account →</Link>
        </div>
      </div>
    </div>
  );
}
