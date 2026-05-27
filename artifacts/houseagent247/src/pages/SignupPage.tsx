import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Home, User, Building2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function SignupPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<"renter" | "agent">("renter");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone, role } },
    });
    if (error) { setError(error.message); setLoading(false); return; }
    navigate(role === "agent" ? "/dashboard/agent" : "/dashboard/renter");
  }

  async function handleGoogleSignup() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?role=${role}` },
    });
    if (error) setError(error.message);
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-6 relative overflow-hidden py-10">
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
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold mb-2 font-display">Create account</h1>
          <p className="text-gray-400 text-sm">Join Nigeria's premium property marketplace</p>
        </div>
        <div className="grid grid-cols-2 gap-4 mb-5">
          <button type="button" onClick={() => setRole("renter")} className={`p-4 rounded-[22px] border transition-all text-left ${role === "renter" ? "border-yellow-500 bg-yellow-500/10" : "border-white/10 bg-[#111114]"}`}>
            <User className="mb-3 text-yellow-500 size-5" />
            <h3 className="text-lg font-bold font-display">Renter</h3>
            <p className="text-gray-400 text-xs mt-1">Find a home</p>
          </button>
          <button type="button" onClick={() => setRole("agent")} className={`p-4 rounded-[22px] border transition-all text-left ${role === "agent" ? "border-yellow-500 bg-yellow-500/10" : "border-white/10 bg-[#111114]"}`}>
            <Building2 className="mb-3 text-yellow-500 size-5" />
            <h3 className="text-lg font-bold font-display">Agent</h3>
            <p className="text-gray-400 text-xs mt-1">List properties</p>
          </button>
        </div>
        <button onClick={handleGoogleSignup} className="w-full flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 transition py-3 rounded-2xl text-white font-semibold mb-5 text-sm">
          <span className="text-lg font-bold text-blue-400">G</span> Continue with Google
        </button>
        <div className="flex items-center gap-4 mb-5">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-gray-500 text-sm">OR</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>
        {error && <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-sm mb-4">{error}</div>}
        <form onSubmit={handleSignup} className="space-y-3">
          <input type="text" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-[#111114]/90 border border-yellow-500/10 focus:border-yellow-500 outline-none rounded-2xl px-5 py-3 text-white text-sm" required />
          <input type="tel" placeholder="Phone (+234...)" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full bg-[#111114]/90 border border-yellow-500/10 focus:border-yellow-500 outline-none rounded-2xl px-5 py-3 text-white text-sm" required />
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#111114]/90 border border-yellow-500/10 focus:border-yellow-500 outline-none rounded-2xl px-5 py-3 text-white text-sm" required />
          <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} className="w-full bg-[#111114]/90 border border-yellow-500/10 focus:border-yellow-500 outline-none rounded-2xl px-5 py-3 text-white text-sm" required />
          <button type="submit" disabled={loading} className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 transition text-black font-bold py-3 rounded-2xl text-sm shadow-[0_0_40px_rgba(255,191,0,0.25)]">
            {loading ? "Creating..." : `Create ${role} account`}
          </button>
        </form>
        <div className="mt-5 text-center text-sm text-gray-400">
          Already have an account?{" "}
          <Link to="/auth/login" className="text-yellow-500 hover:text-yellow-400 font-semibold">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
