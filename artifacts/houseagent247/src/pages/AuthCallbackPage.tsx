import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    async function syncUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/auth/login"); return; }

      // Get role from query param (passed during OAuth redirect)
      const params = new URLSearchParams(window.location.search);
      const role = params.get("role") || "renter";

      // Check if profile exists, upsert role
      const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).single();
      if (!profile) {
        await supabase.from("profiles").insert({ id: user.id, full_name: user.user_metadata.full_name, phone: user.user_metadata.phone });
      }

      // Upsert user role via API
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await fetch(`${import.meta.env.BASE_URL?.replace(/\/$/, "")}/api/profile`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${session.access_token}` },
            body: JSON.stringify({ role }),
          });
        }
      } catch { /* ignore */ }

      navigate(role === "agent" ? "/dashboard/agent" : "/dashboard/renter");
    }
    syncUser();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center text-white">
      <div className="size-10 rounded-full border-4 border-yellow-500/30 border-t-yellow-500 animate-spin" />
    </div>
  );
}
