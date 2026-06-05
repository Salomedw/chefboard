import { createClient } from "@supabase/supabase-js";

// Client avec service_role : bypass RLS — réservé aux routes serveur protégées
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
