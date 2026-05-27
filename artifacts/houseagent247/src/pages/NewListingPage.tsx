import { useState, useRef } from "react";
import { Upload, Camera, Building2 } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentSidebar } from "@/components/AgentSidebar";
import { useCreateProperty, useGetMyProfile } from "@workspace/api-client-react";
import { supabase } from "@/lib/supabase";
import { useNavigate } from "react-router-dom";

const NIGERIAN_STATES = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];
const PROPERTY_TYPES = ["Mini Flat","Self Contain","One Bedroom","Two Bedroom","Three Bedroom","Duplex","Bungalow","Shortlet"];

export default function NewListingPage() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const { data: profile } = useGetMyProfile();
  const createProperty = useCreateProperty();

  const [form, setForm] = useState({
    title: "", description: "", type: "", purpose: "rent",
    price_naira: "", bedrooms: "", bathrooms: "", parking: "",
    furnished: "", state: "Lagos", lga: "", lcda: "", address: "",
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function uploadImages(files: FileList) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const urls: string[] = [];
    for (let i = 0; i < files.length; i++) {
      setUploadProgress(`Uploading image ${i + 1}/${files.length}…`);
      const file = files[i];
      const path = `${session.user.id}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("property-images").upload(path, file, { upsert: true });
      if (!error) {
        const { data } = supabase.storage.from("property-images").getPublicUrl(path);
        urls.push(data.publicUrl);
      }
    }
    setImages((prev) => [...prev, ...urls]);
    setUploadProgress("");
  }

  async function uploadVideo(file: File) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    setUploadProgress("Uploading video…");
    const path = `${session.user.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("property-images").upload(path, file, { upsert: true });
    if (!error) {
      const { data } = supabase.storage.from("property-images").getPublicUrl(path);
      setVideoUrl(data.publicUrl);
    }
    setUploadProgress("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    if (profile.kyc_status !== "approved") {
      alert("Please complete KYC verification before posting a listing.");
      navigate("/dashboard/kyc");
      return;
    }
    setLoading(true);
    try {
      await createProperty.mutateAsync({
        data: {
          title: form.title,
          description: form.description,
          type: form.type,
          purpose: form.purpose,
          price_naira: Number(form.price_naira),
          bedrooms: Number(form.bedrooms) || 0,
          bathrooms: Number(form.bathrooms) || 0,
          parking: Number(form.parking) || undefined,
          furnished: form.furnished === "Yes" ? true : form.furnished === "No" ? false : undefined,
          state: form.state,
          lga: form.lga,
          lcda: form.lcda,
          address: form.address,
          images,
          video_url: videoUrl || undefined,
        },
      });
      navigate("/dashboard/listings");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create listing";
      alert(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <AgentSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="pt-28 px-6 pb-20 max-w-5xl mx-auto lg:ml-72">
        <div className="mb-12">
          <p className="text-yellow-500 uppercase tracking-[0.3em] text-xs mb-2">Create Listing</p>
          <h1 className="font-display text-5xl font-bold mb-4">New Property</h1>
          <p className="text-gray-400">Post your property to the marketplace.</p>
        </div>

        {profile && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-3xl p-5 mb-8 text-sm">
            <span className="text-yellow-400 font-semibold">Plan: {profile.subscription_plan || "FREE"}</span>
            <span className="text-gray-400 ml-3">· {profile.listings_count ?? 0} listings used</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Property Details */}
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 flex items-center justify-center"><Building2 className="text-yellow-500" size={20} /></div>
              <div><h2 className="font-display text-2xl font-bold">Property Details</h2><p className="text-gray-400 text-sm">Basic information about the property.</p></div>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <input name="title" placeholder="Property title *" onChange={handleChange} required className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
              <select name="type" onChange={handleChange} required className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm">
                <option value="">Property Type *</option>
                {PROPERTY_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
              <select name="purpose" onChange={handleChange} className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm">
                <option value="rent">For Rent</option>
                <option value="sale">For Sale</option>
                <option value="shortlet">Shortlet</option>
              </select>
              <input name="price_naira" type="number" placeholder="Price (₦) *" onChange={handleChange} required className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
              <input name="bedrooms" type="number" placeholder="Bedrooms" onChange={handleChange} className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
              <input name="bathrooms" type="number" placeholder="Bathrooms" onChange={handleChange} className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
              <input name="parking" type="number" placeholder="Parking spaces" onChange={handleChange} className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
              <select name="furnished" onChange={handleChange} className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm">
                <option value="">Furnished?</option>
                <option>Yes</option><option>No</option>
              </select>
            </div>
            <textarea name="description" placeholder="Property description" onChange={handleChange} rows={4} className="w-full mt-5 bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
          </div>

          {/* Location */}
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-8">
            <h2 className="font-display text-2xl font-bold mb-7">Location</h2>
            <div className="grid md:grid-cols-2 gap-5">
              <select name="state" onChange={handleChange} className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm">
                {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <input name="lga" placeholder="LGA *" onChange={handleChange} required className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
              <input name="lcda" placeholder="LCDA (optional)" onChange={handleChange} className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
              <input name="address" placeholder="Street address *" onChange={handleChange} required className="bg-[#111114] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-yellow-500 text-sm" />
            </div>
          </div>

          {/* Media */}
          <div className="bg-[#0b0b0f] border border-yellow-500/10 rounded-[32px] p-8">
            <h2 className="font-display text-2xl font-bold mb-7">Media Uploads</h2>
            {uploadProgress && <p className="text-yellow-400 text-sm mb-4">{uploadProgress}</p>}
            {images.length > 0 && (
              <div className="grid grid-cols-4 gap-3 mb-5">
                {images.map((url, i) => <img key={i} src={url} alt="" className="rounded-xl aspect-square object-cover" />)}
              </div>
            )}
            <div className="grid md:grid-cols-2 gap-5">
              <label className="bg-[#111114] border border-dashed border-yellow-500/20 rounded-3xl p-10 flex flex-col items-center justify-center cursor-pointer hover:border-yellow-500 transition">
                <Camera className="text-yellow-500 mb-4" size={36} />
                <span className="text-base font-semibold mb-2">Upload Property Images</span>
                <span className="text-gray-400 text-center text-sm">Camera capture enabled for anti-scam verification.</span>
                <input ref={imageInputRef} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => e.target.files && uploadImages(e.target.files)} />
              </label>
              <label className="bg-[#111114] border border-dashed border-yellow-500/20 rounded-3xl p-10 flex flex-col items-center justify-center cursor-pointer hover:border-yellow-500 transition">
                <Upload className="text-yellow-500 mb-4" size={36} />
                <span className="text-base font-semibold mb-2">Upload Property Video</span>
                <span className="text-gray-400 text-center text-sm">{videoUrl ? "✓ Video uploaded" : "Short walkthrough video recommended."}</span>
                <input ref={videoInputRef} type="file" accept="video/*" hidden onChange={(e) => e.target.files?.[0] && uploadVideo(e.target.files[0])} />
              </label>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-black py-5 rounded-2xl font-bold text-base shadow-[0_0_40px_rgba(255,191,0,0.3)]">
            {loading ? "Publishing…" : "Publish Property"}
          </button>
        </form>
      </main>
    </div>
  );
}
