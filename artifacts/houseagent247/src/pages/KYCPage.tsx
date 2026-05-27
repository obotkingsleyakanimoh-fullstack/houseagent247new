import { useState, useRef } from "react";
import { ShieldCheck, Upload, Menu } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentSidebar } from "@/components/AgentSidebar";
import { useSubmitKyc, useGetMyKyc } from "@workspace/api-client-react";
import { supabase } from "@/lib/supabase";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthProvider";

const NIGERIAN_STATES = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];

export default function KYCPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [idImageUrl, setIdImageUrl] = useState("");
  const [selfieUrl, setSelfieUrl] = useState("");
  const [uploadMsg, setUploadMsg] = useState("");
  const idRef = useRef<HTMLInputElement>(null);
  const selfieRef = useRef<HTMLInputElement>(null);
  const submitKyc = useSubmitKyc();
  const { data: existingKyc } = useGetMyKyc();

  const [form, setForm] = useState({ full_name: "", dob: "", phone: "", state: "Lagos", lga: "", lcda: "", address: "", id_type: "" });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function uploadFile(file: File, bucket: string, prefix: string): Promise<string> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return "";
    const path = `${session.user.id}/${prefix}-${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
    if (error) return "";
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      await submitKyc.mutateAsync({
        data: { ...form, id_image_url: idImageUrl, selfie_url: selfieUrl },
      });
      navigate("/dashboard/agent");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to submit KYC");
    } finally {
      setLoading(false);
    }
  }

  if (existingKyc) {
    return (
      <div className="min-h-screen bg-black text-white">
        <SiteHeader />
        <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
        <main className="pt-28 px-6 pb-20 max-w-3xl mx-auto lg:ml-72">
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-12 text-center">
            <ShieldCheck className={`mx-auto mb-6 ${existingKyc.status === "approved" ? "text-green-400" : "text-yellow-500"}`} size={48} />
            <h1 className="font-display text-4xl font-bold mb-4">KYC {existingKyc.status === "approved" ? "Approved" : existingKyc.status === "rejected" ? "Rejected" : "Under Review"}</h1>
            <p className="text-gray-400">
              {existingKyc.status === "approved" ? "Your identity has been verified. You can now post listings." :
               existingKyc.status === "rejected" ? `Rejected: ${existingKyc.rejection_reason || "Please resubmit with valid documents."}` :
               "Your KYC submission is under review. We'll notify you within 24 hours."}
            </p>
            {existingKyc.status !== "rejected" && (
              <div className={`mt-6 inline-flex px-6 py-3 rounded-full text-sm font-semibold ${existingKyc.status === "approved" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>
                Status: {existingKyc.status}
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="pt-28 px-6 pb-20 max-w-4xl mx-auto lg:ml-72">
        <div className="flex items-start gap-4 mb-10">
          <button onClick={() => setMenuOpen(true)} className="lg:hidden w-12 h-12 rounded-2xl bg-yellow-500 text-black flex items-center justify-center"><Menu size={20} /></button>
          <div>
            <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-2">Verification</p>
            <h1 className="font-display text-5xl font-bold mb-3">Complete KYC</h1>
            <p className="text-gray-400">Verify your identity before posting properties.</p>
          </div>
        </div>

        {uploadMsg && <p className="text-yellow-400 text-sm mb-4">{uploadMsg}</p>}

        <form onSubmit={handleSubmit} className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-8 space-y-7">
          <div className="grid md:grid-cols-2 gap-5">
            {[
              { name: "full_name", label: "Full Name", type: "text" },
              { name: "dob", label: "Date of Birth", type: "date" },
              { name: "phone", label: "Phone Number", type: "tel" },
              { name: "lga", label: "LGA", type: "text" },
              { name: "lcda", label: "LCDA (optional)", type: "text" },
            ].map(({ name, label, type }) => (
              <div key={name}>
                <label className="block mb-2 text-sm text-gray-400">{label}</label>
                <input type={type} name={name} required={name !== "lcda"} onChange={handleChange} className="w-full bg-[#111114] border border-white/10 rounded-2xl px-5 py-3.5 outline-none focus:border-yellow-500 text-sm" />
              </div>
            ))}
            <div>
              <label className="block mb-2 text-sm text-gray-400">State</label>
              <select name="state" onChange={handleChange} className="w-full bg-[#111114] border border-white/10 rounded-2xl px-5 py-3.5 outline-none focus:border-yellow-500 text-sm">
                {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block mb-2 text-sm text-gray-400">Home Address</label>
            <input type="text" name="address" required onChange={handleChange} className="w-full bg-[#111114] border border-white/10 rounded-2xl px-5 py-3.5 outline-none focus:border-yellow-500 text-sm" />
          </div>

          <div>
            <label className="block mb-2 text-sm text-gray-400">ID Type</label>
            <select name="id_type" required onChange={handleChange} className="w-full bg-[#111114] border border-white/10 rounded-2xl px-5 py-3.5 outline-none focus:border-yellow-500 text-sm">
              <option value="">Select ID Type</option>
              <option value="nin">National ID (NIN)</option>
              <option value="drivers">Driver's License</option>
              <option value="passport">International Passport</option>
              <option value="voters">Voter's Card</option>
            </select>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="block mb-2 text-sm text-gray-400">Upload ID Document</label>
              <label className="bg-[#111114] border border-dashed border-yellow-500/20 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer hover:border-yellow-500 transition">
                <Upload className={`mb-3 ${idImageUrl ? "text-green-400" : "text-yellow-500"}`} size={28} />
                <span className="text-sm text-gray-400 text-center">{idImageUrl ? "✓ ID uploaded" : "Upload valid ID document"}</span>
                <input type="file" accept="image/*" hidden ref={idRef} onChange={async (e) => {
                  if (e.target.files?.[0]) {
                    setUploadMsg("Uploading ID…");
                    const url = await uploadFile(e.target.files[0], "kyc-documents", "id");
                    setIdImageUrl(url);
                    setUploadMsg("");
                  }
                }} />
              </label>
            </div>
            <div>
              <label className="block mb-2 text-sm text-gray-400">Upload Selfie</label>
              <label className="bg-[#111114] border border-dashed border-yellow-500/20 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer hover:border-yellow-500 transition">
                <ShieldCheck className={`mb-3 ${selfieUrl ? "text-green-400" : "text-yellow-500"}`} size={28} />
                <span className="text-sm text-gray-400 text-center">{selfieUrl ? "✓ Selfie uploaded" : "Upload clear selfie photo"}</span>
                <input type="file" accept="image/*" capture="user" hidden ref={selfieRef} onChange={async (e) => {
                  if (e.target.files?.[0]) {
                    setUploadMsg("Uploading selfie…");
                    const url = await uploadFile(e.target.files[0], "kyc-documents", "selfie");
                    setSelfieUrl(url);
                    setUploadMsg("");
                  }
                }} />
              </label>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-black py-5 rounded-2xl font-bold text-base shadow-[0_0_40px_rgba(255,191,0,0.3)]">
            {loading ? "Submitting…" : "Submit KYC"}
          </button>
        </form>
      </main>
    </div>
  );
}
