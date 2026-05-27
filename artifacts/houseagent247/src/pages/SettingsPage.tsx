import { useState, useEffect } from "react";
import { User, Camera, ShieldCheck, Lock, Save, Menu } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentSidebar } from "@/components/AgentSidebar";
import { useGetMyProfile, useUpdateMyProfile } from "@workspace/api-client-react";
import { supabase } from "@/lib/supabase";

export default function SettingsPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const { data: profile, refetch } = useGetMyProfile();
  const updateProfile = useUpdateMyProfile();

  const [form, setForm] = useState({ full_name: "", phone: "", agent_bio: "" });

  useEffect(() => {
    if (profile) {
      setForm({ full_name: profile.full_name || "", phone: profile.phone || "", agent_bio: profile.agent_bio || "" });
      setAvatarUrl(profile.avatar_url || "");
    }
  }, [profile]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function uploadAvatar(file: File) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const path = `${session.user.id}/avatar-${Date.now()}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (!error) {
      const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      setAvatarUrl(url);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile.mutateAsync({ data: { ...form, avatar_url: avatarUrl || undefined } });
      refetch();
    } catch (err) {
      alert("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="pt-28 px-6 pb-20 max-w-5xl mx-auto lg:ml-72">
        <div className="flex items-start gap-4 mb-14">
          <button onClick={() => setMenuOpen(true)} className="lg:hidden w-12 h-12 rounded-2xl bg-yellow-500 text-black flex items-center justify-center"><Menu size={20} /></button>
          <div>
            <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-2">Settings</p>
            <h1 className="font-display text-5xl font-bold mb-3">Account Settings</h1>
            <p className="text-gray-400 text-sm">Manage your agent profile and preferences.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-8">
          {/* Profile info */}
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-3xl bg-yellow-500/10 flex items-center justify-center"><User className="text-yellow-500" size={24} /></div>
              <div>
                <h2 className="font-display text-3xl font-bold">Profile Information</h2>
                <p className="text-gray-400 text-sm">Update your public agent profile.</p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label className="block mb-2 text-sm text-gray-400">Full Name</label>
                <input type="text" name="full_name" value={form.full_name} onChange={handleChange} className="w-full bg-[#111114] border border-white/10 rounded-2xl px-5 py-3.5 outline-none focus:border-yellow-500 text-sm" />
              </div>
              <div>
                <label className="block mb-2 text-sm text-gray-400">Phone Number</label>
                <input type="tel" name="phone" value={form.phone} onChange={handleChange} className="w-full bg-[#111114] border border-white/10 rounded-2xl px-5 py-3.5 outline-none focus:border-yellow-500 text-sm" />
              </div>
            </div>
            <div className="mt-5">
              <label className="block mb-2 text-sm text-gray-400">Professional Bio</label>
              <textarea name="agent_bio" value={form.agent_bio} onChange={handleChange} rows={4} placeholder="Tell renters about yourself..." className="w-full bg-[#111114] border border-white/10 rounded-2xl px-5 py-3.5 outline-none focus:border-yellow-500 text-sm" />
            </div>
          </div>

          {/* Avatar */}
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-3xl bg-yellow-500/10 flex items-center justify-center"><Camera className="text-yellow-500" size={24} /></div>
              <div>
                <h2 className="font-display text-3xl font-bold">Profile Photo</h2>
                <p className="text-gray-400 text-sm">Upload your professional profile image.</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              {avatarUrl && <img src={avatarUrl} alt="Avatar" className="w-20 h-20 rounded-2xl object-cover border border-yellow-500/30" />}
              <label className="flex-1 bg-[#111114] border border-dashed border-yellow-500/20 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer hover:border-yellow-500 transition">
                <Camera className="text-yellow-500 mb-3" size={28} />
                <p className="text-sm text-gray-400">{avatarUrl ? "Change photo" : "Upload profile photo"}</p>
                <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
              </label>
            </div>
          </div>

          {/* Verification status */}
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-3xl bg-yellow-500/10 flex items-center justify-center"><ShieldCheck className="text-yellow-500" size={24} /></div>
              <div>
                <h2 className="font-display text-3xl font-bold">Verification Status</h2>
                <p className="text-gray-400 text-sm">Security and identity verification.</p>
              </div>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { label: "KYC", status: profile?.kyc_status === "approved" },
                { label: "Email", status: true },
                { label: "Agent Badge", status: profile?.agent_verified },
              ].map(({ label, status }) => (
                <div key={label} className="bg-[#111114] rounded-2xl p-5">
                  <h3 className="font-semibold mb-3">{label}</h3>
                  <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${status ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>
                    {status ? "Verified" : "Pending"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Security */}
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-3xl bg-yellow-500/10 flex items-center justify-center"><Lock className="text-yellow-500" size={24} /></div>
              <div>
                <h2 className="font-display text-3xl font-bold">Password Security</h2>
                <p className="text-gray-400 text-sm">Update your account password via Supabase auth.</p>
              </div>
            </div>
            <button type="button" onClick={async () => {
              const { data: { session } } = await supabase.auth.getSession();
              if (session?.user.email) {
                await supabase.auth.resetPasswordForEmail(session.user.email);
                alert("Password reset email sent.");
              }
            }} className="bg-[#111114] hover:bg-white/5 border border-white/10 px-6 py-3 rounded-2xl text-sm font-semibold transition">
              Send Password Reset Email
            </button>
          </div>

          <button type="submit" disabled={saving} className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-black py-5 rounded-2xl font-bold text-base shadow-[0_0_40px_rgba(255,191,0,0.3)] flex items-center justify-center gap-3">
            <Save size={20} /> {saving ? "Saving…" : "Save Settings"}
          </button>
        </form>
      </main>
    </div>
  );
}
