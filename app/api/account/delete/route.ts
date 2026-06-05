import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(_request: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const admin = createAdminClient();

  // Supprime l'utilisateur auth → cascade sur les tables via FK
  const { error } = await admin.auth.admin.deleteUser(user.id);

  if (error) {
    console.error("[account/delete]", error);
    return NextResponse.json({ error: "Impossible de supprimer le compte." }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
