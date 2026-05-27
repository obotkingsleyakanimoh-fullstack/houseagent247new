import { setBaseUrl, setAuthTokenGetter } from "@workspace/api-client-react";
import { supabase } from "@/lib/supabase";

export function initApiClient() {
  const base = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
  setBaseUrl(base || null);

  setAuthTokenGetter(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  });
}
