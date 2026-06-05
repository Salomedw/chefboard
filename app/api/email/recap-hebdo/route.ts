import { createAdminClient } from "@/lib/supabase/admin";
import { sendRecapHebdo } from "@/lib/email";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // secondes (Vercel Pro/Teams)

export async function GET(request: NextRequest) {
  // Sécurité : vérification du secret Vercel Cron
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Période : 7 derniers jours
  const fin = new Date();
  fin.setHours(23, 59, 59, 999);
  const debut = new Date(fin);
  debut.setDate(debut.getDate() - 6);
  debut.setHours(0, 0, 0, 0);

  // Tous les utilisateurs (trial ou active)
  const { data: users, error: usersErr } = await supabase
    .from("users")
    .select("id, email, nom_restaurant, subscription_status");

  if (usersErr || !users?.length) {
    return NextResponse.json({ sent: 0, error: usersErr?.message });
  }

  const results: { email: string; sent: boolean; nbFactures: number }[] = [];

  for (const user of users) {
    // Factures de la semaine pour cet utilisateur
    const { data: factures } = await supabase
      .from("factures")
      .select("fournisseur, date_livraison, total_ttc")
      .eq("user_id", user.id)
      .gte("created_at", debut.toISOString())
      .lte("created_at", fin.toISOString())
      .order("created_at", { ascending: false });

    const liste = factures ?? [];

    // N'envoie pas si aucune facture cette semaine
    if (liste.length === 0) {
      results.push({ email: user.email, sent: false, nbFactures: 0 });
      continue;
    }

    const totalTTC = liste.reduce((s, f) => s + (f.total_ttc || 0), 0);

    // Top fournisseur (celui avec le plus grand total)
    const parFournisseur = liste.reduce((acc: Record<string, number>, f) => {
      const k = f.fournisseur || "Inconnu";
      acc[k] = (acc[k] || 0) + (f.total_ttc || 0);
      return acc;
    }, {});
    const topFournisseur =
      Object.entries(parFournisseur).sort(([, a], [, b]) => b - a)[0]?.[0] ?? null;

    try {
      await sendRecapHebdo({
        nomRestaurant: user.nom_restaurant || "Mon restaurant",
        email: user.email,
        semaineDu: debut,
        semaineFin: fin,
        totalTTC,
        nbFactures: liste.length,
        topFournisseur,
        factures: liste,
      });
      results.push({ email: user.email, sent: true, nbFactures: liste.length });
    } catch (err) {
      console.error(`[recap-hebdo] Erreur envoi ${user.email}:`, err);
      results.push({ email: user.email, sent: false, nbFactures: liste.length });
    }
  }

  const nbSent = results.filter((r) => r.sent).length;
  console.log(`[recap-hebdo] ${nbSent}/${users.length} emails envoyés`);

  return NextResponse.json({
    success: true,
    sent: nbSent,
    total: users.length,
    results,
  });
}
